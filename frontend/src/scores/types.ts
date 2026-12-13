// A leaderboard can live on the server or on this device. Screens only see this interface.

export interface ScoreEntry {
  id: number;
  rank: number;
  playerName: string;
  gold: number;
  daysSurvived: number;
  customersServed: number;
  customersLost: number;
  createdAt: string;
}

export interface ScoreSubmission {
  playerName: string;
  gold: number;
  daysSurvived: number;
  customersServed: number;
  customersLost: number;
}

/** Where a set of scores came from, so the UI can label them. */
export type ScoreSource = 'server' | 'device';

export interface ScoreResult<T> {
  data: T;
  source: ScoreSource;
}

export interface ScoreStore {
  top(limit: number): Promise<ScoreResult<ScoreEntry[]>>;
  submit(s: ScoreSubmission): Promise<ScoreResult<ScoreEntry>>;
}
