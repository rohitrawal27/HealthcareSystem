using System;

namespace Healthcare.Documents.Domain.Entities
{
    public class SampleDocuments
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
