using System;
using System.Threading.Tasks;
using Healthcare.Decision.Domain.Entities;

namespace Healthcare.Decision.Domain.Interfaces
{
    public interface ISampleDecisionRepository
    {
        Task<SampleDecision> GetByIdAsync(Guid id);
        Task SaveAsync(SampleDecision entity);
    }
}
