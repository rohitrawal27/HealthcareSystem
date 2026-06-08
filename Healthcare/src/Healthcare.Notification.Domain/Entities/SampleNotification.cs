using System;

namespace Healthcare.Notification.Domain.Entities
{
    public class SampleNotification
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
