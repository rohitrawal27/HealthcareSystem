using System;
using System.Text;
using System.Linq;
using Healthcare.Payer.Infrastructure.Data;
using Healthcare.Payer.Domain.Entities;
using Healthcare.Common.Middleware;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Add DbContext
builder.Services.AddDbContext<PayerDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Authentication
var jwtSecret = builder.Configuration["JWT:Secret"] ?? "AntigravitySuperSecretKey1234567890!@#$";
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.SaveToken = true;
    options.RequireHttpsMetadata = false;
    options.TokenValidationParameters = new TokenValidationParameters()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidAudience = builder.Configuration["JWT:ValidAudience"],
        ValidIssuer = builder.Configuration["JWT:ValidIssuer"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo { Title = "Healthcare Payer Service API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                {
                    Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Run DB Seed
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<PayerDbContext>();
        context.Database.Migrate();

        if (!context.Payers.Any())
        {
            var bcbs = new Payer
            {
                Id = Guid.Parse("22222222-1111-1111-1111-111111111111"),
                Code = "BCBS",
                Name = "Blue Cross Blue Shield",
                ContactNumber = "1-800-555-0199",
                Email = "claims@bcbs.com"
            };

            var aetna = new Payer
            {
                Id = Guid.Parse("22222222-1111-1111-1111-222222222222"),
                Code = "AETNA",
                Name = "Aetna Insurance",
                ContactNumber = "1-800-555-0188",
                Email = "claims@aetna.com"
            };

            var uhc = new Payer
            {
                Id = Guid.Parse("22222222-1111-1111-1111-333333333333"),
                Code = "UHC",
                Name = "UnitedHealthcare",
                ContactNumber = "1-800-555-0177",
                Email = "claims@uhc.com"
            };

            context.Payers.AddRange(bcbs, aetna, uhc);
            context.SaveChanges();

            // Seed Contracts
            context.Contracts.AddRange(
                new Contract
                {
                    Id = Guid.Parse("33333333-2222-2222-2222-111111111111"),
                    PayerId = bcbs.Id,
                    ContractNumber = "BCBS-2026-X1",
                    CoveragePercentage = 0.80m,
                    CopayAmount = 20.00m,
                    AnnualCoverageLimit = 500000.00m,
                    StartDate = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc),
                    EndDate = new DateTime(2027, 12, 31, 0, 0, 0, DateTimeKind.Utc),
                    IsActive = true
                },
                new Contract
                {
                    Id = Guid.Parse("33333333-2222-2222-2222-222222222222"),
                    PayerId = aetna.Id,
                    ContractNumber = "AETNA-2026-Y2",
                    CoveragePercentage = 0.90m,
                    CopayAmount = 15.00m,
                    AnnualCoverageLimit = 1000000.00m,
                    StartDate = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc),
                    EndDate = new DateTime(2027, 12, 31, 0, 0, 0, DateTimeKind.Utc),
                    IsActive = true
                },
                new Contract
                {
                    Id = Guid.Parse("33333333-2222-2222-2222-333333333333"),
                    PayerId = uhc.Id,
                    ContractNumber = "UHC-2025-Z9",
                    CoveragePercentage = 0.70m,
                    CopayAmount = 30.00m,
                    AnnualCoverageLimit = 300000.00m,
                    StartDate = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc),
                    EndDate = new DateTime(2025, 12, 31, 0, 0, 0, DateTimeKind.Utc), // Already expired!
                    IsActive = false // Explicitly inactive to test rejection
                }
            );
            context.SaveChanges();
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred seeding the Payer database.");
    }
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Healthcare.PayerService v1"));
}

app.UseCors("AllowAll");
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
