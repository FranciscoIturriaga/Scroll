# Scroll

A student-focused note-taking and study organization platform, built by Team SILK for CEN3031.

Scroll gives students a Canvas-style workspace where notes are organized by class and module. The goal is a simple, structured place to write, organize, and review course notes.

## Features

Implemented so far:

* User registration, login, and logout with secure password hashing and cookie-based sessions
* User and admin roles, and banned-account blocking
* Logged-in home dashboard with light/dark theme
* Server actions for creating, reading, updating, and deleting notes (user interface in progress)
* Rich text editor with Markdown and LaTeX support

Planned:

* Class and module hierarchy for organizing notes
* Public and private notes
* Admin tools for managing users

## Tech Stack

* [Next.js](https://nextjs.org/) 16 (App Router) with React 19 and TypeScript
* [Tailwind CSS](https://tailwindcss.com/) 4
* [Prisma](https://www.prisma.io/) 7 ORM with the `pg` driver adapter
* PostgreSQL, hosted on [Neon](https://neon.tech/)
* [jose](https://github.com/panva/jose) for signing session tokens
* [TipTap] (https://github.com/ueberdosis/tiptap) for rich text editor
* [KaTeX] (https://katex.org/) for LaTeX math equations

## Prerequisites

* [Node.js](https://nodejs.org/) 20.9 or newer
* npm (included with Node.js)
* Database connection strings for the team's Neon database. Ask a teammate for these.

## Getting Started

1. Clone the repository and open the project folder:

    ```bash
    git clone https://github.com/FranciscoIturriaga/Scroll.git
    cd Scroll
    ```

2. Install dependencies:

    ```bash
    npm install
    ```

3. Create a `.env` file in the project root (see [Environment Variables](#environment-variables)).

4. Generate the Prisma client. It is not committed to the repository, so run this after installing and after any change to `prisma/schema.prisma`:

    ```bash
    npx prisma generate
    ```

5. Start the development server:

    ```bash
    npm run dev
    ```

6. Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

Create a file named `.env` in the project root with the following values. This file is listed in `.gitignore` and must **never** be committed.

```env
# Direct connection to the Neon database (used by the Prisma CLI for migrations and Prisma Studio)
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"

# Pooled connection to the Neon database (used by the app at runtime)
DATABASE_URL_POOLED="postgresql://USER:PASSWORD@POOLED-HOST/DATABASE?sslmode=require"

# Secret used to sign login sessions. Must be at least 32 characters.
SESSION_SECRET="replace-with-a-long-random-string"
```

Get the two database URLs from a teammate or from the Neon dashboard. Generate your own `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The app will refuse to create a session if `SESSION_SECRET` is missing or too short.

## Database Setup

The schema is defined in `prisma/schema.prisma` and the migration history is in `prisma/migrations`. The Prisma configuration lives in `prisma7.config.ts`, which the Prisma CLI picks up automatically.

* **Shared team database:** the migrations are already applied, so you only need `npx prisma generate` (step 4 above). Everyone using it shares the same data, so only edit your own rows.
* **A new, empty database:** point `DATABASE_URL` at it and apply the migrations:

    ```bash
    npx prisma migrate deploy
    ```

* **After changing the schema:** create and apply a migration, then tell the team so everyone can pull it:

    ```bash
    npx prisma migrate dev --name describe-your-change
    ```

To browse or edit the data in your browser, run:

```bash
npx prisma studio
```
### Creating an admin

There is no way to become an admin from inside the app. Register a normal account, open Prisma Studio, find your row in the `User` table, change `role` from `USER` to `ADMIN`, and save.


## Test Data

This is a dummy dataset used for testing purposes only. Do not edit them or remove them.

### Accounts

| Email | Password | Role |
|---|---|---|
| `admin@scroll.test` | `admin123` | ADMIN |
| `alice@scroll.test` | `alice123` | USER |
| `david@scroll.test` | `david123` | USER |
| `emily@scroll.test` | `emily123` | USER |

### Classes and enrollments

| Code | Name | Modules | Enrolled |
|---|---|---|---|
| `CEN3031` | Introduction to Software Engineering | 10 | alice, david |
| `COP3503` | Programming Fundamentals II | 14 | alice, emily |
| `COT3100` | Discrete Structures | 11 | alice, david |

## Available Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server at `localhost:3000` |
| `npm run build` | Builds the app for production |
| `npm run start` | Runs the production build |
| `npm run lint` | Runs ESLint |

## Project Structure

```
prisma/                  Database schema and migrations
src/app/(auth)/          Login and register pages and their server actions
src/app/(app)/           Logged-in pages (home, classes, notes), protected by a login check
src/app/admin/           Admin area
src/app/components/      Shared UI (header, sidebar, user menu, theme toggle)
src/app/lib/             Prisma client, password hashing, sessions, auth helpers, logout
src/generated/prisma/    Generated Prisma client (not committed)
```

The code is split into layers: UI components (presentation), server actions (business logic), and Prisma (data access). Keep database queries out of UI components.

## Team Workflow

* Never push directly to `main`. Create a branch for each feature or fix, for example `feature/login-page`.
* Open a pull request when your work is tested, and have a teammate review it before merging.
* Commit often with clear messages.
* Never commit `.env` or any file containing secrets.

## Team

Team SILK, CEN3031.
