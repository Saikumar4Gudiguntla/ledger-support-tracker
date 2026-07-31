# Ledger — Support Rates & Contracts Tracker

A small internal web app for the team to track support-rate contracts (prospects and
signed clients), log actual hours against budgets, and blend local/offshore rates —
replacing the shared Excel workbook. Built from your original
"Support Rates - Prospects & Clients" workbook: the **Proposed** and **Signed** sheets
became one Contracts table (with a Status field), and the **Tracker** sheet became the
Hours Tracker page. Your 15 existing rows are already loaded in (see `server/src/seed.js`).

## What's inside

```
support-tracker/
  server/     Node/Express API + SQLite database (better-sqlite3)
  client/     React app (Vite)
```

- **No individual accounts to manage.** Everyone signs in with their name plus one
  shared team access code you set yourself — no confusing per-user Excel sharing.
- **Everything is connected.** Contracts, hours tracked against them, and the activity
  log all reference the same underlying data — nothing lives in a separate,
  disconnected sheet.
- **Fully editable, not read-only.** Add, edit, delete contracts; log hours as they're
  used; every change is timestamped and attributed to the person who made it.
- **Rate Calculator** replaces the manual blend-rate scratch math from the bottom of
  your old sheets.

## Running it locally

Requires Node.js 18+.

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
# edit .env: set TEAM_ACCESS_CODE and JWT_SECRET to your own values
npm run seed     # loads your original 15 contracts (safe to run once)
npm start         # runs on http://localhost:4000
```

### 2. Frontend

In a second terminal:

```bash
cd client
npm install
npm run dev       # runs on http://localhost:5173
```

Open `http://localhost:5173`, sign in with any name and the access code you set in
`server/.env`.

## Deploying for the team

The simplest path is one small always-on machine or a platform like **Railway**,
**Render**, or a basic VPS (DigitalOcean, Linode, etc.). Two services:

1. **API** (`server/`): deploy as a Node web service.
   - Set environment variables `TEAM_ACCESS_CODE`, `JWT_SECRET`, `PORT` (most hosts set
     this for you), and optionally `DB_PATH`.
   - **Important:** SQLite is a file on disk. On platforms with ephemeral filesystems
     (e.g. some free tiers), attach a persistent volume/disk and point `DB_PATH` at it,
     or the data will be wiped on redeploy.
   - Run `npm run seed` once after first deploy (e.g. via a one-off shell/console
     command on the host) if you want your original 15 contracts pre-loaded.

2. **Frontend** (`client/`): run `npm run build`, then serve the generated `client/dist`
   folder as a static site (Netlify, Vercel, Render static site, or the same VPS via
   nginx). Point it at your deployed API by editing `client/vite.config.js`'s proxy
   during build, or simplest: serve the frontend from the *same* host as the API and
   have Express serve `client/dist` as static files (see note below) so there's only
   one URL and no CORS to configure.

### Simplest single-URL option

If you'd rather have one URL instead of two, add this to the bottom of
`server/src/index.js` (after building the client with `npm run build` in `client/`):

```js
const path = require('path');
app.use(express.static(path.join(__dirname, '../../client/dist')));
app.get('*', (req, res) =>
  res.sendFile(path.join(__dirname, '../../client/dist/index.html'))
);
```

Then one Node process serves both the API and the app, and the whole team just visits
that one server's URL.

## Data model

- **clients** — just a name, created automatically the first time you type it into a
  contract form.
- **contracts** — one row per client + SKU combination. Status is `Prospect`, `Signed`,
  or `Lost`. All subtotals, total hours, total value, and average rate are computed on
  every read from the raw hours/rates you enter — never stored separately, so they can
  never go stale or be edited into an inconsistent state the way spreadsheet formulas
  sometimes do.
- **tracker** — one row per contract: budgeted hours and actual hours logged. Balance
  and health (on track / at risk / over budget) are computed the same way.
- **activity_log** — an append-only history of every create/update/delete, with who did
  it and when, for team accountability.

## What didn't carry over from the original workbook

Below the main tables in your **Proposed** and **Signed** sheets there were several ad
hoc worked calculations (per-client rate blend math using different guideline splits,
e.g. the "Local/Offshore 40/60" example). Those were scratch work, not part of the
structured client/contract records, so they weren't imported as data rows — but that
exact workflow is now the **Rate Calculator** page, so you can redo that kind of
"what would this rate come out to" math any time without a spreadsheet.

Your original workbook is unchanged and untouched — nothing here modifies it.
