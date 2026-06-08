using Healthcare.PrescriptionService.Models;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.PrescriptionService.Data
{
    public class PrescriptionDbContext : DbContext
    {
        public PrescriptionDbContext(DbContextOptions<PrescriptionDbContext> options) : base(options)
        {
        }

        public DbSet<Prescription> Prescriptions => Set<Prescription>();
        public DbSet<PrescriptionMedication> PrescriptionMedications => Set<PrescriptionMedication>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.HasDefaultSchema("rx");

            modelBuilder.Entity<Prescription>(entity =>
            {
                entity.ToTable("Prescriptions");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.PatientName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.DoctorName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Notes).HasMaxLength(1000);

                entity.HasMany(e => e.Medications)
                      .WithOne(m => m.Prescription)
                      .HasForeignKey(m => m.PrescriptionId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<PrescriptionMedication>(entity =>
            {
                entity.ToTable("PrescriptionMedications");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.DrugName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Dosage).IsRequired().HasMaxLength(100);
                entity.Property(e => e.Frequency).IsRequired().HasMaxLength(100);
                entity.Property(e => e.Duration).IsRequired().HasMaxLength(100);
                entity.Property(e => e.Instructions).HasMaxLength(500);
            });
        }
    }
}
