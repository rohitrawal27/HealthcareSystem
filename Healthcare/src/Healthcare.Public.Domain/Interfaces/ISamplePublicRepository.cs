using System;
using System.Threading.Tasks;
using Healthcare.Public.Domain.Entities;

namespace Healthcare.Public.Domain.Interfaces
{
    public interface ISamplePublicRepository
    {
        Task<SamplePublic> GetByIdAsync(Guid id);
        Task SaveAsync(SamplePublic entity);
    }
}
