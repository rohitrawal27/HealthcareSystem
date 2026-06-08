using System;

namespace Healthcare.Letter.Domain.Entities
{
    public class SampleLetter
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
