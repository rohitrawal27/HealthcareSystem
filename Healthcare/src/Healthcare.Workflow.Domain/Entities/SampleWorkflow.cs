using System;

namespace Healthcare.Workflow.Domain.Entities
{
    public class SampleWorkflow
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
