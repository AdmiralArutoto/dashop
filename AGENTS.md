# DASHOP

A web system for managing blocked network stations. Admins send notifications that travel through Kafka and Redis and pop up live on every open screen. ASP.NET Core API in `api/`, Angular app in `web/`, all started by one `docker-compose.yml`.

## Documents

Read the parts that matter for the task before you write code.

| File | What it settles |
| --- | --- |
| `docs/PRODUCT_SPEC.md` | What the product does |
| `docs/TECHNICAL_SPEC.md` | How it is built, and the build plan |
| `docs/COMPONENTS.md` | Every screen element, with its priority |
| `docs/design/` | Screenshots, icons, `tokens.css` and exported CSS |

If two of them disagree, the higher row wins. Say so, and don't pick silently. If something is not in any of them, ask.

## How to work

- Do one task from the build plan at a time (`docs/TECHNICAL_SPEC.md`, section 10). Don't start the next one early.
- Before writing, list the files you will add or change and why. Wait for a yes.
- Write the simplest code that meets the spec. No extra layers, interfaces, options or packages for later. Ask before adding any package.
- Finish by running the task's "Done when" check yourself, and show the result. If you couldn't run it, say so.
- Then stop. Commit only after the developer says yes, one commit per task, with a short message such as `Add notification producer`.
- The passwords and the key in `docker-compose.yml` are demo values and public on purpose. Never commit a real one, and never commit `appsettings.Secrets.json`. Never run `docker compose down -v` without asking, because it deletes the data.

## Commands

```bash
docker compose up -d kafka kafka-ui redis   # infrastructure for development
dotnet watch --project api                  # API on http://localhost:5000, Swagger at /swagger
cd web && npm start                         # web app on http://localhost:4200
docker compose up --build                   # everything in Docker
docker compose logs -f api                  # read the logs first when something breaks
```

Before you call a task done, `dotnet build api` and `npm run build` in `web/` must pass with no warnings.

## C# rules

- `Program.cs` only wires things together. Logic lives in the folder of its feature.
- Controllers stay thin: check the input, call a service, return a result.
- Use `record` for data, constructor injection for services, and `async` all the way. Never use `.Result` or `.Wait()`.
- Requests run in parallel. Shared data changes only through `JsonFile<T>`.
- Return errors as `ProblemDetails`. Catch only what you can handle, and never swallow an exception without a log line.
- Log with named values: `log.LogInformation("Saved {Id}", id)`. Never log a password, a token or a cookie.

## Angular rules

- Follow `web/CLAUDE.md`, which holds Angular's own rules for version 22.
- Pages in `pages/`, frame parts in `layout/`, shared services in `core/`.
- Only services call the API. Components read signals.
- Colours, fonts and sizes come from `tokens.css`. Never write a colour by hand.
- Screens are matched to the screenshots in `docs/design/screens`.

## Easy to get wrong

- Kafka is `kafka:29092` between containers and `localhost:9092` from the host.
- The producer needs `MessageTimeoutMs = 5000`, or sending hangs for 5 minutes when Kafka is down.
- Call `StoreOffset` only after Redis has the message. Otherwise, a crash loses it.
- A message that can't be read is logged and skipped. It must not stop the consumer.
- Put enum converters on the enum type, because SignalR and Kafka don't use the controllers' JSON settings.
- `UseSwaggerUI` comes before `UseAuthentication`.
- Package versions stay as pinned in the technical spec. The newest ones need .NET 11.
