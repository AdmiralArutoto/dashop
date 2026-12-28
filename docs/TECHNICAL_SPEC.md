# DASHOP: technical requirements

This document says how DASHOP is built. What it does is in `PRODUCT_SPEC.md`, and every screen element is in `COMPONENTS.md`.

If two documents disagree, the order is: `ASSIGNMENT.md`, then `PRODUCT_SPEC.md`, then this file. IDs such as `API-1` or `ST-5` point to `ASSIGNMENT.md`.

There is no earlier system to extend. DASHOP is built from scratch, and the Notifications page is part of it (UI-3).

## 1. Stack

| Part | Choice | Version |
| --- | --- | --- |
| API | ASP.NET Core with controllers | .NET 10 |
| Web | Angular, standalone components and signals | 22 |
| Messages | Kafka, one broker in KRaft mode | `apache/kafka:3.9.0` |
| Last 20 lists | Redis | `redis:7-alpine` |
| Live updates | SignalR | Part of ASP.NET Core |
| Accounts and stations | JSON files, no database | |
| Web server | nginx | `nginx:alpine` |

.NET 11 is out, but this project stays on .NET 10. Pin the versions below, because the newest packages need .NET 11.

| NuGet package | Version | Used for |
| --- | --- | --- |
| `Confluent.Kafka` | 2.16.0 | Producer and consumer (API-4) |
| `StackExchange.Redis` | 3.6.0 | Redis (API-4) |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | 10.0.16 | Login session |
| `Microsoft.Bcl.Cryptography` | 10.0.16 | Pinned only because `JwtBearer` brings in 10.0.2, which has a known vulnerability |
| `Microsoft.AspNetCore.OpenApi` | 10.0.16 | Describes the API |
| `Swashbuckle.AspNetCore.SwaggerUI` | 10.3.1 | The Swagger page. .NET 10 projects have none of their own |

| npm package | Version | Used for |
| --- | --- | --- |
| `@microsoft/signalr` | 10 | Live connection. Same major version as the server |
| `@fontsource/rubik`, `@fontsource/montserrat` | 6 | The design's fonts, served by us and not by Google |

No other packages without asking first. There is no UI library: the design has its own look, and plain CSS covers it.

## 2. Repository

One repository holds two projects, the API and the web app, and one compose file that starts everything. The tree shows where each part is, and the tables below it say what each part is for.

```
dashop/
├── api/
│   ├── Auth/
│   ├── Messages/
│   ├── Stations/
│   ├── Users/
│   ├── Storage/
│   ├── Program.cs
│   ├── Dockerfile
│   └── .dockerignore
├── web/
│   ├── src/
│   │   ├── app/
│   │   │   ├── pages/
│   │   │   ├── layout/
│   │   │   └── core/
│   │   └── tokens.css
│   ├── proxy.conf.json
│   ├── nginx.conf
│   ├── Dockerfile
│   └── .dockerignore
├── docs/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
├── AGENTS.md
└── CLAUDE.md
```

### Top level

| Path | What it is |
| --- | --- |
| `api/` | The ASP.NET Core API |
| `web/` | The Angular app |
| `docs/` | The specs, diagrams and design files |
| `docker-compose.yml` | Starts all five services |
| `.env.example` | Lists the secrets that everyone sets in their own `.env` |
| `.gitignore` | Keeps build output, local data and `.env` out of git |
| `README.md` | How to run DASHOP, the flow sketch and the stage 6 answer |
| `AGENTS.md`, `CLAUDE.md` | The working rules for Claude Code |

### Inside `api/`

Each feature has its own folder, with its controller, its logic and its data types together.

| Path | What it holds |
| --- | --- |
| `Auth/` | Login, logout, current user, token |
| `Messages/` | Notifications, system messages, producer, consumer, Redis lists, hub |
| `Stations/` | Stations, release rules, sample data |
| `Users/` | Accounts and their rules |
| `Storage/` | `JsonFile<T>`, which reads and writes the data files |
| `Program.cs` | Wiring only: services, login, middleware, routes |
| `Dockerfile` | Builds the API image |

### Inside `web/`

| Path | What it holds |
| --- | --- |
| `src/app/pages/` | One folder per page: login, notifications, stations, users, and `empty` for Home and Checks |
| `src/app/layout/` | What surrounds every page: page frame, message board, pop-ups. Also the card that stands in for an empty page |
| `src/app/core/` | What every page uses: session, guards, interceptor, live connection |
| `src/tokens.css` | The design's colours, fonts and sizes, copied from `docs/design` |
| `proxy.conf.json` | Passes API calls to the API in development |
| `nginx.conf` | Serves the app and passes API calls to the API in Docker |
| `Dockerfile` | Builds the web image |

Each project also has a `.dockerignore`, so that local files stay out of its image. In `api/` it lists `bin/`, `obj/`, `data/` and `appsettings.Secrets.json`. In `web/` it lists `node_modules/`, `dist/` and `.angular/`.

### How the two projects were created

Both projects already exist in the repository. They were created with:

```bash
dotnet new webapi --use-controllers --no-https -n Dashop.Api -o api
ng new web --style=css --ssr=false --skip-git --skip-tests --ai-config=claude-code --defaults
```

The example files were then deleted, the packages from section 1 were installed, and the API's port was set to 5000. Keep `web/CLAUDE.md`, because it holds Angular's own coding rules for version 22.

## 3. Services

One `docker-compose.yml` starts five services (DC-1).

| Service | Image | Host port | Waits for |
| --- | --- | --- | --- |
| `kafka` | `apache/kafka:3.9.0` | 9092 | |
| `kafka-ui` | `provectuslabs/kafka-ui` | 8080 | `kafka` healthy |
| `redis` | `redis:7-alpine` | 6379 | |
| `api` | `api/Dockerfile` | 5000, to 8080 in the container | `kafka` healthy, `redis` started |
| `web` | `web/Dockerfile` | 4200, to 80 in the container | `api` started |

- The `kafka` block is the one in DC-4, plus `KAFKA_LOG_DIRS: /var/lib/kafka/data`, a volume and a health check. The health check runs `/opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list`.
- The API has `stop_grace_period: 10s`. Some Docker setups give a container only 1 second to stop, and then the consumer is killed before its `Close()`.
- Three named volumes keep data after `docker compose down`: `kafka-data`, `redis-data` and `api-data`. `docker compose down -v` deletes them.

### Settings

All settings of the API come from environment variables in the compose file (DC-2). In development, the same settings come from `appsettings.Development.json`, except the key and the two passwords. Those come from `appsettings.Secrets.json`, which git ignores. If a required setting is missing, the API stops at startup and names it.

| Variable | In compose | In development |
| --- | --- | --- |
| `Kafka__BootstrapServers` | `kafka:29092` | `localhost:9092` |
| `Redis__ConnectionString` | `redis:6379,abortConnect=false` | `localhost:6379,abortConnect=false` |
| `Jwt__Key` | `${JWT_KEY:?…}`, at least 32 characters | A demo key |
| `Session__Minutes` | `60` | `60` |
| `Data__Folder` | `/data` | `data` |
| `Seed__AdminPassword` | `${ADMIN_PASSWORD:?…}` | A demo password |
| `Seed__UserPassword` | `${USER_PASSWORD:?…}` | A demo password |

The three secrets come from a `.env` file, which git ignores. `.env.example` lists them without values, and everyone copies it to `.env` and fills it in before the first start. The `:?` makes Compose stop and name the one that is missing. A plain `${ADMIN_PASSWORD}` would only print a warning, and the API would create the admin with an empty password, so that nobody could log in. This extra step doesn't meet ST-5 yet: see section 12, point 4.

### Images

- **`api`**: a multi-stage build. The `dotnet/sdk:10.0` stage copies the `.csproj`, restores, copies the rest and publishes. The `dotnet/aspnet:10.0` stage holds only the result.
- The API runs as the image's normal user, not as root. The Dockerfile must create `/data` and give it to that user before `USER $APP_UID`, or the API can't write its files to the volume.
- **`web`**: the `node:24-alpine` stage runs `npm ci` and `npm run build`. The `nginx:alpine` stage serves `dist/web/browser`.

### nginx

- Any path that is not a file returns `index.html`, so a deep link such as `/settings/users` works.
- `/api/` and `/hubs/` go to `http://api:8080`. The browser therefore sees one address, the session cookie works, and no CORS setup is needed.
- `/hubs/` also passes on the WebSocket `Upgrade` and `Connection` headers.
- The API address is held in a variable, with `resolver 127.0.0.11 valid=5s;`. Without this, nginx looks up the `api` name only once, and it loses the API when its container is replaced.

## 4. API

### Endpoints

Every endpoint needs a login unless the table says "Anyone". This is the default rule in `Program.cs`, so a forgotten attribute can't open an endpoint.

| Endpoint | Who | Request | Success |
| --- | --- | --- | --- |
| `POST /api/auth/login` | Anyone | `email`, `password` | 200, the current user, and the cookie |
| `POST /api/auth/logout` | Anyone | | 204, and the cookie is deleted |
| `GET /api/auth/me` | Logged in | | 200, the current user |
| `POST /api/notifications` | Admin | `title`, `body`, `severity` | 202, the notification |
| `GET /api/notifications` | Admin | | 200, up to 20, newest first |
| `GET /api/system-messages` | Logged in | | 200, up to 20, newest first |
| `GET /api/stations?list=blocked` or `released` | Logged in | | 200, that list |
| `POST /api/stations/release` | Logged in | `stationIds`, `hours` | 200, `{ "released": 2 }` |
| `GET /api/users` | Admin | | 200, all users |
| `POST /api/users` | Admin | The user's fields and `password` | 201, the user |
| `PUT /api/users/{id}` | Admin | The user's fields | 200, the user |
| `DELETE /api/users/{id}` | Admin | | 204 |
| `GET /openapi/v1.json` | Anyone | | 200, the API description that the Swagger page loads |

`POST /api/notifications` returns 202 and not 201, because Kafka has the message but the consumer has not saved it yet.

### JSON

- Names are in camelCase, times are UTC in ISO 8601, and IDs are GUIDs.
- `severity`, `role` and `kind` are sent as text, such as `"Critical"`. Put `[JsonConverter(typeof(JsonStringEnumConverter<Severity>))]` on the enum itself. SignalR and Kafka don't use the controllers' JSON settings, so a setting there would not reach them.
- For Kafka and Redis, use `JsonSerializerOptions.Web`.

```jsonc
// Notification: exactly the assignment's six fields (API-2)
{ "id": "…", "title": "…", "body": "…", "severity": "Warning", "createdAt": "2026-12-27T08:30:00Z", "sentBy": "Israel Israeli" }

// System message. kind: Released, Success or Error
{ "id": "…", "kind": "Released", "text": "2 Stations released", "createdAt": "…" }

// Station. secondsLeft is null on the blocked list, and switchDetails can be null
{ "id": "…", "mac": "…", "ip": "…", "switchDetails": "…", "operatingSystem": "…", "faculty": "…", "blockType": "acl", "secondsLeft": 3540 }

// User, also the current user. The password hash never leaves the API
{ "id": "…", "userName": "…", "firstName": "…", "lastName": "…", "email": "…", "role": "Admin" }
```

### Validation

| Field | Rule |
| --- | --- |
| Notification `title` | Required, up to 100 characters |
| Notification `body` | Required, up to 1,000 characters |
| `severity` | Required: Info, Warning or Critical |
| `hours` | 1 or 10 |
| `stationIds` | At least one. Unknown IDs are ignored |
| `userName`, `firstName`, `lastName` | Required, up to 50 characters |
| `email` | Required, a valid address |
| `password` | Required for a new user, at least 8 characters |
| `userName`, `email` | Unique, ignoring upper and lower case |

Spaces around names and emails are cut off before they are checked and saved. Otherwise "israel" and "israel " would be two users.

### Errors

Every error uses ASP.NET Core's standard format, `ProblemDetails`.

| Status | When |
| --- | --- |
| 400 | A field is wrong or already taken. `errors` lists the messages by field name. The names can start with a capital letter, so the web app compares them without case |
| 401 | Not logged in, the session ended, or the login details are wrong |
| 403 | Logged in, but not an Admin |
| 404 | No such user |
| 409 | An admin tries to remove their own account or their own Admin role, or no Admin would be left. The last check runs while saving, because two admins could remove each other at the same moment |
| 503 | Kafka can't take the notification, or Redis can't be read |
| 500 | Anything else. The details go to the log, not to the browser |

### Swagger

- The page is at `http://localhost:5000/swagger`, in development and in Docker.
- To call a protected endpoint, first run `POST /api/auth/login` there. The browser then keeps the cookie.
- In `Program.cs`, `UseSwaggerUI` comes before `UseAuthentication` and `UseAuthorization`. After them, the page itself would need a login.

## 5. Login and session

- **Password check:** `PasswordHasher<User>`, which comes with ASP.NET Core. A wrong email and a wrong password both return 401 with "Wrong email or password".
- **Token:** a JWT signed with HMAC-SHA256 and `Jwt__Key`. It holds the user's ID, name and role. The issuer and audience checks are off, because only this API signs tokens with this key.
- **Cookie:** the token is stored in `dashop_session`, with `HttpOnly`, `SameSite=Strict` and `Secure` when the request is HTTPS. Set `MaxAge`, not `Expires`, because the clocks of the browser and the container can differ.
- **Length:** `Session__Minutes`, 60 by default. Nothing extends it. `ClockSkew` is zero, because the default accepts a token for 5 minutes after it ended.
- **Reading the token:** `JwtBearer` looks for a header by default. `OnMessageReceived` takes the token from the cookie.
- **Check on every call:** `OnTokenValidated` finds the account by ID. If it is gone, the call returns 401. If it exists, the current name and role replace the ones in the token.
- **Live connection:** the browser sends the same cookie to the hub. `CloseOnAuthenticationExpiration = true` closes the connection when the session ends. Without it, a page keeps receiving messages after its session is over.
- **First accounts:** if `users.json` doesn't exist, the API creates `admin@dashop.local` (Admin, user name `admin`, Israel Israeli) and `user@dashop.local` (User, user name `user`, Sample User), with the `Seed__` passwords.

## 6. Messages

### Topics, lists and events

| | Notifications | System messages |
| --- | --- | --- |
| Kafka topic | `admin-notifications` | `system-messages` |
| Redis list | `dashop:notifications` | `dashop:system-messages` |
| Hub event | `Notification` | `SystemMessage` |

- Each topic has one partition, so its messages stay in order.
- At startup, the API creates any missing topic. If Kafka isn't ready, it tries again every 3 seconds, and the rest of the API works meanwhile. The consumer subscribes only after the topics exist.

### Producer

- One producer serves the whole app, as a singleton.
- `MessageTimeoutMs = 5000`. The default is 5 minutes, so "Send" would seem to hang when Kafka is down.
- **Notifications** are awaited. If Kafka doesn't confirm, the API returns 503.
- **System messages** are not awaited. The action has already succeeded, so a failure is only logged.

### Consumer

One `BackgroundService` reads both topics (CON-1). The settings are:

```csharp
GroupId = "dashop-api",
AutoOffsetReset = AutoOffsetReset.Earliest,   // a new group starts from the first message
EnableAutoOffsetStore = false                 // we decide when a message counts as done
```

For each message, in this order:

1. Read the JSON. If it can't be read, or a field is missing, log a warning and go to step 3.
2. Save it with `LPUSH`, then `LTRIM` to 20 (CON-2). Any exception from Redis counts as "Redis is down": log it, wait 5 seconds, `Seek` back to the same message and start again.
3. Call `StoreOffset`. From here, the message counts as done.
4. Write a log line with the topic, the offset and the message ID (CON-3).
5. Push it to every open screen through `IHubContext` (BO-1).

- An unexpected error is logged, and the loop goes on. An exception that leaves `ExecuteAsync` would stop the whole API.
- When the API stops, the consumer calls `Close()`. Kafka then knows at once that it left, and the next start continues within seconds.

### Hub

- One hub at `/hubs/messages`. It only sends, and clients call nothing on it.
- It is typed: `Hub<IMessagesClient>`, with the methods `Notification` and `SystemMessage`.

### System messages

| Kind | Text | Sent when |
| --- | --- | --- |
| `Released` | "1 Station released" or "2 Stations released" | Stations were released |
| `Success` | "User israel was added", "… was updated" or "… was removed" | A user changed |
| `Error` | "Releasing stations failed" or "Changing a user failed" | Saving a change failed. The API also returns 500 |

## 7. Data files

`JsonFile<T>` handles one file with a list, and there is one instance per file.

- It reads the file once and keeps the list in memory.
- Changes run one at a time, behind a `SemaphoreSlim`. Two requests at the same moment can't overwrite each other.
- A change is made on a copy. The copy is written to a temporary file, which then replaces the real one. A crash in the middle can't leave half a file, and a failed write changes nothing.

### Stations

- A station has `releasedUntil`, a time or nothing. It counts as released while that time is in the future. The automatic return therefore needs no timer: the next reload simply finds it blocked.
- The API sends `secondsLeft` and not the end time. The browser counts down from there, so a difference between the two clocks doesn't matter.
- `stations.json` starts with about 30 sample stations. A few are already released, one with 2 minutes left.

## 8. Web app

| Path | Page | Who |
| --- | --- | --- |
| `/login` | Login | Anyone |
| `/stations` | Stations. The first page after login | Logged in |
| `/settings/users` | Users | Admin |
| `/settings/notifications` | Notifications | Admin |
| `/home`, `/checks` | Empty pages | Logged in |
| `/settings/preferences`, `/settings/logs` | Empty settings pages | Logged in |
| `/settings/roles` and six more | Empty settings pages | Admin |

The settings menu and its routes both come from the list in `layout/settings-pages.ts`. A page is only for admins unless the list says `forUsers`, and it is empty until the list says how to `load` it. `/settings` itself opens Users for an Admin and Preferences for a User.

- **Coding rules:** `web/CLAUDE.md`, from Angular itself.
- **State:** signals. What several parts share is in a service, such as the session and the message board. What only one page needs stays in that page. No state library.
- **Session:** on start, the app calls `GET /api/auth/me` once, before the first page opens. A guard sends a visitor without a session to `/login`. Another one sends a User from the settings pages for admins to `/settings`.
- **401:** one HTTP interceptor clears the session, stops the live connection and opens `/login`. It ignores the login call itself.
- **403:** the role was taken away. The interceptor loads the session again. Someone who is no longer an Admin then sees the settings of a User, and leaves a page that is only for admins.
- **Changed accounts:** when a `Success` message arrives, every open page loads its session again. A new role or a removed account then shows at once, and not only at the next action.
- **Loading, empty and error:** every list shows all three states.
- **Refresh on Stations:** one timer in the page, once a second. It moves the countdowns on, and it reloads the list when the interval is over or a countdown has ended. It stops when the page closes. Ticked rows, search and sorting stay.

### Live connection

- One connection per open page. It starts after login and stops at logout.
- One loop of our own keeps it open: it tries at once, after 2 and 5 seconds, and then every 10, and it never gives up. SignalR's own `withAutomaticReconnect` gives up after four tries, and it doesn't cover the first connection.
- After each failure, the app calls `GET /api/auth/me`. A 401 means that the session ended, and the interceptor opens `/login`. Any other failure means that the API is away, and the retries go on.
- After every connect, the message board loads its list again. A message that arrives in the meantime isn't lost: loaded and pushed messages are merged by ID.

### Look

Design files are in `docs/design`:

- `screens/` has the screenshots. They are 1:1, so one pixel in the picture is one CSS pixel.
- `tokens.css` has the colours, fonts, spacing and sizes. Don't write a colour by hand.
- `css/` has the design's exported CSS. It is long, so search in it and don't copy its absolute positions.
- `icons/` has every icon as an SVG. One small icon component shows them as a CSS mask, so that they take the text colour. An `<img>` would always show them in black.
- `art/` has the logo in white and in colour, and the planets of the Login page.

What the design doesn't settle:

- Some icons were missing from the Figma export or came out as plain squares. Fourteen of the icons are from Feather Icons (free, MIT license), and `segments` and `forescout` are redrawn from the screenshots.
- The profile photo wasn't exported. The default picture is `user.svg` on a soft blue circle.
- The Notifications page has no design at all. It uses the look of the Users page: the same card, table, fields and buttons.
- Two colours are darker than in Figma, where the text is too hard to read (WCAG AA): the green countdown (`--color-success-text`) and the red "Remove" button (`--color-danger-strong`).

## 9. Development

Kafka and Redis run in Docker. The API and the web app run directly, so a change shows at once.

```bash
docker compose up -d kafka kafka-ui redis
dotnet watch --project api        # http://localhost:5000
cd web && npm start               # http://localhost:4200
```

- `launchSettings.json` sets the API to `http://localhost:5000`.
- `npm start` runs `ng serve --proxy-config proxy.conf.json`. The proxy sends `/api` and `/hubs` to port 5000, with `"ws": true` for `/hubs`.
- Stop the `api` and `web` containers first. They use the same ports, and two running APIs share the consumer group, so each message reaches only one of them.

## 10. Build plan

One task at a time, in this order. Each task ends with its check passing, and then a commit (ST-0).

| # | Task | Done when | Covers |
| --- | --- | --- | --- |
| 1 | Compose file with `kafka`, `kafka-ui` and `redis` | A message sent from the CLI shows in Kafka UI | ST-1, DC-3, DC-4 |
| 2 | Data files, first accounts, login, logout, current user, Swagger | In Swagger, `me` returns 401, and after login it returns the admin | |
| 3 | Producer and `POST /api/notifications` | A message sent from Swagger shows in Kafka UI. With Kafka stopped, sending returns 503 after about 5 seconds | ST-2, API-1, API-2 |
| 4 | Consumer, Redis list and `GET /api/notifications` | A message sent with POST comes back in GET. Plain text typed in the CLI is skipped | ST-3, F-1, API-3, CON-1 to CON-3 |
| 5 | Hub, and the push after saving | The API log shows the save and then the push | BO-1 |
| 6 | Design tokens, Login page, page frame, guards and interceptor | Login and logout work, and a reload keeps the session | UI-3 |
| 7 | Notifications page | A message sent from the page shows in the table | ST-4, G-1, G-2, UI-1, UI-2 |
| 8 | Live connection and pop-ups | Sending in one browser shows a pop-up in a second one. The connection comes back after an API restart | BO-2 to BO-4 |
| 9 | Two Dockerfiles, nginx, `api` and `web` in compose, and `.env.example` | In a new folder, `git clone`, a filled-in `.env` and `docker compose up --build` give a working system | ST-5, G-3, F-2, DC-1, DC-2, SUB-1 |
| 10 | Break test and README | The README has everything in SUB-2 | ST-6, SUB-2 |
| 11 | Stations: API and page | A release moves stations, and one returns by itself | |
| 12 | Users: API and page, and the User role on screen | A User can't open Users or Notifications, and calling the API directly returns 403 | |
| 13 | System messages and the message board | A release in one browser shows on the board in another | |
| 14 | Items marked Later | | EX-1 |

Tasks 1 to 10 complete the assignment and its bonus (steps 1 and 2 in the product spec). Tasks 11 to 13 complete version 1 (steps 3 and 4). API-4 is covered by the packages in section 1, and PR-1 to PR-3 are about the presentation.

In the README, the developer writes the flow sketch and the stage 6 answer, because the assignment asks for them in your own words.

### Break test (ST-6)

```bash
docker compose stop api
docker compose exec kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server localhost:9092 --topic admin-notifications
# paste three lines like this one, with a different id and title, then press Ctrl+D
{"id":"00000000-0000-0000-0000-000000000001","title":"One","body":"Sent while the API was down","severity":"Info","createdAt":"2026-12-27T10:00:01Z","sentBy":"CLI"}
docker compose start api
```

- All six fields are needed, or the consumer skips the message.
- To see the waiting messages, run `/opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group dashop-api` in the `kafka` container while the API is stopped. In the row of `admin-notifications`, `LAG` shows 3.
- Use `stop` and not `kill`. After a `kill`, Kafka waits about 45 seconds before it gives the messages to the restarted API.

## 11. Known limits

- **A message can appear twice.** `StoreOffset` only marks a message in memory, and Kafka hears about it up to 5 seconds later. If the API crashes in between, it saves the messages from those seconds again after the restart.
- **A removed user's open page** closes when the board message about it arrives. If that message is lost, because Kafka is down, the page still gets pop-ups until the next action, or until the session ends. The API checks the account on calls, not on the open live connection.
- **A notification that arrives while an Add, Edit or Remove pop-up is open** lies under its dark layer, and can only be closed after it.
- **Local demo only.** There is no HTTPS.
- **Port 5000 on a Mac** is often taken by AirPlay Receiver, and then the API can't start. The README has to say how to turn it off (search for it in System Settings).
- **A warning about "DataProtection" keys** appears in the API log at startup. Nothing in DASHOP uses those keys, so it can be ignored.
- **Two copies of the API** (EX-1, Later) break in four places:
  - Both copies want port 5000 on the host, so the second one doesn't start.
  - One partition feeds one consumer, so only the screens connected to that copy get the pop-up. The usual fix is SignalR's Redis backplane.
  - SignalR's first request and its WebSocket can reach different copies. The usual fix is to use WebSockets only and skip the first request.
  - Each copy keeps its own users and stations in memory.

## 12. Choices to confirm

Each one has a default that applies unless it is changed.

1. **Controllers or minimal APIs.** Default: controllers. The role that each endpoint needs is written above its method, and many existing .NET projects use them. If the team uses minimal APIs, switching early is easy.
2. **Automated tests.** The assignment doesn't ask for them. Default: none in version 1, and each task has a check by hand. If time is left, the first ones to add are for the release and own-account rules.
3. **Length limits.** The product spec sets none. Default: 100 characters for a title and 1,000 for the content.
4. **Secrets in the repository.** None, not even demo values. They come from `.env` (decided on 27 December 2026). **Still open, and needed before the assignment is handed in:** how a clean clone starts with no manual step (ST-5), and what the README says about the two logins.
5. **Swagger inside Docker.** Default: on, so that a reviewer can try the API. A real system would turn it off.
