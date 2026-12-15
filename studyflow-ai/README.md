# StudyFlow AI

**Plan Smarter. Study Better. Achieve More.**

StudyFlow AI is a student productivity web app that helps college students manage assignments, balance workloads, see deadlines coming and generate a personal day-by-day study schedule. Hoot, the owl mascot, reacts to what you do throughout the app.

Everything runs in the browser with no build step, no dependencies and no paid services. Data is saved in the browser's localStorage.

## Run it locally

You need [Node.js 18+](https://nodejs.org) (or Python 3).

```bash
cd studyflow-ai
npm start            # same as: node server.js
# open http://localhost:5173
```

No Node? Any static server works, for example `python3 -m http.server 5173`, then open http://localhost:5173.

> Open it through a local server, not by double-clicking `index.html`. Browsers block ES modules and secure password hashing on `file://` pages.

Run the planner unit tests with `npm test`.

## Demo in 60 seconds

1. Open the homepage and click **Get Started**, or **Log in → Continue in demo mode** for no account at all.
2. Finish the 5-step onboarding (name, daily hours, study days, goals).
3. On the empty dashboard, click **Load demo data** (8 realistic assignments).
4. Go to **Study Plan → Generate Study Plan**. Open "Why this was scheduled here" on any session.
5. Tick off a session, move one with **Move**, then check **Calendar** and **Today**.
6. Start **Focus Mode**, complete an assignment, and look at **Achievements**.
7. Refresh the browser: everything is still there.

**Settings → Data management** has *Load Demo Data*, *Reset Demo* and *Clear All Data* (with confirmation), plus a JSON export.

## Features

| Area | What it does |
|---|---|
| Homepage | Hero, workload problem, smart planner intro, features, How It Works (problem / solution / benefits), final CTA, footer |
| Login & sign up | Local accounts with real password checks, show/hide password, forgot password, clearly labelled demo mode, Google button (works only when configured) |
| Owl mascot | Idle blink and pointer-following eyes, reads along as you type, covers eyes for passwords, peeks when shown, curious on blur, success, gentle error, celebrate, planning (glasses), empty-state wave, focus (reading), rest (break) |
| Onboarding | Name, daily study hours, preferred days, goals and weekly hour goal; editable later in Settings |
| Dashboard | Greeting, totals, completed, planned hours, streak, weekly progress chart, overall progress ring, upcoming deadlines, workload alerts, next recommended tasks, quick actions, owl tips |
| Assignments | Add, edit, delete (with confirm), mark complete, search, filter by subject and status, sort by due date / difficulty / completion / title, card and list views |
| AI Study Planner Prototype | Rule-based, explained scheduling (see below); regenerate, move sessions, mark sessions done, progress per assignment, completed sessions kept on regenerate, "plan out of date" banner |
| Calendar | Month and week views, deadlines, sessions, overloaded-day highlights, keyboard navigation, day detail panel |
| Alerts | Overdue, due soon, overlapping deadlines, overloaded days (with a suggested lighter day), "start earlier" when the work doesn't fit, unplanned assignments |
| Today | Start-here task, recommended order, today's sessions, carried-over sessions, completed today, remaining study time |
| Focus Mode | 25-minute focus and 5-minute break, start / pause / resume / reset, assignment selection, chime, distraction-free full screen, owl reading a book; sessions are logged |
| Streaks & achievements | 9 badges, current and best streak, 14-day activity, consistency. Only real completed activity counts |
| Settings | Profile, daily hours, study days, weekly goal, session length, deadline buffer, notification preferences (incl. optional browser notifications), data management, log out |

## How the planner works

`src/planner/rulePlanner.js` is pure logic with no UI or storage, and is covered by `tests/planner.test.js`.

1. Only unfinished work is planned: remaining hours = estimate minus hours from completed sessions.
2. Assignments are ordered by deadline, then difficulty, then remaining effort.
3. Work is split into sessions no longer than your max session length (hard assignments use blocks of at most 1.5h).
4. Sessions go on preferred study days between today and the deadline minus your buffer (default 1 day early).
5. Each session goes to the day with the most free time, slightly preferring earlier days and not repeating an assignment on one day.
6. The daily limit is only exceeded if there's no other way to finish on time; then the buffer is dropped first, and only after that are days marked overloaded.
7. Completed sessions are always preserved.

Every session stores the reasons it was placed where it is, and the plan stores overall notes. Nothing claims an AI model is connected.

**Connecting a real AI service later:** set `AI_PLANNER_ENDPOINT` in `src/config.js`. `src/planner/index.js` will POST `{ assignments, sessions, prefs, today }` and expects the same shape the rule planner returns. If the call fails it falls back to the prototype and says so.

## Authentication and privacy

- Local accounts live only in this browser. Passwords are never stored: only a PBKDF2-SHA256 hash (210,000 iterations, random salt) via the Web Crypto API.
- Because accounts are local, there is no email password reset. "Forgot password?" explains this and lets you remove the local account.
- Demo mode needs no password and is labelled in the top bar and sidebar.
- **Google sign-in** is disabled until you add a Google OAuth Web client ID to `GOOGLE_CLIENT_ID` in `src/config.js` (and add `http://localhost:5173` as an authorised origin in Google Cloud Console). For production, verify the ID token on a server.
- For real multi-device accounts, replace `src/core/auth.js` and `src/core/storage.js` with calls to your backend; the rest of the app talks to them only through `store`.

## Project structure

```
studyflow-ai/
├── index.html              App entry
├── server.js               Zero-dependency static server (npm start)
├── owl-preview.html        Every owl expression side by side
├── tests/planner.test.js   Planner unit tests (npm test)
└── src/
    ├── main.js             Router, auth guards, global events
    ├── config.js           Google client ID, optional AI endpoint
    ├── styles/             tokens.css (brand colours), base, components, owl, app, pages, landing, auth
    ├── core/               store, storage, auth, dates, workload alerts, progress/streaks, achievements, recommendations, demo data, notifications
    ├── planner/            rulePlanner.js (pure rules) + index.js (service boundary)
    ├── components/         owl, layout (sidebar/top bar), ui (toast, modal, confirm, celebration), charts, icons, assignment form
    └── pages/              landing, auth, onboarding, dashboard, today, assignments, planner, calendar, focus, achievements, settings
```

## Brand

All colours come from `src/styles/tokens.css`: Forest Green `#12302A`, Soft Sage `#DDE6DA` and Hot Pink `#FF2E8A`, plus tints and shades of those three. Fonts are Fraunces (headings) and Inter (UI), loaded from Google Fonts with system fallbacks if offline.

## Browser support

Current Chrome, Edge, Firefox and Safari on desktop and mobile. Respects `prefers-reduced-motion`.
