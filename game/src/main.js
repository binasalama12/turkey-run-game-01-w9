// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. Screens: title, play, paused,
// and game over (caught or escaped), with restart on R / Enter / click.
// ?seed=N fixes the obstacle pattern. ?shot=title|run|kitchen|escaped (with &seed=N)
// stages that scene instead of running the loop and sets window.__shotReady.
import { BEST_KEY, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_NEAR_MISS, EVENT_OVER, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_DUCK, ACTION_FORWARD, ACTION_BACK, ACTION_JUMP, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
let world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window: best lasts the visit */ }
}

if (shot !== null) {
  const scene = stageShot(shot, world);
  let painted = 0;
  const paint = () => {
    renderer.draw(world.state, scene.screen, Math.max(readBest(), Math.floor(world.state.score)));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(text) { if (status) status.textContent = text; }
  function newRun() {
    world = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    screen = SCREEN_PLAY;
    audio.gobble();
    announce('The run begins. Reach 3000 metres to escape.');
  }
  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > MAX_FRAME) elapsed = MAX_FRAME;
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const move = {
          jump: input.pressed(ACTION_JUMP) || input.held(ACTION_JUMP),
          duck: input.held(ACTION_DUCK),
          forward: input.held(ACTION_FORWARD),
          back: input.held(ACTION_BACK),
        };
        const events = world.step(STEP, move);
        if (events & EVENT_HIT) audio.hit();
        if (events & EVENT_CORN) audio.corn();
        if (events & EVENT_NEAR_MISS) audio.nearMiss(world.state.combo);
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          best = Math.max(best, Math.floor(world.state.score));
          saveBest(best);
          if (world.state.escaped) { audio.escaped(); announce(`Escaped! Score ${Math.floor(world.state.score)}.`); }
          else { audio.caught(); announce(`Caught at ${Math.floor(world.state.distance)} metres. Score ${Math.floor(world.state.score)}.`); }
        }
        if (events & EVENT_ESCAPED) { /* handled with EVENT_OVER above */ }
      }
      if (input.pressed(ACTION_PAUSE)) screen = SCREEN_PAUSED;
    } else if (screen === SCREEN_TITLE) {
      if (input.pressed(ACTION_CONFIRM) || input.pressed(ACTION_JUMP)) { audio.unlock(); newRun(); }
    } else if (screen === SCREEN_PAUSED) {
      if (input.pressed(ACTION_PAUSE) || input.pressed(ACTION_CONFIRM)) screen = SCREEN_PLAY;
    } else if (screen === SCREEN_OVER) {
      if (input.pressed(ACTION_CONFIRM)) { audio.unlock(); newRun(); }
    }
    renderer.draw(world.state, screen, best);
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
