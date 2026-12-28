using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

namespace Dashop.Api.Auth;

public static class AuthSetup
{
    public static void AddLogin(this IServiceCollection services, IConfiguration config)
    {
        var key = config.GetRequiredSection("Jwt:Key").Value!;
        if (key.Length < 32)
        {
            // Otherwise the API would start, and only the first login would fail.
            throw new InvalidOperationException("The setting 'Jwt:Key' must have at least 32 characters");
        }

        var settings = new SessionSettings(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            TimeSpan.FromMinutes(config.GetRequiredSection("Session:Minutes").Get<int>()));

        services.AddSingleton(settings);
        services.AddSingleton<SessionService>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            // Keep the claim names as they are in the token: sub, name and role.
            options.MapInboundClaims = false;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                IssuerSigningKey = settings.Key,
                NameClaimType = "name",
                RoleClaimType = "role",
                // Only this API signs tokens with this key, so there is no issuer or audience to check.
                ValidateIssuer = false,
                ValidateAudience = false,
                // The default accepts a token for 5 minutes after it ended.
                ClockSkew = TimeSpan.Zero
            };
            options.Events = new JwtBearerEvents
            {
                OnMessageReceived = ReadTokenFromCookie,
                OnTokenValidated = CheckAccount
            };
        });

        // Every endpoint needs a login unless it says [AllowAnonymous].
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
    }

    private static Task ReadTokenFromCookie(MessageReceivedContext context)
    {
        context.Token = context.Request.Cookies[SessionService.CookieName];
        return Task.CompletedTask;
    }

    // The token can be up to an hour old, so the account decides and not the token.
    private static Task CheckAccount(TokenValidatedContext context)
    {
        var sessions = context.HttpContext.RequestServices.GetRequiredService<SessionService>();
        var user = sessions.FindUser(context.Principal!);
        if (user is null)
        {
            context.Fail("The account no longer exists");
            return Task.CompletedTask;
        }

        var identity = (ClaimsIdentity)context.Principal!.Identity!;
        foreach (var claim in SessionService.NameAndRole(user))
        {
            identity.TryRemoveClaim(identity.FindFirst(claim.Type));
            identity.AddClaim(claim);
        }
        return Task.CompletedTask;
    }
}
