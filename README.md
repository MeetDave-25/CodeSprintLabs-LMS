# CodeSprint Labs LMS

Learning portal for CodeSprint Labs **workshops**, **FDPs (Faculty Development Programs)** and **courses**.
Learners get every resource in one place (recordings, slides, notes, links), take quizzes, track progress and
earn verifiable certificates. Admins and instructors build programs, write quizzes and follow results.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, Prisma 7 and PostgreSQL.

---

## Features

**Learners (students and faculty)**
- Sign up as Student or Faculty, browse the catalog (Workshops / FDPs / Courses), search and filter
- Enroll in one of three ways set per program: **open**, with an **access code** (for a college batch) or by **request + approval**
- Lesson player: embedded YouTube / Vimeo / Google Drive videos and PDFs, external links, markdown notes with code blocks
- Mark lessons complete, see progress per module and per program
- Quizzes: single-answer, multiple-answer and true/false questions; optional timer with auto-submit,
  answer autosave, attempt limits, shuffled order, pass mark, review with explanations
- A certificate is issued automatically when every lesson is done and every quiz is passed. It is printable (save as PDF),
  and anyone can check it at `/verify` with its code
- Dashboard: my programs, pending requests, certificates, recent scores

**Admins and instructors**
- Program builder: type, audience (students / faculty / both), delivery mode, dates, level, description, instructor
- Content builder: modules (e.g. *Day 1*), lessons of type video / PDF / link / notes, with reordering
- Quiz builder: question editor, plus **bulk import** by pasting questions in a simple text format
- Learners: approve or reject requests (one at a time or all at once), enroll by a list of emails,
  per-learner progress and best quiz scores, **CSV export**
- Analytics overview: learners, completion, quiz averages and pass rate, recent submissions
- Users (admin only): search users and change roles

**Live classroom**
- **QR attendance**: create class sessions, put the rotating QR on the projector (`Present QR`), learners scan it
  to mark themselves present. The code changes every 20 seconds, so a photo sent to a friend stops working.
  Staff can also tick attendance by hand. Set a **minimum attendance %** that a learner needs for the certificate,
  and export the register as CSV (the FDP attendance report).
- **Live quiz battle**: host any quiz live from the quiz list. The projector shows a PIN and a QR code; learners
  join at `/play` on their phones. There is a countdown per question, faster correct answers score more,
  and the leaderboard and a podium appear after each question.

**Coding challenges**
- Lesson type **Code**: JavaScript or Python (Python runs in the browser via Pyodide, with nothing to install).
  The learner writes code, runs the tests you wrote, and the lesson completes when all tests pass.
  The tests are visible to learners and run in their browser, so use these for practice, not for exams.

**Certificates**
- A QR code on each certificate that links to its verify page, a share preview image for WhatsApp and LinkedIn,
  **Add to LinkedIn profile**, and Save as PDF

**Colleges and coordinators**
- Admins add colleges and make a TPO or HOD the **College coordinator**. The coordinator gets a read-only
  `/college` report: their college's learners, progress, quiz scores, attendance and certificates, with CSV export.

**Engagement**
- XP, levels, daily streaks and badges on the dashboard; a `/leaderboard` by week, month or year,
  for everyone, your college or one programme

**Roles**

| Role | Can do |
|---|---|
| Student | Join student and all-audience programs |
| Faculty | Join any program, including faculty-only FDPs |
| College coordinator | Read-only report for their own college (TPO / HOD) |
| Instructor | Everything a learner can, plus manage the programs assigned to them |
| Admin | Everything: all programs, users and roles |

The **first account registered** on a new database becomes Admin automatically.

---

## Run it locally

Requirements: Node.js 20.9+ (no PostgreSQL install needed for development).

```bash
npm install

# 1. Start a local PostgreSQL in a separate terminal (data is kept in ./.pgdata)
npm run db:local

# 2. Create the tables and load demo data
npm run db:migrate
npm run db:seed

# 3. Start the app
npm run dev        # http://localhost:3000
```

Demo accounts for local development (password `password123`). Never seed the live database, or change these passwords right after:

| Email | Role |
|---|---|
| admin@codesprintlabs.com | Admin |
| instructor@codesprintlabs.com | Instructor |
| student@example.com | Student |
| faculty@example.com | Faculty |

The demo web workshop uses access code **`WEB-2026`**. The demo FDP needs approval.

Useful scripts:

| Script | What it does |
|---|---|
| `npm run db:check` | Test the database connection(s) in `.env` |
| `npm run db:studio` | Browse and edit the database in Prisma Studio |
| `npm run db:migrate` | Create and apply a migration after changing `prisma/schema.prisma` |
| `npm run typecheck` / `npm run lint` | Type check and lint |

---

## Connect the database (Neon)

1. Create a project at [neon.tech](https://neon.tech). On the dashboard click **Connect** and copy two strings:
   - the **pooled** connection string (host contains `-pooler`) → `DATABASE_URL`, used by the app
   - the **direct** connection string (turn "Connection pooling" off) → `DIRECT_URL`, used for migrations.
     Remove `&channel_binding=require` from this one.
2. Put both in `.env`, then run:
   ```bash
   npm run db:check     # both lines should show ✓
   npm run db:deploy    # creates the tables
   npm run db:seed      # optional demo data (skip for the real launch)
   npm run dev
   ```

Any Postgres works (Supabase too: use its *transaction pooler* for `DATABASE_URL` and *session pooler* for `DIRECT_URL`).

## Deploy on Vercel (for example lms.codesprintlabs.com)

1. Push this folder to a GitHub repository and import it in [Vercel](https://vercel.com) (framework: Next.js, default settings).
2. Before the first deploy, add these under **Environment Variables**:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon pooled connection string |
   | `DIRECT_URL` | Neon direct connection string |
   | `SESSION_SECRET` | a new long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
   | `NEXT_PUBLIC_APP_URL` | the site's public address, e.g. `https://lms.codesprintlabs.com` (printed on certificates and QR codes) |

3. The tables must exist before the first visit: run `npm run db:deploy` locally with the same database in `.env`.
   Do this again after pulling a change that adds a migration.
4. Add the domain under **Settings → Domains**, then link it from the main site's menu.
   If you change the domain later, update `NEXT_PUBLIC_APP_URL` and redeploy.
5. On an empty database, **the first account to register becomes the Admin.**

The app installs on phones from the live HTTPS site (Chrome: "Install app"; iPhone Safari: Share → Add to Home Screen).

## Adding content: tips

- **Videos**: upload recordings to YouTube (*Unlisted* works) or Google Drive, then paste the link into a *Video* lesson.
- **PDFs / slides**: put them in Google Drive, share as *Anyone with the link*, then paste the link into a *PDF* lesson. It is previewed inline.
- **Notes** support simple markdown: `## heading`, `- list`, `**bold**`, `` `code` ``, fenced code blocks, `[link](https://…)`.
- **Bulk quiz import** format (blank line between questions; `*` marks correct answers):

  ```
  Q: Which keyword declares a constant in JavaScript?
  - var
  * const
  - let
  E: const creates a binding that cannot be reassigned.
  P: 1
  ```

---

## Project structure

```
prisma/schema.prisma        data model (users, programs, modules, lessons, quizzes, attempts, enrollments, certificates)
prisma/seed.ts              demo data
scripts/local-db.mjs        local PostgreSQL for development
src/app/(auth)/             login and register
src/app/(site)/             public site, catalog, dashboard, learning area, certificates
src/app/admin/              admin and instructor panel
src/app/actions/            server actions (auth, learning, admin)
src/lib/                    auth/session, progress and certificates, quiz grading, markdown, reports
src/app/globals.css         design tokens: change brand colours here
```

## Ideas for the next version

- File uploads straight into the LMS (Vercel Blob or S3) instead of Drive links
- Email notifications (enrollment approved, certificate issued) and password reset
- Single sign-on with the main codesprintlabs.com account
- Assignments with file submission and grading, discussion per lesson
