using System.Security.Claims;
using Healthcare.IdentityService.Models;

namespace Healthcare.IdentityService.Services
{
    public interface ITokenService
    {
        string GenerateJwtToken(ApplicationUser user, IList<string> roles);
        string GenerateRefreshToken();
        ClaimsPrincipal? GetPrincipalFromExpiredToken(string token);
    }
}
