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

2. Start everything:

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
| `admin@dashop.local` | `demo-admin` | Admin: can do everything, including sending notifications and managing users |
| `user@dashop.local` | `demo-user` | User: releases stations and gets the pop-ups |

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

The two passwords in `docker-compose.yml` are used only when the accounts are created. If you change them there, run the second command before the next start.

### If it doesn't start

- **The API stops at once:** run `docker compose logs api`. The first error names the setting that is wrong, such as a `Jwt:Key` with fewer than 32 characters.
- **"address already in use":** another program uses port 4200, 5000, 6379, 8080 or 9092. On a Mac, port 5000 often belongs to AirPlay Receiver. Search for it in System Settings, and turn it off.

## How a message travels

```
Send:  page --POST--> API --> Kafka (admin-notifications)
                                |
                                v
                       consumer in the API --> Redis (last 20)
                                |
                                +--SignalR--> pop-up on every open page

Show:  page --GET---> API --> Redis
```

An admin fills in the form and presses "Send". The API checks that they are an admin and that the input is valid. Then it adds the id, the time and the name of the sender, writes the message to Kafka and waits until Kafka confirms it. Only then does the page say "Notification sent". If Kafka doesn't answer within about 5 seconds, sending fails, and the text stays in the form.

A consumer runs in the background of the same API. It takes the message from Kafka and saves it in a Redis list, which keeps the last 20. After that, it sends the message to every open page over SignalR, and the pop-up appears. The "Show messages" button reads only from Redis, never from Kafka.

So sending and saving are separate steps. If Redis is down, sending still works: the message waits in Kafka and is saved later.

## The break test

What happens to messages that are sent while the API is stopped?

Nothing is lost. I stopped the API and sent three messages from the command line. They waited in Kafka, and the lag showed 3. A few seconds after I started the API again, the lag was 0, and all three were in the table, in the right order.

They weren't lost because Kafka writes every message to its own disk, whether somebody reads it or not. Only the reader was gone.

The API also knew where to go on. Every message in a topic has a number, its offset. Our consumer belongs to a consumer group, and Kafka stores the next offset to read for that group. After the restart, the consumer joined the same group and went on from there. So it didn't skip the three messages, and it didn't read the older ones again.

The pop-ups can be missing in this test. A page needs a moment to reconnect after the start, and a pop-up is only sent once. The messages are still in the table.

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

## Project structure

```
dashop/
├── docker-compose.yml       starts all five services
├── api/                     the ASP.NET Core API
│   ├── Program.cs           startup: settings, services, order of the request steps
│   ├── Auth/                login, session cookie, token
│   ├── Messages/            Kafka producer and consumer, Redis lists, SignalR hub
│   ├── Stations/            list and release stations, sample data
│   ├── Users/               accounts and roles
│   ├── Storage/             reads and writes the JSON data files
│   └── Dockerfile
├── web/                     the Angular app
│   ├── src/app/
│   │   ├── core/            session, guards, API calls, live connection
│   │   ├── layout/          header, menus, message board, pop-ups
│   │   └── pages/           login, notifications, stations, users
│   ├── src/tokens.css       colours, fonts and sizes of the design
│   ├── public/              icons and pictures
│   ├── nginx.conf           serves the app, passes /api and /hubs to the API
│   └── Dockerfile
└── docs/                    product spec, technical spec, components
    ├── diagrams/            the drawings in the product spec
    └── design/              screenshots, icons and CSS from the design
```

## Development

Kafka and Redis run in Docker. The API and the web app run directly, so that a change shows at once. You need the .NET 10 SDK and Node 24, version 24.15 or newer.

1. Create `api/appsettings.Secrets.json`, which git ignores. Without Docker, the API takes its key and the two passwords from there:

   ```json
   {
     "Jwt": { "Key": "any random text with at least 32 characters" },
     "Seed": { "AdminPassword": "your admin password", "UserPassword": "your user password" }
   }
   ```

2. Start Kafka and Redis. The API and the web app use the same ports here as in Docker, so stop their containers:

   ```bash
   docker compose up -d kafka kafka-ui redis
   docker compose stop api web
   ```

3. Start the API:

   ```bash
   dotnet watch --project api
   ```

4. Start the web app in another terminal:

   ```bash
   cd web
   npm install
   npm start
   ```

## Known limits

- **The passwords and the key are public.** They are demo values in `docker-compose.yml`, so that the system starts without any setup. Anyone who knows the key can log in as any account, so it must not run on a server like this.
- **It is a local demo.** There is no HTTPS.
- **Some pages are empty on purpose.** Home, Checks, nine settings pages and the "Advanced" tab are in the design, but only as a menu item or a tab. They open and say that they are empty for now.
- **A pop-up is live only.** A screen that isn't connected when the API pushes a notification doesn't show it later. The notification is still in the table.

## More

- [What the product does](docs/PRODUCT_SPEC.md)
- [How it is built, and why](docs/TECHNICAL_SPEC.md)
