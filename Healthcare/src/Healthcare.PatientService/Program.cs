using System;
using System.Text;
using Healthcare.Common.Middleware;
using Healthcare.PatientService.Data;
using Healthcare.PatientService.Models;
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
builder.Services.AddDbContext<PatientDbContext>(options =>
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
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo { Title = "Healthcare Patient Service API", Version = "v1" });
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

// Seed Specialties database
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<PatientDbContext>();
        context.Database.Migrate();
        
        if (!context.Specialties.Any(s => s.Name == "Cardiology"))
        {
            context.Specialties.AddRange(
                new Specialty { Id = Guid.Parse("d3b07384-d113-4a1e-bf43-cf8a5f33f07a"), Name = "Cardiology", Description = "Heart and vascular health." },
                new Specialty { Id = Guid.Parse("ef76c123-568b-4a5d-b062-817f8a9e4f50"), Name = "Pediatrics", Description = "Child health and wellness." },
                new Specialty { Id = Guid.Parse("a56b7890-bcde-4f01-2345-6789abcdef01"), Name = "General Medicine", Description = "Primary family care and general wellness." }
            );
            context.SaveChanges();
        }

        if (!context.Specialties.Any(s => s.Name == "Oncology"))
        {
            context.Specialties.Add(
                new Specialty { Id = Guid.Parse("ef76c123-568b-4a5d-b062-817f8a9e4f60"), Name = "Oncology", Description = "Cancer and chemotherapy guidelines." }
            );
            context.SaveChanges();
        }

        if (!context.Doctors.Any(d => d.Email == "admind@healthcare.com"))
        {
            context.Doctors.Add(new Doctor
            {
                Id = Guid.Parse("99999999-9999-9999-9999-999999999999"),
                FirstName = "Dennis",
                LastName = "Admin",
                Email = "admind@healthcare.com",
                Phone = "555-0101",
                SpecialtyId = Guid.Parse("ef76c123-568b-4a5d-b062-817f8a9e4f60"),
                LicenseNumber = "LIC-ONC-999",
                Biography = "Expert oncologist specialized in immunotherapy.",
                ConsultationFee = 250.00m,
                AvailabilityJson = "[]"
            });
            context.SaveChanges();
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred seeding the specialties and doctors.");
    }
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Healthcare.PatientService v1"));
}

app.UseCors("AllowAll");
app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program { }

