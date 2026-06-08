using System;
using System.Threading.Tasks;
using Healthcare.Reporting.Domain.Entities;

namespace Healthcare.Reporting.Domain.Interfaces
{
    public interface ISampleReportingRepository
    {
        Task<SampleReporting> GetByIdAsync(Guid id);
        Task SaveAsync(SampleReporting entity);
    }
}
