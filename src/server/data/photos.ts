/**
 * Built-in photo puzzles – the fallback content so the game keeps running by
 * itself through the whole judging period (we cannot push code during judging!).
 *
 * RULES FOR EVERY PHOTO
 *  - Public domain or openly licensed ONLY (Library of Congress, Wikimedia
 *    Commons, national archives, Flickr Commons "no known copyright restrictions").
 *    Write the licence in `credit`.
 *  - Year and place must be confirmed by the archive record (`sourceUrl`).
 *    If two sources disagree, skip the photo.
 *  - Save the image as public/photos/<id>.jpg, max ~1600px wide, under ~300 KB.
 *  - `focus` = where the first, tightest crop looks: a real clue (a sign, a car,
 *    a building), not the most famous part.
 *  - Mix it up: famous landmarks early in the week, ordinary streets on Sundays;
 *    different continents and decades from day to day.
 *
 * TODO(Member A): grow this to 30+ days before submission, then replace the
 * SAMPLE search links below with the exact archive record links.
 */
import type { Puzzle } from '../core/puzzles';

export const PHOTO_BANK: Puzzle[] = [
  {
    id: 'wright-first-flight',
    image: 'photos/wright-first-flight.jpg',
    focus: { x: 0.35, y: 0.45 },
    teaser: null,
    year: 1903,
    location: { lat: 36.014, lng: -75.668 },
    place: 'Kill Devil Hills, near Kitty Hawk, North Carolina',
    country: 'US',
    title: 'The first powered, controlled aeroplane flight',
    credit: 'John T. Daniels · Library of Congress · public domain',
    sourceUrl: 'https://www.loc.gov/search/?q=wright+first+flight+1903', // SAMPLE: replace with the item link
  },
  {
    id: 'migrant-mother',
    image: 'photos/migrant-mother.jpg',
    focus: { x: 0.5, y: 0.6 },
    teaser: null,
    year: 1936,
    location: { lat: 35.043, lng: -120.476 },
    place: 'Nipomo, California',
    country: 'US',
    title: '"Migrant Mother", a pea pickers’ camp during the Great Depression',
    credit: 'Dorothea Lange · Farm Security Administration / Library of Congress · public domain',
    sourceUrl: 'https://www.loc.gov/search/?q=migrant+mother+lange', // SAMPLE: replace with the item link
  },
  {
    id: 'lincoln-antietam',
    image: 'photos/lincoln-antietam.jpg',
    focus: { x: 0.5, y: 0.4 },
    teaser: null,
    year: 1862,
    location: { lat: 39.473, lng: -77.745 },
    place: 'Antietam battlefield, near Sharpsburg, Maryland',
    country: 'US',
    title: 'President Lincoln visits the Union army after the Battle of Antietam',
    credit: 'Alexander Gardner · Library of Congress · public domain',
    sourceUrl: 'https://www.loc.gov/search/?q=lincoln+antietam+gardner', // SAMPLE: replace with the item link
  },
];
