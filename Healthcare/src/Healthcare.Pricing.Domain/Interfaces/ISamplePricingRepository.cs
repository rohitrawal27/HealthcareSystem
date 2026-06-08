using System;
using System.Threading.Tasks;
using Healthcare.Pricing.Domain.Entities;

namespace Healthcare.Pricing.Domain.Interfaces
{
    public interface ISamplePricingRepository
    {
        Task<SamplePricing> GetByIdAsync(Guid id);
        Task SaveAsync(SamplePricing entity);
    }
}
