using System;
using System.Threading.Tasks;
using Healthcare.ETL.Domain.Entities;

namespace Healthcare.ETL.Domain.Interfaces
{
    public interface ISampleETLRepository
    {
        Task<SampleETL> GetByIdAsync(Guid id);
        Task SaveAsync(SampleETL entity);
    }
}
