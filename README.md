# FinEdge: Personal Finance & Expense Tracker API

A REST API for tracking income and expenses, setting monthly budgets, and getting a spending summary with saving tips.
Built with Node.js and Express in an MVC layout, with JSON file persistence through `fs/promises`.

## Setup

```bash
npm install
cp .env.example .env
npm start     # http://localhost:3000
npm test      # 33 checks against a temporary data folder
```

## Endpoints

Everything except `/health`, `POST /users` and `POST /users/login` needs `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| GET | `/health` | Server status |
| POST | `/users` | Register `{ name, email, password, preferences? }`, returns a token |
| POST | `/users/login` | Log in, returns a token |
| GET | `/users/me` | Your profile |
| POST | `/transactions` | Add `{ type: income \| expense, amount, category?, date?, description? }` |
| GET | `/transactions` | List, filter with `?type=&category=&from=YYYY-MM-DD&to=YYYY-MM-DD&sort=asc` |
| GET | `/transactions/:id` | One transaction |
| PATCH | `/transactions/:id` | Update any field |
| DELETE | `/transactions/:id` | Delete |
| GET | `/summary` | Income, expenses, balance, totals by category, monthly trends, tips. Filter with `?month=YYYY-MM` or `?from=&to=` |
| PUT | `/budgets` | Set a month's budget `{ month: YYYY-MM, monthlyGoal, savingsTarget }` |
| GET | `/budgets` | Your budgets |

## How it maps to the brief

| Requirement | Where |
|---|---|
| MVC structure, `/health` | `src/models`, `src/controllers`, `src/routes`, `src/services` |
| User, Transaction, Budget entities | `userService`, `transactionService` + `models/transaction.js`, `budgetService` |
| async/await file I/O | `services/fileStore.js` uses `fs/promises` with atomic, serialized writes |
| Global error handler, custom error classes | `middleware/errorHandler.js`, `utils/errors.js` |
| Request logging, transaction validation middleware | `middleware/logger.js`, `middleware/validate.js` |
| Environment config | `src/config/index.js`, `.env.example` |
| Tests for core endpoints | `test/api.test.js` |
| Bonus: mock JWT session | `middleware/auth.js` |

**Bonus features picked:**
- **A. Analytics:** totals, category filter, date filter, monthly trends, category breakdown in `/summary`.
- **B. Automation:** expenses without a category are auto-categorized by keyword (`services/categorizer.js`), and `/summary` returns saving tips based on spending and budget.
- **C. Persistence:** JSON files in `DATA_DIR`.
- **D. Middleware:** fixed-window rate limiter, CORS, request logging, and an in-memory TTL cache for `/summary` that is cleared whenever the user's transactions change.

## Group submission

This is a group project on AirTribe. Add your group members' names here before submitting.
