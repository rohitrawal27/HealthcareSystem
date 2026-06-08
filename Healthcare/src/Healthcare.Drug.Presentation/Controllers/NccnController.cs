using System;
using System.Linq;
using System.Threading.Tasks;
using Healthcare.Drug.Domain.Entities;
using Healthcare.Drug.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Drug.Presentation.Controllers
{
    [Route("api/drugs/nccn")]
    [ApiController]
    public class NccnController : ControllerBase
    {
        private readonly DrugDbContext _context;

        public NccnController(DrugDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var guidelines = await _context.NccnGuidelines
                .Include(g => g.Drug)
                .OrderBy(g => g.Diagnosis)
                .ThenBy(g => g.Stage)
                .ToListAsync();
            return Ok(guidelines);
        }

        [HttpGet("validate")]
        public async Task<IActionResult> ValidateGuideline([FromQuery] string diagnosis, [FromQuery] string stage, [FromQuery] Guid drugId)
        {
            if (string.IsNullOrEmpty(diagnosis) || string.IsNullOrEmpty(stage))
            {
                return BadRequest("Diagnosis and Stage are required.");
            }

            var matchingGuideline = await _context.NccnGuidelines
                .FirstOrDefaultAsync(g => g.Diagnosis.Equals(diagnosis, StringComparison.OrdinalIgnoreCase) &&
                                          g.Stage.Equals(stage, StringComparison.OrdinalIgnoreCase) &&
                                          g.DrugId == drugId);

            if (matchingGuideline != null)
            {
                return Ok(new { IsApproved = true, Reason = "Matches NCCN Oncology Guideline: " + matchingGuideline.RecommendedRegimen });
            }

            // Find alternative drugs recommended for this cancer and stage to present in a helpful message
            var alternatives = await _context.NccnGuidelines
                .Where(g => g.Diagnosis.Equals(diagnosis, StringComparison.OrdinalIgnoreCase) &&
                            g.Stage.Equals(stage, StringComparison.OrdinalIgnoreCase))
                .Include(g => g.Drug)
                .Select(g => g.Drug != null ? g.Drug.Name : "")
                .ToListAsync();

            var altText = alternatives.Count > 0 
                ? "Recommended drugs for this diagnosis and stage: " + string.Join(", ", alternatives)
                : "No NCCN oncology guidelines found for this diagnosis and stage.";

            return Ok(new { IsApproved = false, Reason = $"Does not conform to NCCN guidelines. {altText}" });
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] NccnGuideline guideline)
        {
            if (guideline == null) return BadRequest("Invalid guideline model");

            guideline.Id = guideline.Id == Guid.Empty ? Guid.NewGuid() : guideline.Id;
            _context.NccnGuidelines.Add(guideline);
            await _context.SaveChangesAsync();
            return Ok(guideline);
        }
    }
}
