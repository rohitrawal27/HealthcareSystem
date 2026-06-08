using System;
using System.Threading;
using System.Threading.Tasks;
using Healthcare.Member.Domain.Interfaces;
using MediatR;

namespace Healthcare.Member.Application.Features.Members.Queries
{
    public record GetMemberByIdQuery(Guid Id) : IRequest<Domain.Entities.Member?>;

    public class GetMemberByIdQueryHandler : IRequestHandler<GetMemberByIdQuery, Domain.Entities.Member?>
    {
        private readonly IMemberRepository _repository;

        public GetMemberByIdQueryHandler(IMemberRepository repository)
        {
            _repository = repository;
        }

        public async Task<Domain.Entities.Member?> Handle(GetMemberByIdQuery request, CancellationToken cancellationToken)
        {
            return await _repository.GetByIdAsync(request.Id);
        }
    }
}
