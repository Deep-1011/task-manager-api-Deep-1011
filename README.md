# News Aggregator API

A RESTful API for a personalized news aggregator, built with Node.js, Express, bcrypt and JWT.
Users sign up with news preferences, log in to get a token, and fetch news that matches their preferences
from [NewsAPI](https://newsapi.org). Responses are cached in memory and refreshed in the background.

## Setup

```bash
npm install
cp .env.example .env   # add your NEWS_API_KEY
npm start              # http://localhost:3000
npm test               # runs the AirTribe test suite plus extra tests
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 3000 | Server port |
| `JWT_SECRET` | dev secret | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | 1h | Token lifetime |
| `NEWS_API_KEY` | empty | NewsAPI key. Without it `/news` returns an empty list |
| `NEWS_CACHE_TTL_SECONDS` | 600 | How long news results stay cached |

## Endpoints

All `/news` routes need `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| POST | `/users/signup` | Register `{ name, email, password, preferences[] }` |
| POST | `/users/login` | Log in, returns `{ token }` |
| GET | `/users/preferences` | Get your preferences |
| PUT | `/users/preferences` | Replace preferences `{ preferences[] }` |
| GET | `/news` | News for your preferences |
| GET | `/news/search/:keyword` | Search news by keyword |
| POST | `/news/:id/read` | Mark an article as read |
| POST | `/news/:id/favorite` | Mark an article as favorite |
| GET | `/news/read` | Your read articles |
| GET | `/news/favorites` | Your favorite articles |
| GET | `/health` | Health check |

## Design

- `src/routes` holds the Express routers, `src/middleware` the auth, validation and error handling, `src/services` the news client and TTL cache, `src/store` the in-memory user store.
- Passwords are hashed with bcrypt. Tokens are signed JWTs checked by the `authenticate` middleware.
- Input is validated before it reaches a handler, and returns `400` with a list of errors.
- Errors from the news provider return `502`. Unknown routes return `404`.
- News results are cached per query with a TTL, and a background job refreshes cached queries every 10 minutes.
