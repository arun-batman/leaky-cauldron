import type { ScoreEntry, ScoreStore, ScoreSubmission } from './types';

const KEY = 'leaky-cauldron.scores.v1';
const MAX_KEPT = 50;

type Saved = Omit<ScoreEntry, 'rank'>;

/** Same ordering as the server: gold, then days, then earliest. */
function compare(a: Saved, b: Saved): number {
  return b.gold - a.gold || b.daysSurvived - a.daysSurvived || a.createdAt.localeCompare(b.createdAt);
}

/** Keeps scores in the browser (localStorage), for play without a server. */
export function createLocalStore(storage: Storage, now: () => Date = () => new Date()): ScoreStore {
  const load = (): Saved[] => {
    try {
      const parsed = JSON.parse(storage.getItem(KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const save = (all: Saved[]) => storage.setItem(KEY, JSON.stringify(all));
  const ranked = (all: Saved[]): ScoreEntry[] => [...all].sort(compare).map((s, i) => ({ ...s, rank: i + 1 }));

  return {
    async top(limit) {
      return { data: ranked(load()).slice(0, limit), source: 'device' };
    },
    async submit(s: ScoreSubmission) {
      const all = load();
      const entry: Saved = {
        ...s,
        playerName: s.playerName.trim().slice(0, 20),
        id: all.reduce((m, x) => Math.max(m, x.id), 0) + 1,
        createdAt: now().toISOString(),
      };
      const kept = [...all, entry].sort(compare).slice(0, MAX_KEPT);
      save(kept);
      const rank = ranked([...all, entry]).find((x) => x.id === entry.id)!.rank;
      return { data: { ...entry, rank }, source: 'device' };
    },
  };
}
