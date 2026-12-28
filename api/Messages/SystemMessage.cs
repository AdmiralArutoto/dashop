using System.Text.Json.Serialization;

namespace Dashop.Api.Messages;

[JsonConverter(typeof(JsonStringEnumConverter<SystemMessageKind>))]
public enum SystemMessageKind
{
    Released,
    Success,
    Error
}

// Something that the system did, for the message board. A notification is different: an admin writes it.
public record SystemMessage(
    Guid Id,
    SystemMessageKind Kind,
    string Text,
    DateTime CreatedAt) : IMessage;
