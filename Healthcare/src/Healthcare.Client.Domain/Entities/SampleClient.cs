using System;

namespace Healthcare.Client.Domain.Entities
{
    public class SampleClient
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
