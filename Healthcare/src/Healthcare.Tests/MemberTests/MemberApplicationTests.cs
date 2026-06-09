using System;
using System.Threading;
using System.Threading.Tasks;
using Healthcare.Member.Application.Features.Members.Commands;
using Healthcare.Member.Application.Features.Members.Queries;
using Healthcare.Member.Domain.Interfaces;
using Moq;
using Xunit;
using MemberEntity = Healthcare.Member.Domain.Entities.Member;

namespace Healthcare.Tests.Members
{
    public class MemberApplicationTests
    {
        private readonly Mock<IMemberRepository> _repositoryMock;

        public MemberApplicationTests()
        {
            _repositoryMock = new Mock<IMemberRepository>();
        }

        [Fact]
        public async Task GetMemberByIdQueryHandler_ShouldReturnMember_WhenMemberExists()
        {
            // Arrange
            var memberId = Guid.NewGuid();
            var expectedMember = new MemberEntity
            {
                Id = memberId,
                FirstName = "John",
                LastName = "Doe",
                Email = "john.doe@example.com"
            };

            _repositoryMock.Setup(repo => repo.GetByIdAsync(memberId))
                .ReturnsAsync(expectedMember);

            var query = new GetMemberByIdQuery(memberId);
            var handler = new GetMemberByIdQueryHandler(_repositoryMock.Object);

            // Act
            var result = await handler.Handle(query, CancellationToken.None);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(memberId, result.Id);
            Assert.Equal("John", result.FirstName);
            Assert.Equal("Doe", result.LastName);
            Assert.Equal("john.doe@example.com", result.Email);
            _repositoryMock.Verify(repo => repo.GetByIdAsync(memberId), Times.Once);
        }

        [Fact]
        public async Task GetMemberByIdQueryHandler_ShouldReturnNull_WhenMemberDoesNotExist()
        {
            // Arrange
            var memberId = Guid.NewGuid();
            _repositoryMock.Setup(repo => repo.GetByIdAsync(memberId))
                .ReturnsAsync((MemberEntity?)null);

            var query = new GetMemberByIdQuery(memberId);
            var handler = new GetMemberByIdQueryHandler(_repositoryMock.Object);

            // Act
            var result = await handler.Handle(query, CancellationToken.None);

            // Assert
            Assert.Null(result);
            _repositoryMock.Verify(repo => repo.GetByIdAsync(memberId), Times.Once);
        }

        [Fact]
        public async Task UpsertMemberCommandHandler_ShouldCreateNewMember_WhenMemberDoesNotExist()
        {
            // Arrange
            var memberId = Guid.NewGuid();
            _repositoryMock.Setup(repo => repo.GetByIdAsync(memberId))
                .ReturnsAsync((MemberEntity?)null);

            var command = new UpsertMemberCommand(
                memberId,
                "Jane",
                "Smith",
                "jane.smith@example.com",
                "123-456-7890",
                new DateTime(1990, 5, 15),
                "Female",
                "123 Main St",
                "Healthy"
            );

            var handler = new UpsertMemberCommandHandler(_repositoryMock.Object);

            // Act
            var result = await handler.Handle(command, CancellationToken.None);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(memberId, result.Id);
            Assert.Equal("Jane", result.FirstName);
            Assert.Equal("Smith", result.LastName);
            Assert.Equal("jane.smith@example.com", result.Email);
            Assert.Equal("123-456-7890", result.Phone);
            Assert.Equal(new DateTime(1990, 5, 15), result.DateOfBirth);
            Assert.Equal("Female", result.Gender);
            Assert.Equal("123 Main St", result.Address);
            Assert.Equal("Healthy", result.MedicalHistorySummary);

            _repositoryMock.Verify(repo => repo.GetByIdAsync(memberId), Times.Once);
            _repositoryMock.Verify(repo => repo.SaveAsync(It.Is<MemberEntity>(m => m.Id == memberId)), Times.Once);
        }

        [Fact]
        public async Task UpsertMemberCommandHandler_ShouldUpdateExistingMember_WhenMemberExists()
        {
            // Arrange
            var memberId = Guid.NewGuid();
            var existingMember = new MemberEntity
            {
                Id = memberId,
                FirstName = "OldName",
                LastName = "OldLast",
                Email = "old@example.com",
                Phone = "000-000-0000",
                DateOfBirth = new DateTime(1980, 1, 1),
                Gender = "Male",
                Address = "Old Address",
                MedicalHistorySummary = "Old History",
                CreatedAt = DateTime.UtcNow.AddDays(-1)
            };

            _repositoryMock.Setup(repo => repo.GetByIdAsync(memberId))
                .ReturnsAsync(existingMember);

            var command = new UpsertMemberCommand(
                memberId,
                "UpdatedName",
                "UpdatedLast",
                "updated@example.com",
                "999-999-9999",
                new DateTime(1985, 2, 2),
                "Female",
                "New Address",
                "Updated History"
            );

            var handler = new UpsertMemberCommandHandler(_repositoryMock.Object);

            // Act
            var result = await handler.Handle(command, CancellationToken.None);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(memberId, result.Id);
            Assert.Equal("UpdatedName", result.FirstName);
            Assert.Equal("UpdatedLast", result.LastName);
            Assert.Equal("updated@example.com", result.Email);
            Assert.Equal("999-999-9999", result.Phone);
            Assert.Equal(new DateTime(1985, 2, 2), result.DateOfBirth);
            Assert.Equal("Female", result.Gender);
            Assert.Equal("New Address", result.Address);
            Assert.Equal("Updated History", result.MedicalHistorySummary);

            _repositoryMock.Verify(repo => repo.GetByIdAsync(memberId), Times.Once);
            _repositoryMock.Verify(repo => repo.SaveAsync(existingMember), Times.Once);
        }
    }
}
