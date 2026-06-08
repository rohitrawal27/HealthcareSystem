using System;
using Microsoft.AspNetCore.Identity;

namespace Healthcare.IdentityService.Models
{
    public class ApplicationUser : IdentityUser<Guid>
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string UserType { get; set; } = string.Empty; // Admin, Doctor, Patient
        public string? RefreshToken { get; set; }
        public DateTime? RefreshTokenExpiryTime { get; set; }
        public string? MfaSecret { get; set; }
    }
}
