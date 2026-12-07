/**
 * End-of-day screen: the answer and its credit, the score counting up, how the crowd
 * guessed (pins + years), and one clear next step: share the grid in the comments.
 * Secondary: the leaderboard and the photo album.
 */
import { canRunAsUser, context, navigateTo, showToast } from '@devvit/web/client';
import { useEffect, useState } from 'react';
import type { DaySummary, InitResponse, LeaderboardResponse, TryResult } from '../../shared/api';
import { GAME_NAME, MAX_DAILY_SCORE, MAX_TRIES, MIN_CROWD_FOR_CONFIDENCE, YEAR_BUCKET, YEAR_MAX, YEAR_MIN, todayKey } from '../../shared/game';
import { api } from '../api/client';
import { MapPicker, type MapMarker } from '../components/MapPicker';
import { PhotoReveal } from '../components/PhotoReveal';
import { Icon, type IconName } from '../components/Icon';
import { TryList } from '../components/TryList';
import { NewStamps, StreakSheet } from '../components/Passport';
import { useNextPhotoIn } from '../components/countdown';

type Props = {
  init: InitResponse;
  tries: TryResult[];
  summary: DaySummary;
  onOpenArchive: () => void;
};

export const Results = ({ init, tries, summary: first, onOpenArchive }: Props) => {
  const summary = useLiveSummary(first);
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState<{ url: string | null } | null>(null);
  const [board, setBoard] = useState(false);
  const [passport, setPassport] = useState(false);
  const { answer, score, crowd, stats } = summary;
  const total = useCountUp(score.total);

  const share = async (event: Event) => {
    setSharing(true);
    try {
      if (!(await askToActAsPlayer(event))) return;
      const res = await api.share();
      setShared({ url: res.commentUrl });
      showToast('Shared to the comments!');
    } catch {
      showToast('Could not share right now');
    } finally {
      setSharing(false);
    }
  };

  const markers: MapMarker[] = [
    ...crowd.pins.map((at): MapMarker => ({ at, tone: 'crowd' })),
    ...tries.map((t): MapMarker => ({ at: t.guess.location, tone: t.place.heat, label: String(t.tryNumber) })),
    { at: answer.location, tone: 'answer' },
  ];

  const forming = crowd.players < MIN_CROWD_FOR_CONFIDENCE;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-xl flex-col gap-4 p-3 pb-8">
        <header className="flex items-center justify-between">
          <h1 className="title text-lg">
            {GAME_NAME} <span className="text-muted">#{init.puzzleNumber}</span>
          </h1>
          <div className="flex items-center gap-2">
            <StreakButton streak={stats.streak} onClick={() => setPassport(true)} />
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${summary.solved ? 'bg-exact/20 text-exact-ink' : 'bg-cold/15 text-cold-ink'}`}>
              {summary.solved ? `${tries.length}/${MAX_TRIES}` : `X/${MAX_TRIES}`}
            </span>
          </div>
        </header>

        {/* the answer, written on the back of the print */}
        <section className="flex animate-fade-up flex-col gap-2">
          <PhotoReveal puzzle={init.puzzle} triesUsed={tries.length} full develop={false} alt={answer.title} />
          <div className="flex items-end justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="title text-2xl leading-tight">{answer.place}</p>
              <p className="text-sm">{answer.title}</p>
            </div>
            <p className="title shrink-0 rotate-[-3deg] text-4xl rounded-xl border-2 border-ink bg-accent px-2.5 py-0.5 text-ink shadow-[0_3px_0_var(--color-ink)]">{answer.year}</p>
          </div>
          <p className="flex items-start gap-1.5 px-1 text-xs text-muted">
            <Icon name="camera" className="mt-px h-3.5 w-3.5" />
            <span>
            {answer.credit}
            {answer.sourceUrl && (
              <>
                {' · '}
                <button type="button" className="underline underline-offset-2" onClick={() => navigateTo(answer.sourceUrl)}>
                  source
                </button>
              </>
            )}
            </span>
          </p>
        </section>

        {/* score */}
        <section className="print flex animate-fade-up flex-col gap-3 p-4 [animation-delay:120ms]">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="title text-lg">Your score</h2>
              <p className="text-sm text-muted tabular-nums">
                Year {score.year} · Place {score.place}
                {score.bonus > 0 && ` · Bonus ${score.bonus}`}
              </p>
            </div>
            <p className="shrink-0 leading-none tabular-nums" aria-label={`${score.total} of ${MAX_DAILY_SCORE} points`}>
              <span className="text-5xl font-black tracking-tight">{total}</span>
              <span className="text-sm text-muted"> / {MAX_DAILY_SCORE}</span>
            </p>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-line rounded-md border border-line text-center">
            <Fact icon="flame" label="Streak" value={stats.streak === 1 ? '1 day' : `${stats.streak} days`} />
            <Fact icon="trophy" label="Rank" value={summary.rank ? `#${summary.rank}` : '–'} />
            <Fact icon="users" label="Beat" value={crowd.percentile !== null && !forming ? `${crowd.percentile}%` : '–'} />
          </dl>
          <TryList tries={tries} />
        </section>

        {summary.newStamps.length > 0 && (
          <div className="animate-fade-up [animation-delay:200ms]">
            <NewStamps ids={summary.newStamps} onOpen={() => setPassport(true)} />
          </div>
        )}

        {/* share = the main next step */}
        <section className="flex animate-fade-up flex-col items-center gap-2 [animation-delay:240ms]">
          <pre className="rounded-lg bg-card px-4 py-2 font-sans text-xl leading-snug shadow-sm">{summary.grid}</pre>
          {shared ? (
            <div className="flex flex-col items-center gap-1">
              <p className="inline-flex items-center gap-1 text-sm font-semibold text-exact-ink">
                <Icon name="check" /> Your grid is in the comments
              </p>
              {shared.url && (
                <button type="button" className="btn-ghost underline" onClick={() => navigateTo(shared.url!)}>
                  View your comment
                </button>
              )}
            </div>
          ) : (
            <button className="btn-primary w-full" disabled={sharing} onClick={(e) => void share(e.nativeEvent)}>
              {sharing ? (
                'Posting…'
              ) : (
                <>
                  <Icon name="message" className="h-5 w-5" /> Share my grid in the comments
                </>
              )}
            </button>
          )}
          <Countdown />
          <JoinPrompt joined={init.joined} />
        </section>

        {/* the crowd */}
        <section className="flex animate-fade-up flex-col gap-2 [animation-delay:360ms]">
          <div className="flex items-baseline justify-between">
            <h2 className="title text-lg">Where everyone guessed</h2>
            <span className="text-xs text-muted">{crowd.players.toLocaleString()} players</span>
          </div>
          <MapPicker value={null} markers={markers} focus={answer.location} />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Icon name="star" filled className="h-3.5 w-3.5 fill-accent text-ink" /> the answer
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="grid h-4 w-4 place-items-center rounded-full border-[1.5px] border-ink bg-cool text-[9px] font-black text-ink">1</span> your tries
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-full bg-map-crowd/60 blur-[1.5px]" /> where others guessed first
            </span>
          </p>
          {forming && <p className="text-xs text-muted italic">The crowd is still forming. Come back later to see more pins.</p>}

          <h2 className="title mt-2 text-lg">When everyone guessed</h2>
          <YearHistogram histogram={crowd.yearHistogram} answer={answer.year} mine={tries[0]?.guess.year ?? null} />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-2 rounded-t-sm border-[1.5px] border-ink bg-accent" /> the real decade
            </span>
            {tries[0] && (
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-3 w-2 rounded-t-sm bg-grape" /> your first guess
              </span>
            )}
            <span>Average score today: {Math.round(crowd.averageScore)}</span>
          </p>
        </section>

        <section className="flex gap-2">
          <button className="btn-secondary flex-1" onClick={() => setBoard(true)}>
            <Icon name="trophy" /> Leaderboard
          </button>
          <button className="btn-secondary flex-1" onClick={onOpenArchive}>
            <Icon name="album" /> Past photos
          </button>
        </section>
      </div>

      {board && <LeaderboardSheet onClose={() => setBoard(false)} />}
      {passport && <StreakSheet stats={stats} today={todayKey()} onClose={() => setPassport(false)} />}
    </div>
  );
};

/**
 * Sharing and joining run as the player, so Reddit needs their consent first. This shows Reddit's
 * own prompt the first time (and again when the app asks for something new). Must run on the tap.
 */
const askToActAsPlayer = async (event: Event) => {
  if (await canRunAsUser(event)) return true;
  showToast('Allow When & Where to act for you, then tap again');
  return false;
};

/** Flame + streak count; opens the streak and passport sheet. */
const StreakButton = ({ streak, onClick }: { streak: number; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`${streak} day streak. Open your streak and stamps`}
    className="relative inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border-2 border-ink bg-card px-2.5 py-0.5 text-sm font-black tabular-nums shadow-[0_2px_0_var(--color-ink)] before:absolute before:-inset-1.5 before:content-[''] active:translate-y-px active:shadow-none"
  >
    <Icon name="flame" filled className="h-4 w-4 text-pop" /> {streak}
  </button>
);

const Fact = ({ icon, label, value }: { icon: IconName; label: string; value: string }) => (
  <div className="flex flex-col items-center gap-0.5 px-1 py-2">
    <dt className="inline-flex items-center gap-1 text-[11px] text-muted">
      <Icon name={icon} className="h-3.5 w-3.5" /> {label}
    </dt>
    <dd className="text-base font-semibold tabular-nums">{value}</dd>
  </div>
);

/**
 * Rank, "beat %" and the crowd keep changing as others finish: refresh them every
 * 45 s while the screen is visible, and at once when the player comes back to it.
 */
const useLiveSummary = (first: DaySummary) => {
  const [live, setLive] = useState(first);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      api
        .init()
        .then((r) => alive && r.summary && setLive(r.summary))
        .catch(() => {}); // keep showing what we have
    };
    const timer = setInterval(refresh, 45_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return live;
};

/** Counts up from 0 to `target` (instantly when motion is reduced). */
const useCountUp = (target: number, ms = 1100) => {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still) return;
    let raf = 0;
    const start = performance.now() + 250;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / ms));
      setN(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, still]);
  return still ? target : n;
};

/** Time left until the next photo (00:00 UTC). */
const Countdown = () => (
  <p className="text-sm text-muted">
    Next photo in <b className="text-ink tabular-nums">{useNextPhotoIn()}</b>
  </p>
);

/**
 * The way back tomorrow: join the subreddit so the next photo lands in the feed.
 * Only on an explicit tap, never bundled with sharing.
 */
const JoinPrompt = ({ joined: already }: { joined: boolean }) => {
  const [joined, setJoined] = useState(already);
  const [busy, setBusy] = useState(false);
  const sub = context.subredditName;

  const join = async (event: Event) => {
    setBusy(true);
    try {
      if (!(await askToActAsPlayer(event))) return;
      await api.subscribe();
      setJoined(true);
      showToast(sub ? `Joined r/${sub}` : 'Joined!');
    } catch {
      showToast('Could not join right now');
    } finally {
      setBusy(false);
    }
  };

  if (joined) {
    return (
      <p className="inline-flex items-center gap-1 text-sm text-muted">
        <Icon name="bell" className="h-4 w-4" /> Tomorrow's photo will be in your feed
      </p>
    );
  }
  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line px-3 py-2.5">
      <Icon name="bell" className="h-5 w-5 shrink-0 text-grape" />
      <p className="flex min-w-0 flex-1 flex-col text-sm leading-snug">
        <b className="[overflow-wrap:anywhere]">{sub ? `r/${sub}` : 'Join us'}</b>
        <span className="text-muted">A new photo in your feed every day</span>
      </p>
      <button type="button" className="btn-secondary min-h-10 shrink-0 px-4 py-1.5 text-sm" disabled={busy} onClick={(e) => void join(e.nativeEvent)}>
        {busy ? 'Joining…' : 'Join'}
      </button>
    </div>
  );
};

const YearHistogram = ({ histogram, answer, mine }: { histogram: number[]; answer: number; mine: number | null }) => {
  const max = Math.max(1, ...histogram);
  const bucketOf = (y: number) => Math.floor((y - YEAR_MIN) / YEAR_BUCKET);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex h-24 items-end gap-px" role="img" aria-label={`First-try years of all players. The answer is ${answer}.`}>
        {histogram.map((n, i) => {
          const isAnswer = bucketOf(answer) === i;
          const isMine = mine !== null && bucketOf(mine) === i;
          return (
            <div key={i} className="relative flex h-full flex-1 flex-col justify-end">
              {isAnswer && <Icon name="star" filled className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 text-ink" />}
              {isMine && !isAnswer && <Icon name="caretDown" className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 text-grape" />}
              <div
                className={`w-full origin-bottom animate-[pop_0.5s_ease-out_both] rounded-t-sm ${isAnswer ? 'border-2 border-ink bg-accent' : isMine ? 'bg-grape' : 'bg-ink/15'}`}
                style={{ height: `${Math.max(3, (n / max) * 84)}%`, animationDelay: `${i * 12}ms` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-muted tabular-nums">
        <span>{YEAR_MIN}</span>
        <span>{YEAR_MIN + Math.floor(histogram.length / 2) * YEAR_BUCKET}</span>
        <span>{YEAR_MAX}</span>
      </div>
    </div>
  );
};

const LeaderboardSheet = ({ onClose }: { onClose: () => void }) => {
  const [data, setData] = useState<LeaderboardResponse | null | 'error'>(null);
  // Live: scores land the moment players finish, so refresh every 20 s while the sheet is open.
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .leaderboard()
        .then((d) => alive && setData(d))
        .catch(() => alive && setData((prev) => (prev && prev !== 'error' ? prev : 'error')));
    void load();
    const timer = setInterval(load, 20_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  const meListed = data && data !== 'error' && data.me && data.entries.some((e) => e.username === data.me!.username);

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Today's leaderboard"
        className="mx-auto flex max-h-[80%] w-full max-w-xl animate-fade-up flex-col gap-3 rounded-t-2xl bg-paper p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="title inline-flex items-center gap-2 text-xl">
            <Icon name="trophy" className="h-5 w-5 fill-accent text-ink" /> Today’s best
            <span className="inline-flex items-center gap-1 rounded-full bg-exact/15 px-2 py-0.5 font-sans text-[11px] font-extrabold tracking-wide text-exact-ink uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-exact motion-safe:animate-pulse" /> Live
            </span>
          </h2>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        {data === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : data === 'error' ? (
          <p className="text-sm text-muted">Couldn’t load the leaderboard.</p>
        ) : data.entries.length === 0 ? (
          <p className="text-sm text-muted">Nobody yet. You could be first!</p>
        ) : (
          <ol className="flex flex-col gap-1 overflow-y-auto">
            {data.entries.map((e) => (
              <Row key={e.rank} rank={e.rank} name={e.username} score={e.score} me={e.username === data.me?.username} />
            ))}
            {data.me && !meListed && (
              <>
                <li className="text-center text-muted">⋯</li>
                <Row rank={data.me.rank} name={data.me.username} score={data.me.score} me />
              </>
            )}
          </ol>
        )}
      </div>
    </div>
  );
};

/** Gold, silver, bronze rank badges for the top three. */
const MEDAL = ['border-2 border-ink bg-accent text-ink', 'border-2 border-ink bg-[#dcd8e6] text-ink', 'border-2 border-ink bg-[#f0a96b] text-ink'];
const Row = ({ rank, name, score, me }: { rank: number; name: string; score: number; me: boolean }) => (
  <li className={`flex items-center gap-3 rounded-lg px-3 py-2 ${me ? 'bg-accent/15 font-semibold' : 'bg-card'}`}>
    <span
      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${MEDAL[rank - 1] ?? 'text-muted'}`}
    >
      {rank}
    </span>
    <span className="flex-1 truncate">u/{name}</span>
    <b className="tabular-nums">{score}</b>
  </li>
);
