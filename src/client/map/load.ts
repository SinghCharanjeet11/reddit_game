/** Downloads the map shapes once (a separate chunk, so the splash stays small). A failed download can be retried. */
export type Geo = typeof import('./countries');

let geoPromise: Promise<Geo> | null = null;

export const preloadMap = () =>
  (geoPromise ??= import('./countries').catch((err: unknown) => {
    geoPromise = null;
    throw err;
  }));
