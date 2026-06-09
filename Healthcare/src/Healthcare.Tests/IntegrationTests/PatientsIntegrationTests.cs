using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Threading.Tasks;
using Healthcare.PatientService.Controllers;
using Healthcare.PatientService.Data;
using Healthcare.PatientService.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace Healthcare.Tests.IntegrationTests
{
    public class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string DefaultScheme = "TestScheme";

        public TestAuthHandler(IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger, UrlEncoder encoder)
            : base(options, logger, encoder)
        {
        }

        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var userId = Guid.NewGuid().ToString();
            var userRole = "Patient";

            if (Request.Headers.TryGetValue("X-Test-UserId", out var userIdValues))
            {
                userId = userIdValues.ToString();
            }

            if (Request.Headers.TryGetValue("X-Test-UserRole", out var userRoleValues))
            {
                userRole = userRoleValues.ToString();
            }

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, userId)
            };

            if (!string.IsNullOrEmpty(userRole))
            {
                claims.Add(new Claim(ClaimTypes.Role, userRole));
            }

            var identity = new ClaimsIdentity(claims, "Test");
            var principal = new ClaimsPrincipal(identity);
            var ticket = new AuthenticationTicket(principal, DefaultScheme);

            var result = AuthenticateResult.Success(ticket);
            return Task.FromResult(result);
        }
    }

    public class CustomWebApplicationFactory : WebApplicationFactory<Program>
    {
        private readonly string _dbName = Guid.NewGuid().ToString();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            // Force WebHost to use PatientService assembly for application context and controllers scanning
            builder.UseSetting(WebHostDefaults.ApplicationKey, typeof(PatientsController).Assembly.GetName().Name);

            // Enable Debug logging in console and force routing logs to be printed
            builder.ConfigureLogging(logging =>
            {
                logging.AddConsole();
                logging.SetMinimumLevel(LogLevel.Debug);
                logging.AddFilter("Microsoft.AspNetCore", LogLevel.Debug);
                logging.AddFilter("Microsoft.AspNetCore.Routing", LogLevel.Debug);
            });

            builder.ConfigureTestServices(services =>
            {
                // Remove SQL Server DbContext registration
                var descriptor = services.SingleOrDefault(
                    d => d.ServiceType == typeof(DbContextOptions<PatientDbContext>));

                if (descriptor != null)
                {
                    services.Remove(descriptor);
                }

                // Add InMemory Database
                services.AddDbContext<PatientDbContext>(options =>
                {
                    options.UseInMemoryDatabase(_dbName);
                });

                // Register Test Authentication Scheme
                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = TestAuthHandler.DefaultScheme;
                    options.DefaultChallengeScheme = TestAuthHandler.DefaultScheme;
                })
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(
                    TestAuthHandler.DefaultScheme, options => { });
            });

            builder.UseEnvironment("Testing");
        }
    }

    public class PatientsIntegrationTests : IClassFixture<CustomWebApplicationFactory>
    {
        private readonly CustomWebApplicationFactory _factory;

        public PatientsIntegrationTests(CustomWebApplicationFactory factory)
        {
            _factory = factory;
        }

        private async Task SeedDatabaseAsync(PatientDbContext context)
        {
            context.Patients.RemoveRange(context.Patients);
            await context.SaveChangesAsync();

            var specialties = context.Specialties.ToList();
            if (!specialties.Any())
            {
                context.Specialties.Add(new Specialty { Id = Guid.NewGuid(), Name = "Cardiology", Description = "Heart" });
                await context.SaveChangesAsync();
            }
        }

        private HttpClient CreateHttpsClient(Guid? userId = null, string role = null)
        {
            var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                BaseAddress = new Uri("https://localhost")
            });

            if (userId.HasValue)
            {
                client.DefaultRequestHeaders.Add("X-Test-UserId", userId.Value.ToString());
            }

            if (!string.IsNullOrEmpty(role))
            {
                client.DefaultRequestHeaders.Add("X-Test-UserRole", role);
            }

            return client;
        }

        [Fact]
        public async Task GetAll_ShouldReturnPatients_WhenUserIsAdminOrDoctor()
        {
            // Arrange
            var currentUserId = Guid.NewGuid();
            var client = CreateHttpsClient(currentUserId, "Admin");

            using (var scope = _factory.Services.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<PatientDbContext>();
                await SeedDatabaseAsync(context);

                context.Patients.Add(new Patient
                {
                    Id = Guid.NewGuid(),
                    FirstName = "Alice",
                    LastName = "Smith",
                    Email = "alice@example.com",
                    Phone = "111-222-3333"
                });
                await context.SaveChangesAsync();
            }

            // Act
            var response = await client.GetAsync("/api/patients/patients");

            // Assert
            response.EnsureSuccessStatusCode();
            var patients = await response.Content.ReadFromJsonAsync<List<Patient>>();
            Assert.NotNull(patients);
            Assert.NotEmpty(patients);
            Assert.Equal("Alice", patients[0].FirstName);
        }

        [Fact]
        public async Task GetById_ShouldReturnForbid_WhenPatientAccessesOtherProfile()
        {
            // Arrange
            var currentUserId = Guid.NewGuid();
            var targetUserId = Guid.NewGuid();
            var client = CreateHttpsClient(currentUserId, "Patient");

            using (var scope = _factory.Services.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<PatientDbContext>();
                await SeedDatabaseAsync(context);

                context.Patients.Add(new Patient
                {
                    Id = targetUserId,
                    FirstName = "Bob",
                    LastName = "Jones",
                    Email = "bob@example.com"
                });
                await context.SaveChangesAsync();
            }

            // Act
            var response = await client.GetAsync($"/api/patients/patients/{targetUserId}");

            // Assert
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        [Fact]
        public async Task GetById_ShouldReturnOk_WhenPatientAccessesOwnProfile()
        {
            // Arrange
            var currentUserId = Guid.NewGuid();
            var client = CreateHttpsClient(currentUserId, "Patient");

            using (var scope = _factory.Services.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<PatientDbContext>();
                await SeedDatabaseAsync(context);

                context.Patients.Add(new Patient
                {
                    Id = currentUserId,
                    FirstName = "Charlie",
                    LastName = "Green",
                    Email = "charlie@example.com"
                });
                await context.SaveChangesAsync();
            }

            // Act
            var response = await client.GetAsync($"/api/patients/patients/{currentUserId}");

            // Assert
            response.EnsureSuccessStatusCode();
            var patient = await response.Content.ReadFromJsonAsync<Patient>();
            Assert.NotNull(patient);
            Assert.Equal("Charlie", patient.FirstName);
        }
    }
}
