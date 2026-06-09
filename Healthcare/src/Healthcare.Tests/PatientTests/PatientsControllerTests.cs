using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.PatientService.Controllers;
using Healthcare.PatientService.Data;
using Healthcare.PatientService.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Healthcare.Tests.PatientTests
{
    public class PatientsControllerTests : IDisposable
    {
        private readonly PatientDbContext _dbContext;

        public PatientsControllerTests()
        {
            var options = new DbContextOptionsBuilder<PatientDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            _dbContext = new PatientDbContext(options);
            _dbContext.Database.EnsureCreated();
        }

        public void Dispose()
        {
            _dbContext.Database.EnsureDeleted();
            _dbContext.Dispose();
        }

        private void SetupControllerContext(PatientsController controller, Guid userId, string role)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, userId.ToString())
            };

            if (!string.IsNullOrEmpty(role))
            {
                claims.Add(new Claim(ClaimTypes.Role, role));
            }

            var identity = new ClaimsIdentity(claims, "mock");
            var principal = new ClaimsPrincipal(identity);

            controller.ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = principal }
            };
        }

        [Fact]
        public async Task GetAll_ShouldReturnAllPatients_WhenUserIsAdminOrDoctor()
        {
            // Arrange
            var patients = new List<Patient>
            {
                new Patient { Id = Guid.NewGuid(), FirstName = "Alice", LastName = "Brown", Email = "alice@example.com" },
                new Patient { Id = Guid.NewGuid(), FirstName = "Charlie", LastName = "Alpha", Email = "charlie@example.com" }
            };
            _dbContext.Patients.AddRange(patients);
            await _dbContext.SaveChangesAsync();

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, Guid.NewGuid(), "Admin");

            // Act
            var result = await controller.GetAll();

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returnedPatients = Assert.IsAssignableFrom<IEnumerable<Patient>>(okResult.Value);
            Assert.Equal(2, returnedPatients.Count());
            
            var orderedList = returnedPatients.ToList();
            Assert.Equal("Charlie", orderedList[0].FirstName); // Alpha comes before Brown (ordered by LastName)
            Assert.Equal("Alice", orderedList[1].FirstName);
        }

        [Fact]
        public async Task GetById_ShouldReturnPatient_WhenUserRequestsTheirOwnProfile()
        {
            // Arrange
            var patientId = Guid.NewGuid();
            var patient = new Patient
            {
                Id = patientId,
                FirstName = "Alice",
                LastName = "Brown",
                Email = "alice@example.com"
            };
            _dbContext.Patients.Add(patient);
            await _dbContext.SaveChangesAsync();

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, patientId, "Patient");

            // Act
            var result = await controller.GetById(patientId);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returnedPatient = Assert.IsType<Patient>(okResult.Value);
            Assert.Equal(patientId, returnedPatient.Id);
        }

        [Fact]
        public async Task GetById_ShouldReturnForbid_WhenPatientRequestsAnotherProfile()
        {
            // Arrange
            var currentUserId = Guid.NewGuid();
            var targetPatientId = Guid.NewGuid();
            var patient = new Patient
            {
                Id = targetPatientId,
                FirstName = "Alice",
                LastName = "Brown",
                Email = "alice@example.com"
            };
            _dbContext.Patients.Add(patient);
            await _dbContext.SaveChangesAsync();

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, currentUserId, "Patient");

            // Act
            var result = await controller.GetById(targetPatientId);

            // Assert
            Assert.IsType<ForbidResult>(result);
        }

        [Fact]
        public async Task GetById_ShouldReturnPatient_WhenAdminOrDoctorRequestsAnyProfile()
        {
            // Arrange
            var targetPatientId = Guid.NewGuid();
            var patient = new Patient
            {
                Id = targetPatientId,
                FirstName = "Alice",
                LastName = "Brown",
                Email = "alice@example.com"
            };
            _dbContext.Patients.Add(patient);
            await _dbContext.SaveChangesAsync();

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, Guid.NewGuid(), "Doctor");

            // Act
            var result = await controller.GetById(targetPatientId);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returnedPatient = Assert.IsType<Patient>(okResult.Value);
            Assert.Equal(targetPatientId, returnedPatient.Id);
        }

        [Fact]
        public async Task Upsert_ShouldCreateNewPatient_WhenPatientDoesNotExistAndIsOwnProfile()
        {
            // Arrange
            var patientId = Guid.NewGuid();
            var newPatient = new Patient
            {
                Id = patientId,
                FirstName = "David",
                LastName = "Miller",
                Email = "david@example.com",
                Phone = "123-456-7890",
                DateOfBirth = new DateTime(1995, 8, 20),
                Gender = "Male",
                Address = "789 Pine St",
                MedicalHistorySummary = "No history"
            };

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, patientId, "Patient");

            // Act
            var result = await controller.Upsert(newPatient);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returnedPatient = Assert.IsType<Patient>(okResult.Value);
            Assert.Equal(patientId, returnedPatient.Id);
            Assert.Equal("David", returnedPatient.FirstName);
            Assert.Equal("Miller", returnedPatient.LastName);

            var dbPatient = await _dbContext.Patients.FindAsync(patientId);
            Assert.NotNull(dbPatient);
            Assert.Equal("David", dbPatient.FirstName);
        }

        [Fact]
        public async Task Upsert_ShouldUpdateExistingPatient_WhenPatientExistsAndIsOwnProfile()
        {
            // Arrange
            var patientId = Guid.NewGuid();
            var existingPatient = new Patient
            {
                Id = patientId,
                FirstName = "David",
                LastName = "Miller",
                Email = "david@example.com",
                Phone = "123-456-7890"
            };
            _dbContext.Patients.Add(existingPatient);
            await _dbContext.SaveChangesAsync();

            var updateModel = new Patient
            {
                Id = patientId,
                FirstName = "David Updated",
                LastName = "Miller Updated",
                Email = "david.updated@example.com",
                Phone = "999-999-9999",
                DateOfBirth = new DateTime(1995, 8, 20),
                Gender = "Male",
                Address = "789 Pine St",
                MedicalHistorySummary = "Updated history"
            };

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, patientId, "Patient");

            // Act
            var result = await controller.Upsert(updateModel);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returnedPatient = Assert.IsType<Patient>(okResult.Value);
            Assert.Equal(patientId, returnedPatient.Id);
            Assert.Equal("David Updated", returnedPatient.FirstName);
            Assert.Equal("999-999-9999", returnedPatient.Phone);

            var dbPatient = await _dbContext.Patients.FindAsync(patientId);
            Assert.NotNull(dbPatient);
            Assert.Equal("David Updated", dbPatient.FirstName);
            Assert.Equal("david.updated@example.com", dbPatient.Email);
        }

        [Fact]
        public async Task Upsert_ShouldReturnForbid_WhenPatientTriesToUpsertAnotherProfile()
        {
            // Arrange
            var currentUserId = Guid.NewGuid();
            var targetPatientId = Guid.NewGuid();
            var updateModel = new Patient
            {
                Id = targetPatientId,
                FirstName = "David",
                LastName = "Miller",
                Email = "david@example.com"
            };

            var controller = new PatientsController(_dbContext);
            SetupControllerContext(controller, currentUserId, "Patient");

            // Act
            var result = await controller.Upsert(updateModel);

            // Assert
            Assert.IsType<ForbidResult>(result);
        }
    }
}
