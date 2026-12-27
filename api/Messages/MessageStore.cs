using System.Text.Json;
using StackExchange.Redis;

namespace Dashop.Api.Messages;

// The last 20 notifications, in a Redis list with the newest first.
public class MessageStore(IConnectionMultiplexer redis)
{
    private const string NotificationsKey = "dashop:notifications";
    private const int Limit = 20;

    // LPUSH adds at the top, and LTRIM then drops everything after the first 20.
    public async Task SaveAsync(Notification notification)
    {
        var database = redis.GetDatabase();
        await database.ListLeftPushAsync(NotificationsKey, JsonSerializer.Serialize(notification, JsonSerializerOptions.Web));
        await database.ListTrimAsync(NotificationsKey, 0, Limit - 1);
    }

    public async Task<List<Notification>> GetLatestAsync()
    {
        var saved = await redis.GetDatabase().ListRangeAsync(NotificationsKey, 0, Limit - 1);
        return saved
            .Select(json => JsonSerializer.Deserialize<Notification>(json.ToString(), JsonSerializerOptions.Web)!)
            .ToList();
    }
}
