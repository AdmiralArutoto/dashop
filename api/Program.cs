using Dashop.Api.Auth;
using Dashop.Api.Messages;
using Dashop.Api.Storage;
using Dashop.Api.Users;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// Passwords and keys for development. Git ignores this file, and environment variables still win over it.
config.AddJsonFile("appsettings.Secrets.json", optional: true).AddEnvironmentVariables();

var dataFolder = config.GetRequiredSection("Data:Folder").Value!;
var users = await JsonFile<User>.OpenAsync(Path.Combine(dataFolder, "users.json"), () => FirstUsers.Create(config));

var kafkaAddress = config.GetRequiredSection("Kafka:BootstrapServers").Value!;

builder.Services.AddSingleton(users);
builder.Services.AddSingleton(_ => new MessageProducer(kafkaAddress));
builder.Services.AddLogin(config);
builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();

var app = builder.Build();

// Every error is returned as ProblemDetails.
app.UseExceptionHandler();
app.UseStatusCodePages();

// Before the login check, or the Swagger page itself would need a login.
app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "DASHOP"));

app.UseAuthentication();
app.UseAuthorization();

app.MapOpenApi().AllowAnonymous();
app.MapControllers();

app.Run();
