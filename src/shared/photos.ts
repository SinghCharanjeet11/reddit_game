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
 *  - Save the image as public/photos/<id>.webp (quality ~80), max ~1400px, under ~300 KB.
 *  - `focus` = where the first, tightest crop looks: a real clue (a sign, a car,
 *    a building), not the most famous part.
 *  - Mix it up: famous landmarks early in the week, ordinary streets on Sundays;
 *    different continents and decades from day to day.
 *
 * Every entry below comes from Wikimedia Commons: the year and licence are taken from
 * the file's own record (`sourceUrl`), which cites the original archive. `location` is
 * the camera position when Commons records one, otherwise the named landmark or place.
 * Order matters: day N of the game plays entry (N - 1) % length, and a day's photo is
 * frozen in Redis once its post exists, so add new photos at the END.
 */
import type { PuzzleAnswer, PuzzlePrompt } from './api';

/** A built-in daily photo: what the player sees plus the answer. Server-only at play time. */
export type BankPhoto = PuzzlePrompt & PuzzleAnswer & { id: string };

/**
 * Lives in src/shared so the local mock (`npm run dev:client`) can follow the same daily order.
 * The Reddit client never imports it, so answers never reach players' browsers.
 */
export const PHOTO_BANK: BankPhoto[] = [
  {
    id: 'wright-first-flight',
    image: 'photos/wright-first-flight.webp',
    focus: { x: 0.75, y: 0.45 },
    teaser: null,
    year: 1903,
    location: { lat: 36.0146, lng: -75.668 },
    place: 'Kill Devil Hills, near Kitty Hawk, North Carolina',
    country: 'US',
    title: 'The first powered, controlled aeroplane flight',
    credit: 'John T. Daniels · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Wright_First_Flight_1903Dec17_(full_restore_115).jpg',
  },
  {
    id: 'migrant-mother',
    image: 'photos/migrant-mother.webp',
    focus: { x: 0.5, y: 0.75 },
    teaser: null,
    year: 1936,
    location: { lat: 35.043, lng: -120.476 },
    place: 'Nipomo, California',
    country: 'US',
    title: '"Migrant Mother", a pea pickers\' camp during the Great Depression',
    credit:
      'Dorothea Lange, Farm Security Administration · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Lange-MigrantMother02.jpg',
  },
  {
    id: 'lincoln-antietam',
    image: 'photos/lincoln-antietam.webp',
    focus: { x: 0.5, y: 0.6 },
    teaser: null,
    year: 1862,
    location: { lat: 39.473, lng: -77.745 },
    place: 'Antietam battlefield, near Sharpsburg, Maryland',
    country: 'US',
    title:
      'President Lincoln visits General McClellan after the Battle of Antietam',
    credit: 'Alexander Gardner · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:The_President_and_General_McClellan_on_the_Battle-field_of_Antietam_LCCN2010645740.jpg',
  },
  {
    id: 'eiffel-construction',
    image: 'photos/eiffel-construction.webp',
    focus: { x: 0.5, y: 0.7 },
    teaser: null,
    year: 1888,
    location: { lat: 48.8584, lng: 2.2945 },
    place: 'Champ de Mars, Paris',
    country: 'FR',
    title: 'The Eiffel Tower under construction',
    credit: 'Louis-Emile Durandelle · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Louis-Emile_Durandelle,_The_Eiffel_Tower_-_State_of_the_Construction,_1888.jpg',
  },
  {
    id: 'sendai-tsunami',
    image: 'photos/sendai-tsunami.webp',
    focus: { x: 0.3, y: 0.75 },
    teaser: null,
    year: 2011,
    location: { lat: 38.1373, lng: 140.9279 },
    place: 'Sendai Airport, Japan',
    country: 'JP',
    title: 'Cars piled up by the tsunami near Sendai Airport',
    credit:
      'Jose I. Sanchez Alonso, U.S. Navy · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:SendaiAirportRoad2011.JPG',
  },
  {
    id: 'machu-picchu',
    image: 'photos/machu-picchu.webp',
    focus: { x: 0.35, y: 0.85 },
    teaser: null,
    year: 1912,
    location: { lat: -13.1631, lng: -72.545 },
    place: 'Machu Picchu, Peru',
    country: 'PE',
    title: 'Machu Picchu after the 1912 clearing',
    credit: 'Hiram Bingham III · Wikimedia Commons · public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Machupicchu_hb10.jpg',
  },
  {
    id: 'dust-storm',
    image: 'photos/dust-storm.webp',
    focus: { x: 0.85, y: 0.62 },
    teaser: null,
    year: 1935,
    location: { lat: 36.3361, lng: -102.0724 },
    place: 'Stratford, Texas',
    country: 'US',
    title: 'A dust storm rolls into town during the Dust Bowl',
    credit: 'George Everett Marsh Jr. · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Dust_storm_approaching_Stratford,_Texas.jpg',
  },
  {
    id: 'venice-flood',
    image: 'photos/venice-flood.webp',
    focus: { x: 0.55, y: 0.85 },
    teaser: null,
    year: 1966,
    location: { lat: 45.4341, lng: 12.3388 },
    place: 'Piazza San Marco, Venice',
    country: 'IT',
    title: "A boat in flooded St Mark's Square during the great flood",
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Venezia_Acqua_Alta_4_novembre_1966.jpg',
  },
  {
    id: 'titanic-launch',
    image: 'photos/titanic-launch.webp',
    focus: { x: 0.85, y: 0.75 },
    teaser: null,
    year: 1911,
    location: { lat: 54.6102, lng: -5.9018 },
    place: 'Harland & Wolff shipyard, Belfast',
    country: 'GB',
    title: 'RMS Titanic ready for launch',
    credit: 'Robert Welch · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:RMS_Titanic_ready_for_launch,_1911.jpg',
  },
  {
    id: 'bombay-victoria-terminus',
    image: 'photos/bombay-victoria-terminus.webp',
    focus: { x: 0.6, y: 0.8 },
    teaser: null,
    year: 1903,
    location: { lat: 18.9398, lng: 72.8355 },
    place: 'Victoria Terminus, Bombay (Mumbai)',
    country: 'IN',
    title: 'The town hall and Victoria Terminus railway station',
    credit: 'Kurt Boeck · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Kurt_boeck_indien_nepal_116.jpg',
  },
  {
    id: 'golden-gate-navy',
    image: 'photos/golden-gate-navy.webp',
    focus: { x: 0.3, y: 0.3 },
    teaser: null,
    year: 1936,
    location: { lat: 37.8199, lng: -122.4783 },
    place: 'Golden Gate, San Francisco',
    country: 'US',
    title: 'Navy ships pass under the unfinished Golden Gate Bridge',
    credit: 'U.S. Navy · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:US_Navy_aircraft_carriers_passing_under_the_Golden_Gate_Bridge_in_November_1936.jpg',
  },
  {
    id: 'berlin-airlift',
    image: 'photos/berlin-airlift.webp',
    focus: { x: 0.25, y: 0.35 },
    teaser: null,
    year: 1948,
    location: { lat: 52.4731, lng: 13.4039 },
    place: 'Tempelhof Airport, Berlin',
    country: 'DE',
    title: 'Berliners watch a supply plane land during the Berlin Airlift',
    credit: 'U.S. Air Force · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Germans-airlift-1948.jpg',
  },
  {
    id: 'rio-avenida-central',
    image: 'photos/rio-avenida-central.webp',
    focus: { x: 0.25, y: 0.7 },
    teaser: null,
    year: 1906,
    location: { lat: -22.9068, lng: -43.1729 },
    place: 'Avenida Central (now Avenida Rio Branco), Rio de Janeiro',
    country: 'BR',
    title: 'The new Avenida Central',
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Avenida_Central,_Rio_de_Janeiro,_RJ_2.tif',
  },
  {
    id: 'columbia-sts1',
    image: 'photos/columbia-sts1.webp',
    focus: { x: 0.25, y: 0.6 },
    teaser: null,
    year: 1981,
    location: { lat: 28.6082, lng: -80.6042 },
    place: 'Launch Pad 39A, Kennedy Space Center, Florida',
    country: 'US',
    title: 'Space Shuttle Columbia on the pad before the first shuttle flight',
    credit: 'NASA · Wikimedia Commons · public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Columbia.sts-1.01.jpg',
  },
  {
    id: 'sydney-bridge-opening',
    image: 'photos/sydney-bridge-opening.webp',
    focus: { x: 0.5, y: 0.7 },
    teaser: null,
    year: 1932,
    location: { lat: -33.8523, lng: 151.2108 },
    place: 'Sydney Harbour Bridge',
    country: 'AU',
    title: 'Crowds walk across the Sydney Harbour Bridge on opening day',
    credit: 'Hall and Co. · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Sydney_Harbour_Bridge_opening_1932_slnsw.jpg',
  },
  {
    id: 'montparnasse-derailment',
    image: 'photos/montparnasse-derailment.webp',
    focus: { x: 0.2, y: 0.35 },
    teaser: null,
    year: 1895,
    location: { lat: 48.8436, lng: 2.3233 },
    place: 'Gare Montparnasse, Paris',
    country: 'FR',
    title: 'A train crashes through the wall of Montparnasse station',
    credit: 'Studio Lévy & fils · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Train_wreck_at_Montparnasse_1895.jpg',
  },
  {
    id: 'haiti-palace',
    image: 'photos/haiti-palace.webp',
    focus: { x: 0.5, y: 0.85 },
    teaser: null,
    year: 2010,
    location: { lat: 18.5431, lng: -72.3389 },
    place: 'National Palace, Port-au-Prince',
    country: 'HT',
    title: 'The National Palace after the Haiti earthquake',
    credit: 'Logan Abassi / UNDP · Wikimedia Commons · CC BY 2.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Haitian_national_palace_earthquake.jpg',
  },
  {
    id: 'delhi-durbar',
    image: 'photos/delhi-durbar.webp',
    focus: { x: 0.8, y: 0.6 },
    teaser: null,
    year: 1911,
    location: { lat: 28.7228, lng: 77.1978 },
    place: 'Coronation Park, Delhi',
    country: 'IN',
    title: 'The Delhi Durbar for King George V',
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Delhi_Durbar_1911_(1).jpg',
  },
  {
    id: 'flatiron',
    image: 'photos/flatiron.webp',
    focus: { x: 0.3, y: 0.85 },
    teaser: null,
    year: 1903,
    location: { lat: 40.7411, lng: -73.9897 },
    place: 'Fifth Avenue and Broadway, New York City',
    country: 'US',
    title: 'The Flatiron (Fuller) Building, newly finished',
    credit: 'Irving Underhill · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:%22Fuller_Building%22_(The_Flatiron)_LCCN00652679.jpg',
  },
  {
    id: 'omaha-beach',
    image: 'photos/omaha-beach.webp',
    focus: { x: 0.35, y: 0.8 },
    teaser: null,
    year: 1944,
    location: { lat: 49.37, lng: -0.88 },
    place: 'Omaha Beach, Normandy',
    country: 'FR',
    title: 'Troops wade ashore on D-Day',
    credit: 'U.S. Army Signal Corps · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Omaha_Beach_Landing_Craft.jpg',
  },
  {
    id: 'buenos-aires-obelisco',
    image: 'photos/buenos-aires-obelisco.webp',
    focus: { x: 0.75, y: 0.75 },
    teaser: null,
    year: 1936,
    location: { lat: -34.6037, lng: -58.3816 },
    place: 'Plaza de la República, Buenos Aires',
    country: 'AR',
    title: 'The Obelisk of Buenos Aires under construction',
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_San_Nicol%C3%A1s_-_Construcci%C3%B3n_del_Obelisco.jpg',
  },
  {
    id: 'pinatubo',
    image: 'photos/pinatubo.webp',
    focus: { x: 0.5, y: 0.9 },
    teaser: null,
    year: 1991,
    location: { lat: 15.1859, lng: 120.56 },
    place: 'Clark Air Base, Luzon (looking at Mount Pinatubo)',
    country: 'PH',
    title: 'Mount Pinatubo erupts, seen from Clark Air Base',
    credit: 'Dave Harlow, USGS · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Pinatubo_1991-06-12_(USGS).jpg',
  },
  {
    id: 'london-blitz',
    image: 'photos/london-blitz.webp',
    focus: { x: 0.2, y: 0.6 },
    teaser: null,
    year: 1940,
    location: { lat: 51.5074, lng: -0.1278 },
    place: 'London',
    country: 'GB',
    title: 'A flag flies over bomb damage during the Blitz',
    credit:
      'Ministry of Information Photo Division · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:London_Shows_the_Flag-_Life_Goes_on_in_Wartime_London,_England,_1940_D1303.jpg',
  },
  {
    id: 'suez-opening',
    image: 'photos/suez-opening.webp',
    focus: { x: 0.25, y: 0.35 },
    teaser: null,
    year: 1869,
    location: { lat: 31.2653, lng: 32.3019 },
    place: 'Port Said, Egypt',
    country: 'EG',
    title: 'Ships gather for the opening of the Suez Canal',
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Opening_of_the_Suez_Canal,_Port_Said,_1869.jpg',
  },
  {
    id: 'march-on-washington',
    image: 'photos/march-on-washington.webp',
    focus: { x: 0.5, y: 0.85 },
    teaser: null,
    year: 1963,
    location: { lat: 38.8893, lng: -77.0502 },
    place: 'Lincoln Memorial, Washington, D.C.',
    country: 'US',
    title: 'The March on Washington for Jobs and Freedom',
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Civil_Rights_March_on_Washington,_D.C._(A_wide-angle_view_of_marchers_along_the_mall,_showing_the_Reflecting_Pool_and..._-_NARA_-_542045.tif',
  },
  {
    id: 'stockholm-gamla-stan',
    image: 'photos/stockholm-gamla-stan.webp',
    focus: { x: 0.4, y: 0.85 },
    teaser: null,
    year: 1900,
    location: { lat: 59.3247, lng: 18.0692 },
    place: 'Stora Nygatan 21, Gamla stan, Stockholm',
    country: 'SE',
    title: "A corner house in Stockholm's old town",
    credit: 'Larssons Ateljé · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Stora_Nygatan_21,_1900.jpg',
  },
  {
    id: 'incheon-landing',
    image: 'photos/incheon-landing.webp',
    focus: { x: 0.3, y: 0.75 },
    teaser: null,
    year: 1950,
    location: { lat: 37.475, lng: 126.6167 },
    place: 'Incheon, South Korea',
    country: 'KR',
    title: 'Ships unload at Incheon the day after the landing',
    credit: 'U.S. Navy · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Battle_of_Inchon_(cropped).png',
  },
  {
    id: 'katrina-flood',
    image: 'photos/katrina-flood.webp',
    focus: { x: 0.35, y: 0.75 },
    teaser: null,
    year: 2005,
    location: { lat: 29.9511, lng: -90.0715 },
    place: 'New Orleans, Louisiana',
    country: 'US',
    title: 'Flooded New Orleans after Hurricane Katrina',
    credit: 'Cmdr. Mark Moran, NOAA · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Katrina-new-orleans-flooding3-2005.jpg',
  },
  {
    id: 'rotterdam-1940',
    image: 'photos/rotterdam-1940.webp',
    focus: { x: 0.5, y: 0.8 },
    teaser: null,
    year: 1940,
    location: { lat: 51.922, lng: 4.4866 },
    place: 'Laurenskerk, Rotterdam',
    country: 'NL',
    title: 'The Laurenskerk standing in the bombed-out city centre',
    credit: 'Unknown photographer · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Rotterdam,_Laurenskerk,_na_bombardement_van_mei_1940.jpg',
  },
  {
    id: 'sf-earthquake',
    image: 'photos/sf-earthquake.webp',
    focus: { x: 0.15, y: 0.6 },
    teaser: null,
    year: 1906,
    location: { lat: 37.793, lng: -122.409 },
    place: 'Sacramento Street, San Francisco',
    country: 'US',
    title:
      'Looking down Sacramento Street as fires follow the great earthquake',
    credit: 'Arnold Genthe · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:San_Francisco_earthquake_and_fire_of_1906_-_Genthe_-_LOC.png',
  },
  {
    id: 'howrah-bridge',
    image: 'photos/howrah-bridge.webp',
    focus: { x: 0.3, y: 0.85 },
    teaser: null,
    year: 1945,
    location: { lat: 22.5851, lng: 88.3468 },
    place: 'Howrah Bridge, Kolkata (Calcutta)',
    country: 'IN',
    title: 'The new Howrah Bridge over the Hooghly River',
    credit: 'Bombay Photo Stores · Wikimedia Commons · CC BY 4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Howrah_Bridge_-_Calcutta.jpg',
  },
  {
    id: 'empire-state-worker',
    image: 'photos/empire-state-worker.webp',
    focus: { x: 0.3, y: 0.45 },
    teaser: null,
    year: 1930,
    location: { lat: 40.7484, lng: -73.9857 },
    place: 'Empire State Building, New York City',
    country: 'US',
    title: "A steelworker high on the Empire State Building's frame",
    credit: 'Lewis Hine · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Old_timer_structural_worker2.jpg',
  },
  {
    id: 'berlin-wall',
    image: 'photos/berlin-wall.webp',
    focus: { x: 0.3, y: 0.75 },
    teaser: null,
    year: 1961,
    location: { lat: 52.5163, lng: 13.3777 },
    place: 'Berlin',
    country: 'DE',
    title: 'East German workers building the Berlin Wall',
    credit: 'U.S. National Archives · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Berlin_Wall_1961-11-20.jpg',
  },
  {
    id: 'lisbon-port-building',
    image: 'photos/lisbon-port-building.webp',
    focus: { x: 0.8, y: 0.75 },
    teaser: null,
    year: 1913,
    location: { lat: 38.7064, lng: -9.1431 },
    place: 'Cais do Sodré, Lisbon',
    country: 'PT',
    title: 'The Port of Lisbon administration building',
    credit: 'Joshua Benoliel · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:AdmPortoLx(CSodr%C3%A9)1913.jpg',
  },
  {
    id: 'mount-st-helens',
    image: 'photos/mount-st-helens.webp',
    focus: { x: 0.3, y: 0.85 },
    teaser: null,
    year: 1980,
    location: { lat: 46.1914, lng: -122.1956 },
    place: 'Mount St. Helens, Washington',
    country: 'US',
    title: 'The ash plume of the Mount St. Helens eruption',
    credit: 'Donald A. Swanson, USGS · Wikimedia Commons · public domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:MSH80_eruption_mount_st_helens_plume_05-18-80.jpg',
  },
];
