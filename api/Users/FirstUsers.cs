using Microsoft.AspNetCore.Identity;

namespace Dashop.Api.Users;

// The two accounts that exist on the first start, so that a clean copy can be used at once.
public static class FirstUsers
{
    public static List<User> Create(IConfiguration config) =>
    [
        WithPassword(
            new User(Guid.NewGuid(), "admin", "Israel", "Israeli", "admin@dashop.local", Role.Admin, ""),
            config.GetRequiredSection("Seed:AdminPassword").Value!),
        WithPassword(
            new User(Guid.NewGuid(), "user", "Sample", "User", "user@dashop.local", Role.User, ""),
            config.GetRequiredSection("Seed:UserPassword").Value!)
    ];

    private static User WithPassword(User user, string password) =>
        user with { PasswordHash = new PasswordHasher<User>().HashPassword(user, password) };
}
