# DASHOP: screens and components

> Copied from the planning document on 26 December 2026. From here on, changes are made in this file.

This lists everything visible in the six Figma screens, plus what the assignment requires and the design does not show. Change any priority or description directly in the tables.

The [product spec](PRODUCT_SPEC.md) describes the roles, the mechanisms and the flows that connect these components.

**Priorities**

- **Must:** needed for version 1.
- **Should:** wanted, but version 1 works without it.
- **Empty:** the page or tab opens and says that it is empty for now.
- **Out:** not built. If it is visible in the design, it stays on screen but disabled.

Items marked **(added)** are not in the design.

## All screens

| Screen | In the design? | Priority |
| --- | --- | --- |
| Login | Yes | Must |
| Page frame (side menu, header, title bar) | Yes | Must |
| Message board | Yes | Must |
| Admin settings: Notifications | No, required by the assignment | Must |
| Stations: Blocked Endpoints | Yes | Must |
| Stations: Temporary released Endpoints | Yes | Must |
| Admin settings: Users | Yes | Must |
| Edit user pop-up | Yes | Must |
| Remove user pop-up | Yes | Must |
| Add user pop-up | No, only its button | Must |
| Live notification pop-up (toast) | No, assignment bonus | Must |
| Home | No, only its menu icon | Empty |
| Checks, the check mark page | No, only its menu icon | Empty |
| Admin settings: Preferences, Roles, Maintenance, ForeScout, Policies - ForeScout, Segments, Keycloak, Cache, Logs | No, only their menu items | Empty |

## 1. Login

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 1.1 | Colour logo, top of the form | Branding only | Must |
| 1.2 | “Welcome back” title and text | Tells the user to log in with email and password | Must |
| 1.3 | Email address field | Takes the user’s email. Required, and must look like an email | Must |
| 1.4 | Password field | Takes the password, with the characters hidden. Required | Must |
| 1.5 | “Log in” button | Checks the details with the API, then opens the first page. Disabled while waiting | Must |
| 1.6 | Error message (added) | Says “Wrong email or password”, without revealing which one was wrong | Must |
| 1.7 | “Need help? Contact Us” | Would open an email to support. Shown but disabled | Out |
| 1.8 | Space artwork with the white logo | Decoration on the right side | Should |
| 1.9 | Redirect to login (added) | Sends anyone who is not logged in, or whose session has ended, back to this page | Must |
| 1.10 | Login session (added) | After a correct login, the API creates a signed token (JWT) that says who the user is and what their role is. The browser keeps it in a cookie that page scripts can’t read, and sends it with every API call and the live connection. It lasts 1 hour from login. Then the live connection closes and the user logs in again | Must |
| 1.11 | Stored passwords (added) | Saved only as hashes, so the data file never holds a real password | Must |
| 1.12 | Limit on login attempts (added) | Would block more tries for a short time after several wrong passwords | Out |
| 1.13 | One-time code (OTP) | A second login step with a code. Not in the design or the assignment | Out |
| 1.14 | Sending email (SMTP) | Nothing needs it. An admin sets the first password, and there is no “forgot password” link | Out |
| 1.15 | Company login (Keycloak or similar) | Common in real company products, but it would be a sixth server, and the assignment lists five | Out |

## 2. Page frame

Shown on every page after login.

### Side menu

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 2.1 | Small logo | Branding only | Must |
| 2.2 | Home icon | Opens Home | Empty |
| 2.3 | Laptop icon | Opens Stations | Must |
| 2.4 | Check mark icon | Opens Checks. Its purpose is unknown, because no screen shows its page, and the name is ours | Empty |
| 2.5 | Gear icon | Opens the settings: Users for an Admin, and Preferences for a User | Must |
| 2.6 | Active state | Blue gradient behind the icon of the current page | Must |

### Header

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 2.7 | Profile picture | One default picture for everyone. Uploading a picture is out | Must |
| 2.8 | Name and role | Shows who is logged in, such as “Israel Israeli, Admin” | Must |
| 2.9 | Log out (added) | Ends the session and returns to Login. Opens from the profile picture | Must |
| 2.10 | Language switch, “English” | Would switch the language. Shown but disabled | Out |
| 2.11 | “Hide board” button | Hides the message board. Changes to “Show board” when hidden | Must |

### Title bar

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 2.12 | Page title | Name of the current page | Must |
| 2.13 | Breadcrumb | Home icon and page name, such as “Home / Admin settings / Users”. The Home icon opens Home. In Admin settings, the design stops at “Admin settings”. The third part is added, and “Admin settings” opens Users. For a User, it says “Settings” and opens Preferences | Must |

## 3. Message board

The panel on the right side of every page after login.

### Panel

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 3.1 | “Message board” title | Names the panel | Must |
| 3.2 | X button | Hides the panel, same as “Hide board” | Must |
| 3.3 | “Messages” tab | Shows the message list. Open at first | Must |
| 3.4 | “Advanced” tab | Purpose unknown. Opens an empty tab | Empty |
| 3.5 | Message row | Coloured icon, text, and time as hours and minutes | Must |
| 3.6 | Order and scrolling | The last 20, newest first. The list scrolls when it is longer than the panel | Must |
| 3.7 | Empty state (added) | Says there are no messages yet | Must |
| 3.8 | Live update (added) | New messages appear at the top as they happen, through SignalR. No polling | Must |

### Message types

The board shows system messages only, as in the design. They have their own Kafka topic, `system-messages`, and their own Redis list of 20, so they never push out admin notifications.

| # | Message in the design | When it appears | Priority |
| --- | --- | --- | --- |
| 3.9 | Admin notification (added) | Not shown on the board. It appears in the Notifications table and as a pop-up | Out |
| 3.10 | “1 Station released”, green laptop | Someone released stations | Must |
| 3.11 | “12 Blocked stations found”, orange laptop | Not sent. The station list reloads every 10 seconds, so this message would fill the board in a few minutes | Out |
| 3.12 | “Placeholder success message”, green check | A user was added, changed or removed | Must |
| 3.13 | “Placeholder error message”, red | An action failed, such as a release | Must |
| 3.14 | “User role were obtained”, blue person | Roles were loaded from another system | Out |
| 3.15 | “Obtained 2 segments”, “A new segment was added”, blue | Segments were loaded or added | Out |

## 4. Stations

### Page controls

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 4.1 | “Refresh: Every 10 s” dropdown | Reloads the open tab’s list by itself, with polling and not SignalR. Options: off, 10, 30 and 60 seconds. Stops when you leave the page | Must |
| 4.2 | “Refresh” button | Reloads the open tab’s list now | Must |
| 4.2a | What a reload keeps (added) | Ticked rows and the search stay as they were. A station that is no longer in the list is unticked | Must |
| 4.2b | Other reloads (added) | The list also reloads when you switch tabs, after a release, and when a countdown ends | Must |
| 4.3 | “Blocked Endpoints” tab | Shows stations that are blocked | Must |
| 4.4 | “Temporary released Endpoints” tab | Shows stations that are released for now | Must |

### Table, on both tabs

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 4.5 | Search field | Filters rows as you type, across all columns except the countdown | Must |
| 4.6 | “Customize Columns” button | Would choose which columns are visible. Disabled | Out |
| 4.7 | Checkbox in the header | Selects or clears all visible rows | Must |
| 4.8 | Checkbox in a row | Selects that station for release | Must |
| 4.9 | Arrow in a row | Would expand the row. The design does not show what is inside. Shown but disabled | Out |
| 4.10 | “...” menu in a row | Would open actions for one station. The design does not show them. Shown but disabled | Out |
| 4.11 | Sort arrow on a column title | Would sort by that column. The list always has the same order | Out |
| 4.12 | Scroll bar | Scrolls the rows while the header and release bar stay in place | Must |
| 4.13 | Empty state (added) | Says no stations were found | Must |

### Columns

| # | Column | What it shows | Priority |
| --- | --- | --- | --- |
| 4.14 | Mac | The device’s hardware address | Must |
| 4.15 | IP | The device’s network address | Must |
| 4.16 | Switch details | The switch and port it is connected to. Shows "מידע לא זמין" (information unavailable) when unknown | Must |
| 4.17 | Operating system | Such as “Windows machine” or “CounterACT Device” | Must |
| 4.18 | Faculty | Such as “New Device” or “Dot1X Auth Failed”. The values look like the reason for the block, so the title may be a mistake | Must |
| 4.19 | Block type | How it was blocked: “acl” or “Port Block” | Must |
| 4.20 | Release time, Released tab only | Green countdown until the station is blocked again. Runs in the browser, so it doesn’t wait for a reload | Must |

### Release bar

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 4.21 | “10 Hours” button | Releases the selected stations for 10 hours. Disabled when nothing is selected | Must |
| 4.22 | “1 hour” button | The same, for 1 hour | Must |
| 4.23 | Both buttons on the Released tab | Restart the countdown with the chosen time | Must |
| 4.23a | Number of stations (added) | The text says how many stations are ticked, such as “Release 2 stations for”. The search can hide ticked rows, and they are released too | Must |
| 4.24 | Automatic return (added) | When the countdown ends, the station moves back to Blocked | Must |
| 4.25 | Sample data (added) | About 30 made-up stations, created on first start. A few start out released, one with 2 minutes left, so the second tab isn’t empty and you can show a station returning to Blocked | Must |
| 4.26 | Adding or editing a station by hand | Not in the design. In a real system, stations are found on the network, so nobody types them in | Out |

## 5. Admin settings

### Settings menu

Every item opens its page, but most pages have no content yet. An Admin sees all eleven items, under the title “Admin settings”. A User sees only Preferences and Logs, under the title “Settings”.

| # | Item | What it does | Priority |
| --- | --- | --- | --- |
| 5.1 | Preferences | Would hold general settings | Empty |
| 5.2 | Users | Opens the Users page | Must |
| 5.3 | Notifications (added) | Opens the Notifications page | Must |
| 5.4 | Roles | Would manage roles and permissions | Empty |
| 5.5 | Maintenance | Purpose unknown | Empty |
| 5.6 | ForeScout | Would configure the ForeScout network security product | Empty |
| 5.7 | Policies - ForeScout | Would manage ForeScout policies | Empty |
| 5.8 | Segments | Would manage network segments | Empty |
| 5.9 | KeyCloack | Would configure Keycloak, a login server | Empty |
| 5.10 | Cahce | Would show or clear cached data | Empty |
| 5.11 | Logs | Would show system logs | Empty |
| 5.12 | Active state | Blue gradient on the current item | Must |

### Users

These are the people who log in to DASHOP, not the owners of the stations. Nothing in the design links a user to a station.

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 5.13 | Search field | Filters users as you type | Must |
| 5.14 | “Show 50” dropdown | Would set rows per page. It appears only behind the pop-ups, not on the Users screen | Out |
| 5.15 | “Add user” button | Opens the Add user pop-up | Must |
| 5.16 | Username, First name, Last name columns | Show the user’s details | Must |
| 5.17 | Sort arrow on a column title | Would sort by that column. The list always has the same order | Out |
| 5.18 | “View” button under Roles | Opens a small pop-up that shows the user’s role | Must |
| 5.19 | “View” button under Segments | Would list the user’s network segments. Disabled | Out |
| 5.20 | Bin icon | Opens the Remove user pop-up | Must |
| 5.21 | Pencil icon | Opens the Edit user pop-up | Must |
| 5.22 | Protection for your own account (added) | You can’t remove the account you are logged in with, or take away its Admin role. The API also refuses a change that would leave no Admin | Must |

### Edit user pop-up

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 5.23 | Dark layer behind the pop-up | Blocks the page until the pop-up closes | Must |
| 5.24 | X button and “Close” button | Close without saving | Must |
| 5.25 | User name field | Required, and must be unique | Must |
| 5.26 | First name and Last name fields | Required | Must |
| 5.27 | Email address field | Required, unique, and used to log in | Must |
| 5.27a | Role choice (added) | Admin or User. The Users table has a Roles column, but the design has no field for setting it | Must |
| 5.28 | “Save” button | Saves and closes. Disabled while a field is invalid | Must |
| 5.29 | Field errors (added) | Say what is wrong under each field | Must |

### Add user pop-up (added)

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 5.30 | Same fields as Edit user, empty, with the role set to User | Create a new user | Must |
| 5.31 | Initial password field | Sets the password the new user logs in with | Must |

### Remove user pop-up

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 5.32 | Red warning icon, title and question | Asks “Are you sure you want to remove israel?”. The user name is added, so that nobody removes the wrong row | Must |
| 5.33 | “Cancel” button | Closes without removing | Must |
| 5.34 | “Remove” button | Removes the user and updates the table | Must |

### Notifications (added)

The assignment requires the form, both buttons and the table.

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 5.35 | Title field | Short headline. Required | Must |
| 5.36 | Content field | The message itself. Required | Must |
| 5.37 | Severity choice | Info, Warning or Critical | Must |
| 5.38 | “Send” button | Sends the notification to the API, which puts it on the Kafka topic `admin-notifications` | Must |
| 5.39 | Send result | Confirms it was sent, or says sending failed, for example when Kafka is down | Must |
| 5.40 | “Show messages” button | Loads the last 20 notifications from Redis | Must |
| 5.41 | Table | Severity, title, content, sender and time. Newest first, at most 20 rows | Must |
| 5.42 | Empty state | Says nothing has been sent yet | Must |

## 6. Behaviour across the app

None of this is in the design.

| # | Component | What it does | Priority |
| --- | --- | --- | --- |
| 6.1 | Loading state | Shows that a table or button is waiting for the API | Must |
| 6.2 | Error state | Shows a readable message when the API can’t be reached | Must |
| 6.3 | First admin account | Created on first start, so you can log in on a clean copy. A sample User account is created with it. The README lists both logins, because even a test call from Swagger needs one | Must |
| 6.4 | Live notification pop-up (added) | Appears at the bottom right of every open page when an admin sends a notification. It is dark and a little see-through, and its icon and label have the colour of the severity. Info closes after 5 seconds, Warning after 10, and Critical stays until closed | Must |
| 6.5 | Roles: Admin and User | A User sees stations, the board and pop-ups, and can release stations. In the settings, a User gets only Preferences and Logs. Everything else there, including users and notifications, needs the Admin role. The API checks this, not only the screens | Must |
| 6.6 | Phone and tablet layout | The design is for a 1920 × 1080 desktop only | Out |
| 6.7 | Forgot password | No link in the design | Out |
| 6.8 | Live connection | One SignalR connection per open page carries both pop-ups and board messages. If it drops, it keeps trying to reconnect, and then the board reloads its list so nothing is missed | Must |
| 6.9 | Access changes apply at once | An open page notices the change through the message board. The API also checks the account on every call, so the change takes effect at that user’s next action at the latest, not only when their session ends | Must |

## Build order

Step 2 completes the assignment, including its bonus, and step 4 completes version 1. Each later step adds to a version that already works.

1. Login, page frame and the Notifications page, with the full path through Kafka and Redis, and the live pop-ups through SignalR
2. Everything in Docker with one command, the assignment’s stop-and-restart test, and the README
3. Stations, Users and the two roles
4. The message board, with system messages arriving live

## Still to decide

Each point has a default that will be used unless you change it.

1. **First page after login.** Default: Stations. Home can’t be it, because it is empty.
2. **“Faculty” column.** The values look like block reasons. Default: keep the title from the design.
3. **Spelling.** “Cahce”, “KeyCloack” and “Temporary released Endpoints” look like mistakes. Default: use “Cache”, “Keycloak” and “Temporarily released endpoints”.
4. **Warning pop-ups.** The assignment says when Info and Critical close, but not Warning. Default: after 10 seconds.
5. **What a regular User can do.** Default: everything on Stations, including releasing, and only Preferences and Logs in the settings.
