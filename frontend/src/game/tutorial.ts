// The guided first serve. The engine pauses the clock, arrivals and patience
// while a tutorial runs; this module works out which step the player is on
// from the game state and what to say and point at.

import type { GameState, Target } from './engine';

export type TutorialStep = 'arrive' | 'takeOrder' | 'pour' | 'wait' | 'pickUp' | 'serve' | 'enjoy';

export interface TutorialHint {
  step: TutorialStep;
  text: string;
  /** What the arrow points at, or null when there is nothing to tap. */
  target: Target | null;
}

/** Which step the tutorial is on, or null once the first guest has paid. */
export function tutorialStep(s: GameState): TutorialStep | null {
  const g = s.guests[0];
  if (!g) return null;
  if (g.status === 'walkingIn') return 'arrive';
  if (g.status === 'waitingToOrder') return 'takeOrder';
  if (g.status === 'eating' || g.status === 'leaving') return 'enjoy';
  const item = g.order[0];
  if (s.innkeeper.hands.includes(item)) return 'serve';
  const station = s.stations.find((st) => st.item === item)!;
  if (station.status === 'idle' || station.status === 'burnt') return 'pour';
  if (station.status === 'cooking') return 'wait';
  return 'pickUp';
}

export function tutorialHint(s: GameState): TutorialHint | null {
  if (!s.tutorial) return null;
  const step = tutorialStep(s);
  if (!step) return null;
  const g = s.guests[0];
  const table: Target = { kind: 'table', index: g.table };
  const tap: Target = { kind: 'station', id: 'tap' };
  switch (step) {
    case 'arrive':
      return { step, text: `${g.character.name} is coming in. Guests sit at a free table.`, target: null };
    case 'takeOrder':
      return { step, text: `${g.character.name} raised a "!" to order. Tap their table and the innkeeper walks over.`, target: table };
    case 'pour':
      return { step, text: 'They want a Butterbeer. Tap the barrel to start pouring.', target: tap };
    case 'wait':
      return { step, text: 'Pouring. The bar above the barrel shows progress.', target: null };
    case 'pickUp':
      return { step, text: 'Ready! Tap the barrel again to pick up the drink.', target: tap };
    case 'serve':
      return { step, text: `Now tap ${g.character.name}'s table to serve it.`, target: table };
    case 'enjoy':
      return {
        step,
        text: 'Served! Happy guests pay and raise your reputation. Serve everyone before their green patience bar runs out.',
        target: null,
      };
  }
}
