using System;
using System.Threading.Tasks;
using Healthcare.Member.Domain.Entities;

namespace Healthcare.Member.Domain.Interfaces
{
    public interface ISampleMemberRepository
    {
        Task<SampleMember> GetByIdAsync(Guid id);
        Task SaveAsync(SampleMember entity);
    }
}
