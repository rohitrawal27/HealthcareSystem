using System;
using System.Threading.Tasks;
using Healthcare.Client.Domain.Entities;

namespace Healthcare.Client.Domain.Interfaces
{
    public interface ISampleClientRepository
    {
        Task<SampleClient> GetByIdAsync(Guid id);
        Task SaveAsync(SampleClient entity);
    }
}
