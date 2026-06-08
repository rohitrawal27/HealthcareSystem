using System;
using System.Threading.Tasks;
using Healthcare.Test.Domain.Entities;

namespace Healthcare.Test.Domain.Interfaces
{
    public interface ISampleTestRepository
    {
        Task<SampleTest> GetByIdAsync(Guid id);
        Task SaveAsync(SampleTest entity);
    }
}
