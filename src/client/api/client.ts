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
  type BonusRequest,
  type BonusResponse,
  type DictionaryResponse,
  type FinishResponse,
  type InitResponse,
  type LeaderboardResponse,
  type PickRequest,
  type PickResponse,
  type ShareResponse,
  type SuggestRequest,
  type SuggestResponse,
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
  pick: (body: PickRequest) => post<PickResponse>(ROUTES.pick, body),
  finish: () => post<FinishResponse>(ROUTES.finish),
  share: () => post<ShareResponse>(ROUTES.share),
  leaderboard: () => get<LeaderboardResponse>(ROUTES.leaderboard),
  bonus: (body: BonusRequest) => post<BonusResponse>(ROUTES.bonus, body),
  dictionary: () => get<DictionaryResponse>(ROUTES.dictionary),
  suggest: (body: SuggestRequest) => post<SuggestResponse>(ROUTES.suggest, body),
};
