using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dashop.Api.Users;

[ApiController]
[Route("api/users")]
[Authorize(Roles = nameof(Role.Admin))]
public class UsersController(UserService users) : ControllerBase
{
    [HttpGet]
    public List<UserView> GetAll() => users.GetAll();

    [HttpPost]
    public async Task<ActionResult<UserView>> Add(NewUserRequest request)
    {
        var change = await users.AddAsync(request);
        return change.Saved is null
            ? Refused(change)
            : StatusCode(StatusCodes.Status201Created, UserView.From(change.Saved));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<UserView>> Update(Guid id, UserRequest request)
    {
        if (IsOwnAccount(id) && request.Role != Role.Admin)
        {
            return Problem(
                statusCode: StatusCodes.Status409Conflict, detail: "You can't take away your own Admin role");
        }

        var change = await users.UpdateAsync(id, request);
        return change.Saved is null ? Refused(change) : UserView.From(change.Saved);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Remove(Guid id)
    {
        if (IsOwnAccount(id))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "You can't remove your own account");
        }

        var change = await users.RemoveAsync(id);
        return change.Saved is null ? Refused(change) : NoContent();
    }

    // "User" is the logged-in person here, as the token describes them.
    private bool IsOwnAccount(Guid id) => User.FindFirst("sub")?.Value == id.ToString();

    private ActionResult Refused(UserChange change)
    {
        if (change.NotFound)
        {
            return Problem(statusCode: StatusCodes.Status404NotFound, detail: "This user no longer exists");
        }
        if (change.LastAdmin)
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "There must be at least one Admin");
        }

        // The same 400 that a missing field gives: the errors listed by field name.
        foreach (var (field, message) in change.Taken!)
        {
            ModelState.AddModelError(field, message);
        }
        return ValidationProblem(ModelState);
    }
}
