using Healthcare.Payer.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Payer.Infrastructure.Data
{
    public class PayerDbContext : DbContext
    {
        public PayerDbContext(DbContextOptions<PayerDbContext> options) : base(options)
        {
        }

        public DbSet<Domain.Entities.Payer> Payers => Set<Domain.Entities.Payer>();
        public DbSet<Contract> Contracts => Set<Contract>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.HasDefaultSchema("pyr");

            modelBuilder.Entity<Domain.Entities.Payer>(entity =>
            {
                entity.ToTable("Payers");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Code).IsRequired().HasMaxLength(50);
                entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
                entity.Property(e => e.ContactNumber).HasMaxLength(50);
                entity.Property(e => e.Email).HasMaxLength(100);
            });

            modelBuilder.Entity<Contract>(entity =>
            {
                entity.ToTable("Contracts");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.ContractNumber).IsRequired().HasMaxLength(100);
                entity.Property(e => e.CoveragePercentage).HasColumnType("decimal(18,2)");
                entity.Property(e => e.CopayAmount).HasColumnType("decimal(18,2)");
                entity.Property(e => e.AnnualCoverageLimit).HasColumnType("decimal(18,2)");
                entity.Property(e => e.IsActive).IsRequired();

                entity.HasOne(e => e.Payer)
                      .WithMany()
                      .HasForeignKey(e => e.PayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });
        }
    }
}
