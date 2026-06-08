using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.PrescriptionService.Data;
using Healthcare.PrescriptionService.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.PrescriptionService.Controllers
{
    [Route("api/prescriptions")]
    [ApiController]
    public class PrescriptionsController : ControllerBase
    {
        private readonly PrescriptionDbContext _context;

        public PrescriptionsController(PrescriptionDbContext context)
        {
            _context = context;
        }

        [Authorize(Roles = "Doctor,Admin")]
        [HttpPost]
        public async Task<IActionResult> CreatePrescription([FromBody] Prescription prescriptionModel)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Ensure the doctor only creates prescriptions where they are the provider, unless Admin
            if (prescriptionModel.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            if (prescriptionModel.Medications == null || !prescriptionModel.Medications.Any())
            {
                return BadRequest("Prescription must contain at least one medication entry.");
            }

            prescriptionModel.Id = Guid.NewGuid();
            prescriptionModel.DatePrescribed = DateTime.UtcNow;

            foreach (var medication in prescriptionModel.Medications)
            {
                medication.Id = Guid.NewGuid();
                medication.PrescriptionId = prescriptionModel.Id;
            }

            _context.Prescriptions.Add(prescriptionModel);
            await _context.SaveChangesAsync();

            return Ok(prescriptionModel);
        }

        [Authorize]
        [HttpGet("patient/{patientId}")]
        public async Task<IActionResult> GetByPatient(Guid patientId)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Patients can only retrieve their own prescriptions, unless Admin or Doctor
            if (patientId != userId && !User.IsInRole("Admin") && !User.IsInRole("Doctor"))
            {
                return Forbid();
            }

            var prescriptions = await _context.Prescriptions
                .Include(p => p.Medications)
                .Where(p => p.PatientId == patientId)
                .OrderByDescending(p => p.DatePrescribed)
                .ToListAsync();

            return Ok(prescriptions);
        }

        [Authorize]
        [HttpGet("doctor/{doctorId}")]
        public async Task<IActionResult> GetByDoctor(Guid doctorId)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            if (doctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            var prescriptions = await _context.Prescriptions
                .Include(p => p.Medications)
                .Where(p => p.DoctorId == doctorId)
                .OrderByDescending(p => p.DatePrescribed)
                .ToListAsync();

            return Ok(prescriptions);
        }

        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var prescription = await _context.Prescriptions
                .Include(p => p.Medications)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (prescription == null)
            {
                return NotFound("Prescription not found.");
            }

            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Only patient, doctor, or Admin can see it
            if (prescription.PatientId != userId && prescription.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            return Ok(prescription);
        }
    }
}
