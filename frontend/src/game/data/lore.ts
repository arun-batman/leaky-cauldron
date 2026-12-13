// Things guests chat about when you click them. Written in our own words as
// trivia about the story world, not quotations. Add, edit or replace freely.
//
// `by` limits a line to one guest (a Character id). Lines without `by` can be
// said by anyone.

export interface LoreLine {
  text: string;
  by?: string;
}

export const LORE: LoreLine[] = [
  { text: 'This pub hides a brick archway out back that opens onto a whole shopping street.' },
  { text: 'Wizarding money runs on Galleons, Sickles and Knuts. Seventeen Sickles make a Galleon.' },
  { text: 'The wizarding bank is run by goblins, and its vaults sit deep under the city.' },
  { text: 'Wand sellers say the wand picks the wizard, not the other way round.' },
  { text: 'The school sorts new students into four houses using a talking hat.' },
  { text: 'Students reach school on a scarlet steam train from a platform between nine and ten.' },
  { text: 'The school sport is played on broomsticks with four balls and seven players a side.' },
  { text: 'Catching the little golden ball in that sport is worth one hundred and fifty points.' },
  { text: 'Owls carry the post. Some families keep one for every member.' },
  { text: 'The castle staircases like to move. Some steps vanish if you are not paying attention.' },
  { text: 'A ghost teaches one of the school classes and has not noticed he died.' },
  { text: 'Chocolate frogs come with collectable cards of famous witches and wizards.' },
  { text: "Every-flavour beans really mean every flavour. Earwax is one of them." },
  { text: 'There is a village near the school with a sweet shop and a pub that serves a warm frothy drink.' },
  { text: 'Wizard photographs move, and the people in them sometimes wander out of frame.' },
  { text: 'Portraits in the castle talk back, and a few guard the house common rooms.' },
  { text: 'A powerful wizard can turn into an animal at will. Some never registered.' },
  { text: 'The wizarding prison was once guarded by soul-draining hooded creatures.' },
  { text: 'A mirror in the castle shows you what you want most, which is not the same as what you need.' },
  { text: 'A cloak that makes you invisible was passed down through one family for generations.' },
  { text: 'There is a room in the castle that only appears when you truly need it.' },
  { text: 'A forest at the edge of the school grounds is off limits for good reason.' },
  { text: 'House-elves work in the castle kitchens and are freed if given clothes.' },
  { text: 'A time-turning necklace once let a student attend two lessons at the same hour.' },
  { text: 'A tournament between three schools brought dragons, a lake and a hedge maze.' },
  { text: 'Floo powder lets you travel through fireplaces. Say the address clearly.' },
  { text: 'Apparating without a licence can leave a bit of you behind.' },
  { text: 'A potion of liquid luck makes everything go your way for a while.' },
  { text: 'The government of wizards keeps its offices underground, reached by a phone box.' },
  { text: 'Non-magic people are called Muggles, and plenty of wizards find their gadgets baffling.' },
  { text: 'One wizard family kept a flying car, until it ran away into the forest.' },
  { text: 'A hidden map of the castle shows every person in it, moving in real time.' },
  { text: 'Mandrake roots scream when you pull them up. Wear earmuffs.' },
  { text: 'The school headmaster keeps a phoenix whose tears can heal.' },
  { text: 'My scar has been quiet lately. I prefer it that way.', by: 'harry' },
  { text: 'I read the whole school history before my first term. Twice.', by: 'hermione' },
  { text: 'Fun fact: I have five older brothers and still somehow get the hand-me-downs.', by: 'ron' },
  { text: 'Dragons make terrible pets. Lovely, mind, but terrible.', by: 'hagrid' },
  { text: 'I am rather partial to a particular sherbet lemon.', by: 'dumbledore' },
  { text: 'Turning a teacup into a tortoise takes more care than most students think.', by: 'mcgonagall' },
  { text: 'Potions reward patience. A pity so few of my students have any.', by: 'snape' },
  { text: 'My father prints a magazine. The upside-down pages are the best ones.', by: 'luna' },
  { text: 'Herbology is the one subject where nothing tries to curse me. Usually.', by: 'neville' },
];

/** Lines a given guest can say. */
export function linesFor(characterId: string): LoreLine[] {
  return LORE.filter((l) => !l.by || l.by === characterId);
}
