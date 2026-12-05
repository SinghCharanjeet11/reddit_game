/** In-memory stand-in for '@devvit/analytics/server/reddit' (Devvit Journeys). */
type Event = { type: 'start' | 'progress' | 'end' | 'appReady'; [key: string]: unknown };

export const journeys = {
  events: [] as Event[],
  failStart: false,
  reset() {
    journeys.events = [];
    journeys.failStart = false;
  },
};

let nextId = 1;
const receipt = { status: 'JOURNEY_RECEIPT_ACCEPTED' };

export const telemetry = {
  async startJourney() {
    if (journeys.failStart) throw new Error('telemetry unavailable');
    const journeyId = `journey-${nextId++}`;
    journeys.events.push({ type: 'start', journeyId });
    return { journeyId, receipt };
  },
  async journeyProgress(request: Record<string, unknown>) {
    journeys.events.push({ type: 'progress', ...request });
    return { receipt };
  },
  async endJourney(request: Record<string, unknown>) {
    journeys.events.push({ type: 'end', ...request });
    return { receipt };
  },
  async appReady() {
    journeys.events.push({ type: 'appReady' });
    return { receipt };
  },
};
