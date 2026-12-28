using Confluent.Kafka;
using Dashop.Api.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dashop.Api.Messages;

[ApiController]
[Route("api/notifications")]
[Authorize(Roles = nameof(Role.Admin))]
public class NotificationsController(
    MessageProducer producer,
    MessageStore store,
    ILogger<NotificationsController> log) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<Notification>> Send(NotificationRequest request)
    {
        var notification = new Notification(
            Guid.NewGuid(),
            request.Title,
            request.Body,
            request.Severity!.Value,
            DateTime.UtcNow,
            User.Identity!.Name!);

        try
        {
            await producer.SendAsync(notification);
        }
        catch (KafkaException error)
        {
            log.LogError(error, "Kafka didn't take notification {Id}", notification.Id);
            return Problem(
                statusCode: StatusCodes.Status503ServiceUnavailable,
                detail: "Sending failed, because Kafka can't be reached");
        }

        log.LogInformation("Sent notification {Id} to Kafka", notification.Id);
        // 202 and not 201: Kafka has the message, but the consumer hasn't saved it yet.
        return Accepted(notification);
    }

    // Reads only Redis. The consumer has already moved the messages there from Kafka.
    [HttpGet]
    public async Task<ActionResult<List<Notification>>> GetLatest()
    {
        try
        {
            return await store.GetNotificationsAsync();
        }
        catch (Exception error) when (error is StackExchange.Redis.RedisException or StackExchange.Redis.RedisTimeoutException)
        {
            log.LogError(error, "Redis can't be read");
            return Problem(
                statusCode: StatusCodes.Status503ServiceUnavailable,
                detail: "The notifications can't be loaded, because Redis can't be reached");
        }
    }
}
