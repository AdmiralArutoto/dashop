using System.Text.Json;
using Confluent.Kafka;

namespace Dashop.Api.Messages;

// Writes messages to Kafka. One instance serves the whole app.
public class MessageProducer(string kafkaAddress) : IDisposable
{
    private const string NotificationsTopic = "admin-notifications";

    private readonly IProducer<Null, string> producer = new ProducerBuilder<Null, string>(new ProducerConfig
    {
        BootstrapServers = kafkaAddress,
        // The default is 5 minutes, so "Send" would seem to hang when Kafka is down.
        MessageTimeoutMs = 5000
    }).Build();

    // Returns once Kafka has the message, and throws a KafkaException if it doesn't confirm in time.
    public async Task SendAsync(Notification notification)
    {
        var json = JsonSerializer.Serialize(notification, JsonSerializerOptions.Web);
        await producer.ProduceAsync(NotificationsTopic, new Message<Null, string> { Value = json });
    }

    public void Dispose() => producer.Dispose();
}
