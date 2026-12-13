import { useEffect, useState } from 'react';
import { scoreStore, type ScoreEntry, type ScoreSource } from '../scores';

export default function Leaderboard({ highlightId, refreshKey = 0 }: { highlightId?: number; refreshKey?: number }) {
  const [scores, setScores] = useState<ScoreEntry[] | null>(null);
  const [source, setSource] = useState<ScoreSource>('server');
  const [error, setError] = useState(false);

  useEffect(() => {
    scoreStore
      .top(10)
      .then((r) => {
        setScores(r.data);
        setSource(r.source);
        setError(false);
      })
      .catch(() => setError(true));
  }, [refreshKey]);

  if (error) return <p className="muted">High scores are unavailable right now.</p>;
  if (!scores) return <p className="muted">Loading high scores...</p>;

  const note = source === 'device' ? <p className="muted">Scores saved on this device.</p> : null;
  if (scores.length === 0) return <>{note}<p className="muted">No scores yet. Be the first landlord in the book.</p></>;

  return (
    <>
      {note}
      <table className="leaderboard">
        <thead>
          <tr><th>#</th><th>Innkeeper</th><th>Gold</th><th>Days</th><th>Served</th></tr>
        </thead>
        <tbody>
          {scores.map((s) => (
            <tr key={s.id} className={s.id === highlightId ? 'me' : undefined}>
              <td>{s.rank}</td><td>{s.playerName}</td><td>{s.gold}</td><td>{s.daysSurvived}</td><td>{s.customersServed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
