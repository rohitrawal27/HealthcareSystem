using System;
using System.Linq;
using System.Threading.Tasks;
using Healthcare.Payer.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Payer.Presentation.Controllers
{
    [Route("api/payers")]
    [ApiController]
    public class PayersController : ControllerBase
    {
        private readonly PayerDbContext _context;

        public PayersController(PayerDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var payers = await _context.Payers.OrderBy(p => p.Name).ToListAsync();
            return Ok(payers);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var payer = await _context.Payers.FirstOrDefaultAsync(p => p.Id == id);
            if (payer == null) return NotFound(new { Message = "Payer not found" });
            return Ok(payer);
        }
    }
}
