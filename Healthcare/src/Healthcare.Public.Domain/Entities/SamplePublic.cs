using System;

namespace Healthcare.Public.Domain.Entities
{
    public class SamplePublic
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
