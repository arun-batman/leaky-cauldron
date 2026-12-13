import { TUNING, type GameState } from '../game/engine';
import { MENU, itemsUnlockedOn } from '../game/data/menu';

/** The pub opens at 5pm and closes its door at 11pm. */
function clockLabel(seconds: number): string {
  const frac = Math.min(1, seconds / TUNING.dayLength);
  const minutes = 17 * 60 + Math.floor(frac * 6 * 60);
  const h = Math.floor(minutes / 60);
  const m = Math.floor((minutes % 60) / 10) * 10;
  return `${h > 12 ? h - 12 : h}:${m.toString().padStart(2, '0')} pm`;
}

export default function Hud({ game, paused, onPause }: { game: GameState; paused: boolean; onPause: () => void }) {
  const rep = game.reputation;
  const repClass = rep > 50 ? 'good' : rep > 25 ? 'mid' : 'low';
  return (
    <div className="hud">
      <div className="hud-block">
        <span className="label">Day</span> {game.day}
      </div>
      <div className="hud-block">
        <span className="label">{game.phase === 'open' ? 'Time' : 'Door'}</span>{' '}
        {game.phase === 'open' ? clockLabel(game.clock) : 'closed'}
      </div>
      <div className="hud-block rep">
        <span className="label">Reputation</span>
        <div className="meter">
          <div className={`fill ${repClass}`} style={{ width: `${rep}%` }} />
        </div>
        <span>{Math.round(rep)}</span>
      </div>
      <div className="hud-block gold">{game.gold}g</div>
      <button className="small" onClick={onPause}>{paused ? 'Resume' : 'Pause'}</button>
    </div>
  );
}

export function MenuBoard({ game }: { game: GameState }) {
  return (
    <div className="menu-board">
      {itemsUnlockedOn(game.day).map((id) => (
        <span key={id}>
          {MENU[id].name} <b>{MENU[id].price}g</b>
        </span>
      ))}
    </div>
  );
}

export function Log({ game }: { game: GameState }) {
  return (
    <ul className="log">
      {game.log.map((l, i) => (
        <li key={`${i}-${l}`} style={{ opacity: 1 - i * 0.22 }}>{l}</li>
      ))}
    </ul>
  );
}

export function ChatterPanel({ game }: { game: GameState }) {
  const c = game.chatter;
  return (
    <div className={`chatter ${c ? 'on' : ''}`}>
      {c ? (
        <>
          <b>{c.name}:</b> {c.text}
        </>
      ) : (
        <span className="muted">Click a guest to hear what they have to say.</span>
      )}
    </div>
  );
}
