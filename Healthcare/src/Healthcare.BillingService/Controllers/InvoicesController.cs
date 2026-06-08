using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.BillingService.Data;
using Healthcare.BillingService.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.BillingService.Controllers
{
    [Route("api/billing/invoices")]
    [ApiController]
    public class InvoicesController : ControllerBase
    {
        private readonly BillingDbContext _context;
        private readonly MassTransit.IPublishEndpoint _publishEndpoint;

        public InvoicesController(BillingDbContext context, MassTransit.IPublishEndpoint publishEndpoint)
        {
            _context = context;
            _publishEndpoint = publishEndpoint;
        }

        [Authorize(Roles = "Doctor,Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateInvoice([FromBody] Invoice invoiceModel)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Ensure the doctor only creates invoices where they are the provider, unless Admin
            if (invoiceModel.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            if (invoiceModel.Amount <= 0)
            {
                return BadRequest("Invoice amount must be greater than zero.");
            }

            invoiceModel.Id = Guid.NewGuid();
            invoiceModel.Status = "Unpaid";
            invoiceModel.CreatedAt = DateTime.UtcNow;
            invoiceModel.PaidAt = null;

            _context.Invoices.Add(invoiceModel);
            await _context.SaveChangesAsync();

            return Ok(invoiceModel);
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

            // Patients can only retrieve their own invoices, unless Admin or Doctor
            if (patientId != userId && !User.IsInRole("Admin") && !User.IsInRole("Doctor"))
            {
                return Forbid();
            }

            var invoices = await _context.Invoices
                .Where(i => i.PatientId == patientId)
                .OrderByDescending(i => i.CreatedAt)
                .ToListAsync();

            return Ok(invoices);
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

            var invoices = await _context.Invoices
                .Where(i => i.DoctorId == doctorId)
                .OrderByDescending(i => i.CreatedAt)
                .ToListAsync();

            return Ok(invoices);
        }

        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var invoice = await _context.Invoices.FirstOrDefaultAsync(i => i.Id == id);
            if (invoice == null)
            {
                return NotFound("Invoice not found.");
            }

            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Only patient, doctor, or Admin can see it
            if (invoice.PatientId != userId && invoice.DoctorId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            return Ok(invoice);
        }

        [Authorize(Roles = "Patient,Admin")]
        [HttpPost("{id}/pay")]
        public async Task<IActionResult> PayInvoice(Guid id, [FromBody] PaymentModel payment)
        {
            var invoice = await _context.Invoices.FirstOrDefaultAsync(i => i.Id == id);
            if (invoice == null)
            {
                return NotFound("Invoice not found.");
            }

            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            if (invoice.PatientId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            if (invoice.Status == "Paid")
            {
                return BadRequest("Invoice is already paid.");
            }

            if (invoice.Status == "Cancelled")
            {
                return BadRequest("Cancelled invoices cannot be paid.");
            }

            // Simulate Credit Card processing failures based on CVV 999 or card starting with 4000
            if (payment.Cvv == "999")
            {
                return BadRequest(new { Message = "Payment Declined: Insufficient funds. (Triggered by CVV 999 test rule)" });
            }

            if (payment.CardNumber != null && payment.CardNumber.StartsWith("4000"))
            {
                return BadRequest(new { Message = "Payment Declined: Card verification failed. (Triggered by card 4000 test rule)" });
            }

            // Success flow
            invoice.Status = "Paid";
            invoice.PaidAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            // Publish InvoicePaidEvent
            await _publishEndpoint.Publish(new Common.Events.InvoicePaidEvent(
                invoice.Id,
                invoice.AppointmentId,
                invoice.PatientId,
                invoice.Amount,
                "patient@healthcare.com",
                invoice.PaidAt.Value
            ));

            return Ok(new { Message = "Payment processed successfully.", Invoice = invoice });
        }
    }
}
