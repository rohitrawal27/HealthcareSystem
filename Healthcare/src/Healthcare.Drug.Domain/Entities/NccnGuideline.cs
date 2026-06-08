using System;

namespace Healthcare.Drug.Domain.Entities
{
    public class NccnGuideline
    {
        public Guid Id { get; set; }
        public string Diagnosis { get; set; } = string.Empty; // e.g. "Breast Cancer"
        public string Stage { get; set; } = string.Empty; // e.g. "Stage II"
        public string RecommendedRegimen { get; set; } = string.Empty;
        public string Notes { get; set; } = string.Empty;
        public Guid DrugId { get; set; }
        public Drug? Drug { get; set; }
    }
}
