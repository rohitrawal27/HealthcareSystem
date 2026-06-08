using System;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.ReportService.Data;
using Healthcare.ReportService.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.ReportService.Controllers
{
    [Route("api/reports")]
    [ApiController]
    public class ReportsController : ControllerBase
    {
        private readonly ReportDbContext _context;

        public ReportsController(ReportDbContext context)
        {
            _context = context;
        }

        [Authorize(Roles = "Doctor,Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateReport([FromBody] MedicalReport reportModel)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            if (reportModel.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            reportModel.Id = Guid.NewGuid();
            reportModel.DateCreated = DateTime.UtcNow;

            _context.MedicalReports.Add(reportModel);
            await _context.SaveChangesAsync();

            return Ok(reportModel);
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

            if (patientId != userId && !User.IsInRole("Admin") && !User.IsInRole("Doctor"))
            {
                return Forbid();
            }

            var reports = await _context.MedicalReports
                .Where(r => r.PatientId == patientId)
                .OrderByDescending(r => r.DateCreated)
                .ToListAsync();

            return Ok(reports);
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

            var reports = await _context.MedicalReports
                .Where(r => r.DoctorId == doctorId)
                .OrderByDescending(r => r.DateCreated)
                .ToListAsync();

            return Ok(reports);
        }

        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var report = await _context.MedicalReports.FirstOrDefaultAsync(r => r.Id == id);
            if (report == null)
            {
                return NotFound("Report not found.");
            }

            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            if (report.PatientId != userId && report.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            return Ok(report);
        }

        [Authorize(Roles = "Doctor,Admin")]
        [HttpPost("upload")]
        public async Task<IActionResult> UploadReportFile(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest("No file uploaded.");
            }

            var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
            if (!Directory.Exists(uploadsFolder))
            {
                Directory.CreateDirectory(uploadsFolder);
            }

            var uniqueFileName = Guid.NewGuid().ToString() + "_" + Path.GetFileName(file.FileName);
            var filePath = Path.Combine(uploadsFolder, uniqueFileName);

            using (var fileStream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(fileStream);
            }

            // Return relative path. The YARP proxy forwards it to the endpoint below.
            var relativeUrl = $"/api/reports/uploads/{uniqueFileName}";
            return Ok(new { Url = relativeUrl });
        }

        [HttpGet("uploads/{filename}")]
        public IActionResult GetUpload(string filename)
        {
            var filePath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", filename);
            if (!System.IO.File.Exists(filePath))
            {
                return NotFound("File not found.");
            }

            var provider = new FileExtensionContentTypeProvider();
            if (!provider.TryGetContentType(filePath, out var contentType))
            {
                contentType = "application/octet-stream";
            }

            var bytes = System.IO.File.ReadAllBytes(filePath);
            return File(bytes, contentType, filename);
        }
    }
}
