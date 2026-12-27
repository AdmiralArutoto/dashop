using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dashop.Api.Messages;

[JsonConverter(typeof(JsonStringEnumConverter<Severity>))]
public enum Severity
{
    Info,
    Warning,
    Critical
}

// What travels through Kafka: exactly the assignment's six fields.
public record Notification(
    Guid Id,
    string Title,
    string Body,
    Severity Severity,
    DateTime CreatedAt,
    string SentBy);

// What the admin sends. Severity can be null here, so that a missing one is an error and not "Info".
public record NotificationRequest(
    [Required, MaxLength(100)] string Title,
    [Required, MaxLength(1000)] string Body,
    [Required, EnumDataType(typeof(Severity))] Severity? Severity);
