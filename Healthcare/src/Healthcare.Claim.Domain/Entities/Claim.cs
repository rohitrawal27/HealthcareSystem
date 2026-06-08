using System;

namespace Healthcare.Claim.Domain.Entities
{
    public class Claim
    {
        public Guid Id { get; set; }
        
        // Patient details
        public Guid PatientId { get; set; }
        public string PatientName { get; set; } = string.Empty;
        
        // Provider/Doctor details
        public Guid DoctorId { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        
        // Diagnosis and Oncology specifics
        public string Diagnosis { get; set; } = string.Empty; // e.g. "Breast Cancer"
        public string CancerStage { get; set; } = string.Empty; // e.g. "Stage III", or N/A
        
        // Prescribed Medication details
        public Guid DrugId { get; set; }
        public string DrugName { get; set; } = string.Empty;
        public string DrugCode { get; set; } = string.Empty; // e.g. J9271
        
        // Payer details
        public Guid PayerId { get; set; }
        public string PayerName { get; set; } = string.Empty;
        
        // Financials
        public decimal TotalAmount { get; set; }
        public decimal CoverageAmount { get; set; }
        public decimal CopayAmount { get; set; }
        
        // Adjudication Status: Submitted, Approved, Denied, Rejected
        public string Status { get; set; } = "Submitted";
        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
        public DateTime? AdjudicatedAt { get; set; }
        public string AdjudicationReason { get; set; } = string.Empty;
    }
}
