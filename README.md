# DASHOP

A web system for managing blocked network stations. An admin writes a notification, it travels through Kafka and Redis, and it pops up live on every open screen.

- **Notifications** is the assignment's "System messages" screen: a form, the "Show messages" button and a table.
- **Stations** lists the blocked stations and releases them for 1 or 10 hours. After that, they are blocked again by themselves.
- **Users** manages the accounts, with two roles.
- **The message board** shows live what the system did, such as "2 Stations released".

It is built with Angular 22, ASP.NET Core on .NET 10, Kafka, Redis, SignalR and nginx, and all of it runs in Docker.

## Run it

You need Git and Docker with Docker Compose, and nothing else. On Windows, use PowerShell, not Git Bash.

1. Get the code:

   ```bash
   git clone https://github.com/AdmiralArutoto/dashop.git
   cd dashop
   ```

2. Create your settings file, and fill in its three values. This is the only manual step. The file explains each value, and git ignores it.

   ```bash
   cp .env.example .env
   ```

3. Start everything:

   ```bash
   docker compose up --build
   ```

   This terminal now shows the logs, and Ctrl+C stops everything. For any other command, open a second terminal in the same folder.

The first start downloads the images and takes a few minutes. Then open:

| Address | What it is |
| --- | --- |
| http://localhost:4200 | DASHOP |
| http://localhost:5000/swagger | The API, for trying it by hand. Log in there first, with `POST /api/auth/login` |
| http://localhost:8080 | Kafka UI, which shows the topics and their messages |

Two accounts exist from the first start:

| Email | Password | Role |
| --- | --- | --- |
| `admin@dashop.local` | Your `ADMIN_PASSWORD` from `.env` | Admin: can do everything, including sending notifications and managing users |
| `user@dashop.local` | Your `USER_PASSWORD` from `.env` | User: releases stations and gets the pop-ups |

**Try it:** log in as the admin in one window and as the user in another. The second one has to be a private window or a different browser, because all normal windows of a browser share one login.

- Open the gear icon and then Notifications as the admin, and send a notification. It pops up in both windows.
- Release a station as the user. The message board shows it in both windows.
- Open the gear icon as the user. "Settings" has two pages. Then change the role of the user to Admin in the other window: it becomes "Admin settings", with all eleven pages.

### Stop it

To stop everything and keep the accounts and messages:

```bash
docker compose down
```

To delete them too, so that the next start begins from zero:

```bash
docker compose down -v
```

The two passwords are used only when the accounts are created. If you change them in `.env` later, run the second command before the next start.

### If it doesn't start

- **"required variable JWT_KEY is missing a value":** `.env` is missing, or one of its values is empty.
- **The API stops at once:** run `docker compose logs api`. The first error names the setting that is wrong, such as a `JWT_KEY` with fewer than 32 characters.
- **"address already in use":** another program uses port 4200, 5000, 6379, 8080 or 9092. On a Mac, port 5000 often belongs to AirPlay Receiver. Search for it in System Settings, and turn it off.

## How a message travels

*Still to be written.*

## The break test

What happens to messages that are sent while the API is stopped?

*Still to be written.*

### Repeat it

Start the system, and send at least one notification from the page. Without that, step 3 shows no `LAG`.

1. Stop the API, and open a prompt that writes straight to the Kafka topic. The page in the browser can't send now, because it sends through the API:

   ```bash
   docker compose stop api
   docker compose exec kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server localhost:9092 --topic admin-notifications
   ```

2. Paste these three lines, press Enter once, and then Ctrl+D. Every line becomes a message, even an empty one:

   ```json
   {"id":"00000000-0000-0000-0000-000000000001","title":"One","body":"Sent while the API was down","severity":"Info","createdAt":"2026-12-27T10:00:01Z","sentBy":"CLI"}
   {"id":"00000000-0000-0000-0000-000000000002","title":"Two","body":"Sent while the API was down","severity":"Info","createdAt":"2026-12-27T10:00:02Z","sentBy":"CLI"}
   {"id":"00000000-0000-0000-0000-000000000003","title":"Three","body":"Sent while the API was down","severity":"Info","createdAt":"2026-12-27T10:00:03Z","sentBy":"CLI"}
   ```

3. See them wait in the row of `admin-notifications`. `LAG` is the number of messages that the API hasn't read yet:

   ```bash
   docker compose exec kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group dashop-api
   ```

4. Start the API again. After a few seconds, `LAG` is 0, and "Show messages" lists all three:

   ```bash
   docker compose start api
   ```

## Two copies of the API

What happens with `docker compose up --scale api=2`?

**It doesn't start.** Both copies want port 5000 on your computer, and only one of them can have it. The second copy fails, and then the web app isn't started either.

To try it anyway, delete the line `ports: ["5000:8080"]` under `api` in `docker-compose.yml`. The page still works, because nginx reaches the API inside Docker. This is what happened then:

| | What happened | Why |
| --- | --- | --- |
| **Messages** | Six notifications were sent through both copies. None was lost, and each was saved once, all by the same copy | Both copies are in the consumer group `dashop-api`, and Kafka gives a partition to only one consumer of a group. The topic has one partition, so the second copy waits. When the first one was stopped, it took over after 5 seconds |
| **Pop-ups** | Only 9 of 23 open pages showed them | A copy knows only the pages that are connected to it. The copy that reads from Kafka pushes to its own pages, and the others hear nothing |
| **Live connection** | 7 of 30 attempts failed | It starts with two requests, and nginx can send them to different copies. The copy that gets the second request then doesn't know the connection. The page tries again until it works |
| **Accounts and stations** | Six users were added, and every answer said that it worked. After a restart, only four of them were left | Each copy reads the files once, when it starts, and then keeps its own list. When it saves, it writes its whole list, and with that it removes what the other copy has added |

So Kafka and Redis can deal with a second copy. The problem is everything that a copy keeps in its own memory: its connections, its accounts and its stations.

This isn't fixed, and DASHOP is meant to run with one copy. These changes would fix it:

- **Port:** no fixed port for the API, because the browser only needs nginx.
- **Pop-ups:** SignalR's Redis backplane. Every push then goes through Redis to all copies, and each copy passes it on to its own pages.
- **Live connection:** only WebSockets, without the first request.
- **Accounts and stations:** a database that both copies share, instead of files.

## Development

Kafka and Redis run in Docker. The API and the web app run directly, so that a change shows at once. You need the .NET 10 SDK and Node 24, version 24.15 or newer.

1. Create `.env` as above, because Compose reads it even when you start only some of the services.
2. Create `api/appsettings.Secrets.json`, which git ignores:

   ```json
   {
     "Jwt": { "Key": "any random text with at least 32 characters" },
     "Seed": { "AdminPassword": "your admin password", "UserPassword": "your user password" }
   }
   ```

3. Start Kafka and Redis. The API and the web app use the same ports here as in Docker, so stop their containers:

   ```bash
   docker compose up -d kafka kafka-ui redis
   docker compose stop api web
   ```

4. Start the API:

   ```bash
   dotnet watch --project api
   ```

5. Start the web app in another terminal:

   ```bash
   cd web
   npm install
   npm start
   ```

## Known limits

- **Creating `.env` is a manual step.** That keeps every password and key out of git.
- **It is a local demo.** There is no HTTPS.
- **Some pages are empty on purpose.** Home, Checks, nine settings pages and the "Advanced" tab are in the design, but only as a menu item or a tab. They open and say that they are empty for now.
- **A message can appear twice.** The API tells Kafka every 5 seconds how far it has read. If it crashes in between, it saves the messages of those seconds again.
- **A pop-up is live only.** A screen that isn't connected when the API pushes a notification doesn't show it later. The notification is still in the table.
- **Only one copy of the API works.** With two, pop-ups and even saved accounts get lost. [Two copies of the API](#two-copies-of-the-api) explains why.

## More

- [What the product does](docs/PRODUCT_SPEC.md)
- [How it is built, and why](docs/TECHNICAL_SPEC.md)
