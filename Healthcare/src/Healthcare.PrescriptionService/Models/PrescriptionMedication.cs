using System;
using System.Text.Json.Serialization;

namespace Healthcare.PrescriptionService.Models
{
    public class PrescriptionMedication
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        
        public Guid PrescriptionId { get; set; }
        
        public string DrugName { get; set; } = string.Empty;
        
        public string Dosage { get; set; } = string.Empty; // e.g., 500 mg
        
        public string Frequency { get; set; } = string.Empty; // e.g., Twice daily
        
        public string Duration { get; set; } = string.Empty; // e.g., 7 days
        
        public string Instructions { get; set; } = string.Empty; // e.g., Take after meals

        [JsonIgnore]
        public Prescription? Prescription { get; set; }
    }
}
