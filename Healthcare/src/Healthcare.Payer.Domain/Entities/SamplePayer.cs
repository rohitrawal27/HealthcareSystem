using System;

namespace Healthcare.Payer.Domain.Entities
{
    public class SamplePayer
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
