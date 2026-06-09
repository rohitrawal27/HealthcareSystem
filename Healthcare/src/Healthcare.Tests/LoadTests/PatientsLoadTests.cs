using System;
using System.Diagnostics;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Healthcare.PatientService.Data;
using Healthcare.PatientService.Models;
using Healthcare.Tests.IntegrationTests;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;
using Xunit.Abstractions;

namespace Healthcare.Tests.LoadTests
{
    public class PatientsLoadTests : IClassFixture<CustomWebApplicationFactory>
    {
        private readonly CustomWebApplicationFactory _factory;
        private readonly ITestOutputHelper _output;

        public PatientsLoadTests(CustomWebApplicationFactory factory, ITestOutputHelper output)
        {
            _factory = factory;
            _output = output;
        }

        [Fact]
        public async Task PatientsApi_LoadTest_ConcurrentRequests()
        {
            // Arrange
            var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                BaseAddress = new Uri("https://localhost")
            });
            var patientId = Guid.NewGuid();

            using (var scope = _factory.Services.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<PatientDbContext>();
                
                context.Patients.RemoveRange(context.Patients);
                await context.SaveChangesAsync();

                context.Patients.Add(new Patient
                {
                    Id = patientId,
                    FirstName = "LoadTest",
                    LastName = "User",
                    Email = "load@example.com"
                });
                await context.SaveChangesAsync();
            }

            client.DefaultRequestHeaders.Add("X-Test-UserId", patientId.ToString());
            client.DefaultRequestHeaders.Add("X-Test-UserRole", "Patient");

            int numberOfRequests = 200;
            var tasks = new Task<HttpResponseMessage>[numberOfRequests];

            _output.WriteLine($"Starting load test with {numberOfRequests} concurrent requests...");
            var stopwatch = Stopwatch.StartNew();

            // Act - Send concurrent GET requests
            for (int i = 0; i < numberOfRequests; i++)
            {
                tasks[i] = client.GetAsync($"/api/patients/patients/{patientId}");
            }

            var responses = await Task.WhenAll(tasks);
            stopwatch.Stop();

            // Assert & Report
            var totalDurationMs = stopwatch.ElapsedMilliseconds;
            var successCount = responses.Count(r => r.IsSuccessStatusCode);
            var failureCount = numberOfRequests - successCount;
            var throughput = (double)numberOfRequests / (totalDurationMs / 1000.0);

            _output.WriteLine($"Load Test Completed:");
            _output.WriteLine($"Total Requests: {numberOfRequests}");
            _output.WriteLine($"Successful Requests: {successCount}");
            _output.WriteLine($"Failed Requests: {failureCount}");
            _output.WriteLine($"Total Time: {totalDurationMs} ms");
            _output.WriteLine($"Throughput: {throughput:F2} requests/sec");

            Assert.Equal(numberOfRequests, successCount); // Assert all requests succeeded
            Assert.True(totalDurationMs < 8000, $"Load test took too long: {totalDurationMs} ms"); // Assert within 8 seconds for in-memory DB
        }
    }
}
