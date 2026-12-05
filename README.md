# Vinted Assistant

A fullstack web app for people who resell clothes on Vinted. Take a photo of an item, and AI writes the title, description and a price suggestion. Then track your stock and see how much you actually earn.

I built it because I resell clothes myself, and writing listings and tracking profit in my head took too much time.

**Live demo:** https://vinted-assistant-chi.vercel.app/
Click **"Try the demo"** on the login page, or log in with:

```
email:    demo@vinted-assistant.app
password: demo1234
```

> The API runs on Render's free tier, so the first request after a break can take up to ~1 minute while the server wakes up.

![Dashboard](screenshots/dashboard.jpg)

## Features

- **AI listing from a photo** - upload a photo, a vision model returns the title, brand, condition, description and a suggested price, and the form gets pre-filled. Nothing is saved until you review it.
- **Inventory** - add, edit and delete items, filter by status (draft / listed / sold)
- **Copy buttons** - copy the title and description straight into Vinted's listing form
- **Dashboard** - items per status, revenue, profit (sold price - buy price) and the value of listed stock
- **Accounts** - register, log in, log out, every user only sees their own items
- **Demo account** - one click, no registration needed

| Login | Inventory |
|---|---|
| ![Login](screenshots/login.jpg) | ![Inventory](screenshots/Items.jpg) |

## Tech stack

| Part | Tech |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS |
| Backend | Node.js, Express 5, TypeScript, Zod, multer |
| Database | PostgreSQL, Drizzle ORM + drizzle-kit migrations |
| Auth | express-session + connect-pg-simple (sessions stored in Postgres), bcrypt |
| AI | Groq API with a vision model (OpenAI-compatible chat completions) |
| Hosting | Vercel (frontend), Render (API), Neon (Postgres), all in Frankfurt |
| Local dev | Docker Compose for Postgres |

## Architecture

```
Browser
   |
   v
Vercel (React app)
   |  /auth, /items, /ai  -> rewrites to the API (same origin, so cookies just work)
   v
Render (Express API)  ----->  Groq (vision model)
   |
   v
Neon (PostgreSQL: users, items, sessions)
```

The frontend never talks to the database or the AI directly. Vercel rewrites API paths to Render, so the browser sees one origin and the session cookie can stay `httpOnly`, `secure` and `sameSite`.

## API

All `/items` and `/ai` routes require a logged-in session.

| Method | Route | What it does |
|---|---|---|
| POST | `/auth/register` | create an account |
| POST | `/auth/login` | log in (starts a session) |
| POST | `/auth/logout` | log out |
| GET | `/auth/me` | current user |
| GET | `/items?status=` | list your items, optional status filter |
| POST | `/items` | create an item |
| GET | `/items/stats` | counts and money stats for the dashboard |
| GET | `/items/:id` | one item |
| PATCH | `/items/:id` | partial update |
| DELETE | `/items/:id` | delete an item |
| POST | `/ai/analyze` | photo in (`multipart/form-data`), listing suggestion out |
| GET | `/health` | health check for Render |

## Decisions I made (and why)

- **Sessions instead of JWT** - sessions live in Postgres, so logout really ends the session and there is no token in `localStorage` that JavaScript could steal. The cookie is `httpOnly`, and the session id is regenerated on login (protects against session fixation).
- **Users only see their own data** - `userId` always comes from the session, never from the request body, and every query filters by `id` AND `userId`. Someone else's item returns `404`, not `403`, so you can't even find out which ids exist.
- **Prices stored in grosze (integers)** - floats have rounding errors (`0.1 + 0.2 !== 0.3`). The UI works in zł, the API and database in grosze. Inputs are converted with `Math.round(Number(value) * 100)`.
- **Never trust AI output** - the server cuts the JSON out of the model's answer, parses it in a try/catch and validates it with Zod (for example, the condition must be one of Vinted's 5 values). Invalid answers return `502` instead of breaking the form.
- **The API key stays on the server** - the browser sends the photo to my API, and only the API talks to Groq. The model name is in an env variable too, because Groq rotates vision models.
- **Photos are not stored** - the photo lives in memory only for the AI request. Render's disk is wiped on every deploy, so real storage needs object storage (see Next steps).
- **Validation with Zod on every input** - request bodies, query params and the AI response all go through a schema first.
- **Consistent errors** - every error is `{ "error": "..." }` with a fitting status code (400, 401, 404, 409, 429, 502, 503).

## Run it locally

Requirements: Node.js 20+, Docker Desktop, a free Groq API key (https://console.groq.com).

```bash
git clone https://github.com/KacperStepien05/vinted-assistant.git
cd vinted-assistant

# 1. env files - copy the examples and fill in the values
cp .env.example .env                 # Postgres credentials for Docker
cp server/.env.example server/.env   # DATABASE_URL, session secret, Groq key and model

# 2. database
docker compose up -d

# 3. API (http://localhost:3000)
cd server
npm install
npm run db:migrate
npm run db:seed      # optional - creates the demo account with 10 items
npm run dev

# 4. frontend (http://localhost:5173) - in a second terminal
cd client
npm install
npm run dev
```

Vite proxies `/auth`, `/items` and `/ai` to `localhost:3000`, so the frontend and the API behave like one site, the same as in production.

## Project workflow

I worked like in a team: Jira-style tickets (VA-1 to VA-18), one feature branch per ticket, pull requests with descriptions, squash merges and a protected `main` branch. Lint and build were run before every push.

## Next steps (v2)

I had a deadline, so I focused on the core flow and moved these to v2:

- photo storage (Cloudinary / S3) and thumbnails in the inventory
- bulk mode - analyze several photos at once
- automated tests and a CI pipeline (GitHub Actions)
- clearing optional fields in the edit form (needs `null` support in the schema)
- one shared form component for add and edit
- stats calculated in SQL (`COUNT` / `SUM ... GROUP BY`) instead of in Node

## What I learned

- building a full auth flow with sessions, and why cookie settings matter in production (`trust proxy`, `secure`, `sameSite`)
- protecting data per user (IDOR) and choosing status codes on purpose
- database migrations, and that every database (local, production) needs its own
- working with an AI API safely: validating the output, timeouts, rate limits and keeping the key on the server
- debugging deploys: "merged" is not "deployed" (my API host was watching the wrong branch for a week)
