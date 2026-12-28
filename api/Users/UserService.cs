using Dashop.Api.Messages;
using Dashop.Api.Storage;
using Microsoft.AspNetCore.Identity;

namespace Dashop.Api.Users;

// What became of a change. Exactly one of these is set.
public record UserChange(
    User? Saved = null,
    // The fields whose value another user already has, each with its error message.
    Dictionary<string, string>? Taken = null,
    bool NotFound = false,
    bool LastAdmin = false);

public class UserService(JsonFile<User> users, MessageProducer messages)
{
    private readonly PasswordHasher<User> hasher = new();

    public List<UserView> GetAll() =>
        users.Items
            .OrderBy(user => user.UserName, StringComparer.OrdinalIgnoreCase)
            .Select(UserView.From)
            .ToList();

    public Task<UserChange> AddAsync(NewUserRequest request)
    {
        var user = Fill(new User(Guid.NewGuid(), "", "", "", "", Role.User, ""), request);
        // Out here and not inside the change. Hashing is slow on purpose, and changes run one at a time.
        user = user with { PasswordHash = hasher.HashPassword(user, request.Password) };

        return ChangeAsync("added", list =>
        {
            var taken = FindTaken(list, user);
            if (taken.Count > 0)
            {
                return new UserChange(Taken: taken);
            }

            list.Add(user);
            return new UserChange(user);
        });
    }

    public Task<UserChange> UpdateAsync(Guid id, UserRequest request) =>
        ChangeAsync("updated", list =>
        {
            var index = list.FindIndex(user => user.Id == id);
            if (index < 0)
            {
                return new UserChange(NotFound: true);
            }

            var user = Fill(list[index], request);
            var taken = FindTaken(list, user);
            if (taken.Count > 0)
            {
                return new UserChange(Taken: taken);
            }
            if (user.Role != Role.Admin && !HasOtherAdmin(list, id))
            {
                return new UserChange(LastAdmin: true);
            }

            list[index] = user;
            return new UserChange(user);
        });

    public Task<UserChange> RemoveAsync(Guid id) =>
        ChangeAsync("removed", list =>
        {
            var user = list.Find(user => user.Id == id);
            if (user is null)
            {
                return new UserChange(NotFound: true);
            }
            if (!HasOtherAdmin(list, id))
            {
                return new UserChange(LastAdmin: true);
            }

            list.Remove(user);
            return new UserChange(user);
        });

    // Every saved change goes to the message board, and so does a failure to save. A refused one doesn't.
    private async Task<UserChange> ChangeAsync(string verb, Func<List<User>, UserChange> change)
    {
        UserChange result;
        try
        {
            result = await users.ChangeAsync(change);
        }
        catch
        {
            // Only tells the board. "throw" passes the same error on, so it is logged and the answer is 500.
            messages.SendSystemMessage(SystemMessageKind.Error, "Changing a user failed");
            throw;
        }

        if (result.Saved is not null)
        {
            messages.SendSystemMessage(SystemMessageKind.Success, $"User {result.Saved.UserName} was {verb}");
        }
        return result;
    }

    private static User Fill(User user, UserRequest request) =>
        user with
        {
            UserName = request.UserName,
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = request.Email,
            Role = request.Role!.Value
        };

    private static Dictionary<string, string> FindTaken(List<User> list, User user)
    {
        var others = list.Where(other => other.Id != user.Id).ToList();
        var taken = new Dictionary<string, string>();
        if (others.Any(other => other.UserName.Equals(user.UserName, StringComparison.OrdinalIgnoreCase)))
        {
            taken[nameof(user.UserName)] = "This user name is already taken";
        }
        if (others.Any(other => other.Email.Equals(user.Email, StringComparison.OrdinalIgnoreCase)))
        {
            taken[nameof(user.Email)] = "This email address is already taken";
        }
        return taken;
    }

    // Checked while the change runs. Two admins who remove each other at the same moment both pass
    // the check for their own account, and nobody could open Admin settings any more.
    private static bool HasOtherAdmin(List<User> list, Guid id) =>
        list.Any(user => user.Id != id && user.Role == Role.Admin);
}
