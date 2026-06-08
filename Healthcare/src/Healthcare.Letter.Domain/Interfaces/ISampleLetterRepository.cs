using System;
using System.Threading.Tasks;
using Healthcare.Letter.Domain.Entities;

namespace Healthcare.Letter.Domain.Interfaces
{
    public interface ISampleLetterRepository
    {
        Task<SampleLetter> GetByIdAsync(Guid id);
        Task SaveAsync(SampleLetter entity);
    }
}
