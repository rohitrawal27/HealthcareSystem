using System;

namespace Healthcare.ETL.Domain.Entities
{
    public class SampleETL
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
