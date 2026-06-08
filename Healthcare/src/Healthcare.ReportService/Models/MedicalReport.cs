using System;

namespace Healthcare.ReportService.Models
{
    public class MedicalReport
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        
        public Guid AppointmentId { get; set; }
        
        public Guid PatientId { get; set; }
        
        public string PatientName { get; set; } = string.Empty;
        
        public Guid DoctorId { get; set; }
        
        public string DoctorName { get; set; } = string.Empty;
        
        public string Title { get; set; } = string.Empty;
        
        public string Description { get; set; } = string.Empty;
        
        public string FileUrl { get; set; } = string.Empty; // Path or URL to uploaded PDF/Image report
        
        public DateTime DateCreated { get; set; } = DateTime.UtcNow;
    }
}
