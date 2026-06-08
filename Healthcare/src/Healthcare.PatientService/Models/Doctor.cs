using System;

namespace Healthcare.PatientService.Models
{
    public class Doctor
    {
        public Guid Id { get; set; } // Matches ApplicationUser.Id
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public Guid SpecialtyId { get; set; }
        public Specialty? Specialty { get; set; }
        public string LicenseNumber { get; set; } = string.Empty;
        public string Biography { get; set; } = string.Empty;
        public decimal ConsultationFee { get; set; }
        public string AvailabilityJson { get; set; } = "[]"; // Caching availability slot configurations
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
