using System;
using System.Threading.Tasks;
using Healthcare.Documents.Domain.Entities;

namespace Healthcare.Documents.Domain.Interfaces
{
    public interface ISampleDocumentsRepository
    {
        Task<SampleDocuments> GetByIdAsync(Guid id);
        Task SaveAsync(SampleDocuments entity);
    }
}
