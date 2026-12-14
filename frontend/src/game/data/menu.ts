// Everything the pub serves. Change names, prices, cook times or unlock days here.

export type ItemId = 'butterbeer' | 'pumpkinJuice' | 'stew' | 'pie';

export interface MenuItem {
  id: ItemId;
  name: string;
  /** Short upper-case label painted on the counter under the station. */
  label: string;
  price: number;
  /** Seconds the station needs to make one. */
  prepTime: number;
  /** Seconds a finished item can sit before it burns. null = never burns (drinks). */
  burnAfter: number | null;
  /** First day this item appears on the menu. */
  unlockDay: number;
  /** Key into the station layout (one station makes one item). */
  station: StationId;
}

export type StationId = 'tap' | 'jug' | 'cauldron' | 'oven';

export const MENU: Record<ItemId, MenuItem> = {
  butterbeer: {
    id: 'butterbeer', name: 'Butterbeer', label: 'BEER', price: 6, prepTime: 2, burnAfter: null, unlockDay: 1, station: 'tap',
  },
  stew: {
    id: 'stew', name: 'Cauldron Stew', label: 'STEW', price: 10, prepTime: 5, burnAfter: 18, unlockDay: 1, station: 'cauldron',
  },
  pumpkinJuice: {
    id: 'pumpkinJuice', name: 'Pumpkin Juice', label: 'JUICE', price: 5, prepTime: 2.5, burnAfter: null, unlockDay: 2, station: 'jug',
  },
  pie: {
    id: 'pie', name: "Shepherd's Pie", label: 'PIE', price: 12, prepTime: 6, burnAfter: 16, unlockDay: 3, station: 'oven',
  },
};

export const ITEM_IDS = Object.keys(MENU) as ItemId[];

export function itemsUnlockedOn(day: number): ItemId[] {
  return ITEM_IDS.filter((id) => MENU[id].unlockDay <= day);
}
