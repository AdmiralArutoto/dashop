using System.Security.Claims;
using Dashop.Api.Storage;
using Dashop.Api.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Dashop.Api.Auth;

public record SessionSettings(SymmetricSecurityKey Key, TimeSpan Length);

public class SessionService(JsonFile<User> users, SessionSettings settings)
{
    public const string CookieName = "dashop_session";

    private readonly PasswordHasher<User> hasher = new();

    public User? CheckPassword(string email, string password)
    {
        var user = users.Items.FirstOrDefault(u => u.Email.Equals(email, StringComparison.OrdinalIgnoreCase));
        if (user is null)
        {
            return null;
        }

        var result = hasher.VerifyHashedPassword(user, user.PasswordHash, password);
        return result == PasswordVerificationResult.Failed ? null : user;
    }

    public string CreateToken(User user) =>
        new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(
            [
                new Claim("sub", user.Id.ToString()),
                new Claim("name", $"{user.FirstName} {user.LastName}"),
                new Claim("role", user.Role.ToString())
            ]),
            Expires = DateTime.UtcNow + settings.Length,
            SigningCredentials = new SigningCredentials(settings.Key, SecurityAlgorithms.HmacSha256)
        });

    // Finds the account that a token belongs to, or null if it was removed.
    public User? FindUser(ClaimsPrincipal principal)
    {
        var id = principal.FindFirst("sub")?.Value;
        return users.Items.FirstOrDefault(u => u.Id.ToString() == id);
    }
}
