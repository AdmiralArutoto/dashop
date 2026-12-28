# DASHOP: product spec

> Copied from the planning document on 26 December 2026. From here on, changes are made in this file.

DASHOP is a web system for managing network stations that were blocked. Version 1 adds admin notifications that reach every open screen, on top of login, stations, users and a live message board.

This spec says what the product does and how its main mechanisms behave. The [components list](COMPONENTS.md) names every screen element with its priority. The technical requirements in [TECHNICAL_SPEC.md](TECHNICAL_SPEC.md) are written from this spec.

## Scope of version 1

Version 1 builds the assignment’s notification flow first, with live pop-ups, and then the other designed screens. Everything marked Must is part of version 1.

| Area | What version 1 does | Priority |
| --- | --- | --- |
| Login | Email and password, one error message, a 1-hour session and log out | Must |
| Page frame | Side menu, header with name and role, and title bar on every screen | Must |
| Admin notifications | A form, “Send”, “Show messages” and a table of the last 20, through Kafka and Redis | Must |
| One-command start and README | The whole system starts in Docker with one command and has a first admin account. The README says how to run it and answers the assignment’s questions | Must |
| Live pop-ups | Each notification pops up on every open screen. This is the assignment’s bonus | Must |
| Stations | Blocked and released lists, search, release for 1 or 10 hours, countdown and automatic return | Must |
| Users | List, search, add, edit and remove, with two roles | Must |
| Message board | The last 20 system messages, arriving live | Must |
| Smaller extras | Column sorting, the row arrow and “...” menu, the “Contact Us” link, and a limit on login attempts | Later |
| Two copies of the API | The assignment’s extra task: run two copies of the API, then find, explain and fix what breaks | Later |
| Empty pages | Home, Checks (the check mark), nine other settings pages and the “Advanced” tab. They open, but have no content yet | Empty |
| Not built | The language switch, “Customize Columns”, phone layout, forgot password, one-time codes, email and company login | Out |

- **Must:** needed for version 1.
- **Should:** wanted, but version 1 works without it.
- **Later:** built only if time is left.
- **Empty:** the page or tab opens and says that it is empty for now.
- **Out:** not built. If the design shows it, it stays on screen but disabled.

## Users and roles

DASHOP has two roles. An Admin can do everything. A User can do everything except send notifications, manage users and open the other settings pages for admins.

Users are the people who log in to DASHOP. They are not the owners of the stations, and nothing links a user to a station.

| Action | Admin | User |
| --- | --- | --- |
| Log in and log out | Yes | Yes |
| See both station lists, search and refresh | Yes | Yes |
| Release stations | Yes | Yes |
| See the message board | Yes | Yes |
| Get notification pop-ups | Yes | Yes |
| Open Preferences and Logs in the settings | Yes | Yes |
| Open all other settings pages | Yes | No |
| Send notifications and see their table | Yes | No |
| Add, edit and remove users | Yes | No |

- The API checks the role on every call. Hiding a button is not the protection.
- The gear icon opens the settings for both roles. An Admin sees “Admin settings” with all eleven pages. A User sees “Settings” with only Preferences and Logs.
- The first start creates one Admin account and one sample User account, so a clean copy can be used at once. The README lists both logins.
- Nobody can remove their own account or take away their own Admin role. The API also refuses a change that would leave no Admin, because two admins could remove each other at the same moment.
- A role change applies at once on an open page, and at the latest at the user’s next action.

## System overview

DASHOP runs as five services that one Docker command starts. The browser talks only to the web service, and the screens reach Kafka, Redis and the data files only through the API.

![The screens reach Kafka, Redis and the data files only through the API](diagrams/1-system-overview.png)

Port 5000 also reaches the API directly. It is for testing the API by hand, and the screens don’t use it.

## Screens

Version 1 has four screens with content, plus a board and a pop-up that sit on top of them. Everyone lands on Stations after login. Both roles can open the settings, but a User gets only two of the pages there.

![Everyone lands on Stations, and only an Admin can open Admin settings](diagrams/2-screen-map.png)

The picture is from the planning. It leaves out the empty pages, and it shows the settings for admins only. The message board is on every page after login.

Logging out, or a session that has ended, leads back to Login.

| Screen | Main components | Who sees it | Priority |
| --- | --- | --- | --- |
| Login | Email and password fields, “Log in” button, error message | Everyone | Must |
| Page frame | Side menu, header with name, role and “Log out”, “Hide board” button, page title and a breadcrumb with links | Admin and User | Must |
| Stations | Refresh controls, two tabs, search, table with checkboxes, release bar with “10 Hours” and “1 hour” | Admin and User | Must |
| Admin settings: Users | Search, “Add user”, users table, role view, and pop-ups to add, edit and remove | Admin | Must |
| Admin settings: Notifications | Title, content and severity fields, “Send”, “Show messages” and a table of the last 20 | Admin | Must |
| Home, Checks | The text “This page is empty for now” | Admin and User | Empty |
| Settings: Preferences, Logs | The same text | Admin and User | Empty |
| Admin settings: the other seven pages | The same text | Admin | Empty |
| Message board | Side panel with the last 20 system messages, on every page after login | Admin and User | Must |
| Notification pop-up | Title and content, coloured by severity, on every screen after login | Admin and User | Must |

The [components list](COMPONENTS.md) describes every element of these screens, including the ones that are visible but disabled.

Every table and list shows when it is loading, when it is empty and when it failed to load.

## Login and session

Logging in takes an email and a password, and the session then lasts 1 hour.

![A valid session opens the page, and anything else leads to Login](diagrams/3-login.png)

A session is valid when it is less than 1 hour old and its account still exists.

- Email and password are the only way in. There are no one-time codes, no emails and no company login.
- A wrong email and a wrong password give the same message, “Wrong email or password”. That way, nobody learns which accounts exist.
- After login, the first page is Stations.
- A session lasts 1 hour, counted from login, and nothing extends it. When it ends, the live connection closes and the screen returns to Login. The length is a setting, so changing it needs no code.
- The session is a signed token (JWT) that names the user and the role. The browser holds it in a cookie that page scripts can’t read.
- The API checks on every call that the account still exists, and it uses the account’s current role. A removed user is therefore out at their next action at the latest.
- Passwords are stored only as hashes.
- “Log out” opens from the profile picture and ends the session.
- There is no “forgot password”. An admin sets each new user’s first password.

## Admin notifications

An admin sends a notification from the Notifications page. It joins the last 20 in the table and pops up on every open screen.

![A notification reaches the screens through Kafka, a consumer and Redis](diagrams/4-notification-path.png)

1. **Send.** The admin fills in the title, content and severity, and presses “Send”.
2. **Publish.** The API checks the Admin role and adds an id, the time and the sender’s name. Then it puts the notification on the Kafka topic `admin-notifications`. If Kafka can’t be reached, the page says that sending failed.
3. **Deliver.** Kafka hands the notification to the consumer, a background job inside the API.
4. **Save.** The consumer puts it at the top of a Redis list and trims the list to 20.
5. **Push.** The consumer then pushes it over the live connection, and it pops up on every open screen.
6. **Read.** When the admin presses “Show messages”, the API reads the last 20 from Redis. It never reads Kafka for this.
7. **Show.** The table lists them, newest first.

The rules around this path:

- A notification has a title, content and a severity: Info, Warning or Critical. Title and content are required. The API stores it with six fields: id, title, body, severity, createdAt and sentBy.
- After “Send”, the page confirms that the notification was sent, or says that sending failed.
- The table shows severity, title, content, sender and time.
- Only the last 20 are kept for the table. Older ones drop off.
- The pop-up appears for both roles and is coloured by severity. Info closes after 5 seconds, Warning after 10, and Critical stays until the user closes it.
- Notifications never appear on the message board.

## System messages and the message board

The message board shows what the system did, not what an admin wrote. System messages travel the same route as notifications, on a topic and a list of their own.

![Two kinds of message take the same route and never mix](diagrams/5-message-routes.png)

Because the two kinds are kept apart, a busy day of station releases can’t push a notification out of its last 20.

| Event | Message on the board | Look in the design |
| --- | --- | --- |
| Stations were released | “1 Station released”, with the number of stations | Green laptop |
| A user was added, changed or removed | A success message | Green check mark |
| An action failed, such as a release | An error message | Red |

- The board is a side panel on every page after login. “Hide board” in the header, or the X on the panel, hides it.
- It shows the last 20 system messages, newest first. Each has an icon, a text and the time in hours and minutes.
- A new message appears at the top as it happens, on every open screen, with no reload.
- Every logged-in user sees the same board.
- The action always comes first. If its message can’t be sent, the action still counts, and the error goes to the log.
- Three messages from the design are not sent. “12 Blocked stations found” would fill the board within minutes, because the station list reloads every 10 seconds. The role and segment messages belong to features that are out.

## Stations

The Stations screen lists blocked stations and lets a user release them for 1 or 10 hours. A released station is blocked again by itself when its time is up.

![A released station returns to Blocked by itself when its time is up](diagrams/6-station-states.png)

A release has two results, one for the user who made it and one for everyone.

![One release updates the list for the user and the board for everyone](diagrams/7-release.png)

The board message travels as a system message, through Kafka and Redis. If the release fails, the board shows a red error message instead.

- **Two lists.** “Blocked endpoints” shows the blocked stations. “Temporarily released endpoints” shows the stations that are released for now.
- **Columns.** Mac, IP, switch details, operating system, faculty and block type. The released list adds the release time, as a green countdown.
- **Search.** Typing filters the rows, across all columns except the countdown.
- **Selecting.** Each row has a checkbox, and the header has one for all visible rows.
- **Releasing.** “1 hour” or “10 Hours” releases the selected stations for that time. Both buttons are disabled when nothing is selected. Both roles can release.
- **Releasing again.** On the released list, the same buttons restart the countdown with the chosen time.
- **Return.** When the time is up, the station is blocked again. The countdown on screen only displays the time that is left.
- **Refresh.** The open list reloads by itself every 10, 30 or 60 seconds, or never. It starts at 10 seconds, as in the design. “Refresh” reloads it now. The list also reloads after a tab switch, after a release and when a countdown ends.
- **What a reload keeps.** Ticked rows, the search text and the sorting stay. A station that left the list is unticked.
- **Where stations come from.** In a real system, a network security product finds them. Version 1 creates about 30 sample stations on first start, a few of them already released. Nobody adds or edits a station by hand.

## User management

An admin manages the accounts on the Users page, under Admin settings.

![A saved change reaches the table, the board and the changed user](diagrams/8-user-change.png)

A change is refused if a field is wrong or already taken, if an admin tries to remove their own account or their own Admin role, or if no Admin would be left.

- **Table.** User name, first name, last name and role, with a search field that filters as you type.
- **Add.** User name, first name, last name, email, role and a first password. The role starts as User.
- **Edit.** The same fields, without the password.
- **Remove.** The page first asks “Are you sure you want to remove israel?”, with the user name.
- **Unique details.** No two users share a user name or an email. The email is what a user logs in with.
- **Validation.** Each field says what is wrong under it, and “Save” stays disabled until the form is valid.
- **Own account.** An admin can’t remove their own account or take away their own Admin role.
- **Board message.** Each change puts a success message on the message board.
- **Effect.** A removed user is out, and a new role applies, with no new login. An open page notices the change through the message board, and at the latest at the user’s next action.

## Stored data

DASHOP has no database. Users and stations live in two JSON files, and messages live in Kafka and Redis.

| Data | Kept in | How much |
| --- | --- | --- |
| Users, with roles and password hashes | The file `users.json` | All users |
| Stations, with their release times | The file `stations.json` | All stations |
| Admin notifications | The Kafka topic `admin-notifications`, then a Redis list | The last 20 are shown |
| System messages | The Kafka topic `system-messages`, then a Redis list | The last 20 are shown |
| Login session | A cookie in the user’s browser | 1 hour |

Stopping and starting the system keeps the files, the topics and the lists. Deleting the Docker volumes erases them, and the next start creates the first accounts and the sample stations again.

## Failures

When one part fails, the rest keeps working where it can, and the user is told what happened.

| What goes wrong | What happens |
| --- | --- |
| The API can’t be reached | The screen shows a readable error, not an empty table |
| Kafka is down when an admin presses “Send” | The page says that sending failed, and nothing is saved |
| Kafka is down when a user releases stations | The release works. Only its board message is lost, and the error goes to the log |
| The API stops while messages keep arriving in Kafka | The messages wait in Kafka. After the restart, the API saves them in order |
| A message in Kafka can’t be read, such as plain text typed by hand | It is skipped and logged, and later messages are still handled |
| Redis is down | The table and the board show an error. New messages wait in Kafka and are saved when Redis is back |
| A screen loses its live connection | It keeps trying to reconnect. Once back, the board reloads its list. Pop-ups sent in between are not shown later, but those notifications are in the table |
| A session ended, or its user was removed | When a session ends, its live connection closes and the screen returns to Login. A removed user gets there when the board message about it arrives, and at the latest at their next action |

![Messages sent while the API is down wait in Kafka](diagrams/9-stop-and-restart.png)

This is the stop-and-restart test from the assignment. Kafka remembers how far the API’s consumer group has read, so the API continues from that point.

## Decisions

These choices were made while planning. Each one has its reason next to it.

| Decision | Reason |
| --- | --- |
| No database. Users and stations are kept in JSON files | The manager’s instruction |
| The notification form and table are a new page under Admin settings | The assignment asks for a screen with a form, two buttons and a table, and the design has none |
| The message board shows system messages only | In the design, every message on the board is a system event |
| Notifications and system messages have separate Kafka topics and Redis lists | Each list has one job, and system messages can’t push notifications out of the last 20 |
| Users receive notifications as pop-ups, not on the board | The assignment’s bonus asks for a pop-up, and the board stays as designed |
| The board updates live, with no polling | The live connection already exists for the pop-ups |
| The live connection is built in step 1, not added later | The consumer saves a message and pushes it in the same place, so planning both together avoids reworking it |
| The station lists reload by polling | The design’s control is a refresh interval, and station data would come from an outside system |
| “12 Blocked stations found” is not sent | With a reload every 10 seconds, it would fill the board |
| Users are the people who log in, not station owners | Nothing in the design links a user to a station |
| Two roles, Admin and User | The header and the Users table show a role, and Admin settings needs protecting |
| Stations are sample data, with no form to add them | Real stations are found on the network |
| Login is email and password, with the session in a cookie that scripts can’t read | [Microsoft recommends cookies for browser apps](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity-api-authorization?view=aspnetcore-10.0), and [the live connection picks the cookie up by itself](https://learn.microsoft.com/en-us/aspnet/core/signalr/authn-and-authz?view=aspnetcore-10.0) |
| A session lasts 1 hour, counted from login | 8 hours would leave a forgotten screen open for a whole workday. A fixed hour needs no renewal mechanism |
| The API checks the account on every call | Removing a user or changing a role then takes effect at the user’s next action at the latest, not when the session ends |
| No one-time codes, email, company login or forgot password | None is in the design or the assignment, and each needs another server or secret |
| Pop-ups close after 5 seconds for Info and 10 for Warning. Critical stays open | The assignment sets Info and Critical, and Warning sits between them |
| Parts that are out stay visible but disabled. Pages and tabs without content open anyway | The screens then match the design, and everything that looks like a page or a tab opens |
| The graded flow is built first | The project can be submitted after step 2, whatever happens later |

## Build order

Step 2 completes the assignment, including its bonus, and step 4 completes version 1. Each later step adds to a version that already works.

| Step | What is built | What works afterwards |
| --- | --- | --- |
| 1 | Login, page frame and the Notifications page, with the full path through Kafka and Redis, and the live connection with its pop-ups | An admin sends a notification. It pops up in two browsers at the same moment, and it is in the table |
| 2 | Everything in Docker with one command, the stop-and-restart test, and the README | A clean copy of the project starts with one command |
| 3 | Stations, Users and the two roles | A User releases stations, and an Admin manages accounts |
| 4 | The message board with live system messages | A release in one browser shows on the board in another |
| 5 | The items marked Later | Built only if time is left |

## Open points

Each point has a default that applies unless it is changed.

1. **First page after login.** Default: Stations.
2. **“Faculty” column.** Its values look like block reasons. Default: keep the title from the design.
3. **Spelling in the design.** Default: “Cache”, “Keycloak” and “Temporarily released endpoints”.
4. **Warning pop-ups.** The assignment gives no time for them. Default: 10 seconds.
5. **What a User can do.** Default: everything on Stations, including releasing, and only Preferences and Logs in the settings.
6. **Reloading the notifications table.** Default: only “Show messages” loads it, as the assignment describes.
7. **Changing a password.** Default: not in version 1. An admin removes the user and adds them again.
8. **Redis is down.** Default: messages wait in Kafka and are saved once Redis is back.
9. **Two copies of the API.** This is the assignment’s extra task. Default: Later. The README explains what breaks, and the fix is built only if time is left.
