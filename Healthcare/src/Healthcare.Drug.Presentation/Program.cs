using System;
using System.Text;
using System.Linq;
using Healthcare.Drug.Infrastructure.Data;
using Healthcare.Drug.Domain.Entities;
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
builder.Services.AddDbContext<DrugDbContext>(options =>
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
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo { Title = "Healthcare Drug Service API", Version = "v1" });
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
        var context = services.GetRequiredService<DrugDbContext>();
        
        // Wait, make sure database exists, but don't run Migrate if migrations aren't created yet
        // In EF Core, context.Database.EnsureCreated() will create the database and tables if they don't exist
        // But since we will create migrations, we can call Migrate() to execute them.
        context.Database.Migrate();

        if (!context.Drugs.Any())
        {
            var pembro = new Drug { Id = Guid.Parse("11111111-2222-3333-4444-555555555551"), Code = "J9271", Name = "Pembrolizumab", GenericName = "Keytruda", Manufacturer = "Merck", Description = "PD-1 inhibitor immunotherapy", IsOncology = true, UnitPrice = 5000.00m };
            var pacli = new Drug { Id = Guid.Parse("11111111-2222-3333-4444-555555555552"), Code = "J9267", Name = "Paclitaxel", GenericName = "Taxol", Manufacturer = "Bristol-Myers", Description = "Microtubule inhibitor chemotherapy", IsOncology = true, UnitPrice = 120.00m };
            var trastu = new Drug { Id = Guid.Parse("11111111-2222-3333-4444-555555555553"), Code = "J9355", Name = "Trastuzumab", GenericName = "Herceptin", Manufacturer = "Genentech", Description = "HER2 receptor antagonist monoclonal antibody", IsOncology = true, UnitPrice = 3500.00m };
            var doxo = new Drug { Id = Guid.Parse("11111111-2222-3333-4444-555555555554"), Code = "J9000", Name = "Doxorubicin", GenericName = "Adriamycin", Manufacturer = "Pfizer", Description = "Anthracycline topoisomerase II inhibitor chemotherapy", IsOncology = true, UnitPrice = 80.00m };
            var amox = new Drug { Id = Guid.Parse("11111111-2222-3333-4444-555555555555"), Code = "NDC0001", Name = "Amoxicillin", GenericName = "Amoxil", Manufacturer = "Sandoz", Description = "Penicillin antibiotic", IsOncology = false, UnitPrice = 15.00m };
            var ibu = new Drug { Id = Guid.Parse("11111111-2222-3333-4444-555555555556"), Code = "NDC0002", Name = "Ibuprofen", GenericName = "Advil", Manufacturer = "Pfizer", Description = "Nonsteroidal anti-inflammatory drug", IsOncology = false, UnitPrice = 5.00m };

            context.Drugs.AddRange(pembro, pacli, trastu, doxo, amox, ibu);
            context.SaveChanges();

            // Seed NCCN Guidelines
            context.NccnGuidelines.AddRange(
                new NccnGuideline { Id = Guid.NewGuid(), Diagnosis = "Breast Cancer", Stage = "Stage II", RecommendedRegimen = "Paclitaxel + Trastuzumab (HER2+ adjuvant)", Notes = "Requires HER2 expression status verification", DrugId = trastu.Id },
                new NccnGuideline { Id = Guid.NewGuid(), Diagnosis = "Breast Cancer", Stage = "Stage III", RecommendedRegimen = "Pembrolizumab + Paclitaxel + Carboplatin (Triple Negative)", Notes = "Indicated for neoadjuvant treatment of high-risk triple-negative breast cancer", DrugId = pembro.Id },
                new NccnGuideline { Id = Guid.NewGuid(), Diagnosis = "Lung Cancer", Stage = "Stage IV", RecommendedRegimen = "Pembrolizumab Monotherapy (PD-L1 >= 50%)", Notes = "First-line therapy for metastatic non-small cell lung cancer with PD-L1 TPS >= 50%", DrugId = pembro.Id },
                new NccnGuideline { Id = Guid.NewGuid(), Diagnosis = "Leukemia", Stage = "Stage I", RecommendedRegimen = "Doxorubicin + Cyclophosphamide", Notes = "Common regimen for early lymphoma or acute lymphocytic leukemia induction", DrugId = doxo.Id }
            );
            context.SaveChanges();
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred seeding the Drug database.");
    }
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Healthcare.DrugService v1"));
}

app.UseCors("AllowAll");
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
