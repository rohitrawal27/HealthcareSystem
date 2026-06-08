using System;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

namespace Healthcare.Decision.Presentation.Controllers
{
    [Route("api/decision")]
    [ApiController]
    public class DecisionController : ControllerBase
    {
        private readonly HttpClient _httpClient;
        private readonly string _drugServiceUrl;
        private readonly string _payerServiceUrl;

        public DecisionController(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _drugServiceUrl = configuration["Services:DrugServiceUrl"] ?? "http://localhost:5091";
            _payerServiceUrl = configuration["Services:PayerServiceUrl"] ?? "http://localhost:5101";
        }

        [HttpPost("evaluate")]
        public async Task<IActionResult> EvaluateClaim([FromBody] EvaluationRequest request)
        {
            if (request == null) return BadRequest("Invalid request body");

            // 1. Validate Insurance Contract
            var contractUrl = $"{_payerServiceUrl}/api/payers/contracts/validate/{request.PayerId}";
            ContractValidationResult? contractResult = null;
            try
            {
                contractResult = await _httpClient.GetFromJsonAsync<ContractValidationResult>(contractUrl);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = "Error connecting to Payer Service", Error = ex.Message });
            }

            if (contractResult == null || !contractResult.IsValid)
            {
                return Ok(new EvaluationResponse
                {
                    Status = "Rejected",
                    Reason = contractResult?.Message ?? "No active insurance contract found for this payer.",
                    CoverageAmount = 0,
                    CopayAmount = request.TotalAmount
                });
            }

            // 2. If it is an Oncology Drug, validate NCCN Guidelines
            if (request.IsOncology)
            {
                var nccnUrl = $"{_drugServiceUrl}/api/drugs/nccn/validate?diagnosis={Uri.EscapeDataString(request.Diagnosis)}&stage={Uri.EscapeDataString(request.CancerStage)}&drugId={request.DrugId}";
                NccnValidationResult? nccnResult = null;
                try
                {
                    nccnResult = await _httpClient.GetFromJsonAsync<NccnValidationResult>(nccnUrl);
                }
                catch (Exception ex)
                {
                    return StatusCode(500, new { Message = "Error connecting to Drug/NCCN Service", Error = ex.Message });
                }

                if (nccnResult == null || !nccnResult.IsApproved)
                {
                    return Ok(new EvaluationResponse
                    {
                        Status = "Denied",
                        Reason = nccnResult?.Reason ?? "Claim does not conform to NCCN guidelines.",
                        CoverageAmount = 0,
                        CopayAmount = request.TotalAmount
                    });
                }
            }

            // 3. Approved! Calculate Coverage and Copay
            var contract = contractResult.Contract;
            decimal coveragePercentage = contract?.CoveragePercentage ?? 0.80m;
            decimal flatCopay = contract?.CopayAmount ?? 20.00m;

            decimal coverageAmount = request.TotalAmount * coveragePercentage;
            decimal copayAmount = flatCopay + (request.TotalAmount * (1 - coveragePercentage));

            // Ensure copay doesn't exceed total amount
            if (copayAmount > request.TotalAmount)
            {
                copayAmount = request.TotalAmount;
                coverageAmount = 0;
            }

            return Ok(new EvaluationResponse
            {
                Status = "Approved",
                Reason = request.IsOncology 
                    ? "Approved: Confirmed compliance with active insurance contract and NCCN oncology guidelines." 
                    : "Approved: Confirmed compliance with active insurance contract.",
                CoverageAmount = Math.Round(coverageAmount, 2),
                CopayAmount = Math.Round(copayAmount, 2)
            });
        }
    }

    public class EvaluationRequest
    {
        public string Diagnosis { get; set; } = string.Empty;
        public string CancerStage { get; set; } = string.Empty;
        public Guid DrugId { get; set; }
        public Guid PayerId { get; set; }
        public bool IsOncology { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class EvaluationResponse
    {
        public string Status { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public decimal CoverageAmount { get; set; }
        public decimal CopayAmount { get; set; }
    }

    public class ContractValidationResult
    {
        public bool IsValid { get; set; }
        public string Message { get; set; } = string.Empty;
        public ContractDetail? Contract { get; set; }
    }

    public class ContractDetail
    {
        public Guid Id { get; set; }
        public string ContractNumber { get; set; } = string.Empty;
        public decimal CoveragePercentage { get; set; }
        public decimal CopayAmount { get; set; }
    }

    public class NccnValidationResult
    {
        public bool IsApproved { get; set; }
        public string Reason { get; set; } = string.Empty;
    }
}
