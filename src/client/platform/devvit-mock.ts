/**
 * Stand-in for `@devvit/web/client` during local UI work (npm run dev:client).
 * vite.mock.config.ts aliases the real module to this file, so app code keeps
 * importing from '@devvit/web/client' exactly as it will on Reddit.
 *
 * Add a function here whenever the app starts using a new one from Devvit.
 */

export const context = {
  username: 'mock_player',
  postId: 't3_mock',
  subredditName: 'when_and_where_ga_dev',
};

export const navigateTo = (url: string | { url: string }) => {
  window.open(typeof url === 'string' ? url : url.url, '_blank');
};

export const showToast = (toast: string | { text: string }) => {
  const text = typeof toast === 'string' ? toast : toast.text;
  console.info('[toast]', text);
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText =
    'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#111;color:#fff;padding:8px 14px;border-radius:999px;font:14px system-ui;z-index:9999';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
};

export const requestExpandedMode = (_event: MouseEvent, entry: string) => {
  window.location.href = `/${entry}.html`;
};

export const exitExpandedMode = () => {
  window.location.href = '/splash.html';
};

export const getWebViewMode = () => 'expanded' as const;

/** Locally there is no consent prompt: acting as the player is always allowed. */
export const canRunAsUser = async (_event: Event) => true;
