using System;

namespace Healthcare.Drug.Domain.Entities
{
    public class Drug
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty; // e.g., J9305, NDC code
        public string Name { get; set; } = string.Empty;
        public string GenericName { get; set; } = string.Empty;
        public string Manufacturer { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public bool IsOncology { get; set; }
        public decimal UnitPrice { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
