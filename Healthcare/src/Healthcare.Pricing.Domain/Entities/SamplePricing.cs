using System;

namespace Healthcare.Pricing.Domain.Entities
{
    public class SamplePricing
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
