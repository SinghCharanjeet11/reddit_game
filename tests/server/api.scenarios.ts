/**
 * End-to-end scenarios for the server routes, against in-memory Redis/Reddit/Journeys.
 * Run with `npm run test:server` (see run.mjs; not picked up by test:unit).
 */
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { beforeEach, mock, test } from 'node:test';
import { Hono } from 'hono';
import { context, fake } from './fakes/devvit-web-server.ts';
import { journeys } from './fakes/devvit-analytics.ts';
import { api } from '../../src/server/routes/api.ts';
import { forms } from '../../src/server/routes/forms.ts';
import { menu } from '../../src/server/routes/menu.ts';
import { scheduler } from '../../src/server/routes/scheduler.ts';
import { PHOTO_BANK } from '../../src/server/data/photos.ts';
import { MAX_DAILY_SCORE, MAX_TRIES, YEAR_MAX, YEAR_MIN, puzzleNumber } from '../../src/shared/game.ts';

const app = new Hono();
app.route('/api', api);
app.route('/internal/menu', menu);
app.route('/internal/form', forms);
app.route('/internal/scheduler', scheduler);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;
const call = async (method: 'GET' | 'POST', path: string, body?: unknown) => {
  const res = await app.request(path, {
    method,
    ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  return { status: res.status, json: (await res.json()) as Json };
};

const at = (iso: string) => mock.timers.setTime(Date.parse(iso));
const as = (userId: string | undefined, username?: string) => {
  context.userId = userId;
  if (userId && username) fake.users[userId] = username;
};
const openPost = async () => {
  const { status } = await call('POST', '/internal/scheduler/daily-post');
  assert.equal(status, 200);
  const post = fake.posts.at(-1)!;
  context.postId = post.id;
  return post;
};
const answerFor = (day: string) => PHOTO_BANK[(puzzleNumber(day) - 1) % PHOTO_BANK.length]!;
const exact = (day: string) => {
  const a = answerFor(day);
  return { year: a.year, location: a.location, country: a.country };
};
const wrong = (day: string) => {
  const a = answerFor(day);
  return { year: a.year > 1900 ? a.year - 40 : a.year + 40, location: { lat: -a.location.lat, lng: a.location.lng > 0 ? -100 : 100 }, country: 'AQ' };
};

beforeEach(() => {
  fake.reset();
  journeys.reset();
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-09T10:00:00Z') });
});

test('the daily post: created once, with a stickied comment, and the scheduler never duplicates it', async () => {
  await openPost();
  await call('POST', '/internal/scheduler/daily-post');
  await call('POST', '/internal/menu/post-create');
  assert.equal(fake.posts.length, 1);
  assert.match(fake.posts[0]!.title, /^When & Where #6: guess the year and the place/);
  assert.equal(fake.stickied.length, 1);
  assert.equal(fake.comments[0]!.parent, fake.posts[0]!.id);
});

test('init never leaks the answer before the player is done', async () => {
  await openPost();
  as('t2_alice', 'alice');
  const { status, json } = await call('GET', '/api/init');
  assert.equal(status, 200);
  assert.equal(json.puzzleNumber, 6);
  assert.deepEqual(Object.keys(json.puzzle).sort(), ['focus', 'image', 'teaser']);
  const a = answerFor('2026-12-09');
  const text = JSON.stringify(json);
  for (const secret of [a.place, a.title, a.credit, String(a.location.lat)]) assert.ok(!text.includes(secret), secret);
  assert.equal(json.summary, null);
});

test('five wrong tries end the day: score, flair, leaderboard, journey; extra guesses change nothing', async () => {
  await openPost();
  as('t2_alice', 'alice');
  const day = '2026-12-09';
  for (let i = 1; i < MAX_TRIES; i++) {
    const { status, json } = await call('POST', '/api/guess', wrong(day));
    assert.equal(status, 200);
    assert.equal(json.triesLeft, MAX_TRIES - i);
    assert.equal(json.summary, null);
    assert.equal(json.result.year.direction, answerFor(day).year > 1900 ? 'younger' : 'older');
  }
  const last = await call('POST', '/api/guess', wrong(day));
  assert.equal(last.json.triesLeft, 0);
  assert.equal(last.json.summary.solved, false);
  assert.equal(last.json.summary.answer.place, answerFor(day).place);
  assert.equal(last.json.summary.rank, 1);
  assert.equal(fake.flair.length, 1);

  const again = await call('POST', '/api/guess', exact(day));
  assert.equal(again.status, 200);
  assert.equal(again.json.tries.length, MAX_TRIES);
  assert.equal(again.json.summary.solved, false);
  assert.equal(fake.flair.length, 1, 'flair is set once per day');

  const types = journeys.events.map((e) => e.type);
  assert.deepEqual(types, ['start', 'progress', 'progress', 'progress', 'progress', 'end']);
  assert.deepEqual(
    journeys.events.filter((e) => e.type === 'progress').map((e) => e.progress),
    [0.2, 0.4, 0.6, 0.8]
  );
  const end = journeys.events.at(-1)!;
  assert.equal(end.complete, true);
  assert.deepEqual(end.game, { win: false, score: last.json.summary.score.total });
});

test('an exact first guess solves the day with the maximum score', async () => {
  await openPost();
  as('t2_bob', 'bob');
  const { json } = await call('POST', '/api/guess', exact('2026-12-09'));
  assert.equal(json.result.tryNumber, 1);
  assert.equal(json.result.year.direction, 'exact');
  assert.equal(json.result.place.found, true);
  assert.equal(json.summary.solved, true);
  assert.equal(json.summary.score.total, MAX_DAILY_SCORE);
  assert.equal(json.summary.stats.streak, 1);
  assert.equal(fake.flair[0]!.text, 'Time Traveller'); // the 🔥 streak shows from day 2
  assert.deepEqual((journeys.events.at(-1) as Json).game, { win: true, score: MAX_DAILY_SCORE });
});

test('a double tap only uses one try', async () => {
  await openPost();
  as('t2_carol', 'carol');
  const guess = wrong('2026-12-09');
  const [a, b] = await Promise.all([call('POST', '/api/guess', guess), call('POST', '/api/guess', guess)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  const { json } = await call('GET', '/api/init');
  assert.equal(json.tries.length, 1);
});

test('bad input and logged-out players are refused politely', async () => {
  await openPost();
  as(undefined);
  assert.equal((await call('GET', '/api/init')).status, 200);
  assert.equal((await call('POST', '/api/guess', exact('2026-12-09'))).status, 401);
  as('t2_alice', 'alice');
  assert.equal((await call('POST', '/api/guess', {})).status, 400);
  assert.equal((await call('POST', '/api/guess', { year: 1900, location: { lat: 'x', lng: 0 }, country: null })).status, 400);
  const clamped = await call('POST', '/api/guess', { year: 1200, location: { lat: 10, lng: 10 }, country: null });
  assert.equal(clamped.json.result.guess.year, YEAR_MIN);
});

test('leaderboard and crowd stats rank players and never expose user ids', async () => {
  await openPost();
  const day = '2026-12-09';
  as('t2_alice', 'alice');
  for (let i = 0; i < MAX_TRIES; i++) await call('POST', '/api/guess', wrong(day));
  as('t2_bob', 'bob');
  const bob = await call('POST', '/api/guess', exact(day));
  assert.equal(bob.json.summary.rank, 1);
  assert.equal(bob.json.summary.crowd.players, 2);
  assert.equal(bob.json.summary.crowd.percentile, 100);
  assert.ok(!JSON.stringify(bob.json.summary.crowd).includes('t2_'));
  const board = await call('GET', '/api/leaderboard');
  assert.deepEqual(
    board.json.entries.map((e: Json) => [e.rank, e.username]),
    [
      [1, 'bob'],
      [2, 'alice'],
    ]
  );
  assert.equal(board.json.me.rank, 1);
});

test('leaderboard ties: same points go to fewer tries, then to whoever finished first', async () => {
  await openPost();
  const day = '2026-12-09';
  // carol and dave both solve on try 2 (same points); carol finishes later in the day
  as('t2_dave', 'dave');
  await call('POST', '/api/guess', { ...exact(day), year: exact(day).year + 1 });
  at('2026-12-09T11:00:00Z');
  await call('POST', '/api/guess', exact(day));
  as('t2_carol', 'carol');
  await call('POST', '/api/guess', { ...exact(day), year: exact(day).year + 1 });
  at('2026-12-09T15:00:00Z');
  await call('POST', '/api/guess', exact(day));
  // erin solves on try 1: the most points
  as('t2_erin', 'erin');
  await call('POST', '/api/guess', exact(day));
  const board = await call('GET', '/api/leaderboard');
  assert.deepEqual(
    board.json.entries.map((e: Json) => [e.rank, e.username]),
    [
      [1, 'erin'],
      [2, 'dave'],
      [3, 'carol'],
    ]
  );
  // players only ever see the points, never the packed value
  assert.equal(board.json.entries[0].score, MAX_DAILY_SCORE);
  assert.equal(board.json.entries[1].score, board.json.entries[2].score);
  assert.ok(board.json.entries[1].score < MAX_DAILY_SCORE);
});

test('every hour the pinned comment shows the top players; unchanged hours make no edit; midnight writes the final', async () => {
  await openPost();
  const day = '2026-12-09';
  const pinned = () => fake.comments.find((c) => fake.stickied.includes(c.id))!;
  assert.ok(!pinned().text.includes('Top'), 'no board before the first hourly run');

  as('t2_sepia', 'sepia_steve');
  await call('POST', '/api/guess', exact(day));
  as('t2_bob', 'bob');
  for (let i = 0; i < MAX_TRIES; i++) await call('POST', '/api/guess', wrong(day));

  at('2026-12-09T11:05:00Z');
  assert.equal((await call('POST', '/internal/scheduler/leaderboard-hourly')).status, 200);
  const text = pinned().text;
  assert.match(text, /Top 5 so far.*11:05 UTC/);
  assert.ok(text.indexOf('sepia\\_steve') < text.indexOf('bob'), 'best first, underscores escaped');
  assert.ok(!text.includes('u/'), 'names never ping anyone');
  assert.equal(fake.edits.length, 1);

  // nothing changed: no Reddit call
  at('2026-12-09T12:05:00Z');
  await call('POST', '/internal/scheduler/leaderboard-hourly');
  assert.equal(fake.edits.length, 1);

  // just after midnight: yesterday's post gets its final standings
  at('2026-12-10T00:05:00Z');
  await call('POST', '/internal/scheduler/leaderboard-hourly');
  assert.match(pinned().text, /Final top 5/);
});

test('sharing: only after finishing, posted as the player under the pinned comment, once a day', async () => {
  await openPost();
  const pinned = fake.stickied[0];
  as('t2_alice', 'alice');
  assert.equal((await call('POST', '/api/share')).status, 400);
  await call('POST', '/api/guess', exact('2026-12-09'));

  fake.failComments = true;
  assert.equal((await call('POST', '/api/share')).status, 500);
  fake.failComments = false;

  const first = await call('POST', '/api/share');
  assert.equal(first.status, 200);
  const comment = fake.comments.at(-1)!;
  assert.equal(comment.parent, pinned);
  assert.equal(comment.runAs, 'USER');
  assert.match(comment.text, /u\/alice · When & Where #6 · 1\/5/);
  assert.ok(first.json.commentUrl.includes(comment.id.slice(3)));

  const second = await call('POST', '/api/share');
  assert.equal(second.json.commentUrl, first.json.commentUrl);
  assert.equal(fake.comments.length, 2, 'pinned + one share');
});

test('joining: only for logged-in players, remembered for the next visit', async () => {
  await openPost();
  assert.equal((await call('POST', '/api/subscribe')).status, 401);

  as('t2_alice', 'alice');
  assert.equal((await call('GET', '/api/init')).json.joined, false);
  const res = await call('POST', '/api/subscribe');
  assert.equal(res.status, 200);
  assert.deepEqual(fake.subscribed, ['t2_alice']);
  assert.equal((await call('GET', '/api/init')).json.joined, true);

  as('t2_bob', 'bob');
  assert.equal((await call('GET', '/api/init')).json.joined, false);
});

test('a new day: new post and photo, yesterday in the archive, streaks follow only today', async () => {
  await openPost();
  const day1Post = context.postId;
  as('t2_alice', 'alice');
  await call('POST', '/api/guess', exact('2026-12-09'));

  at('2026-12-10T00:05:00Z');
  const archiveEarly = await call('GET', '/api/archive');
  assert.deepEqual(
    archiveEarly.json.entries.map((e: Json) => e.dayKey),
    ['2026-12-09']
  );
  await openPost();
  assert.equal(fake.posts.length, 2);
  const init = await call('GET', '/api/init');
  assert.equal(init.json.puzzleNumber, 7);
  assert.equal(init.json.stats.streak, 1, 'yesterday still counts');
  const day2 = await call('POST', '/api/guess', exact('2026-12-10'));
  assert.equal(day2.json.summary.stats.streak, 2);

  const archive = await call('GET', '/api/archive');
  assert.deepEqual(
    archive.json.entries.map((e: Json) => e.dayKey),
    ['2026-12-09'],
    'today is never in the archive'
  );
  assert.equal(archive.json.entries[0].answer.year, answerFor('2026-12-09').year);

  // Replaying an old post shows the old result and leaves the streak alone.
  context.postId = day1Post;
  const replay = await call('GET', '/api/init');
  assert.equal(replay.json.dayKey, '2026-12-09');
  assert.equal(replay.json.summary.solved, true);
  assert.equal(replay.json.stats.streak, 2);

  // Miss a day: the streak resets, the best streak stays.
  at('2026-12-12T08:00:00Z');
  await openPost();
  const later = await call('GET', '/api/init');
  assert.equal(later.json.stats.streak, 0);
  assert.equal(later.json.stats.bestStreak, 2);

  // Playing an old post late counts as a game but never starts a streak.
  as('t2_dave', 'dave');
  context.postId = day1Post;
  const late = await call('POST', '/api/guess', exact('2026-12-09'));
  assert.equal(late.json.summary.stats.gamesPlayed, 1);
  assert.equal(late.json.summary.stats.streak, 0);
});

test('stamps: earned once, shown on the day they were earned; the week strip follows the days played', async () => {
  await openPost();
  as('t2_alice', 'alice');
  const before = await call('GET', '/api/init');
  assert.deepEqual(before.json.stats.stamps, []);
  assert.deepEqual(before.json.stats.week, [false, false, false, false, false, false, false]);

  const day1 = await call('POST', '/api/guess', exact('2026-12-09'));
  assert.deepEqual(day1.json.summary.newStamps, ['first-print', 'spot-on', 'bullseye', 'first-try']);
  assert.equal(day1.json.summary.stats.countries, 1);
  assert.equal(day1.json.summary.stats.week.at(-1), true);
  const again = await call('GET', '/api/init');
  assert.deepEqual(again.json.summary.newStamps, day1.json.summary.newStamps, 'a revisit still shows what that day earned');

  at('2026-12-10T09:00:00Z');
  await openPost();
  for (let i = 0; i < 5; i++) await call('POST', '/api/guess', wrong('2026-12-10'));
  const day2 = await call('GET', '/api/init');
  assert.deepEqual(day2.json.summary.newStamps, [], 'stamps already held are not earned again');
  assert.deepEqual(day2.json.stats.week.slice(-2), [true, true]);

  at('2026-12-11T09:00:00Z');
  await openPost();
  const day3 = await call('POST', '/api/guess', exact('2026-12-11'));
  assert.deepEqual(day3.json.summary.newStamps, ['streak-3']);
  assert.equal(day3.json.summary.stats.stamps.length, 5);
  assert.equal(day3.json.summary.stats.countries, 2);

  as('t2_bob', 'bob');
  assert.deepEqual((await call('GET', '/api/init')).json.stats.stamps, [], 'stamps are per player');
});

test('telemetry trouble never blocks a guess; App.Ready route works', async () => {
  await openPost();
  as('t2_alice', 'alice');
  journeys.failStart = true;
  const { status } = await call('POST', '/api/guess', wrong('2026-12-09'));
  assert.equal(status, 200);
  journeys.failStart = false;
  const ready = await call('POST', '/api/telemetry/journey/app-ready');
  assert.equal(ready.status, 200);
  assert.equal(journeys.events.at(-1)!.type, 'appReady');
});

test('moderators can queue a photo, and it becomes the next new day', async () => {
  await openPost();
  const bad = await call('POST', '/internal/form/queue-photo', { year: '1700', lat: '200' });
  assert.match(bad.json.showToast, /^Check: photo.*year.*lat.*lng.*country.*place.*credit/);

  const upload = 'https://i.redd.it/example.jpeg';
  const ok = await call('POST', '/internal/form/queue-photo', {
    upload,
    year: '1969',
    lat: '28.6',
    lng: '-80.6',
    country: 'us',
    place: 'Cape Kennedy, Florida',
    credit: 'NASA · public domain',
  });
  assert.match(ok.json.showToast, /^Queued/);

  at('2026-12-10T00:01:00Z');
  await openPost();
  as('t2_alice', 'alice');
  const init = await call('GET', '/api/init');
  assert.equal(init.json.puzzle.image, upload);
  const done = await call('POST', '/api/guess', { year: 1969, location: { lat: 28.6, lng: -80.6 }, country: 'US' });
  assert.equal(done.json.summary.solved, true);
});

test('the photo bank: every entry is complete and its image file exists', () => {
  const ids = new Set<string>();
  for (const p of PHOTO_BANK) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    ids.add(p.id);
    const file = `public/${p.image}`;
    assert.ok(existsSync(file), `missing ${file}`);
    assert.ok(statSync(file).size <= 300 * 1024, `${file} is over 300 KB`);
    assert.ok(p.year >= YEAR_MIN && p.year <= YEAR_MAX, `${p.id} year`);
    assert.ok(Math.abs(p.location.lat) <= 90 && Math.abs(p.location.lng) <= 180, `${p.id} location`);
    assert.match(p.country, /^[A-Z]{2}$/);
    assert.ok(p.focus.x >= 0 && p.focus.x <= 1 && p.focus.y >= 0 && p.focus.y <= 1, `${p.id} focus`);
    assert.match(p.credit, /public domain|CC BY/, `${p.id} credit needs a licence`);
    assert.match(p.sourceUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, `${p.id} source`);
    assert.ok(p.place.length > 3 && p.title.length > 3, `${p.id} text`);
  }
  // Judging runs Dec 9–16: eight different photos, then plenty of margin.
  const judging = Array.from({ length: 8 }, (_, i) => answerFor(`2026-12-${String(9 + i).padStart(2, '0')}`).id);
  assert.equal(new Set(judging).size, 8);
  assert.ok(PHOTO_BANK.length >= 30);
});
