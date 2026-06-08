using System;

namespace Healthcare.Reporting.Domain.Entities
{
    public class SampleReporting
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
