using System;

namespace Healthcare.Decision.Domain.Entities
{
    public class SampleDecision
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
