import { useCallback, useEffect, useReducer, useState } from 'react';
import { scoreStore } from './scores';
import GameCanvas from './components/GameCanvas';
import Hud, { ChatterPanel, Log } from './components/Hud';
import Leaderboard from './components/Leaderboard';
import { MENU, itemsUnlockedOn } from './game/data/menu';
import { createGame, endTutorial, setLayout, startNextDay, type GameState } from './game/engine';
import { tutorialHint } from './game/tutorial';
import { LANDSCAPE, PORTRAIT } from './game/layout';
import { PORTRAIT_QUERY, useMediaQuery } from './hooks/useMediaQuery';

type Screen = 'title' | 'playing';

export default function App() {
  const [screen, setScreen] = useState<Screen>('title');
  // The game state is a mutable object advanced by the frame loop; React only
  // re-reads it when the canvas ticks (about ten times a second).
  const [game, setGame] = useState<GameState | null>(null);
  const [, forceRender] = useReducer((n: number) => n + 1, 0);
  const [paused, setPaused] = useState(false);
  // Upright screens get the tall arrangement of the pub; rotating mid-game keeps everything.
  const layout = useMediaQuery(PORTRAIT_QUERY) ? PORTRAIT : LANDSCAPE;
  useEffect(() => {
    if (game) setLayout(game, layout);
  }, [game, layout]);
  // Once the doors open for real, the tutorial has been seen.
  useEffect(() => {
    if (game && !game.tutorial && game.clock > 0) markTutorialDone();
  });

  const newGame = (tutorial = !tutorialDone()) => {
    setGame(createGame(Date.now(), layout, { tutorial }));
    setPaused(false);
    setScreen('playing');
  };

  const togglePause = useCallback(() => setPaused((p) => !p), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'playing' && (e.key === 'p' || e.key === 'Escape')) togglePause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, togglePause]);

  if (screen === 'title' || !game) return <TitleScreen onStart={() => newGame()} onTutorial={() => newGame(true)} />;

  return (
    <div className="app">
      <Hud game={game} paused={paused} onPause={togglePause} />
      <div className="stage">
        <GameCanvas game={game} paused={paused} onTick={forceRender} />
        <Coach game={game} onSkip={() => { endTutorial(game); markTutorialDone(); forceRender(); }} />
        <div className="overlay-bottom">
          <ChatterPanel game={game} />
          <Log game={game} />
        </div>
        {paused && game.phase !== 'dayEnd' && game.phase !== 'shutDown' && (
          <div className="modal"><h2>Paused</h2><button onClick={togglePause}>Resume</button></div>
        )}
        {game.phase === 'dayEnd' && (
          <DayEnd game={game} onNext={() => { startNextDay(game); forceRender(); }} />
        )}
        {game.phase === 'shutDown' && <ShutDown game={game} onAgain={() => newGame(false)} onTitle={() => setScreen('title')} />}
      </div>
    </div>
  );
}

const TUTORIAL_KEY = 'lc-tutorial-done';
const tutorialDone = () => localStorage.getItem(TUTORIAL_KEY) === '1';
const markTutorialDone = () => localStorage.setItem(TUTORIAL_KEY, '1');

/** Banner with the current tutorial step; the canvas draws the matching arrow. */
function Coach({ game, onSkip }: { game: GameState; onSkip: () => void }) {
  const hint = tutorialHint(game);
  if (!hint) return null;
  return (
    <div className="coach" role="status">
      <p>{hint.text}</p>
      <button className="small ghost" onClick={onSkip}>Skip tutorial</button>
    </div>
  );
}

function TitleScreen({ onStart, onTutorial }: { onStart: () => void; onTutorial: () => void }) {
  return (
    <div className="title-screen">
      <h1>The Leaky Cauldron</h1>
      <p className="tagline">Keep the wizards fed, keep the doors open.</p>
      <div className="title-buttons">
        <button className="big" onClick={onStart}>Open the pub</button>
        {tutorialDone() && <button className="ghost" onClick={onTutorial}>Play the tutorial</button>}
      </div>
      <div className="how">
        <h3>How to play</h3>
        <ol>
          <li>A guest sits down and raises a <b>!</b>. Click their table to take the order.</li>
          <li>Click a station to start cooking or pouring. Click it again when it is ready to pick it up. You can carry two things.</li>
          <li>Click the guest's table to serve. Food left too long on the cauldron or in the oven burns; click it to scrape it off.</li>
          <li>Guests love to gossip about the wizarding world. Click one to hear a story.</li>
          <li>Clicks queue up (numbered markers), so plan your route. The bin throws away what you carry.</li>
          <li>Happy guests raise your reputation. Guests who run out of patience storm out and lower it. At zero, the pub is shut down.</li>
        </ol>
      </div>
      <h3>Best innkeepers</h3>
      <Leaderboard />
    </div>
  );
}

function DayEnd({ game, onNext }: { game: GameState; onNext: () => void }) {
  const tomorrow = itemsUnlockedOn(game.day + 1).filter((id) => MENU[id].unlockDay === game.day + 1);
  return (
    <div className="modal">
      <h2>Day {game.day} done</h2>
      <p>Served {game.today.served} · Lost {game.today.lost} · Burnt {game.today.burnt}</p>
      <p>Earned <b>{game.today.gold}g</b> (total {game.gold}g)</p>
      {tomorrow.length > 0 && <p className="new">New on the menu tomorrow: {tomorrow.map((id) => MENU[id].name).join(', ')}</p>}
      <p className="muted">Tomorrow gets busier.</p>
      <button onClick={onNext}>Open for day {game.day + 1}</button>
    </div>
  );
}

function ShutDown({ game, onAgain, onTitle }: { game: GameState; onAgain: () => void; onTitle: () => void }) {
  const [name, setName] = useState(() => localStorage.getItem('lc-name') ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedId, setSavedId] = useState<number | undefined>();

  const save = async () => {
    const playerName = name.trim().slice(0, 20);
    if (!playerName) return;
    localStorage.setItem('lc-name', playerName);
    setState('saving');
    try {
      const { data } = await scoreStore.submit({
        playerName, gold: game.gold, daysSurvived: game.day,
        customersServed: game.totalServed, customersLost: game.totalLost,
      });
      setSavedId(data.id);
      setState('saved');
    } catch {
      setState('error');
    }
  };

  return (
    <div className="modal wide">
      <h2>Closed by order of the Ministry</h2>
      <p>Your reputation hit zero on day {game.day}.</p>
      <p>Gold <b>{game.gold}g</b> · Served {game.totalServed} · Lost {game.totalLost}</p>
      {state !== 'saved' && (
        <div className="save-row">
          <input value={name} maxLength={20} placeholder="Your name" onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()} />
          <button disabled={state === 'saving' || !name.trim()} onClick={save}>Save score</button>
        </div>
      )}
      {state === 'error' && <p className="muted">The score could not be saved.</p>}
      {state === 'saved' && <Leaderboard highlightId={savedId} refreshKey={savedId} />}
      <div className="save-row">
        <button onClick={onAgain}>Try again</button>
        <button className="ghost" onClick={onTitle}>Title</button>
      </div>
    </div>
  );
}
