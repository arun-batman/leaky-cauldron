import { describe, expect, it, vi } from 'vitest';
import { createFallbackStore } from '../fallbackStore';
import { createLocalStore } from '../localStore';
import { createRemoteStore } from '../remoteStore';
import type { ScoreStore, ScoreSubmission } from '../types';

/** Minimal in-memory Storage so tests need no browser. */
function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()].at(i) ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

const run = (name: string, gold: number, days = 1): ScoreSubmission =>
  ({ playerName: name, gold, daysSurvived: days, customersServed: 3, customersLost: 1 });

describe('local score store', () => {
  it('ranks by gold, then days survived', async () => {
    const store = createLocalStore(memoryStorage());
    await store.submit(run('Tom', 100, 2));
    await store.submit(run('Hannah', 300, 1));
    await store.submit(run('Ernie', 100, 4));
    const { data, source } = await store.top(10);
    expect(source).toBe('device');
    expect(data.map((s) => s.playerName)).toEqual(['Hannah', 'Ernie', 'Tom']);
    expect(data.map((s) => s.rank)).toEqual([1, 2, 3]);
  });

  it('returns the rank of a new score and trims the name', async () => {
    const store = createLocalStore(memoryStorage());
    await store.submit(run('Tom', 500));
    const { data } = await store.submit(run('  A very long innkeeper name indeed  ', 200));
    expect(data.rank).toBe(2);
    expect(data.playerName).toBe('A very long innkeepe');
  });

  it('survives corrupt saved data', async () => {
    const storage = memoryStorage();
    storage.setItem('leaky-cauldron.scores.v1', '{not json');
    const store = createLocalStore(storage);
    expect((await store.top(5)).data).toEqual([]);
    await store.submit(run('Tom', 10));
    expect((await store.top(5)).data).toHaveLength(1);
  });

  it('keeps scores between store instances', async () => {
    const storage = memoryStorage();
    await createLocalStore(storage).submit(run('Tom', 10));
    expect((await createLocalStore(storage).top(5)).data[0].playerName).toBe('Tom');
  });
});

describe('remote score store', () => {
  it('calls the API with the base URL', async () => {
    const fetchFn = vi.fn(async () => new Response('[]', { status: 200 }));
    const store = createRemoteStore('https://api.example.test', fetchFn as unknown as typeof fetch);
    const r = await store.top(7);
    expect(fetchFn).toHaveBeenCalledWith('https://api.example.test/api/scores?limit=7', undefined);
    expect(r.source).toBe('server');
  });

  it('throws on a server error', async () => {
    const fetchFn = vi.fn(async () => new Response('', { status: 500 }));
    const store = createRemoteStore('', fetchFn as unknown as typeof fetch);
    await expect(store.top(5)).rejects.toThrow('500');
  });
});

describe('fallback score store', () => {
  const failing: ScoreStore = {
    top: () => Promise.reject(new Error('offline')),
    submit: () => Promise.reject(new Error('offline')),
  };

  it('uses this device when the server is unreachable', async () => {
    const store = createFallbackStore(failing, createLocalStore(memoryStorage()));
    const saved = await store.submit(run('Tom', 10));
    expect(saved.source).toBe('device');
    expect((await store.top(5)).data).toHaveLength(1);
  });

  it('prefers the server when it answers', async () => {
    const server: ScoreStore = {
      top: async () => ({ data: [], source: 'server' }),
      submit: async (s) => ({ data: { ...s, id: 1, rank: 1, createdAt: '' }, source: 'server' }),
    };
    const store = createFallbackStore(server, createLocalStore(memoryStorage()));
    expect((await store.top(5)).source).toBe('server');
    expect((await store.submit(run('Tom', 1))).source).toBe('server');
  });
});
