using Healthcare.Drug.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Healthcare.Drug.Infrastructure.Data
{
    public class DrugDbContext : DbContext
    {
        public DrugDbContext(DbContextOptions<DrugDbContext> options) : base(options)
        {
        }

        public DbSet<Healthcare.Drug.Domain.Entities.Drug> Drugs => Set<Healthcare.Drug.Domain.Entities.Drug>();
        public DbSet<NccnGuideline> NccnGuidelines => Set<NccnGuideline>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.HasDefaultSchema("drg");

            modelBuilder.Entity<Healthcare.Drug.Domain.Entities.Drug>(entity =>
            {
                entity.ToTable("Drugs");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Code).IsRequired().HasMaxLength(50);
                entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
                entity.Property(e => e.GenericName).HasMaxLength(200);
                entity.Property(e => e.Manufacturer).HasMaxLength(200);
                entity.Property(e => e.UnitPrice).HasColumnType("decimal(18,2)");
            });

            modelBuilder.Entity<NccnGuideline>(entity =>
            {
                entity.ToTable("NccnGuidelines");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Diagnosis).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Stage).IsRequired().HasMaxLength(50);
                entity.Property(e => e.RecommendedRegimen).IsRequired().HasMaxLength(500);

                entity.HasOne(e => e.Drug)
                      .WithMany()
                      .HasForeignKey(e => e.DrugId)
                      .OnDelete(DeleteBehavior.Cascade);
            });
        }
    }
}
