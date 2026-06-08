using System;
using System.Threading.Tasks;
using Healthcare.Protocol.Domain.Entities;

namespace Healthcare.Protocol.Domain.Interfaces
{
    public interface ISampleProtocolRepository
    {
        Task<SampleProtocol> GetByIdAsync(Guid id);
        Task SaveAsync(SampleProtocol entity);
    }
}
