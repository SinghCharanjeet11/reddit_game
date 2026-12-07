/**
 * Typed API client. Screens/hooks call ONLY these functions – never `fetch` directly.
 *
 * - On Reddit (npm run dev / playtest)  → real server in src/server.
 * - Locally  (npm run dev:client)        → in-memory mock in ./mock.ts.
 *
 * OWNER: Member B (client). Shapes come from src/shared/api.ts.
 */
import {
  ROUTES,
  type ArchiveResponse,
  type GuessRequest,
  type GuessResponse,
  type InitResponse,
  type LeaderboardResponse,
  type ShareResponse,
  type SubscribeResponse,
} from '../../shared/api';
// The mock is loaded lazily, so it never ends up in the Reddit build.
const mock = async () => (await import('./mock')).mockServer;

const USE_MOCK = import.meta.env.VITE_MOCK === 'true';

const get = async <T>(url: string): Promise<T> => {
  if (USE_MOCK) return (await mock()).handle<T>('GET', url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return (await res.json()) as T;
};

const post = async <T>(url: string, body: unknown = {}): Promise<T> => {
  if (USE_MOCK) return (await mock()).handle<T>('POST', url, body);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return (await res.json()) as T;
};

export const api = {
  init: () => get<InitResponse>(ROUTES.init),
  guess: (body: GuessRequest) => post<GuessResponse>(ROUTES.guess, body),
  share: () => post<ShareResponse>(ROUTES.share),
  subscribe: () => post<SubscribeResponse>(ROUTES.subscribe),
  leaderboard: () => get<LeaderboardResponse>(ROUTES.leaderboard),
  archive: () => get<ArchiveResponse>(ROUTES.archive),
};
