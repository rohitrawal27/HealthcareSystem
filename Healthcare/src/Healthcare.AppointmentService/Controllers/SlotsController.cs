using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.AppointmentService.Data;
using Healthcare.AppointmentService.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.AppointmentService.Controllers
{
    [Route("api/appointments/slots")]
    [ApiController]
    public class SlotsController : ControllerBase
    {
        private readonly AppointmentDbContext _context;

        public SlotsController(AppointmentDbContext context)
        {
            _context = context;
        }

        [HttpGet("available")]
        public async Task<IActionResult> GetAvailable([FromQuery] Guid? doctorId, [FromQuery] DateTime? start, [FromQuery] DateTime? end)
        {
            var query = _context.AppointmentSlots.Where(s => !s.IsBooked).AsQueryable();

            if (doctorId.HasValue && doctorId.Value != Guid.Empty)
            {
                query = query.Where(s => s.DoctorId == doctorId.Value);
            }

            if (start.HasValue)
            {
                query = query.Where(s => s.StartTime >= start.Value);
            }

            if (end.HasValue)
            {
                query = query.Where(s => s.EndTime <= end.Value);
            }

            var slots = await query.OrderBy(s => s.StartTime).ToListAsync();
            return Ok(slots);
        }

        [HttpGet("doctor/{doctorId}")]
        public async Task<IActionResult> GetByDoctor(Guid doctorId)
        {
            var slots = await _context.AppointmentSlots
                .Where(s => s.DoctorId == doctorId)
                .OrderBy(s => s.StartTime)
                .ToListAsync();

            return Ok(slots);
        }

        [Authorize(Roles = "Doctor,Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateSlots([FromBody] List<AppointmentSlot> newSlots)
        {
            if (newSlots == null || newSlots.Count == 0)
            {
                return BadRequest("No slots provided.");
            }

            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Ensure the doctor is only creating slots for themselves, unless Admin
            var doctorId = newSlots[0].DoctorId;
            if (doctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            // Validate that doctorId is consistent in the payload
            if (newSlots.Any(s => s.DoctorId != doctorId))
            {
                return BadRequest("DoctorId must be consistent across all slots in a single request.");
            }

            // Fetch existing slots for this doctor to perform overlap check
            var existingSlots = await _context.AppointmentSlots
                .Where(s => s.DoctorId == doctorId)
                .ToListAsync();

            var addedSlots = new List<AppointmentSlot>();

            foreach (var slot in newSlots)
            {
                if (slot.StartTime >= slot.EndTime)
                {
                    return BadRequest($"Slot start time must be before end time: {slot.StartTime} to {slot.EndTime}");
                }

                // Check for overlaps with new slots in the current payload
                if (addedSlots.Any(s => slot.StartTime < s.EndTime && slot.EndTime > s.StartTime))
                {
                    return BadRequest($"Overlapping slot detected in request: {slot.StartTime} to {slot.EndTime}");
                }

                // Check for overlaps with database slots
                if (existingSlots.Any(s => slot.StartTime < s.EndTime && slot.EndTime > s.StartTime))
                {
                    return BadRequest($"Overlapping slot detected in database: {slot.StartTime} to {slot.EndTime}");
                }

                slot.Id = slot.Id == Guid.Empty ? Guid.NewGuid() : slot.Id;
                slot.IsBooked = false;
                addedSlots.Add(slot);
            }

            _context.AppointmentSlots.AddRange(addedSlots);
            await _context.SaveChangesAsync();

            return Ok(addedSlots);
        }
    }
}
