using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Healthcare.Auth.Application.DTOs;
using Healthcare.Auth.Application.Interfaces;
using Healthcare.Auth.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Healthcare.Auth.Presentation.Controllers
{
    [Route("api/auth")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<IdentityRole<Guid>> _roleManager;
        private readonly ITokenService _tokenService;
        private readonly IConfiguration _configuration;

        public AuthController(
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole<Guid>> roleManager,
            ITokenService tokenService,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _tokenService = tokenService;
            _configuration = configuration;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterModel model)
        {
            var userExists = await _userManager.FindByEmailAsync(model.Email);
            if (userExists != null)
                return BadRequest(new { Message = "User already exists!" });

            ApplicationUser user = new()
            {
                Email = model.Email,
                SecurityStamp = Guid.NewGuid().ToString(),
                UserName = model.Email,
                FirstName = model.FirstName,
                LastName = model.LastName,
                UserType = model.UserType
            };

            var result = await _userManager.CreateAsync(user, model.Password);
            if (!result.Succeeded)
            {
                return BadRequest(new { Message = "User creation failed!", Errors = result.Errors });
            }

            // Create roles if they don't exist
            if (!await _roleManager.RoleExistsAsync(model.UserType))
            {
                await _roleManager.CreateAsync(new IdentityRole<Guid>(model.UserType));
            }

            await _userManager.AddToRoleAsync(user, model.UserType);

            return Ok(new { Message = "User created successfully!", UserId = user.Id });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginModel model)
        {
            var user = await _userManager.FindByEmailAsync(model.Email);
            if (user == null || !await _userManager.CheckPasswordAsync(user, model.Password))
            {
                return Unauthorized(new { Message = "Invalid email or password" });
            }

            if (await _userManager.GetTwoFactorEnabledAsync(user))
            {
                // Generate a temporary JWT token that can only be used to verify MFA
                var mfaSecret = _configuration["JWT:Secret"] ?? "AntigravitySuperSecretKey1234567890!@#$";
                var authSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(mfaSecret));

                var claims = new List<Claim>
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                    new Claim("mfa_temp", "true")
                };

                var tempToken = new JwtSecurityToken(
                    issuer: _configuration["JWT:ValidIssuer"] ?? "HealthcareIdentity",
                    audience: _configuration["JWT:ValidAudience"] ?? "HealthcareClient",
                    expires: DateTime.UtcNow.AddMinutes(5),
                    claims: claims,
                    signingCredentials: new SigningCredentials(authSigningKey, SecurityAlgorithms.HmacSha256)
                );

                var tempTokenString = new JwtSecurityTokenHandler().WriteToken(tempToken);

                return Ok(new
                {
                    RequiresMfa = true,
                    TempToken = tempTokenString,
                    Message = "MFA code is required."
                });
            }

            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.GenerateAccessToken(user, roles);
            var refreshToken = _tokenService.GenerateRefreshToken();

            user.RefreshToken = refreshToken;
            user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
            await _userManager.UpdateAsync(user);

            return Ok(new
            {
                Token = token,
                RefreshToken = refreshToken,
                RequiresMfa = false,
                User = new
                {
                    user.Id,
                    user.Email,
                    user.FirstName,
                    user.LastName,
                    user.UserType
                }
            });
        }

        [HttpPost("mfa/login")]
        public async Task<IActionResult> MfaLogin([FromBody] MfaLoginModel model)
        {
            try
            {
                var principal = _tokenService.GetPrincipalFromExpiredToken(model.TempToken);
                if (principal == null)
                    return BadRequest(new { Message = "Invalid temporary token" });

                var isTempClaim = principal.FindFirst("mfa_temp")?.Value;
                if (isTempClaim != "true")
                    return BadRequest(new { Message = "Invalid temporary token claims" });

                var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
                    return BadRequest(new { Message = "Invalid user ID in token" });

                var user = await _userManager.FindByIdAsync(userIdStr);
                if (user == null)
                    return BadRequest(new { Message = "User not found" });

                var isValidMfa = await _userManager.VerifyTwoFactorTokenAsync(user, TokenOptions.DefaultAuthenticatorProvider, model.Code);
                if (!isValidMfa)
                {
                    return BadRequest(new { Message = "Invalid verification code" });
                }

                var roles = await _userManager.GetRolesAsync(user);
                var token = _tokenService.GenerateAccessToken(user, roles);
                var refreshToken = _tokenService.GenerateRefreshToken();

                user.RefreshToken = refreshToken;
                user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
                await _userManager.UpdateAsync(user);

                return Ok(new
                {
                    Token = token,
                    RefreshToken = refreshToken,
                    User = new
                    {
                        user.Id,
                        user.Email,
                        user.FirstName,
                        user.LastName,
                        user.UserType
                    }
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = "MFA verification failed", Error = ex.Message });
            }
        }

        [Authorize]
        [HttpPost("mfa/enable")]
        public async Task<IActionResult> EnableMfa()
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userId == null) return Unauthorized();

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null) return NotFound("User not found");

            // Reset authenticator key
            await _userManager.ResetAuthenticatorKeyAsync(user);
            var unformattedKey = await _userManager.GetAuthenticatorKeyAsync(user);
            
            if (string.IsNullOrEmpty(unformattedKey))
            {
                return BadRequest("Failed to generate authenticator key");
            }

            var formattedKey = FormatKey(unformattedKey);
            var qrCodeUri = $"otpauth://totp/HealthcarePlatform:{user.Email}?secret={unformattedKey}&issuer=HealthcarePlatform&digits=6";

            return Ok(new
            {
                SecretKey = formattedKey,
                QrCodeUri = qrCodeUri
            });
        }

        [Authorize]
        [HttpPost("mfa/verify")]
        public async Task<IActionResult> VerifyAndEnableMfa([FromBody] VerifyMfaModel model)
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userId == null) return Unauthorized();

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null) return NotFound("User not found");

            var isTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                user, TokenOptions.DefaultAuthenticatorProvider, model.Code);

            if (!isTokenValid)
            {
                return BadRequest(new { Message = "Verification code is invalid." });
            }

            await _userManager.SetTwoFactorEnabledAsync(user, true);
            return Ok(new { Message = "MFA has been successfully enabled." });
        }

        [HttpPost("refresh")]
        public async Task<IActionResult> RefreshToken([FromBody] TokenModel model)
        {
            var accessToken = model.AccessToken;
            var refreshToken = model.RefreshToken;

            var principal = _tokenService.GetPrincipalFromExpiredToken(accessToken);
            if (principal == null)
            {
                return BadRequest(new { Message = "Invalid access token" });
            }

            var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr))
            {
                return BadRequest(new { Message = "Invalid access token claims" });
            }

            var user = await _userManager.FindByIdAsync(userIdStr);
            if (user == null || user.RefreshToken != refreshToken || user.RefreshTokenExpiryTime <= DateTime.UtcNow)
            {
                return BadRequest(new { Message = "Invalid refresh token or token expired" });
            }

            var roles = await _userManager.GetRolesAsync(user);
            var newAccessToken = _tokenService.GenerateAccessToken(user, roles);
            var newRefreshToken = _tokenService.GenerateRefreshToken();

            user.RefreshToken = newRefreshToken;
            await _userManager.UpdateAsync(user);

            return Ok(new
            {
                Token = newAccessToken,
                RefreshToken = newRefreshToken
            });
        }

        private string FormatKey(string unformattedKey)
        {
            var result = new StringBuilder();
            int currentPosition = 0;
            while (currentPosition + 4 < unformattedKey.Length)
            {
                result.Append(unformattedKey.Substring(currentPosition, 4)).Append(" ");
                currentPosition += 4;
            }
            if (currentPosition < unformattedKey.Length)
            {
                result.Append(unformattedKey.Substring(currentPosition));
            }
            return result.ToString().ToLowerInvariant();
        }
    }
}
