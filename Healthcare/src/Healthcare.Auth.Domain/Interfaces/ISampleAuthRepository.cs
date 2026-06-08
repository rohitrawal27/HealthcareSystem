using System;
using System.Threading.Tasks;
using Healthcare.Auth.Domain.Entities;

namespace Healthcare.Auth.Domain.Interfaces
{
    public interface ISampleAuthRepository
    {
        Task<SampleAuth> GetByIdAsync(Guid id);
        Task SaveAsync(SampleAuth entity);
    }
}
