using System.Text.Json;
using Confluent.Kafka;

namespace Dashop.Api.Messages;

public record KafkaSettings(string Address);

// Writes messages to Kafka. One instance serves the whole app.
public class MessageProducer(KafkaSettings kafka, ILogger<MessageProducer> log) : IDisposable
{
    public const string NotificationsTopic = "admin-notifications";
    public const string SystemMessagesTopic = "system-messages";

    private readonly IProducer<Null, string> producer = new ProducerBuilder<Null, string>(new ProducerConfig
    {
        BootstrapServers = kafka.Address,
        // The default is 5 minutes, so "Send" would seem to hang when Kafka is down.
        MessageTimeoutMs = 5000
    }).Build();

    // Returns once Kafka has the message, and throws a KafkaException if it doesn't confirm in time.
    public Task SendAsync(Notification notification) => WriteAsync(NotificationsTopic, notification);

    // Returns at once, and nobody hears about a failure except the log. The action that the message
    // is about has already happened, so it must not wait for Kafka or fail because of it.
    public void SendSystemMessage(SystemMessageKind kind, string text) =>
        _ = WriteOrLogAsync(new SystemMessage(Guid.NewGuid(), kind, text, DateTime.UtcNow));

    private async Task WriteOrLogAsync(SystemMessage message)
    {
        try
        {
            await WriteAsync(SystemMessagesTopic, message);
        }
        catch (Exception error)
        {
            log.LogError(error, "Kafka didn't take system message {Id}", message.Id);
        }
    }

    private async Task WriteAsync<T>(string topic, T message)
    {
        var json = JsonSerializer.Serialize(message, JsonSerializerOptions.Web);
        await producer.ProduceAsync(topic, new Message<Null, string> { Value = json });
    }

    public void Dispose() => producer.Dispose();
}
