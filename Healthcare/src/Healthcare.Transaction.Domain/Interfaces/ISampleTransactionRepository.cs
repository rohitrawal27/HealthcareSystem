using System;
using System.Threading.Tasks;
using Healthcare.Transaction.Domain.Entities;

namespace Healthcare.Transaction.Domain.Interfaces
{
    public interface ISampleTransactionRepository
    {
        Task<SampleTransaction> GetByIdAsync(Guid id);
        Task SaveAsync(SampleTransaction entity);
    }
}
