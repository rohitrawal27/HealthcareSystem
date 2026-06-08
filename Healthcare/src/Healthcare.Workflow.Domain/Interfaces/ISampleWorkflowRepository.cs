using System;
using System.Threading.Tasks;
using Healthcare.Workflow.Domain.Entities;

namespace Healthcare.Workflow.Domain.Interfaces
{
    public interface ISampleWorkflowRepository
    {
        Task<SampleWorkflow> GetByIdAsync(Guid id);
        Task SaveAsync(SampleWorkflow entity);
    }
}
