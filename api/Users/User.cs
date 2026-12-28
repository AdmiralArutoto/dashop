using System.ComponentModel.DataAnnotations;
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

// What an admin fills in for a user. Spaces around a text are cut off as soon as it is set, so before
// it is checked. Otherwise "israel" and "israel " would be two users.
public record UserRequest
{
    [Required, MaxLength(50)]
    public string UserName { get; init => field = value?.Trim() ?? ""; } = "";

    [Required, MaxLength(50)]
    public string FirstName { get; init => field = value?.Trim() ?? ""; } = "";

    [Required, MaxLength(50)]
    public string LastName { get; init => field = value?.Trim() ?? ""; } = "";

    [Required, EmailAddress]
    public string Email { get; init => field = value?.Trim() ?? ""; } = "";

    // Can be null, so that a missing role is an error and not "User".
    [Required, EnumDataType(typeof(Role))]
    public Role? Role { get; init; }
}

// A new user also needs a first password.
public record NewUserRequest : UserRequest
{
    [Required, MinLength(8)]
    public string Password { get; init; } = "";
}
