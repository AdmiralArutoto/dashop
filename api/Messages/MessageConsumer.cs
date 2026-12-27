using System.Text.Json;
using Confluent.Kafka;
using Confluent.Kafka.Admin;
using Microsoft.AspNetCore.SignalR;

namespace Dashop.Api.Messages;

// Runs in the background for as long as the API runs: reads each message from Kafka,
// saves it in Redis and pushes it to the open screens.
public class MessageConsumer(
    KafkaSettings kafka,
    MessageStore store,
    IHubContext<MessagesHub, IMessagesClient> hub,
    ILogger<MessageConsumer> log) : BackgroundService
{
    // With these two options, a missing field or a null is an error.
    private static readonly JsonSerializerOptions StrictJson = new(JsonSerializerOptions.Web)
    {
        RespectRequiredConstructorParameters = true,
        RespectNullableAnnotations = true
    };

    protected override async Task ExecuteAsync(CancellationToken stopping)
    {
        await CreateTopicAsync(stopping);

        using var consumer = new ConsumerBuilder<Ignore, string>(new ConsumerConfig
        {
            BootstrapServers = kafka.Address,
            GroupId = "dashop-api",
            // A new group starts from the first message.
            AutoOffsetReset = AutoOffsetReset.Earliest,
            // We decide when a message counts as done, with StoreOffset.
            EnableAutoOffsetStore = false
        }).Build();
        consumer.Subscribe(MessageProducer.NotificationsTopic);

        try
        {
            while (true)
            {
                try
                {
                    await HandleNextAsync(consumer, stopping);
                }
                catch (Exception error) when (error is not OperationCanceledException)
                {
                    // An exception that leaves this method would stop the whole API.
                    log.LogError(error, "Unexpected error in the consumer. Going on in 5 seconds");
                    await Task.Delay(TimeSpan.FromSeconds(5), stopping);
                }
            }
        }
        finally
        {
            // Tells Kafka how far we got and that we left, so the next start continues within seconds.
            consumer.Close();
        }
    }

    private async Task HandleNextAsync(IConsumer<Ignore, string> consumer, CancellationToken stopping)
    {
        // Waits here until there is a message, or until the API stops.
        var result = consumer.Consume(stopping);

        var notification = Read(result.Message.Value);
        if (notification is null)
        {
            log.LogWarning("Skipped an unreadable message at {Topic} offset {Offset}", result.Topic, result.Offset.Value);
            consumer.StoreOffset(result);
            return;
        }

        try
        {
            await store.SaveAsync(notification);
        }
        catch (Exception error)
        {
            log.LogError(error, "Redis didn't save notification {Id}. Trying again in 5 seconds", notification.Id);
            await Task.Delay(TimeSpan.FromSeconds(5), stopping);
            consumer.Seek(result.TopicPartitionOffset);
            return;
        }

        // Only now does the message count as done. Any earlier, a crash would lose it.
        consumer.StoreOffset(result);
        log.LogInformation(
            "Saved notification {Id} from {Topic} offset {Offset}", notification.Id, result.Topic, result.Offset.Value);

        await hub.Clients.All.Notification(notification);
        log.LogInformation("Pushed notification {Id} to the open screens", notification.Id);
    }

    // Returns null if the message isn't a complete notification, such as plain text typed by hand.
    private static Notification? Read(string? json)
    {
        try
        {
            return json is null ? null : JsonSerializer.Deserialize<Notification>(json, StrictJson);
        }
        catch (JsonException)
        {
            return null;
        }
    }

    // Creates the topic if it is missing, and keeps trying while Kafka isn't ready.
    private async Task CreateTopicAsync(CancellationToken stopping)
    {
        using var admin = new AdminClientBuilder(new AdminClientConfig { BootstrapServers = kafka.Address }).Build();
        var topic = new TopicSpecification
        {
            Name = MessageProducer.NotificationsTopic,
            // One partition, so that all messages stay in order.
            NumPartitions = 1,
            ReplicationFactor = 1
        };

        while (true)
        {
            try
            {
                await admin.CreateTopicsAsync([topic], new CreateTopicsOptions { RequestTimeout = TimeSpan.FromSeconds(5) });
                log.LogInformation("Created topic {Topic}", topic.Name);
                return;
            }
            catch (CreateTopicsException error) when (error.Results[0].Error.Code == ErrorCode.TopicAlreadyExists)
            {
                return;
            }
            catch (KafkaException error)
            {
                log.LogWarning("Kafka isn't ready: {Reason}. Trying again in 3 seconds", error.Message);
                await Task.Delay(TimeSpan.FromSeconds(3), stopping);
            }
        }
    }
}
