/**
 * In-memory stand-in for '@devvit/web/server' (context, redis, reddit), used by the
 * server scenario tests (tests/server/run.mjs swaps it in with a bundler alias).
 * Every Redis call yields to the event loop first, so concurrent requests interleave
 * the way they would against real Redis.
 */
type Row = { member: string; score: number };

const kv = new Map<string, string>();
const hashes = new Map<string, Map<string, string>>();
const zsets = new Map<string, Map<string, number>>();
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

export const context: { postId?: string | undefined; userId?: string | undefined; subredditName: string } = {
  subredditName: 'when_and_where_test',
};

export const fake = {
  users: {} as Record<string, string>,
  posts: [] as { id: string; title: string }[],
  comments: [] as { id: string; parent: string; text: string; runAs?: string }[],
  edits: [] as string[],
  stickied: [] as string[],
  flair: [] as { username: string; text: string }[],
  failComments: false,
  subscribed: [] as string[],
  reset() {
    kv.clear();
    hashes.clear();
    zsets.clear();
    fake.users = {};
    fake.posts = [];
    fake.comments = [];
    fake.edits = [];
    fake.stickied = [];
    fake.flair = [];
    fake.failComments = false;
    fake.subscribed = [];
    context.postId = undefined;
    context.userId = undefined;
  },
};

const hash = (key: string) => {
  if (!hashes.has(key)) hashes.set(key, new Map());
  return hashes.get(key)!;
};
const zset = (key: string) => {
  if (!zsets.has(key)) zsets.set(key, new Map());
  return zsets.get(key)!;
};
const ascending = (key: string): Row[] =>
  [...(zsets.get(key) ?? new Map<string, number>()).entries()]
    .map(([member, score]) => ({ member, score }))
    .sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));

export const redis = {
  async get(key: string) {
    await tick();
    return kv.get(key);
  },
  async set(key: string, value: string) {
    await tick();
    kv.set(key, String(value));
    return 'OK';
  },
  async del(...keys: string[]) {
    await tick();
    for (const key of keys) {
      kv.delete(key);
      hashes.delete(key);
      zsets.delete(key);
    }
  },
  async incrBy(key: string, by: number) {
    await tick();
    const value = Number(kv.get(key) ?? 0) + by;
    kv.set(key, String(value));
    return value;
  },
  async expire(_key: string, _seconds: number) {
    await tick();
  },
  async hGet(key: string, field: string) {
    await tick();
    return hashes.get(key)?.get(field);
  },
  async hGetAll(key: string) {
    await tick();
    return Object.fromEntries(hashes.get(key) ?? []) as Record<string, string>;
  },
  async hSet(key: string, values: Record<string, string>) {
    await tick();
    const h = hash(key);
    let added = 0;
    for (const [field, value] of Object.entries(values)) {
      if (!h.has(field)) added++;
      h.set(field, String(value));
    }
    return added;
  },
  async hSetNX(key: string, field: string, value: string) {
    await tick();
    const h = hash(key);
    if (h.has(field)) return 0;
    h.set(field, String(value));
    return 1;
  },
  async hIncrBy(key: string, field: string, by: number) {
    await tick();
    const h = hash(key);
    const value = Number(h.get(field) ?? 0) + by;
    h.set(field, String(value));
    return value;
  },
  async zAdd(key: string, ...rows: Row[]) {
    await tick();
    const z = zset(key);
    for (const row of rows) z.set(row.member, row.score);
    return rows.length;
  },
  async zRange(key: string, start: number, stop: number, options?: { by?: string; reverse?: boolean }) {
    await tick();
    const rows = ascending(key);
    if (options?.reverse) rows.reverse();
    return rows.slice(start, stop < 0 ? rows.length + stop + 1 : stop + 1);
  },
  async zScore(key: string, member: string) {
    await tick();
    return zsets.get(key)?.get(member);
  },
  async zRank(key: string, member: string) {
    await tick();
    const index = ascending(key).findIndex((row) => row.member === member);
    return index === -1 ? undefined : index;
  },
  async zCard(key: string) {
    await tick();
    return zsets.get(key)?.size ?? 0;
  },
};

let nextId = 1;
export const reddit = {
  async subscribeToCurrentSubreddit() {
    await tick();
    if (!context.userId) throw new Error('no user');
    if (!fake.subscribed.includes(context.userId)) fake.subscribed.push(context.userId);
  },
  async getCurrentUsername() {
    await tick();
    return context.userId ? fake.users[context.userId] : undefined;
  },
  async submitCustomPost(options: { title: string }) {
    await tick();
    const post = { id: `t3_post${nextId++}`, title: options.title };
    fake.posts.push(post);
    return post;
  },
  async submitComment(options: { id: string; text: string; runAs?: string }) {
    await tick();
    if (fake.failComments) throw new Error('reddit is down');
    const id = `t1_c${nextId++}`;
    fake.comments.push({ id, parent: options.id, text: options.text, ...(options.runAs ? { runAs: options.runAs } : {}) });
    return {
      id,
      permalink: `/r/${context.subredditName}/comments/x/_/${id.slice(3)}/`,
      distinguish: async (sticky: boolean) => {
        if (sticky) fake.stickied.push(id);
      },
    };
  },
  async getCommentById(id: string) {
    await tick();
    const found = fake.comments.find((c) => c.id === id);
    if (!found) throw new Error(`no comment ${id}`);
    return {
      id,
      edit: async ({ text }: { text: string }) => {
        found.text = text;
        fake.edits.push(id);
      },
    };
  },
  async setUserFlair(options: { username: string; text: string }) {
    await tick();
    fake.flair.push({ username: options.username, text: options.text });
  },
};
