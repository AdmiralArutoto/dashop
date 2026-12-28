using Dashop.Api.Auth;
using Dashop.Api.Messages;
using Dashop.Api.Stations;
using Dashop.Api.Storage;
using Dashop.Api.Users;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// Passwords and keys for development. Git ignores this file, and environment variables still win over it.
config.AddJsonFile("appsettings.Secrets.json", optional: true).AddEnvironmentVariables();

// Before the accounts are created, so that a missing or short key stops the API before it saves anything.
builder.Services.AddLogin(config);

var dataFolder = config.GetRequiredSection("Data:Folder").Value!;
var users = await JsonFile<User>.OpenAsync(Path.Combine(dataFolder, "users.json"), () => FirstUsers.Create(config));
var stations = await JsonFile<Station>.OpenAsync(Path.Combine(dataFolder, "stations.json"), SampleStations.Create);

var kafka = new KafkaSettings(config.GetRequiredSection("Kafka:BootstrapServers").Value!);
var redis = await ConnectionMultiplexer.ConnectAsync(config.GetRequiredSection("Redis:ConnectionString").Value!);

builder.Services.AddSingleton(users);
builder.Services.AddSingleton(stations);
builder.Services.AddSingleton(kafka);
builder.Services.AddSingleton<IConnectionMultiplexer>(redis);
builder.Services.AddSingleton<MessageProducer>();
builder.Services.AddSingleton<MessageStore>();
builder.Services.AddSingleton<StationService>();
builder.Services.AddSingleton<UserService>();
builder.Services.AddHostedService<MessageConsumer>();
builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();

var app = builder.Build();

// Every error is returned as ProblemDetails.
app.UseExceptionHandler(); // Catches crashes further down
app.UseStatusCodePages();  // Gives empty errors a body

// Before the login check, or the Swagger page itself would need a login.
app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "DASHOP"));

app.UseAuthentication();
app.UseAuthorization();

app.MapOpenApi().AllowAnonymous();
app.MapControllers();
// Closes a live connection when its session ends. Without this, the page would keep receiving messages.
app.MapHub<MessagesHub>("/hubs/messages", options => options.CloseOnAuthenticationExpiration = true);

app.Run();
