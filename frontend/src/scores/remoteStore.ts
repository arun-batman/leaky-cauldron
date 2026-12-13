import type { ScoreEntry, ScoreStore, ScoreSubmission } from './types';

/** Talks to the Spring Boot score API. `baseUrl` is '' when served from the same origin. */
export function createRemoteStore(baseUrl: string, fetchFn: typeof fetch = fetch): ScoreStore {
  const call = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const res = await fetchFn(`${baseUrl}${path}`, init);
    if (!res.ok) throw new Error(`Score server said ${res.status}`);
    return (await res.json()) as T;
  };
  return {
    async top(limit) {
      return { data: await call<ScoreEntry[]>(`/api/scores?limit=${limit}`), source: 'server' };
    },
    async submit(s: ScoreSubmission) {
      const data = await call<ScoreEntry>('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      });
      return { data, source: 'server' };
    },
  };
}
