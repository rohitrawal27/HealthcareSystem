using System;
using System.Threading.Tasks;
using Healthcare.BillingService.Data;
using Healthcare.BillingService.Models;
using Healthcare.Common.Events;
using MassTransit;

namespace Healthcare.BillingService.Consumers
{
    public class AppointmentBookedConsumer : IConsumer<AppointmentBookedEvent>
    {
        private readonly BillingDbContext _context;

        public AppointmentBookedConsumer(BillingDbContext context)
        {
            _context = context;
        }

        public async Task Consume(ConsumeContext<AppointmentBookedEvent> context)
        {
            var evt = context.Message;

            var invoice = new Invoice
            {
                Id = Guid.NewGuid(),
                AppointmentId = evt.AppointmentId,
                PatientId = evt.PatientId,
                PatientName = "Patient", // Default fallback if not in event, but we can search patient metadata or use event
                DoctorId = evt.DoctorId,
                DoctorName = evt.DoctorName,
                Amount = evt.Fees,
                Status = "Unpaid",
                Notes = $"Auto-generated invoice for appointment on {evt.AppointmentDate.ToShortDateString()}",
                CreatedAt = DateTime.UtcNow,
                PaidAt = null
            };

            // Check if patient details can be fetched or if we can parse from name
            _context.Invoices.Add(invoice);
            await _context.SaveChangesAsync();
        }
    }
}
