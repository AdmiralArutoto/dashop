# Assignment requirements: Docker, Kafka and Redis

This file is the source of truth for what the take-home assignment asks for. It is an English translation of the requirements in the original Hebrew PDF, "משימה: Docker, Kafka ו-Redis – הנחיות" (5 pages).

- It holds only what the PDF says. Our own decisions are in the product spec.
- If this file and the PDF disagree, the PDF wins.
- Each requirement has an ID, so other documents, commits and tests can point to it.
- One name differs: the PDF's "System messages" screen is the Notifications page in the product spec. In the spec, "system messages" means the message board.
- The PDF's learning schedule, course list and rules for using AI are left out.

## 1. Goal

- **G-1** Add a "System messages" screen ("הודעות מערכת") to the management system built in the previous assignment.
- **G-2** An admin writes a message and sends it. The message goes through Kafka and is saved in Redis. The "Show messages" button ("הצג הודעות") shows the latest messages.
- **G-3** At the end, the whole system (Angular, C# API, Kafka and Redis) starts with one command: `docker compose up`.

## 2. Message flow

```
Send:   Angular --POST--> C# API (producer) --> Kafka (admin-notifications) --> Consumer (BackgroundService) --LPUSH + LTRIM--> Redis
Show:   Angular --GET---> C# API --> Redis (last 20 messages)
Bonus:  Consumer --SignalR push--> Angular (toast on the main screen)
```

- **F-1** The "Show messages" button does not read from Kafka. A consumer that runs in the background on the server reads each message from Kafka and saves it in Redis, and the button reads from Redis.
- **F-2** All five services run in one Docker Compose file.

## 3. Angular screen

- **UI-1** A form with a title, content and a severity (`Info` / `Warning` / `Critical`), and a "Send" button ("שלח").
- **UI-2** A "Show messages" button ("הצג הודעות") and a table of the last 20 messages.
- **UI-3** The screen is part of your existing management system, not a new application.

## 4. C# API

- **API-1** `POST /api/notifications` is the producer. It sends the message as JSON to a topic named `admin-notifications`.
- **API-2** The message fields are `id`, `title`, `body`, `severity`, `createdAt` and `sentBy`.
- **API-3** `GET /api/notifications` returns the last 20 messages from Redis.
- **API-4** Libraries: `Confluent.Kafka` and `StackExchange.Redis`.

## 5. Consumer

- **CON-1** A `BackgroundService` inside the API listens to the topic, with a fixed `GroupId`.
- **CON-2** Each message is saved in a Redis list: `LPUSH`, then `LTRIM` to 20 items.
- **CON-3** Each message is written to the log.

## 6. docker-compose.yml

- **DC-1** One file runs all the services:

| Service | Image | Port | Note |
| --- | --- | --- | --- |
| `kafka` | `apache/kafka` (KRaft mode, no Zookeeper) | 9092 | A single broker |
| `kafka-ui` | `provectuslabs/kafka-ui` | 8080 | For seeing topics and messages |
| `redis` | `redis:7-alpine` | 6379 | |
| `api` | A Dockerfile you write (multi-stage build) | 5000 | Depends on kafka and redis |
| `web` | A Dockerfile for Angular (build, then nginx) | 4200 | |

- **DC-2** The Kafka and Redis connection addresses come from environment variables in the compose file. They are not hard-coded.
- **DC-3** Kafka has two addresses. Other containers connect to `kafka:29092`, and your own computer connects to `localhost:9092`. Without this setting, the API in its container can't connect.
- **DC-4** The PDF gives this block for Kafka. You write the rest of the file yourself.

```yaml
kafka:
  image: apache/kafka:3.9.0
  ports: ["9092:9092"]
  environment:
    KAFKA_NODE_ID: 1
    KAFKA_PROCESS_ROLES: broker,controller
    KAFKA_LISTENERS: PLAINTEXT://:29092,CONTROLLER://:9093,PLAINTEXT_HOST://:9092
    KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:29092,PLAINTEXT_HOST://localhost:9092
    KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT,PLAINTEXT_HOST:PLAINTEXT
    KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
    KAFKA_CONTROLLER_QUORUM_VOTERS: 1@kafka:9093
    KAFKA_INTER_BROKER_LISTENER_NAME: PLAINTEXT
    KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
```

## 7. Stages

- **ST-0** Every stage ends with a commit that works end to end. Don't move to the next stage before the "done when" condition is met.

| ID | Stage | What to do | Done when |
| --- | --- | --- | --- |
| **ST-1** | Infrastructure in Docker | Start only `kafka`, `kafka-ui` and `redis` in compose. Create the `admin-notifications` topic from the CLI, and send a message with `kafka-console-producer` | The message appears in Kafka UI at `localhost:8080` |
| **ST-2** | Producer | Add `Confluent.Kafka` and `POST /api/notifications` to the API | A message sent from Swagger appears in Kafka UI |
| **ST-3** | Consumer and Redis | Add a `BackgroundService` that reads from the topic and saves to Redis, and `GET /api/notifications` | A message sent with POST comes back in GET |
| **ST-4** | Angular screen | Add the send form, the show button and the table, inside the existing management system | You send a message from the screen and see it in the table |
| **ST-5** | Everything in containers | Add a Dockerfile for the API and one for Angular, add both to compose, and put the addresses in environment variables | In a new folder, `git clone` and then `docker compose up --build` start a working system, with no manual step |
| **ST-6** | Break test | Stop the API container, send 3 messages from the CLI, and start it again | The README says what happened to the messages and why (hint: offsets and consumer group) |

## 8. Bonus: live pop-up

When an admin sends a message, everyone who has the main screen open sees a pop-up (toast), without clicking anything.

- **BO-1** Server: a SignalR hub (based on WebSocket and built into ASP.NET Core). After saving to Redis, the consumer sends the message to all clients through `IHubContext`.
- **BO-2** Client: the `@microsoft/signalr` package in an Angular service, and a toast component on the main screen.
- **BO-3** The toast's colour depends on the severity. An `Info` message closes by itself after 5 seconds. A `Critical` message stays until it is closed.
- **BO-4** Test: with two browsers open, sending from one makes a toast pop up in the other.

## 9. Extra step, for those who finish early

- **EX-1** Run two replicas of the API with `docker compose up --scale api=2`. What happens to the messages and to the toast? Find the problem, explain it in the README and fix it.

## 10. What to submit

- **SUB-1** A link to a repository with `docker-compose.yml`, two Dockerfiles and a README.
- **SUB-2** The README includes run instructions, a sketch of the flow in your own words, and the answer to stage 6.

## 11. How it is graded

| Criterion | Weight |
| --- | --- |
| The system starts from a clean clone with one command | 25% |
| Full flow: send, Kafka, Redis, show | 25% |
| Oral explanation in the presentation | 30% |
| Order: environment variables, error handling, README | 20% |
| SignalR bonus | Up to 10% more |

## 12. Presentation

- **PR-1** A 10-minute demo, and then oral questions. The date is given separately.
- **PR-2** You may be asked to make a small code change live.
- **PR-3** Be ready to explain, in your own words:
  - the difference between an image and a container, and what happens to the data when a container is deleted
  - how services find each other on the compose network
  - topic, partition, offset and consumer group
  - why Kafka is needed at all, and why not just make HTTP calls between services
  - every line of your `docker-compose.yml`
