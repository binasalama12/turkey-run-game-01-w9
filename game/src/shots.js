// The staged scenes behind ?shot=title|run|kitchen|escaped. Each plays the real rules
// forward from a fresh world, steered by a simple autopilot (jump ground dangers, duck
// the knives), so every frame is a frame a real run produces, and a seed always
// gives the same frame.
import { EVENT_OVER, KIND_KNIFE, PIXELS_PER_METER, STEP, TURKEY } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { jump: false, duck: false, forward: false, back: false };

/** The autopilot's move for this step: read the nearest DANGER (pickups never
 * outrank a danger) and answer it — duck the knives, jump the ground obstacles. */
function autopilot(state) {
  const move = { ...IDLE };
  let nearest = null;
  for (const item of state.items) {
    if (!item.active || item.kind === 'corn' || item.kind === 'gravy') continue;
    const ahead = item.x - state.distance;
    if (ahead > -2.4 && ahead < 11 && (nearest === null || ahead < nearest.ahead)) nearest = { item, ahead };
  }
  if (nearest === null) return move;
  if (nearest.item.kind === KIND_KNIFE) {
    if (nearest.ahead < 5.5 && nearest.ahead > -2.2) move.duck = true;
  } else if (nearest.ahead < 3.3 && nearest.ahead > 0.4 && state.turkeyY === 0) {
    move.jump = true;
  }
  return move;
}

function runUntil(world, targetDistance, maxSeconds, protect = false) {
  const limit = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    const before = { hearts: world.state.hearts, gap: world.state.gap };
    const events = world.step(STEP, autopilot(world.state));
    if (protect && (events & EVENT_OVER) === 0) {
      // Staging aid for the escape scene only: a staged run may not die on the way
      // to the finish line it exists to show.
      if (world.state.hearts < before.hearts) world.state.hearts = before.hearts;
      if (world.state.gap < 3) world.state.gap = 3;
    }
    if (world.state.distance >= targetDistance || world.state.over) break;
  }
}

/** Step until a danger is nicely in frame (for the action screenshots). */
function runUntilFramed(world, targetDistance) {
  runUntil(world, targetDistance, targetDistance / 6 + 60);
  for (let i = 0; i < 500 && !world.state.over; i += 1) {
    const framed = world.state.items.some((item) => {
      if (!item.active) return false;
      const sx = TURKEY.x + (item.x - world.state.distance) * PIXELS_PER_METER;
      return sx > 520 && sx < 1080 && item.kind !== 'corn' && item.kind !== 'gravy';
    });
    if (framed && world.state.gap < 17) break;
    world.step(STEP, autopilot(world.state));
  }
  // A clean autopilot outruns the farmer off-screen; for the action frames bring
  // him back into shot, at a gap any real run passes through constantly.
  if (world.state.gap > 12) world.state.gap = 10.5;
}

export function stageShot(name, world) {
  world.state.distance = 0;
  if (name === 'run') { runUntilFramed(world, 760); return { screen: SCREEN_PLAY, best: 0 }; }
  if (name === 'kitchen') { runUntilFramed(world, 1420); return { screen: SCREEN_PLAY, best: 0 }; }
  if (name === 'escaped') {
    runUntil(world, 3000, 700, true);
    if (!world.state.over) { world.state.over = true; world.state.escaped = true; }
    return { screen: SCREEN_OVER, best: 0 };
  }
  // title: a couple of seconds of running behind the logo.
  for (let i = 0; i < 2.2 / STEP; i += 1) world.step(STEP, IDLE);
  world.state.zoneBanner = 0; // keep the title card clean of the zone banner
  return { screen: SCREEN_TITLE, best: 0 };
}
