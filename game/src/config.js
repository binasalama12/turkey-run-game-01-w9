// Gobble Break: 5-Zone Escape — every tunable in one place.
// The turkey auto-runs right through five zones totalling FINISH metres; the farmer's
// chase gap, the obstacle kinds and the pickups all hang off the numbers below.
export const VIEW = { width: 1280, height: 720 };
export const GAME_TITLE = 'LAST GOBBLE';
export const GAME_TAGLINE = '3000 METRES OR DINNER';
export const STEP = 1 / 60;
export const GROUND_Y = 604;
export const PIXELS_PER_METER = 46;
export const FINISH = 3000;

export const TURKEY = {
  x: 330, // screen anchor; the world scrolls past
  width: 92,
  height: 76,
  jumpVelocity: 1180,
  gravity: 2900,
  duckHeight: 48,
  stumbleSeconds: 0.85,
  invulnerableSeconds: 1.4,
};

export const FARMER = {
  startGap: 13, // metres behind the turkey when the run starts
  caughtGap: 0.4, // at or under this the turkey is caught
  baseSpeed: 6.55, // m/s before zone pressure
  zonePressure: 0.16, // extra m/s per zone index
  cornRelief: 0.7, // metres of gap a corn cob buys back
  stumbleGain: 2.6, // metres the farmer gains while the turkey stumbles
};

export const RUN = {
  startSpeed: 7.2,
  topSpeed: 11.4,
  accelPerZone: 0.55,
  hearts: 3,
  nearMissWindow: 30, // px of clearance that still counts as a near miss
  comboMax: 8,
  cornScore: 50,
  nearMissScore: 25,
  meterScore: 1,
};

export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_BARREL = 'barrel';
export const KIND_FENCE = 'fence';
export const KIND_CORN = 'corn';
export const KIND_GRAVY = 'gravy';

// Five zones, each 600 m: name, sky/ground palette, and which dangers live there.
export const ZONES = [
  { name: 'Zone 1 · The Barn', from: 0, sky: '#f7b733', skyLow: '#fde8c8', ground: '#a4713a', dirt: '#8a5a2b', far: '#d98e4a', kinds: [KIND_FENCE, KIND_BARREL] },
  { name: 'Zone 2 · Farmyard Chase', from: 600, sky: '#6a7fd7', skyLow: '#dff2ff', ground: '#b08244', dirt: '#96692f', far: '#7fae5c', kinds: [KIND_FENCE, KIND_BARREL, KIND_KNIFE] },
  { name: 'Zone 3 · The Kitchen Door', from: 1200, sky: '#e8845c', skyLow: '#ffe3c2', ground: '#cbb9a0', dirt: '#a98f6f', far: '#8a4b2f', kinds: [KIND_OVEN, KIND_KNIFE, KIND_BARREL] },
  { name: 'Zone 4 · Highway Dash', from: 1800, sky: '#57a8e8', skyLow: '#cfd8ff', ground: '#4c4f57', dirt: '#3a3d44', far: '#54607e', kinds: [KIND_BARREL, KIND_KNIFE, KIND_FENCE] },
  { name: 'Zone 5 · Freedom Woods', from: 2400, sky: '#79c98a', skyLow: '#e6ffd9', ground: '#6d8f4e', dirt: '#55703a', far: '#3e6b34', kinds: [KIND_FENCE, KIND_KNIFE, KIND_BARREL] },
];

export function zoneAt(distance) {
  let zone = ZONES[0];
  for (const z of ZONES) if (distance >= z.from) zone = z;
  return zone;
}
export function zoneIndex(distance) {
  let index = 0;
  ZONES.forEach((z, i) => { if (distance >= z.from) index = i; });
  return index;
}

export const BEST_KEY = 'gobble-break-best';
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CORN = 8;
export const EVENT_NEAR_MISS = 16;
