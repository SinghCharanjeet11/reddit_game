# Then & There 📸

A daily photo game for Reddit, built on [Devvit Web](https://developers.reddit.com/docs).

Every day there's **one photo**. Guess **the year** it was taken and **drop a pin** where it was taken.
You get **5 tries**. After each one we tell you:

- **Year:** older ↑ or younger ↓, and how close (🟥 25+ years · 🟧 10–25 · 🟨 within 10 · 🟩 within 2 · ✅ exact)
- **Place:** how many km away and which way (↗️), and whether you picked the right country

The twist: you start with a **tight crop** of the photo, and it **zooms out** after every wrong try.
At the end you see where the whole subreddit guessed, and share a spoiler-free grid in the comments.

---

## Quick start

```bash
npm install
```

| Who | Command | What it does |
|---|---|---|
| Client work | `npm run dev:client` | Opens `http://localhost:5173/game.html` with a **mock server**. No Reddit login needed. |
| Server / full app | `npm run login` then `npm run dev` | Builds and runs the real app inside a private test subreddit on Reddit (`devvit playtest`). |
| Everyone, before pushing | `npm run check && npm run test:unit` | Type-check, lint and unit tests. |
| Release | `npm run deploy` | Uploads a new private version (**do not** run `npm run launch` during the hackathon). |

Node **24+** is required (see `.nvmrc`).

---

## Project layout & ownership

```
src/
├── shared/            🤝 SHARED – the contract between client and server
│   ├── api.ts            request/response types + ROUTES (change together only)
│   ├── geo.ts            distance, direction, year/place feedback, scoring, share grid
│   └── game.ts           constants (MAX_TRIES, REVEAL_ZOOM, YEAR_MIN…), date helpers
│
├── server/            🅰️ MEMBER A – runs on Reddit's servers (Hono + Redis)
│   ├── index.ts          mounts all routes
│   ├── routes/
│   │   ├── api.ts        /api/* endpoints used by the game
│   │   ├── scheduler.ts  daily post at 00:00 UTC (cron in devvit.json)
│   │   ├── menu.ts       moderator menu actions
│   │   ├── forms.ts      moderator forms
│   │   └── triggers.ts   on-install
│   ├── core/             game logic: puzzles, crowd, player, leaderboard, post, comments, flair, keys
│   └── data/photos.ts    built-in daily photo puzzles (images live in public/photos/)
│
└── client/            🅱️ MEMBER B – runs in the post's webview (React + Tailwind)
    ├── splash.html/tsx   inline feed view (keep tiny & fast)
    ├── game.html/tsx     expanded game view entry
    ├── App.tsx           screen router
    ├── hooks/useGame.ts  game state machine
    ├── screens/          Onboarding, Play, Results, Archive
    ├── components/       PhotoReveal, YearPicker, MapPicker, TryList (placeholders to replace)
    ├── api/client.ts     typed API calls (real or mock)
    ├── api/mock.ts       in-memory fake server for `dev:client`
    ├── platform/         Devvit SDK stub used only in mock mode
    └── styles/index.css  design tokens + Tailwind

tests/                 unit tests for src/shared (node --test)
devvit.json            app config: entrypoints, menu, forms, triggers, scheduler  (🅰️)
vite.config.ts         real build (Devvit plugin)                                   (🅰️)
vite.mock.config.ts    local mock build                                             (🅱️)
```

### Ground rules

1. **Stay in your folder.** 🅰️ edits `src/server/**` + `devvit.json`; 🅱️ edits `src/client/**`.
2. **`src/shared/api.ts` is the contract.** Agree first, change it in its own commit
   (`contract: add X to InitResponse`), then both sides update. When the server
   changes a response, update `src/client/api/mock.ts` to match.
3. **Branches:** `server/<feature>` and `client/<feature>` → pull request into `main`.
   Keep PRs small; merge often (at least twice a day).
4. **`main` must always build:** run `npm run check && npm run test:unit` before pushing.
5. Look for `TODO(Member A)` / `TODO(Member B)` comments: they mark each person's open work.

---

## How a day works

```
00:00 UTC  scheduler → createDailyPost() → freezes today's photo, creates post + pinned comment
player     GET  /api/init     → photo (no answer!), tries so far, streak, players today
           POST /api/guess    → { year, location, country } → feedback; when the day ends
                                (found both, or 5 tries used) it also returns the answer,
                                score, crowd map and share grid
           POST /api/share    → reply under the pinned comment with the emoji grid
           GET  /api/archive  → past days' photos and answers (never today's)
```

The server never sends today's answer before the player is done. Redis keys are all defined in `src/server/core/keys.ts`.

## Photos

Only **public-domain or openly licensed** photos (Library of Congress, Wikimedia Commons,
national archives, Flickr Commons). Every photo needs its credit and an archive link that
confirms the year and place. See the rules at the top of `src/server/data/photos.ts`.
