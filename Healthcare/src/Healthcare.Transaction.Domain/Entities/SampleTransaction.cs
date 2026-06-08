using System;

namespace Healthcare.Transaction.Domain.Entities
{
    public class SampleTransaction
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
