using System;
using System.Threading.Tasks;
using Healthcare.Member.Domain.Entities;
using Healthcare.Member.Domain.Interfaces;
using Healthcare.Member.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Member.Infrastructure.Repositories
{
    public class MemberRepository : IMemberRepository
    {
        private readonly MemberDbContext _context;

        public MemberRepository(MemberDbContext context)
        {
            _context = context;
        }

        public async Task<Domain.Entities.Member?> GetByIdAsync(Guid id)
        {
            return await _context.Members.FirstOrDefaultAsync(m => m.Id == id);
        }

        public async Task SaveAsync(Domain.Entities.Member member)
        {
            var exists = await _context.Members.AnyAsync(m => m.Id == member.Id);
            if (!exists)
            {
                _context.Members.Add(member);
            }
            else
            {
                _context.Members.Update(member);
            }
            await _context.SaveChangesAsync();
        }
    }
}
