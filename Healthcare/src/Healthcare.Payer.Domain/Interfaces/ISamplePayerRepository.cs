using System;
using System.Threading.Tasks;
using Healthcare.Payer.Domain.Entities;

namespace Healthcare.Payer.Domain.Interfaces
{
    public interface ISamplePayerRepository
    {
        Task<SamplePayer> GetByIdAsync(Guid id);
        Task SaveAsync(SamplePayer entity);
    }
}
