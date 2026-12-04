/**
 * Built-in word sets – the fallback content so the game keeps running by itself
 * through the whole judging period (we cannot push code during judging!).
 *
 * Each inner array is one day. Aim for a mix per day:
 *   1 concrete thing · 1 feeling · 1 place/time · 1 sound/taste · 1 wildcard.
 * Avoid words with an "obvious" colour (banana, sky) – the fun is in the debate.
 *
 * TODO(Member A): grow this to 30+ days before submission.
 */
export const WORD_BANK: string[][] = [
  ['Monday', 'Nostalgia', 'Lo-fi', "Grandma's couch", 'Victory'],
  ['Jealousy', 'Saxophone', 'Library', 'Cinnamon', 'Tuesday night'],
  ['Hope', 'Thunder', 'Airport', 'Mint tea', 'Awkward silence'],
  ['Calm', 'Jazz', 'Hospital', 'Sour candy', 'First day of school'],
  ['Anxiety', 'Violin', 'Beach at dawn', 'Spicy', 'Group chat'],
  ['Pride', 'Lullaby', 'Basement', 'Bubblegum', 'Deadline'],
  ['Boredom', 'Drum solo', 'Mountain air', 'Coffee', 'Plot twist'],
  ['Joy', 'Rain on a roof', 'Old bookstore', 'Lemon', 'Sunday evening'],
  ['Regret', 'Synthwave', 'Subway', 'Honey', 'Inside joke'],
  ['Courage', 'Whisper', 'Desert', 'Peppermint', 'Midnight snack'],
  ['Envy', 'Cello', 'Arcade', 'Salted caramel', 'Monday morning email'],
  ['Wonder', 'Static', 'Greenhouse', 'Vanilla', 'Road trip'],
  ['Shame', 'Church bells', 'Gym', 'Black coffee', 'Overthinking'],
  ['Relief', 'Ukulele', 'Fog', 'Watermelon', 'Last day of summer'],
];
