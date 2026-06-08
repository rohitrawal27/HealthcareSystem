using System;
using System.Security.Claims;
using System.Threading.Tasks;
using Healthcare.Member.Application.Features.Members.Commands;
using Healthcare.Member.Application.Features.Members.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Healthcare.Member.Presentation.Controllers
{
    [Route("api/patients/patients")] // Preserve URL compatibility with the client apps
    [ApiController]
    public class MembersController : ControllerBase
    {
        private readonly IMediator _mediator;

        public MembersController(IMediator mediator)
        {
            _mediator = mediator;
        }

        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetById(Guid id)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Members can only view their own profile, unless they are Admin or Doctor
            if (userId != id && !User.IsInRole("Admin") && !User.IsInRole("Doctor"))
            {
                return Forbid();
            }

            var member = await _mediator.Send(new GetMemberByIdQuery(id));
            if (member == null) return NotFound(new { Message = "Member profile not found" });

            return Ok(member);
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> Upsert([FromBody] UpsertMemberCommand command)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            {
                return Unauthorized();
            }

            // Members can only create/update their own profile, unless they are Admin
            if (userId != command.Id && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            var result = await _mediator.Send(command);
            return Ok(result);
        }
    }
}
