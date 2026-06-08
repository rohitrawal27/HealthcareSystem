using System;

namespace Healthcare.Protocol.Domain.Entities
{
    public class SampleProtocol
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
