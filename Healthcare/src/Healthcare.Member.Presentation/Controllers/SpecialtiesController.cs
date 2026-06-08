using System;
using System.Threading.Tasks;
using Healthcare.Member.Infrastructure.Data;
using Healthcare.Member.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Member.Presentation.Controllers
{
    [Route("api/patients/specialties")]
    [ApiController]
    public class SpecialtiesController : ControllerBase
    {
        private readonly MemberDbContext _context;

        public SpecialtiesController(MemberDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var specialties = await _context.Specialties.ToListAsync();
            return Ok(specialties);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] Specialty specialty)
        {
            if (specialty.Id == Guid.Empty)
            {
                specialty.Id = Guid.NewGuid();
            }

            _context.Specialties.Add(specialty);
            await _context.SaveChangesAsync();

            return Ok(specialty);
        }
    }
}
