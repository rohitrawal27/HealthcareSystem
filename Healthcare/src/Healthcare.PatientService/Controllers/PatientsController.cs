using System;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.PatientService.Data;
using Healthcare.PatientService.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.PatientService.Controllers
{
    [Route("api/patients/patients")]
    [ApiController]
    public class PatientsController : ControllerBase
    {
        private readonly PatientDbContext _context;

        public PatientsController(PatientDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> GetAll()
        {
            var patients = await _context.Patients.OrderBy(p => p.LastName).ThenBy(p => p.FirstName).ToListAsync();
            return Ok(patients);
        }

        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetById(Guid id)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Patients can only view their own profile, unless they are Admin or Doctor
            if (userId != id && !User.IsInRole("Admin") && !User.IsInRole("Doctor"))
            {
                return Forbid();
            }

            var patient = await _context.Patients.FirstOrDefaultAsync(p => p.Id == id);
            if (patient == null) return NotFound(new { Message = "Patient profile not found" });

            return Ok(patient);
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> Upsert([FromBody] Patient patientModel)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Patients can only create/update their own profile, unless they are Admin
            if (userId != patientModel.Id && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            var existingPatient = await _context.Patients.FirstOrDefaultAsync(p => p.Id == patientModel.Id);

            if (existingPatient == null)
            {
                var newPatient = new Patient
                {
                    Id = patientModel.Id,
                    FirstName = patientModel.FirstName,
                    LastName = patientModel.LastName,
                    Email = patientModel.Email,
                    Phone = patientModel.Phone,
                    DateOfBirth = patientModel.DateOfBirth,
                    Gender = patientModel.Gender,
                    Address = patientModel.Address,
                    MedicalHistorySummary = patientModel.MedicalHistorySummary,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Patients.Add(newPatient);
                await _context.SaveChangesAsync();
                return Ok(newPatient);
            }
            else
            {
                existingPatient.FirstName = patientModel.FirstName;
                existingPatient.LastName = patientModel.LastName;
                existingPatient.Phone = patientModel.Phone;
                existingPatient.Email = patientModel.Email;
                existingPatient.DateOfBirth = patientModel.DateOfBirth;
                existingPatient.Gender = patientModel.Gender;
                existingPatient.Address = patientModel.Address;
                existingPatient.MedicalHistorySummary = patientModel.MedicalHistorySummary;

                await _context.SaveChangesAsync();
                return Ok(existingPatient);
            }
        }
    }
}
