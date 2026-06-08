using System;
using System.Collections.Generic;

namespace Healthcare.PrescriptionService.Models
{
    public class Prescription
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        
        public Guid AppointmentId { get; set; }
        
        public Guid PatientId { get; set; }
        
        public string PatientName { get; set; } = string.Empty;
        
        public Guid DoctorId { get; set; }
        
        public string DoctorName { get; set; } = string.Empty;
        
        public DateTime DatePrescribed { get; set; } = DateTime.UtcNow;
        
        public string Notes { get; set; } = string.Empty;
        
        public ICollection<PrescriptionMedication> Medications { get; set; } = new List<PrescriptionMedication>();
    }
}
