using Healthcare.ReportService.Models;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.ReportService.Data
{
    public class ReportDbContext : DbContext
    {
        public ReportDbContext(DbContextOptions<ReportDbContext> options) : base(options)
        {
        }

        public DbSet<MedicalReport> MedicalReports => Set<MedicalReport>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.HasDefaultSchema("rpt");

            modelBuilder.Entity<MedicalReport>(entity =>
            {
                entity.ToTable("MedicalReports");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.PatientName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.DoctorName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Title).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Description).HasMaxLength(1000);
                entity.Property(e => e.FileUrl).HasMaxLength(500);
            });
        }
    }
}
