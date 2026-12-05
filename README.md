# Virtual Event Management Platform

Backend for a virtual event platform built with Node.js and Express. Users sign up as **organizers** or **attendees**.
Organizers create and manage events. Attendees register for events and get a confirmation email.
Data is kept in memory (arrays, maps and sets), as the brief asks.

## Setup

```bash
npm install
cp .env.example .env
npm start      # http://localhost:3000
npm test       # 26 checks covering auth, roles, events and registration
```

Set the `SMTP_*` variables to send real emails (for example with a free [Ethereal](https://ethereal.email) or Mailtrap inbox).
Without them, emails are printed to the console so the app still runs.

## Endpoints

Every `/events` route and `/me` needs `Authorization: Bearer <token>`.

| Method | Route | Who | Description |
|---|---|---|---|
| POST | `/register` | anyone | Sign up `{ name, email, password, role: organizer \| attendee }` and get a welcome email |
| POST | `/login` | anyone | Returns `{ token }` |
| GET | `/me` | any user | Your profile and your event registrations |
| GET | `/events` | any user | List events, `?upcoming=true` for future ones |
| GET | `/events/:id` | any user | One event |
| POST | `/events` | organizer | Create `{ title, description, date: YYYY-MM-DD, time: HH:mm }` |
| PUT | `/events/:id` | event's organizer | Update any of those fields |
| DELETE | `/events/:id` | event's organizer | Delete the event |
| GET | `/events/:id/participants` | event's organizer | Who registered |
| POST | `/events/:id/register` | any user | Register and get a confirmation email |
| DELETE | `/events/:id/register` | any user | Cancel your registration |

## Design

- **Auth:** passwords hashed with bcrypt, JWT tokens checked by `authenticate`, and `requireRole('organizer')` guards event management. Only the organizer who created an event can change it.
- **Validation:** request bodies are checked before reaching controllers and return `400` with a list of problems.
- **Async:** controllers are `async` and wrapped so rejected promises reach the error handler. Emails go through a Promise-based `email.send`. The registration email is awaited, and the welcome email is sent in the background.
- **Storage:** `src/store/db.js` holds the maps, so moving to a database only touches that layer and the controllers.

```
src/
  controllers/  auth and event logic
  middleware/   auth, validation, errors
  routes/       Express routers
  services/     email
  store/        in-memory data
```
