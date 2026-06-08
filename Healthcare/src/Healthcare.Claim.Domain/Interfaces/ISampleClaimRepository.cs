using System;
using System.Threading.Tasks;
using Healthcare.Claim.Domain.Entities;

namespace Healthcare.Claim.Domain.Interfaces
{
    public interface ISampleClaimRepository
    {
        Task<SampleClaim> GetByIdAsync(Guid id);
        Task SaveAsync(SampleClaim entity);
    }
}
