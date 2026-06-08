using System;
using System.Threading;
using System.Threading.Tasks;
using Healthcare.Member.Domain.Entities;
using Healthcare.Member.Domain.Interfaces;
using MediatR;

namespace Healthcare.Member.Application.Features.Members.Commands
{
    public record UpsertMemberCommand(
        Guid Id,
        string FirstName,
        string LastName,
        string Email,
        string Phone,
        DateTime DateOfBirth,
        string Gender,
        string Address,
        string MedicalHistorySummary
    ) : IRequest<Domain.Entities.Member>;

    public class UpsertMemberCommandHandler : IRequestHandler<UpsertMemberCommand, Domain.Entities.Member>
    {
        private readonly IMemberRepository _repository;

        public UpsertMemberCommandHandler(IMemberRepository repository)
        {
            _repository = repository;
        }

        public async Task<Domain.Entities.Member> Handle(UpsertMemberCommand request, CancellationToken cancellationToken)
        {
            var member = await _repository.GetByIdAsync(request.Id);

            if (member == null)
            {
                member = new Domain.Entities.Member
                {
                    Id = request.Id,
                    FirstName = request.FirstName,
                    LastName = request.LastName,
                    Email = request.Email,
                    Phone = request.Phone,
                    DateOfBirth = request.DateOfBirth,
                    Gender = request.Gender,
                    Address = request.Address,
                    MedicalHistorySummary = request.MedicalHistorySummary,
                    CreatedAt = DateTime.UtcNow
                };
            }
            else
            {
                member.FirstName = request.FirstName;
                member.LastName = request.LastName;
                member.Email = request.Email;
                member.Phone = request.Phone;
                member.DateOfBirth = request.DateOfBirth;
                member.Gender = request.Gender;
                member.Address = request.Address;
                member.MedicalHistorySummary = request.MedicalHistorySummary;
            }

            await _repository.SaveAsync(member);
            return member;
        }
    }
}
