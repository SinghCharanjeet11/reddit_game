/**
 * World map data for MapPicker, loaded lazily so it never slows down the splash
 * or the first paint of the game. Natural Earth 1:110m country shapes from
 * `world-atlas` (public domain data), drawn with d3-geo.
 *
 * world-atlas ids are ISO 3166-1 numeric codes; the server wants alpha-2.
 */
import { geoContains, geoGraticule10, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';

// prettier-ignore
const NUMERIC_TO_ALPHA2 = Object.fromEntries(
  ('004AF 008AL 010AQ 012DZ 016AS 020AD 024AO 028AG 031AZ 032AR 036AU 040AT 044BS 048BH 050BD 051AM 052BB 056BE 060BM 064BT ' +
  '068BO 070BA 072BW 076BR 084BZ 090SB 092VG 096BN 100BG 104MM 108BI 112BY 116KH 120CM 124CA 132CV 136KY 140CF 144LK 148TD ' +
  '152CL 156CN 158TW 170CO 174KM 178CG 180CD 184CK 188CR 191HR 192CU 196CY 203CZ 204BJ 208DK 212DM 214DO 218EC 222SV 226GQ ' +
  '231ET 232ER 233EE 234FO 238FK 239GS 242FJ 246FI 248AX 250FR 254GF 258PF 260TF 262DJ 266GA 268GE 270GM 275PS 276DE 288GH ' +
  '292GI 296KI 300GR 304GL 308GD 312GP 316GU 320GT 324GN 328GY 332HT 334HM 336VA 340HN 344HK 348HU 352IS 356IN 360ID 364IR ' +
  '368IQ 372IE 376IL 380IT 384CI 388JM 392JP 398KZ 400JO 404KE 408KP 410KR 414KW 417KG 418LA 422LB 426LS 428LV 430LR 434LY ' +
  '438LI 440LT 442LU 446MO 450MG 454MW 458MY 462MV 466ML 470MT 474MQ 478MR 480MU 484MX 492MC 496MN 498MD 499ME 500MS 504MA ' +
  '508MZ 512OM 516NA 520NR 524NP 528NL 531CW 533AW 534SX 540NC 548VU 554NZ 558NI 562NE 566NG 570NU 574NF 578NO 580MP 583FM ' +
  '584MH 585PW 586PK 591PA 598PG 600PY 604PE 608PH 612PN 616PL 620PT 624GW 626TL 630PR 634QA 638RE 642RO 643RU 646RW 652BL ' +
  '654SH 659KN 660AI 662LC 663MF 666PM 670VC 674SM 678ST 682SA 686SN 688RS 690SC 694SL 702SG 703SK 704VN 705SI 706SO 710ZA ' +
  '716ZW 724ES 728SS 729SD 732EH 740SR 744SJ 748SZ 752SE 756CH 760SY 762TJ 764TH 768TG 772TK 776TO 780TT 784AE 788TN 792TR ' +
  '795TM 796TC 798TV 800UG 804UA 807MK 818EG 826GB 831GG 832JE 833IM 834TZ 840US 850VI 854BF 858UY 860UZ 862VE 876WF 882WS ' +
  '887YE 894ZM').split(' ').map((s) => [s.slice(0, 3), s.slice(3)])
);

/** Shapes without a numeric id in world-atlas. */
const NAME_TO_ALPHA2: Record<string, string> = { Kosovo: 'XK', 'N. Cyprus': 'CY', Somaliland: 'SO' };

export type Country = {
  code: string | null;
  name: string;
  d: string;
  feature: Feature<Geometry>;
  /** Where to put the name label (projection units) and how wide the shape is. */
  label: [number, number];
  width: number;
};

/** Map canvas size in projection units; the SVG scales it to fit. */
export const MAP_W = 960;
export const MAP_H = 470;

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const all = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>).features
  // Antarctica takes a lot of room and no photo is from there.
  .filter((f) => f.id !== '010');

export const projection = geoNaturalEarth1().fitExtent(
  [
    [4, 4],
    [MAP_W - 4, MAP_H - 4],
  ],
  { type: 'FeatureCollection', features: all } as GeoPermissibleObjects
);

const path = geoPath(projection);

/** Label at the centroid of the country's biggest piece (so France sits in France, not the Atlantic). */
const labelPoint = (f: Feature<Geometry>): [number, number] => {
  const g = f.geometry;
  if (g.type !== 'MultiPolygon') return path.centroid(f);
  let best = g.coordinates[0]!;
  let bestArea = -1;
  for (const poly of g.coordinates) {
    const a = path.area({ type: 'Polygon', coordinates: poly });
    if (a > bestArea) [best, bestArea] = [poly, a];
  }
  return path.centroid({ type: 'Polygon', coordinates: best });
};

export const SPHERE_D = path({ type: 'Sphere' }) ?? '';
export const GRATICULE_D = path(geoGraticule10()) ?? '';

export const COUNTRIES: Country[] = all.map((f) => ({
  code: (f.id !== undefined ? NUMERIC_TO_ALPHA2[String(f.id)] : NAME_TO_ALPHA2[f.properties.name]) ?? null,
  name: f.properties.name,
  d: path(f) ?? '',
  feature: f,
  label: labelPoint(f),
  width: ((b) => b[1][0] - b[0][0])(path.bounds(f)),
}));

/** The country under a point, if any (null in the sea). */
export const countryAt = (lng: number, lat: number): Country | null =>
  COUNTRIES.find((c) => geoContains(c.feature, [lng, lat])) ?? null;
