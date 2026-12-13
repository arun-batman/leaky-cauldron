// Picks the leaderboard backend from build-time settings:
//   VITE_SCORE_MODE = 'auto' (default): server first, this device if unreachable
//                     'local': this device only (static hosting such as GitHub Pages)
//                     'remote': server only
//   VITE_API_BASE   = score server URL, '' for the same origin (Vite proxies /api in dev)

import { createFallbackStore } from './fallbackStore';
import { createLocalStore } from './localStore';
import { createRemoteStore } from './remoteStore';
import type { ScoreStore } from './types';

export type { ScoreEntry, ScoreResult, ScoreSource, ScoreStore, ScoreSubmission } from './types';

export function createScoreStore(mode: string | undefined, apiBase: string | undefined): ScoreStore {
  const local = createLocalStore(window.localStorage);
  const remote = createRemoteStore(apiBase ?? '');
  if (mode === 'local') return local;
  if (mode === 'remote') return remote;
  return createFallbackStore(remote, local);
}

export const scoreStore: ScoreStore = createScoreStore(import.meta.env.VITE_SCORE_MODE, import.meta.env.VITE_API_BASE);
