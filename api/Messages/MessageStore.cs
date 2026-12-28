using System.Text.Json;
using StackExchange.Redis;

namespace Dashop.Api.Messages;

// The last 20 messages of each kind, in two Redis lists with the newest first.
// With two lists, a busy day of releases can't push a notification out of its last 20.
public class MessageStore(IConnectionMultiplexer redis)
{
    private const string NotificationsKey = "dashop:notifications";
    private const string SystemMessagesKey = "dashop:system-messages";
    private const int Limit = 20;

    public Task SaveAsync(Notification notification) => SaveAsync(NotificationsKey, notification);

    public Task SaveAsync(SystemMessage message) => SaveAsync(SystemMessagesKey, message);

    public Task<List<Notification>> GetNotificationsAsync() => GetLatestAsync<Notification>(NotificationsKey);

    public Task<List<SystemMessage>> GetSystemMessagesAsync() => GetLatestAsync<SystemMessage>(SystemMessagesKey);

    // LPUSH adds at the top, and LTRIM then drops everything after the first 20.
    private async Task SaveAsync<T>(string key, T message)
    {
        var database = redis.GetDatabase();
        await database.ListLeftPushAsync(key, JsonSerializer.Serialize(message, JsonSerializerOptions.Web));
        await database.ListTrimAsync(key, 0, Limit - 1);
    }

    private async Task<List<T>> GetLatestAsync<T>(string key)
    {
        var saved = await redis.GetDatabase().ListRangeAsync(key, 0, Limit - 1);
        return saved
            .Select(json => JsonSerializer.Deserialize<T>(json.ToString(), JsonSerializerOptions.Web)!)
            .ToList();
    }
}
