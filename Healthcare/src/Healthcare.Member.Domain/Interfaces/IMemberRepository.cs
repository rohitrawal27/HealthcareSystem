using System;
using System.Threading.Tasks;
using Healthcare.Member.Domain.Entities;

namespace Healthcare.Member.Domain.Interfaces
{
    public interface IMemberRepository
    {
        Task<Entities.Member?> GetByIdAsync(Guid id);
        Task SaveAsync(Entities.Member member);
    }
}
