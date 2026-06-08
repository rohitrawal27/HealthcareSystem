using System;
using System.Threading.Tasks;
using Healthcare.Contract.Domain.Entities;

namespace Healthcare.Contract.Domain.Interfaces
{
    public interface ISampleContractRepository
    {
        Task<SampleContract> GetByIdAsync(Guid id);
        Task SaveAsync(SampleContract entity);
    }
}
