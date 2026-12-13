import type { ScoreStore } from './types';

/**
 * Uses the primary store (the server) and falls back to the secondary
 * (this device) whenever the primary fails, for example on a static host.
 */
export function createFallbackStore(primary: ScoreStore, secondary: ScoreStore): ScoreStore {
  return {
    async top(limit) {
      try {
        return await primary.top(limit);
      } catch {
        return secondary.top(limit);
      }
    },
    async submit(s) {
      try {
        return await primary.submit(s);
      } catch {
        return secondary.submit(s);
      }
    },
  };
}
