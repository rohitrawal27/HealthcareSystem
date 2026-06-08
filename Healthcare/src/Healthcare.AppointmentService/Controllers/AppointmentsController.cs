using System;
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
    [Route("api/appointments")]
    [ApiController]
    public class AppointmentsController : ControllerBase
    {
        private readonly AppointmentDbContext _context;
        private readonly MassTransit.IPublishEndpoint _publishEndpoint;

        public AppointmentsController(AppointmentDbContext context, MassTransit.IPublishEndpoint publishEndpoint)
        {
            _context = context;
            _publishEndpoint = publishEndpoint;
        }

        [Authorize(Roles = "Patient,Admin")]
        [HttpPost]
        public async Task<IActionResult> BookAppointment([FromBody] Appointment appointmentModel)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Ensure patient only books for themselves, unless Admin
            if (appointmentModel.PatientId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            // Find slot
            var slot = await _context.AppointmentSlots.FirstOrDefaultAsync(s => s.Id == appointmentModel.SlotId);
            if (slot == null)
            {
                return BadRequest("Selected slot does not exist.");
            }

            if (slot.IsBooked)
            {
                return BadRequest("Selected slot is already booked.");
            }

            // Book slot
            slot.IsBooked = true;

            var newAppointment = new Appointment
            {
                Id = Guid.NewGuid(),
                SlotId = appointmentModel.SlotId,
                PatientId = appointmentModel.PatientId,
                PatientName = appointmentModel.PatientName,
                DoctorId = slot.DoctorId,
                DoctorName = slot.DoctorName,
                AppointmentDate = slot.StartTime,
                Status = "Confirmed", // Automatically confirm on booking
                Notes = appointmentModel.Notes,
                CreatedAt = DateTime.UtcNow
            };

            _context.Appointments.Add(newAppointment);
            await _context.SaveChangesAsync();

            // Publish booking event
            await _publishEndpoint.Publish(new Common.Events.AppointmentBookedEvent(
                newAppointment.Id,
                newAppointment.PatientId,
                newAppointment.DoctorId,
                newAppointment.AppointmentDate,
                "patient@healthcare.com",
                newAppointment.DoctorName,
                150.00m // Consultation fee default mock
            ));

            return Ok(newAppointment);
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

            var appointments = await _context.Appointments
                .Where(a => a.PatientId == patientId)
                .OrderByDescending(a => a.AppointmentDate)
                .ToListAsync();

            return Ok(appointments);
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

            var appointments = await _context.Appointments
                .Where(a => a.DoctorId == doctorId)
                .OrderByDescending(a => a.AppointmentDate)
                .ToListAsync();

            return Ok(appointments);
        }

        [Authorize]
        [HttpPost("{id}/cancel")]
        public async Task<IActionResult> CancelAppointment(Guid id)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            var appointment = await _context.Appointments.FirstOrDefaultAsync(a => a.Id == id);
            if (appointment == null)
            {
                return NotFound("Appointment not found.");
            }

            // Only the patient, the doctor, or an admin can cancel the appointment
            if (appointment.PatientId != userId && appointment.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            if (appointment.Status == "Cancelled")
            {
                return BadRequest("Appointment is already cancelled.");
            }

            appointment.Status = "Cancelled";

            // Free the slot
            var slot = await _context.AppointmentSlots.FirstOrDefaultAsync(s => s.Id == appointment.SlotId);
            if (slot != null)
            {
                slot.IsBooked = false;
            }

            await _context.SaveChangesAsync();

            // Publish cancellation event
            await _publishEndpoint.Publish(new Common.Events.AppointmentCancelledEvent(
                appointment.Id,
                appointment.PatientId,
                "patient@healthcare.com",
                appointment.AppointmentDate,
                "Patient or Doctor requested cancellation."
            ));

            return Ok(new { Message = "Appointment cancelled successfully.", Appointment = appointment });
        }
    }
}
