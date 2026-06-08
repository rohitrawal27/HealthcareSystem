using System;
using System.Threading.Tasks;
using Healthcare.Provider.Domain.Entities;

namespace Healthcare.Provider.Domain.Interfaces
{
    public interface ISampleProviderRepository
    {
        Task<SampleProvider> GetByIdAsync(Guid id);
        Task SaveAsync(SampleProvider entity);
    }
}
