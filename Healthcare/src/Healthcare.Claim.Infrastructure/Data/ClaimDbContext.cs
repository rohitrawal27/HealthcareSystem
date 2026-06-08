using Healthcare.Claim.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Claim.Infrastructure.Data
{
    public class ClaimDbContext : DbContext
    {
        public ClaimDbContext(DbContextOptions<ClaimDbContext> options) : base(options)
        {
        }

        public DbSet<Healthcare.Claim.Domain.Entities.Claim> Claims => Set<Healthcare.Claim.Domain.Entities.Claim>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.HasDefaultSchema("clm");

            modelBuilder.Entity<Healthcare.Claim.Domain.Entities.Claim>(entity =>
            {
                entity.ToTable("Claims");
                entity.HasKey(e => e.Id);
                
                entity.Property(e => e.PatientName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.DoctorName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Diagnosis).IsRequired().HasMaxLength(200);
                entity.Property(e => e.CancerStage).HasMaxLength(50);
                
                entity.Property(e => e.DrugName).IsRequired().HasMaxLength(200);
                entity.Property(e => e.DrugCode).IsRequired().HasMaxLength(50);
                entity.Property(e => e.PayerName).IsRequired().HasMaxLength(200);
                
                entity.Property(e => e.TotalAmount).HasColumnType("decimal(18,2)");
                entity.Property(e => e.CoverageAmount).HasColumnType("decimal(18,2)");
                entity.Property(e => e.CopayAmount).HasColumnType("decimal(18,2)");
                
                entity.Property(e => e.Status).IsRequired().HasMaxLength(50);
                entity.Property(e => e.AdjudicationReason).HasMaxLength(1000);
            });
        }
    }
}
