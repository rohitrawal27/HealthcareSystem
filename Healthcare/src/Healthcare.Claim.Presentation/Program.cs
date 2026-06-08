using System;
using System.Text;
using System.Linq;
using Healthcare.Claim.Infrastructure.Data;
using Healthcare.Claim.Domain.Entities;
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
builder.Services.AddDbContext<ClaimDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Add HttpClient for calling Decision service
builder.Services.AddHttpClient("DecisionService", client =>
{
    client.BaseAddress = new Uri(builder.Configuration["Services:DecisionServiceUrl"] ?? "http://localhost:5121");
});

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
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo { Title = "Healthcare Claim Service API", Version = "v1" });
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
        var context = services.GetRequiredService<ClaimDbContext>();
        context.Database.Migrate();

        if (!context.Claims.Any())
        {
            var now = DateTime.UtcNow;
            
            // Seed a few mock claims representing different adjudication states
            context.Claims.AddRange(
                new Claim
                {
                    Id = Guid.NewGuid(),
                    PatientId = Guid.Parse("88888888-8888-8888-8888-888888888881"),
                    PatientName = "Jane Doe",
                    DoctorId = Guid.Parse("99999999-9999-9999-9999-999999999999"),
                    DoctorName = "Dennis Admin",
                    Diagnosis = "Breast Cancer",
                    CancerStage = "Stage III",
                    DrugId = Guid.Parse("11111111-2222-3333-4444-555555555551"), // Pembrolizumab
                    DrugName = "Pembrolizumab",
                    DrugCode = "J9271",
                    PayerId = Guid.Parse("22222222-1111-1111-1111-111111111111"), // BCBS (Active)
                    PayerName = "Blue Cross Blue Shield",
                    TotalAmount = 5000.00m,
                    CoverageAmount = 4000.00m, // 80% coverage
                    CopayAmount = 1020.00m, // 20% + $20 flat copay
                    Status = "Approved",
                    SubmittedAt = now.AddDays(-2),
                    AdjudicatedAt = now.AddDays(-2),
                    AdjudicationReason = "Approved: Confirmed compliance with active insurance contract and NCCN oncology guidelines."
                },
                new Claim
                {
                    Id = Guid.NewGuid(),
                    PatientId = Guid.Parse("88888888-8888-8888-8888-888888888882"),
                    PatientName = "John Smith",
                    DoctorId = Guid.Parse("99999999-9999-9999-9999-999999999999"),
                    DoctorName = "Dennis Admin",
                    Diagnosis = "Breast Cancer",
                    CancerStage = "Stage I", // Does not match Stage III guideline for Pembrolizumab
                    DrugId = Guid.Parse("11111111-2222-3333-4444-555555555551"), // Pembrolizumab
                    DrugName = "Pembrolizumab",
                    DrugCode = "J9271",
                    PayerId = Guid.Parse("22222222-1111-1111-1111-222222222222"), // Aetna (Active)
                    PayerName = "Aetna Insurance",
                    TotalAmount = 5000.00m,
                    CoverageAmount = 0m,
                    CopayAmount = 5000.00m,
                    Status = "Denied",
                    SubmittedAt = now.AddDays(-1),
                    AdjudicatedAt = now.AddDays(-1),
                    AdjudicationReason = "Does not conform to NCCN guidelines. Recommended drugs for this diagnosis and stage: Paclitaxel, Trastuzumab"
                },
                new Claim
                {
                    Id = Guid.NewGuid(),
                    PatientId = Guid.Parse("88888888-8888-8888-8888-888888888883"),
                    PatientName = "Alice Johnson",
                    DoctorId = Guid.Parse("99999999-9999-9999-9999-999999999999"),
                    DoctorName = "Dennis Admin",
                    Diagnosis = "General Wellness Check",
                    CancerStage = "N/A",
                    DrugId = Guid.Parse("11111111-2222-3333-4444-555555555555"), // Amoxicillin
                    DrugName = "Amoxicillin",
                    DrugCode = "NDC0001",
                    PayerId = Guid.Parse("22222222-1111-1111-1111-333333333333"), // UHC (Inactive)
                    PayerName = "UnitedHealthcare",
                    TotalAmount = 15.00m,
                    CoverageAmount = 0m,
                    CopayAmount = 15.00m,
                    Status = "Rejected",
                    SubmittedAt = now.AddHours(-12),
                    AdjudicatedAt = now.AddHours(-12),
                    AdjudicationReason = "No active insurance contract found for the specified payer."
                }
            );
            context.SaveChanges();
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred seeding the Claim database.");
    }
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Healthcare.ClaimService v1"));
}

app.UseCors("AllowAll");
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
