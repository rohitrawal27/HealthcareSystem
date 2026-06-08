using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.Member.Infrastructure.Data;
using Healthcare.Member.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Member.Presentation.Controllers
{
    [Route("api/patients/doctors")]
    [ApiController]
    public class DoctorsController : ControllerBase
    {
        private readonly MemberDbContext _context;

        public DoctorsController(MemberDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] Guid? specialtyId)
        {
            var query = _context.Doctors.Include(d => d.Specialty).AsQueryable();

            if (specialtyId.HasValue && specialtyId.Value != Guid.Empty)
            {
                query = query.Where(d => d.SpecialtyId == specialtyId.Value);
            }

            var doctors = await query.ToListAsync();
            return Ok(doctors);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var doctor = await _context.Doctors
                .Include(d => d.Specialty)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (doctor == null) return NotFound(new { Message = "Doctor profile not found" });
            return Ok(doctor);
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> Upsert([FromBody] Doctor doctorModel)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // A user can only create/update their own doctor profile, unless they are Admin
            if (userId != doctorModel.Id && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            var existingDoctor = await _context.Doctors.FirstOrDefaultAsync(d => d.Id == doctorModel.Id);

            if (existingDoctor == null)
            {
                // Verify specialty exists
                var specialtyExists = await _context.Specialties.AnyAsync(s => s.Id == doctorModel.SpecialtyId);
                if (!specialtyExists)
                {
                    return BadRequest(new { Message = "Invalid SpecialtyId" });
                }

                var newDoctor = new Doctor
                {
                    Id = doctorModel.Id,
                    FirstName = doctorModel.FirstName,
                    LastName = doctorModel.LastName,
                    Email = doctorModel.Email,
                    Phone = doctorModel.Phone,
                    SpecialtyId = doctorModel.SpecialtyId,
                    LicenseNumber = doctorModel.LicenseNumber,
                    Biography = doctorModel.Biography,
                    ConsultationFee = doctorModel.ConsultationFee,
                    AvailabilityJson = doctorModel.AvailabilityJson,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Doctors.Add(newDoctor);
                await _context.SaveChangesAsync();
                return Ok(newDoctor);
            }
            else
            {
                // Update
                existingDoctor.FirstName = doctorModel.FirstName;
                existingDoctor.LastName = doctorModel.LastName;
                existingDoctor.Phone = doctorModel.Phone;
                existingDoctor.Email = doctorModel.Email;
                existingDoctor.SpecialtyId = doctorModel.SpecialtyId;
                existingDoctor.LicenseNumber = doctorModel.LicenseNumber;
                existingDoctor.Biography = doctorModel.Biography;
                existingDoctor.ConsultationFee = doctorModel.ConsultationFee;
                existingDoctor.AvailabilityJson = doctorModel.AvailabilityJson;

                await _context.SaveChangesAsync();
                return Ok(existingDoctor);
            }
        }
    }
}
