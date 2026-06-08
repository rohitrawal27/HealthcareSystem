using System;
using System.Text;
using Healthcare.Common.Middleware;
using Healthcare.Member.Domain.Interfaces;
using Healthcare.Member.Infrastructure.Data;
using Healthcare.Member.Infrastructure.Repositories;
using Healthcare.Member.Application.Features.Members.Queries;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Add DbContext
builder.Services.AddDbContext<MemberDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Add Repositories
builder.Services.AddScoped<IMemberRepository, MemberRepository>();

// Add MediatR
builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(GetMemberByIdQuery).Assembly));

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
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo { Title = "Healthcare Member Service API", Version = "v1" });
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

// Seed Specialties
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<MemberDbContext>();
        context.Database.EnsureCreated();
        if (!await context.Specialties.AnyAsync())
        {
            context.Specialties.AddRange(
                new Healthcare.Member.Domain.Entities.Specialty { Id = Guid.Parse("11111111-1111-1111-1111-111111111111"), Name = "Cardiology", Description = "Cardiovascular medicine and heart health" },
                new Healthcare.Member.Domain.Entities.Specialty { Id = Guid.Parse("22222222-2222-2222-2222-222222222222"), Name = "Pediatrics", Description = "Childhood medical care" },
                new Healthcare.Member.Domain.Entities.Specialty { Id = Guid.Parse("33333333-3333-3333-3333-333333333333"), Name = "Dermatology", Description = "Skin, hair and nail treatments" },
                new Healthcare.Member.Domain.Entities.Specialty { Id = Guid.Parse("44444444-4444-4444-4444-444444444444"), Name = "Neurology", Description = "Nervous system disorders and brain health" },
                new Healthcare.Member.Domain.Entities.Specialty { Id = Guid.Parse("55555555-5555-5555-5555-555555555555"), Name = "General Medicine", Description = "Primary care and family medicine" }
            );
            await context.SaveChangesAsync();
        }
    }
    catch (Exception ex)
    {
        // Suppress or log
    }
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Healthcare.MemberService v1"));
}

app.UseCors("AllowAll");
app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
