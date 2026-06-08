using System;

namespace Healthcare.Payer.Domain.Entities
{
    public class Contract
    {
        public Guid Id { get; set; }
        public Guid PayerId { get; set; }
        public Payer? Payer { get; set; }
        public string ContractNumber { get; set; } = string.Empty;
        public decimal CoveragePercentage { get; set; } // e.g. 0.80 for 80% coverage
        public decimal CopayAmount { get; set; } // flat copay amount
        public decimal AnnualCoverageLimit { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
