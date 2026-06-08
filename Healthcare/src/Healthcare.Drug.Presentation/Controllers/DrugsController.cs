using System;
using System.Linq;
using System.Threading.Tasks;
using Healthcare.Drug.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Drug.Presentation.Controllers
{
    [Route("api/drugs")]
    [ApiController]
    public class DrugsController : ControllerBase
    {
        private readonly DrugDbContext _context;

        public DrugsController(DrugDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] bool? isOncology)
        {
            var query = _context.Drugs.AsQueryable();
            if (isOncology.HasValue)
            {
                query = query.Where(d => d.IsOncology == isOncology.Value);
            }
            var drugs = await query.OrderBy(d => d.Name).ToListAsync();
            return Ok(drugs);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var drug = await _context.Drugs.FirstOrDefaultAsync(d => d.Id == id);
            if (drug == null) return NotFound(new { Message = "Drug not found" });
            return Ok(drug);
        }

        [HttpGet("search")]
        public async Task<IActionResult> Search([FromQuery] string query)
        {
            if (string.IsNullOrEmpty(query)) return Ok(Array.Empty<Healthcare.Drug.Domain.Entities.Drug>());
            
            var drugs = await _context.Drugs
                .Where(d => d.Name.Contains(query) || d.GenericName.Contains(query) || d.Code.Contains(query))
                .OrderBy(d => d.Name)
                .Take(20)
                .ToListAsync();
                
            return Ok(drugs);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Upsert([FromBody] Healthcare.Drug.Domain.Entities.Drug drugModel)
        {
            if (drugModel == null) return BadRequest("Invalid drug model");

            var existingDrug = await _context.Drugs.FirstOrDefaultAsync(d => d.Id == drugModel.Id || d.Code == drugModel.Code);
            if (existingDrug == null)
            {
                drugModel.Id = drugModel.Id == Guid.Empty ? Guid.NewGuid() : drugModel.Id;
                _context.Drugs.Add(drugModel);
                await _context.SaveChangesAsync();
                return CreatedAtAction(nameof(GetById), new { id = drugModel.Id }, drugModel);
            }
            else
            {
                existingDrug.Name = drugModel.Name;
                existingDrug.GenericName = drugModel.GenericName;
                existingDrug.Manufacturer = drugModel.Manufacturer;
                existingDrug.Description = drugModel.Description;
                existingDrug.IsOncology = drugModel.IsOncology;
                existingDrug.UnitPrice = drugModel.UnitPrice;
                
                await _context.SaveChangesAsync();
                return Ok(existingDrug);
            }
        }
    }
}
