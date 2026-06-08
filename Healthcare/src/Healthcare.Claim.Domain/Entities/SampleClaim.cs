using System;

namespace Healthcare.Claim.Domain.Entities
{
    public class SampleClaim
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
