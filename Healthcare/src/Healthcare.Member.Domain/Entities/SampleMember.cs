using System;

namespace Healthcare.Member.Domain.Entities
{
    public class SampleMember
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
