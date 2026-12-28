using Microsoft.AspNetCore.Mvc;

namespace Dashop.Api.Messages;

// Open to both roles, because everyone sees the same message board.
[ApiController]
[Route("api/system-messages")]
public class SystemMessagesController(MessageStore store, ILogger<SystemMessagesController> log) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<SystemMessage>>> GetLatest()
    {
        try
        {
            return await store.GetSystemMessagesAsync();
        }
        catch (Exception error) when (error is StackExchange.Redis.RedisException or StackExchange.Redis.RedisTimeoutException)
        {
            log.LogError(error, "Redis can't be read");
            return Problem(
                statusCode: StatusCodes.Status503ServiceUnavailable,
                detail: "The system messages can't be loaded, because Redis can't be reached");
        }
    }
}
