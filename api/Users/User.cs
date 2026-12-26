using System.Text.Json.Serialization;

namespace Dashop.Api.Users;

[JsonConverter(typeof(JsonStringEnumConverter<Role>))]
public enum Role
{
    User,
    Admin
}

// An account as it is stored in users.json.
public record User(
    Guid Id,
    string UserName,
    string FirstName,
    string LastName,
    string Email,
    Role Role,
    string PasswordHash);

// An account as the API returns it, without the password hash.
public record UserView(
    Guid Id,
    string UserName,
    string FirstName,
    string LastName,
    string Email,
    Role Role)
{
    public static UserView From(User user) =>
        new(user.Id, user.UserName, user.FirstName, user.LastName, user.Email, user.Role);
}
