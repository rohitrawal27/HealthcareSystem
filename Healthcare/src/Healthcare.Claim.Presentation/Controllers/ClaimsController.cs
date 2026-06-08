using System;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Healthcare.Claim.Domain.Entities;
using Healthcare.Claim.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Claim.Presentation.Controllers
{
    [Route("api/claims")]
    [ApiController]
    public class ClaimsController : ControllerBase
    {
        private readonly ClaimDbContext _context;
        private readonly IHttpClientFactory _clientFactory;

        public ClaimsController(ClaimDbContext context, IHttpClientFactory clientFactory)
        {
            _context = context;
            _clientFactory = clientFactory;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var claims = await _context.Claims.OrderByDescending(c => c.SubmittedAt).ToListAsync();
            return Ok(claims);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var claim = await _context.Claims.FirstOrDefaultAsync(c => c.Id == id);
            if (claim == null) return NotFound(new { Message = "Claim not found" });
            return Ok(claim);
        }

        [HttpPost]
        public async Task<IActionResult> SubmitClaim([FromBody] ClaimSubmissionDto dto)
        {
            if (dto == null) return BadRequest("Invalid claim submission model");

            // 1. Create Initial Claim record
            var claim = new Domain.Entities.Claim
            {
                Id = Guid.NewGuid(),
                PatientId = dto.PatientId,
                PatientName = dto.PatientName,
                DoctorId = dto.DoctorId,
                DoctorName = dto.DoctorName,
                Diagnosis = dto.Diagnosis,
                CancerStage = dto.CancerStage,
                DrugId = dto.DrugId,
                DrugName = dto.DrugName,
                DrugCode = dto.DrugCode,
                PayerId = dto.PayerId,
                PayerName = dto.PayerName,
                TotalAmount = dto.TotalAmount,
                Status = "Submitted",
                SubmittedAt = DateTime.UtcNow
            };

            // 2. Call Decision Rules Engine Service for Adjudication
            var client = _clientFactory.CreateClient("DecisionService");
            var evaluationRequest = new
            {
                Diagnosis = claim.Diagnosis,
                CancerStage = claim.CancerStage,
                DrugId = claim.DrugId,
                PayerId = claim.PayerId,
                IsOncology = dto.IsOncology,
                TotalAmount = claim.TotalAmount
            };

            try
            {
                var response = await client.PostAsJsonAsync("api/decision/evaluate", evaluationRequest);
                if (response.IsSuccessStatusCode)
                {
                    var result = await response.Content.ReadFromJsonAsync<EvaluationResponse>();
                    if (result != null)
                    {
                        claim.Status = result.Status;
                        claim.AdjudicationReason = result.Reason;
                        claim.CoverageAmount = result.CoverageAmount;
                        claim.CopayAmount = result.CopayAmount;
                        claim.AdjudicatedAt = DateTime.UtcNow;
                    }
                    else
                    {
                        claim.Status = "Rejected";
                        claim.AdjudicationReason = "Adjudication failed: Empty response from decision engine.";
                        claim.CopayAmount = claim.TotalAmount;
                    }
                }
                else
                {
                    claim.Status = "Rejected";
                    claim.AdjudicationReason = $"Adjudication engine returned error: {response.StatusCode}";
                    claim.CopayAmount = claim.TotalAmount;
                }
            }
            catch (Exception ex)
            {
                claim.Status = "Rejected";
                claim.AdjudicationReason = $"Rules engine connection failed: {ex.Message}";
                claim.CopayAmount = claim.TotalAmount;
            }

            // 3. Save Claim to Db
            _context.Claims.Add(claim);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = claim.Id }, claim);
        }
    }

    public class ClaimSubmissionDto
    {
        public Guid PatientId { get; set; }
        public string PatientName { get; set; } = string.Empty;
        public Guid DoctorId { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        public string Diagnosis { get; set; } = string.Empty;
        public string CancerStage { get; set; } = string.Empty;
        public Guid DrugId { get; set; }
        public string DrugName { get; set; } = string.Empty;
        public string DrugCode { get; set; } = string.Empty;
        public Guid PayerId { get; set; }
        public string PayerName { get; set; } = string.Empty;
        public decimal TotalAmount { get; set; }
        public bool IsOncology { get; set; }
    }

    public class EvaluationResponse
    {
        public string Status { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public decimal CoverageAmount { get; set; }
        public decimal CopayAmount { get; set; }
    }
}
