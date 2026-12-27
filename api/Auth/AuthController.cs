using System.ComponentModel.DataAnnotations;
using Dashop.Api.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dashop.Api.Auth;

public record LoginRequest([Required] string Email, [Required] string Password);

[ApiController]
[Route("api/auth")]
public class AuthController(SessionService sessions, SessionSettings settings) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public ActionResult<UserView> Login(LoginRequest request)
    {
        var user = sessions.CheckPassword(request.Email, request.Password);
        if (user is null)
        {
            return Problem(statusCode: StatusCodes.Status401Unauthorized, detail: "Wrong email or password");
        }

        Response.Cookies.Append(SessionService.CookieName, sessions.CreateToken(user), new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Strict,
            Secure = Request.IsHttps,
            MaxAge = settings.Length
        });
        return UserView.From(user);
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    public IActionResult Logout()
    {
        Response.Cookies.Delete(SessionService.CookieName);
        return NoContent();
    }

    [HttpGet("me")]
    public ActionResult<UserView> Me()
    {
        var user = sessions.FindUser(User);
        return user is null ? Unauthorized() : UserView.From(user);
    }
}
