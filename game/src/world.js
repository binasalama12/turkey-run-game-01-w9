// The world: one run of Gobble Break as pure state and fixed-step rules, no drawing.
// The turkey auto-runs; the player jumps, ducks and leans. Obstacles and pickups are
// dealt ahead of the turkey from the seeded random source, zone by zone. The farmer
// closes in whenever the turkey stumbles and falls back while it runs clean.
import {
  EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_NEAR_MISS, EVENT_OVER, FARMER, FINISH,
  GROUND_Y, KIND_BARREL, KIND_CORN, KIND_FENCE, KIND_GRAVY, KIND_KNIFE, KIND_OVEN,
  PIXELS_PER_METER, RUN, TURKEY, ZONES, zoneAt, zoneIndex,
} from './config.js';

export { zoneAt, zoneIndex };

const SIZES = {
  [KIND_OVEN]: { w: 96, h: 118 },
  [KIND_KNIFE]: { w: 104, h: 30 },
  [KIND_BARREL]: { w: 62, h: 78 },
  [KIND_FENCE]: { w: 110, h: 64 },
  [KIND_CORN]: { w: 40, h: 40 },
  [KIND_GRAVY]: { w: 56, h: 34 },
};
const DANGERS = new Set([KIND_OVEN, KIND_KNIFE, KIND_BARREL, KIND_FENCE]);

export function createWorld(random) {
  const state = {
    distance: 0, score: 0, hearts: RUN.hearts, combo: 0, bestCombo: 0,
    gap: FARMER.startGap, shield: false, over: false, escaped: false,
    turkeyY: 0, turkeyVy: 0, ducking: false, lean: 0, stumble: 0, invulnerable: 0,
    runTime: 0, items: [], nextSpawn: 42, zoneBanner: 2.4, lastZone: 0,
  };

  function spawnAhead() {
    const zone = zoneAt(state.distance + 40);
    const roll = random();
    let kind;
    if (roll < 0.16) kind = KIND_CORN;
    else if (roll < 0.21) kind = KIND_GRAVY;
    else kind = zone.kinds[Math.floor(random() * zone.kinds.length)];
    const size = SIZES[kind];
    const item = {
      kind, x: state.nextSpawn + random() * 3, w: size.w, h: size.h,
      active: true, passed: false, spin: random() * Math.PI * 2,
    };
    if (kind === KIND_KNIFE) item.altitude = 50 + random() * 14; // flies at neck height: duck!
    state.items.push(item);
    const density = 1 - zoneIndex(state.distance) * 0.09;
    state.nextSpawn += (23 + random() * 15) * density;
  }

  function turkeyBox() {
    const h = state.ducking && state.turkeyY === 0 ? TURKEY.duckHeight : TURKEY.height;
    return { x: TURKEY.x + state.lean, y: GROUND_Y - h - state.turkeyY, w: TURKEY.width, h };
  }
  function itemBox(item) {
    const top = item.kind === KIND_KNIFE ? GROUND_Y - item.altitude - item.h : GROUND_Y - item.h;
    return { x: TURKEY.x + (item.x - state.distance) * PIXELS_PER_METER, y: top, w: item.w, h: item.h };
  }
  const overlaps = (a, b) => a.x < b.x + b.w - 8 && a.x + a.w - 10 > b.x && a.y < b.y + b.h - 6 && a.y + a.h > b.y + 6;

  function hitDanger() {
    state.combo = 0;
    state.stumble = TURKEY.stumbleSeconds;
    state.invulnerable = TURKEY.invulnerableSeconds;
    if (state.shield) { state.shield = false; return EVENT_HIT; }
    state.hearts -= 1;
    return EVENT_HIT;
  }

  /** Advance one fixed step. `move` is {jump, duck, forward, back} booleans. Returns event flags. */
  function step(dt, move) {
    if (state.over) return 0;
    let events = 0;
    state.runTime += dt;
    const zi = zoneIndex(state.distance);
    if (zi !== state.lastZone) { state.lastZone = zi; state.zoneBanner = 2.4; }
    if (state.zoneBanner > 0) state.zoneBanner -= dt;

    // Speed and the farmer's chase gap: he runs almost as fast as the turkey, so a
    // clean run only just opens the gap, and every stumble hands him metres back.
    const speed = Math.min(RUN.topSpeed, RUN.startSpeed + zi * RUN.accelPerZone);
    const farmerSpeed = speed - 0.32 + zi * 0.07;
    const stumbling = state.stumble > 0;
    if (stumbling) state.stumble -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    const turkeySpeed = stumbling ? speed * 0.35 : speed;
    state.distance += turkeySpeed * dt;
    state.score += turkeySpeed * dt * RUN.meterScore;
    state.gap = Math.min(26, state.gap + (turkeySpeed - farmerSpeed) * dt);

    // Turkey body: lean, duck, jump physics.
    state.lean += ((move.forward ? 52 : 0) + (move.back ? -52 : 0) - state.lean) * Math.min(1, dt * 10);
    state.ducking = !!move.duck && state.turkeyY === 0;
    if (move.jump && state.turkeyY === 0) { state.turkeyVy = TURKEY.jumpVelocity; state.turkeyY = 0.01; }
    if (state.turkeyY > 0 || state.turkeyVy > 0) {
      state.turkeyY += state.turkeyVy * dt;
      state.turkeyVy -= TURKEY.gravity * dt;
      if (state.turkeyY <= 0) { state.turkeyY = 0; state.turkeyVy = 0; }
    }

    // Deal and sweep items.
    while (state.nextSpawn < state.distance + 70) spawnAhead();
    const box = turkeyBox();
    for (const item of state.items) {
      if (!item.active) continue;
      const ib = itemBox(item);
      if (ib.x + ib.w < -160) { item.active = false; continue; }
      if (DANGERS.has(item.kind)) {
        if (overlaps(box, ib)) {
          item.active = false;
          if (state.invulnerable <= 0) events |= hitDanger();
        } else if (!item.passed && ib.x + ib.w < box.x) {
          item.passed = true;
          // Near miss: ducked under the blade by a feather, or hopped a ground
          // obstacle with almost no air to spare.
          const close = item.kind === KIND_KNIFE
            ? box.y - (ib.y + ib.h) < RUN.nearMissWindow
            : state.turkeyY > 0 && state.turkeyY < 72;
          if (close) {
            state.combo = Math.min(RUN.comboMax, state.combo + 1);
            state.bestCombo = Math.max(state.bestCombo, state.combo);
            state.score += RUN.nearMissScore * Math.max(state.combo, 1);
            events |= EVENT_NEAR_MISS;
          }
        }
      } else if (overlaps(box, ib)) {
        item.active = false;
        if (item.kind === KIND_CORN) { state.score += RUN.cornScore; state.gap = Math.min(26, state.gap + FARMER.cornRelief); events |= EVENT_CORN; }
        if (item.kind === KIND_GRAVY) { state.shield = true; events |= EVENT_CORN; }
      }
    }
    state.items = state.items.filter((i) => i.active || i.x > state.distance - 30);

    // Endings: caught by the farmer, out of hearts, or free at the finish.
    if (state.gap <= FARMER.caughtGap || state.hearts <= 0) { state.over = true; state.escaped = false; events |= EVENT_OVER; }
    else if (state.distance >= FINISH) { state.over = true; state.escaped = true; state.score += 500; events |= EVENT_ESCAPED; }
    return events;
  }

  return { state, step, turkeyBox, itemBox };
}
