# Hue Knew? 🎨

A daily crowd-colour game for Reddit, built on [Devvit Web](https://developers.reddit.com/docs).

Every day you get **5 words**. For each word you pick the colour it *feels* like,
then see where everyone else landed. You score by thinking like the crowd.
Over time the subreddit builds a **Community Colour Dictionary**.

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
│   ├── color.ts          OKLCH/OKLab maths, scoring
│   └── game.ts           constants (WORDS_PER_DAY, LAUNCH_DAY…), date helpers
│
├── server/            🅰️ MEMBER A – runs on Reddit's servers (Hono + Redis)
│   ├── index.ts          mounts all routes
│   ├── routes/
│   │   ├── api.ts        /api/* endpoints used by the game
│   │   ├── scheduler.ts  daily post at 00:00 UTC (cron in devvit.json)
│   │   ├── menu.ts       moderator menu actions
│   │   ├── forms.ts      moderator forms
│   │   └── triggers.ts   on-install
│   ├── core/             game logic: crowd, player, leaderboard, words, post, comments, flair, keys
│   └── data/wordbank.ts  built-in daily word sets
│
└── client/            🅱️ MEMBER B – runs in the post's webview (React + Tailwind)
    ├── splash.html/tsx   inline feed view (keep tiny & fast)
    ├── game.html/tsx     expanded game view entry
    ├── App.tsx           screen router
    ├── hooks/useGame.ts  game state machine
    ├── screens/          Onboarding, Play, Reveal, Results, Dictionary
    ├── components/       ColorPicker, CrowdCloud (placeholders to replace)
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
00:00 UTC  scheduler → createDailyPost() → freezes 5 words, creates post + pinned comment
player     GET  /api/init     → words, previous answers, streak
           POST /api/pick     → scored vs the crowd *before* your pick, returns crowd stats
           POST /api/finish   → total, streak, leaderboard rank
           POST /api/share    → reply under the pinned comment
```

Redis keys are all defined in `src/server/core/keys.ts`.
