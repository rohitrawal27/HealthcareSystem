using System;
using System.Threading.Tasks;
using Healthcare.Notification.Domain.Entities;

namespace Healthcare.Notification.Domain.Interfaces
{
    public interface ISampleNotificationRepository
    {
        Task<SampleNotification> GetByIdAsync(Guid id);
        Task SaveAsync(SampleNotification entity);
    }
}
