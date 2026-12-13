// Every guest who can walk into the pub. Names, colours and traits all live here,
// so the cast can be renamed or replaced without touching game code.
//
// Note: the names below come from a trademarked franchise. That is fine for a
// personal project; swap them for original characters before publishing.

import type { ItemId } from './menu';

export interface Look {
  skin: string;
  hair: string;
  robe: string;
  robeShade: string;
  /** Scarf / tie colour. */
  accent: string;
  hairStyle: 'short' | 'long' | 'bald';
  hat?: string;
  beard?: string;
  glasses?: boolean;
}

export interface Character {
  id: string;
  name: string;
  look: Look;
  /** Multiplies base patience. Above 1 waits longer. */
  patience: number;
  /** Multiplies tips. */
  generosity: number;
  /** Ordered more often than other items, once unlocked. */
  favourite: ItemId;
  /** Shown when they walk out angry. */
  complaint: string;
}

export const INNKEEPER_LOOK: Look = {
  skin: '#e8b48a', hair: '#5a3a22', robe: '#6b4a2e', robeShade: '#4a3220', accent: '#f2ead8',
  hairStyle: 'bald',
};

export const CHARACTERS: Character[] = [
  {
    id: 'harry', name: 'Harry', patience: 1.0, generosity: 1.0, favourite: 'butterbeer',
    complaint: 'I have a match to get to!',
    look: { skin: '#f0c49c', hair: '#1c1c22', robe: '#2b2b38', robeShade: '#1b1b26', accent: '#b8282e', hairStyle: 'short', glasses: true },
  },
  {
    id: 'hermione', name: 'Hermione', patience: 0.8, generosity: 1.3, favourite: 'pumpkinJuice',
    complaint: 'This is hardly efficient.',
    look: { skin: '#f0c49c', hair: '#7a4a26', robe: '#2b2b38', robeShade: '#1b1b26', accent: '#b8282e', hairStyle: 'long' },
  },
  {
    id: 'ron', name: 'Ron', patience: 0.9, generosity: 0.7, favourite: 'pie',
    complaint: "I'm starving here!",
    look: { skin: '#f4cfae', hair: '#d4521e', robe: '#2b2b38', robeShade: '#1b1b26', accent: '#b8282e', hairStyle: 'short' },
  },
  {
    id: 'hagrid', name: 'Hagrid', patience: 1.4, generosity: 1.1, favourite: 'stew',
    complaint: "Shouldn'ta waited...",
    look: { skin: '#d9a07a', hair: '#2a1c14', robe: '#5a4430', robeShade: '#3e2e20', accent: '#8a6a3a', hairStyle: 'long', beard: '#2a1c14' },
  },
  {
    id: 'dumbledore', name: 'Dumbledore', patience: 1.6, generosity: 1.6, favourite: 'butterbeer',
    complaint: 'Alas, another time.',
    look: { skin: '#f0d0b8', hair: '#d8d8e0', robe: '#5b3a8c', robeShade: '#3e2766', accent: '#e0c040', hairStyle: 'long', beard: '#e4e4ec', hat: '#5b3a8c', glasses: true },
  },
  {
    id: 'mcgonagall', name: 'McGonagall', patience: 0.7, generosity: 1.2, favourite: 'pie',
    complaint: 'Most unsatisfactory.',
    look: { skin: '#eac4a8', hair: '#3a3a3a', robe: '#1f5a3a', robeShade: '#143d27', accent: '#c8b070', hairStyle: 'short', hat: '#1f5a3a', glasses: true },
  },
  {
    id: 'snape', name: 'Snape', patience: 0.6, generosity: 0.5, favourite: 'stew',
    complaint: 'Pathetic.',
    look: { skin: '#e0ccb8', hair: '#121216', robe: '#121216', robeShade: '#08080a', accent: '#2a5a3a', hairStyle: 'long' },
  },
  {
    id: 'luna', name: 'Luna', patience: 1.3, generosity: 1.0, favourite: 'pumpkinJuice',
    complaint: 'The Nargles must have taken my order.',
    look: { skin: '#f6dcc4', hair: '#f0e08a', robe: '#2b2b38', robeShade: '#1b1b26', accent: '#2a4a9a', hairStyle: 'long' },
  },
  {
    id: 'neville', name: 'Neville', patience: 1.2, generosity: 0.9, favourite: 'stew',
    complaint: 'Oh... never mind.',
    look: { skin: '#f0c8a4', hair: '#6a4a2a', robe: '#2b2b38', robeShade: '#1b1b26', accent: '#b8282e', hairStyle: 'short' },
  },
];
