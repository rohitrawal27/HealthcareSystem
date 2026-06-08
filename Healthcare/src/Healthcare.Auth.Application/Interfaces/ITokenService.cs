using System.Security.Claims;
using System.Collections.Generic;
using Healthcare.Auth.Domain.Entities;

namespace Healthcare.Auth.Application.Interfaces
{
    public interface ITokenService
    {
        string GenerateAccessToken(ApplicationUser user, IList<string> roles);
        string GenerateRefreshToken();
        ClaimsPrincipal? GetPrincipalFromExpiredToken(string token);
    }
}
