using System;
using System.Linq;
using System.Threading.Tasks;
using Healthcare.Payer.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Payer.Presentation.Controllers
{
    [Route("api/payers/contracts")]
    [ApiController]
    public class ContractsController : ControllerBase
    {
        private readonly PayerDbContext _context;

        public ContractsController(PayerDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var contracts = await _context.Contracts
                .Include(c => c.Payer)
                .OrderBy(c => c.ContractNumber)
                .ToListAsync();
            return Ok(contracts);
        }

        [HttpGet("payer/{payerId}")]
        public async Task<IActionResult> GetByPayerId(Guid payerId)
        {
            var contracts = await _context.Contracts
                .Where(c => c.PayerId == payerId)
                .ToListAsync();
            return Ok(contracts);
        }

        [HttpGet("validate/{payerId}")]
        public async Task<IActionResult> ValidateContract(Guid payerId)
        {
            var now = DateTime.UtcNow;
            var activeContract = await _context.Contracts
                .FirstOrDefaultAsync(c => c.PayerId == payerId && c.IsActive && c.StartDate <= now && c.EndDate >= now);

            if (activeContract != null)
            {
                return Ok(new { IsValid = true, Contract = activeContract, Message = $"Active contract found: {activeContract.ContractNumber}" });
            }

            return Ok(new { IsValid = false, Message = "No active insurance contract found for the specified payer." });
        }
    }
}
