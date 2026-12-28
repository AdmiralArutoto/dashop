using Microsoft.AspNetCore.SignalR;

namespace Dashop.Api.Messages;

// The events that an open screen can receive. The method name is the event name.
public interface IMessagesClient
{
    Task Notification(Notification notification);
    Task SystemMessage(SystemMessage message);
}

// The address that screens connect to. It is empty, because screens only listen and never call it.
public class MessagesHub : Hub<IMessagesClient>;
