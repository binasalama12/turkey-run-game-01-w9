// The renderer: every picture is drawn in code — parallax zone backdrops, a feathered
// turkey, the farmer, ovens, knives, barrels, fences, corn and gravy — plus the HUD
// (score, distance bar, hearts, combo, farmer-gap meter) and the four screens.
import {
  FINISH, GAME_TAGLINE, GAME_TITLE, GROUND_Y, KIND_BARREL, KIND_CORN, KIND_FENCE,
  KIND_GRAVY, KIND_KNIFE, KIND_OVEN, PIXELS_PER_METER, TURKEY, VIEW, ZONES, zoneAt, zoneIndex,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const W = VIEW.width;
const H = VIEW.height;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTurkey(ctx, x, groundY, state, scale = 1) {
  const ducking = state.ducking && state.turkeyY === 0;
  const bodyH = (ducking ? 46 : 62) * scale;
  const bodyW = 92 * scale;
  const cy = groundY - state.turkeyY * scale - bodyH / 2 - 12 * scale;
  const cx = x + bodyW / 2;
  const runPhase = state.runTime * 14;
  const blink = state.invulnerable > 0 && Math.floor(state.runTime * 12) % 2 === 0;
  ctx.save();
  if (state.stumble > 0) { ctx.translate(cx, cy); ctx.rotate(-0.16); ctx.translate(-cx, -cy); }
  if (blink) ctx.globalAlpha = 0.45;
  // Legs (running scissor).
  ctx.strokeStyle = '#e8871e'; ctx.lineWidth = 5 * scale; ctx.lineCap = 'round';
  const legSwing = state.turkeyY > 0 ? 6 : Math.sin(runPhase) * 13 * scale;
  ctx.beginPath();
  ctx.moveTo(cx - 8 * scale, cy + bodyH / 2 - 4); ctx.lineTo(cx - 8 * scale + legSwing, groundY - state.turkeyY * scale);
  ctx.moveTo(cx + 12 * scale, cy + bodyH / 2 - 4); ctx.lineTo(cx + 12 * scale - legSwing, groundY - state.turkeyY * scale);
  ctx.stroke();
  // Tail fan.
  const featherCols = ['#8a4b2f', '#c96f2e', '#e8a13c', '#a85b28', '#7c3f21'];
  for (let i = 0; i < 5; i += 1) {
    const a = (-0.9 + i * 0.34) - (ducking ? 0.25 : 0);
    ctx.save();
    ctx.translate(cx - bodyW / 2 + 8 * scale, cy + 2);
    ctx.rotate(a);
    ctx.fillStyle = featherCols[i];
    rr(ctx, -34 * scale, -7 * scale, 38 * scale, 14 * scale, 7 * scale); ctx.fill();
    ctx.restore();
  }
  // Body.
  const grad = ctx.createLinearGradient(cx, cy - bodyH / 2, cx, cy + bodyH / 2);
  grad.addColorStop(0, '#a8622f'); grad.addColorStop(1, '#7c3f21');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(cx, cy, bodyW / 2, bodyH / 2, ducking ? -0.06 : 0, 0, Math.PI * 2); ctx.fill();
  // Wing.
  ctx.fillStyle = '#c97e3a';
  ctx.beginPath(); ctx.ellipse(cx - 2 * scale, cy + 4 * scale, 24 * scale, 13 * scale, -0.4 + Math.sin(runPhase * 0.5) * 0.08, 0, Math.PI * 2); ctx.fill();
  // Neck and head.
  const hx = cx + bodyW / 2 - 4 * scale;
  const hy = cy - bodyH / 2 - (ducking ? 2 : 14) * scale;
  ctx.strokeStyle = '#b06a35'; ctx.lineWidth = 13 * scale;
  ctx.beginPath(); ctx.moveTo(cx + bodyW / 2 - 16 * scale, cy - 6 * scale); ctx.quadraticCurveTo(hx - 4 * scale, cy - bodyH / 2, hx, hy + 8 * scale); ctx.stroke();
  ctx.fillStyle = '#4a7fb5';
  ctx.beginPath(); ctx.arc(hx, hy, 13 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b035'; // beak
  ctx.beginPath(); ctx.moveTo(hx + 10 * scale, hy - 2 * scale); ctx.lineTo(hx + 26 * scale, hy + 2 * scale); ctx.lineTo(hx + 10 * scale, hy + 7 * scale); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d23b2e'; // wattle
  ctx.beginPath(); ctx.ellipse(hx + 12 * scale, hy + 12 * scale, 5 * scale, 9 * scale, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; // eye, wide with escape fever
  ctx.beginPath(); ctx.arc(hx + 4 * scale, hy - 3 * scale, 5 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath(); ctx.arc(hx + 6 * scale, hy - 3 * scale, 2.6 * scale, 0, Math.PI * 2); ctx.fill();
  // Shield bubble from a gravy pickup.
  if (state.shield) {
    ctx.strokeStyle = 'rgba(255,214,120,0.85)'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(255,190,80,0.13)';
    ctx.beginPath(); ctx.arc(cx, cy - 4, bodyW * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer(ctx, x, groundY, state, scale = 1) {
  const phase = state.runTime * 11;
  const bob = Math.abs(Math.sin(phase)) * 5 * scale;
  const base = groundY - bob;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(scale, scale);
  // Legs in overalls, pumping.
  ctx.strokeStyle = '#2e4a7d'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  const s = Math.sin(phase) * 17;
  ctx.beginPath();
  ctx.moveTo(-4, -52); ctx.lineTo(-4 + s, 0);
  ctx.moveTo(10, -52); ctx.lineTo(10 - s, 0);
  ctx.stroke();
  ctx.fillStyle = '#5a3a22'; // boots
  ctx.fillRect(-12 + s, -6, 17, 6); ctx.fillRect(2 - s, -6, 17, 6);
  // Torso: plaid shirt + overalls bib.
  ctx.fillStyle = '#b8452e'; rr(ctx, -19, -104, 44, 56, 7); ctx.fill();
  ctx.fillStyle = '#2e4a7d'; rr(ctx, -13, -84, 32, 38, 4); ctx.fill();
  // Arms pumping, front one reaching for the turkey.
  ctx.strokeStyle = '#b8452e'; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(16, -96); ctx.lineTo(44, -84 + Math.sin(phase) * 5);
  ctx.moveTo(-14, -96); ctx.lineTo(-30, -78 - Math.sin(phase) * 5);
  ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(47, -84 + Math.sin(phase) * 5, 7, 0, Math.PI * 2); ctx.fill();
  // Head, moustache, straw hat.
  ctx.beginPath(); ctx.arc(3, -118, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e6e6e'; rr(ctx, -7, -110, 21, 6, 3); ctx.fill();
  ctx.fillStyle = '#e8c85a'; rr(ctx, -24, -134, 54, 8, 4); ctx.fill(); rr(ctx, -12, -148, 30, 15, 4); ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.beginPath(); ctx.arc(9, -120, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawOven(ctx, x, y, w, h) {
  ctx.fillStyle = '#3d4149'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = '#23262d'; rr(ctx, x + 10, y + 34, w - 20, h - 52, 6); ctx.fill();
  const flame = ctx.createLinearGradient(0, y + h - 20, 0, y + 40);
  flame.addColorStop(0, '#ff7a2e'); flame.addColorStop(1, '#ffc93c');
  ctx.fillStyle = flame; rr(ctx, x + 16, y + 44, w - 32, h - 66, 4); ctx.fill();
  ctx.fillStyle = '#14161a'; rr(ctx, x + 8, y + 10, w - 16, 14, 6); ctx.fill();
  ctx.fillStyle = '#e8e8ee';
  for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.arc(x + 22 + i * 24, y + 17, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
  ctx.fillText('HOT!', x + w / 2, y + h - 6);
}
function drawKnife(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(Math.sin(t * 9) * 0.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.moveTo(-w / 2 - 22, i * 8); ctx.lineTo(-w / 2 - 4, i * 8); ctx.stroke(); }
  ctx.fillStyle = '#dfe6ee'; // blade
  ctx.beginPath(); ctx.moveTo(-w / 2, -9); ctx.lineTo(w / 2 - 18, -13); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2 - 18, 11); ctx.lineTo(-w / 2, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c4a21'; rr(ctx, -w / 2 - 2, -6, 20, 12, 5); ctx.fill(); // handle behind
  ctx.restore();
}
function drawBarrel(ctx, x, y, w, h) {
  ctx.fillStyle = '#8a5a2b'; rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = '#a4713a'; rr(ctx, x + 5, y + 6, w - 10, h - 12, 7); ctx.fill();
  ctx.fillStyle = '#5e3c1c'; ctx.fillRect(x, y + h * 0.3, w, 5); ctx.fillRect(x, y + h * 0.66, w, 5);
  ctx.fillStyle = '#c22f4a'; // cranberries heaped on top
  for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(x + 10 + i * (w - 20) / 4, y + 2, 6, 0, Math.PI * 2); ctx.fill(); }
}
function drawFence(ctx, x, y, w, h) {
  ctx.fillStyle = '#e8ddc4';
  for (let i = 0; i < 4; i += 1) { const px = x + 6 + i * (w - 16) / 3; ctx.beginPath(); ctx.moveTo(px, y + h); ctx.lineTo(px, y + 10); ctx.lineTo(px + 6, y); ctx.lineTo(px + 12, y + 10); ctx.lineTo(px + 12, y + h); ctx.closePath(); ctx.fill(); }
  ctx.fillRect(x, y + h * 0.34, w, 8); ctx.fillRect(x, y + h * 0.68, w, 8);
}
function drawCorn(ctx, x, y, w, h, t) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2 + Math.sin(t * 3) * 3); ctx.rotate(-0.5);
  ctx.fillStyle = '#ffc93c'; rr(ctx, -9, -18, 18, 36, 8); ctx.fill();
  ctx.fillStyle = '#f2a81e';
  for (let r = 0; r < 4; r += 1) for (let c = 0; c < 2; c += 1) { ctx.beginPath(); ctx.arc(-4 + c * 8, -12 + r * 8, 2.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#5da244';
  ctx.beginPath(); ctx.ellipse(-10, 14, 6, 12, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, 14, 6, 12, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawGravy(ctx, x, y, w, h, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3 + 1) * 3);
  ctx.fillStyle = '#eef1f4'; rr(ctx, 2, 8, w - 4, h - 10, 8); ctx.fill(); // boat
  ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(w / 2, 12, w / 2 - 8, 7, 0, 0, Math.PI * 2); ctx.fill(); // gravy
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(w / 2, h / 2 + 2, w / 2 + 5 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, state) {
  const zone = zoneAt(state.distance);
  const zi = zoneIndex(state.distance);
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, zone.sky); sky.addColorStop(1, zone.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, GROUND_Y);
  // Sun and clouds (slow parallax).
  ctx.fillStyle = 'rgba(255,244,190,0.95)';
  ctx.beginPath(); ctx.arc(1120, 92, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 430 - state.distance * 6) % (W + 260) + W + 260) % (W + 260) - 130;
    const cy = 60 + (i % 3) * 44;
    ctx.beginPath(); ctx.ellipse(cx, cy, 52, 17, 0, 0, Math.PI * 2); ctx.ellipse(cx + 34, cy + 5, 38, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Far layer by zone.
  ctx.fillStyle = zone.far;
  const farOff = (state.distance * PIXELS_PER_METER * 0.3) % 340;
  for (let x = -farOff - 340; x < W + 340; x += 340) {
    if (zi === 0) { ctx.fillRect(x + 60, GROUND_Y - 210, 190, 210); ctx.beginPath(); ctx.moveTo(x + 40, GROUND_Y - 210); ctx.lineTo(x + 155, GROUND_Y - 300); ctx.lineTo(x + 270, GROUND_Y - 210); ctx.closePath(); ctx.fill(); }
    else if (zi === 2) { ctx.fillRect(x, GROUND_Y - 250, 330, 250); ctx.fillStyle = 'rgba(255,230,160,0.5)'; ctx.fillRect(x + 40, GROUND_Y - 210, 52, 52); ctx.fillRect(x + 200, GROUND_Y - 210, 52, 52); ctx.fillStyle = zone.far; }
    else if (zi === 3) { ctx.fillRect(x + 120, GROUND_Y - 320, 16, 320); ctx.fillRect(x + 128, GROUND_Y - 320, 90, 10); }
    else { ctx.beginPath(); ctx.moveTo(x + 90, GROUND_Y); ctx.lineTo(x + 160, GROUND_Y - 250); ctx.lineTo(x + 230, GROUND_Y); ctx.closePath(); ctx.fill(); }
  }
  // Mid layer: bushes and posts.
  ctx.fillStyle = zone.dirt;
  const midOff = (state.distance * PIXELS_PER_METER * 0.62) % 210;
  for (let x = -midOff - 210; x < W + 210; x += 210) {
    ctx.beginPath(); ctx.ellipse(x + 60, GROUND_Y - 16, 52, 22, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Ground.
  ctx.fillStyle = zone.ground; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = zone.dirt;
  const gOff = (state.distance * PIXELS_PER_METER) % 90;
  for (let x = -gOff; x < W; x += 90) ctx.fillRect(x, GROUND_Y + 34, 44, 9);
  if (zi === 3) { ctx.fillStyle = '#f2d13c'; for (let x = -gOff; x < W; x += 120) ctx.fillRect(x, GROUND_Y + 8, 56, 7); }
  if (zi === 2) { ctx.fillStyle = 'rgba(60,40,20,0.25)'; for (let x = -gOff; x < W; x += 64) ctx.fillRect(x, GROUND_Y, 3, H - GROUND_Y); }
  // Finish arch in the woods.
  if (state.distance > FINISH - 26) {
    const fx = TURKEY.x + (FINISH - state.distance) * PIXELS_PER_METER;
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(fx, GROUND_Y - 240, 14, 240); ctx.fillRect(fx + 190, GROUND_Y - 240, 14, 240);
    ctx.fillStyle = '#2e7d46'; rr(ctx, fx - 12, GROUND_Y - 268, 228, 40, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center'; ctx.fillText('FREEDOM!', fx + 102, GROUND_Y - 240);
  }
}

function drawHUD(ctx, state, best) {
  ctx.save();
  // Score panel.
  ctx.fillStyle = 'rgba(20,16,10,0.62)'; rr(ctx, 18, 16, 252, 86, 12); ctx.fill();
  ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'left';
  ctx.fillText(String(Math.floor(state.score)).padStart(6, '0'), 34, 54);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Arial';
  ctx.fillText(`BEST ${Math.max(best, Math.floor(state.score))}`, 34, 82);
  if (state.shield) { ctx.fillStyle = '#ffd678'; ctx.fillText('🛡 GRAVY SHIELD', 128, 82); }
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = 1092 + i * 56; const hy = 40;
    ctx.fillStyle = i < state.hearts ? '#e83a4e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 16);
    ctx.bezierCurveTo(hx - 24, hy - 8, hx - 8, hy - 24, hx, hy - 8);
    ctx.bezierCurveTo(hx + 8, hy - 24, hx + 24, hy - 8, hx, hy + 16);
    ctx.fill();
  }
  // Distance bar with zone ticks.
  const bx = 330; const bw = 620;
  ctx.fillStyle = 'rgba(20,16,10,0.62)'; rr(ctx, bx - 12, 16, bw + 24, 86, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'left';
  ctx.fillText(`${zoneAt(state.distance).name}   ·   ${Math.floor(state.distance)} m / ${FINISH} m`, bx, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, bx, 54, bw, 16, 8); ctx.fill();
  ctx.fillStyle = '#7dd069'; rr(ctx, bx, 54, bw * Math.min(1, state.distance / FINISH), 16, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ZONES.forEach((z, i) => { if (i > 0) ctx.fillRect(bx + bw * z.from / FINISH - 1, 52, 2, 20); });
  // Farmer-gap meter: the chase in one bar.
  const gapRatio = Math.max(0, Math.min(1, state.gap / 20));
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, bx, 78, bw, 13, 6); ctx.fill();
  ctx.fillStyle = state.gap < 4.5 ? '#e83a4e' : state.gap < 8 ? '#f2a81e' : '#57a8e8';
  rr(ctx, bx, 78, bw * gapRatio, 13, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial';
  ctx.fillText(`FARMER GAP ${state.gap.toFixed(1)} m`, bx + 6, 88);
  // Combo.
  if (state.combo >= 2) {
    ctx.fillStyle = '#ff7a2e'; ctx.font = 'bold 40px Arial'; ctx.textAlign = 'right';
    ctx.fillText(`COMBO ×${state.combo}`, 1252, 150);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Arial';
    ctx.fillText('near-miss streak!', 1252, 174);
  }
  ctx.restore();
}

function banner(ctx, text, sub, alpha) {
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(20,16,10,0.55)'; rr(ctx, W / 2 - 330, 250, 660, 108, 18); ctx.fill();
  ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 44px Arial'; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, 302);
  ctx.fillStyle = '#fff'; ctx.font = '20px Arial';
  ctx.fillText(sub, W / 2, 336);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function drawPlay(state) {
    drawBackdrop(ctx, state);
    for (const item of state.items) {
      if (!item.active) continue;
      const sx = TURKEY.x + (item.x - state.distance) * PIXELS_PER_METER;
      if (sx < -180 || sx > W + 60) continue;
      if (item.kind === KIND_OVEN) drawOven(ctx, sx, GROUND_Y - item.h, item.w, item.h);
      else if (item.kind === KIND_KNIFE) drawKnife(ctx, sx, GROUND_Y - (item.altitude ?? 56) - item.h, item.w, item.h, state.runTime + item.spin);
      else if (item.kind === KIND_BARREL) drawBarrel(ctx, sx, GROUND_Y - item.h, item.w, item.h);
      else if (item.kind === KIND_FENCE) drawFence(ctx, sx, GROUND_Y - item.h, item.w, item.h);
      else if (item.kind === KIND_CORN) drawCorn(ctx, sx, GROUND_Y - 64, item.w, item.h, state.runTime + item.spin);
      else if (item.kind === KIND_GRAVY) drawGravy(ctx, sx, GROUND_Y - 44, item.w, item.h, state.runTime + item.spin);
    }
    const farmerX = TURKEY.x - state.gap * PIXELS_PER_METER * 0.38;
    if (farmerX > -120) drawFarmer(ctx, farmerX, GROUND_Y, state, 1.06);
    else { ctx.fillStyle = '#e83a4e'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'left'; ctx.fillText('👨‍🌾 →', 14, GROUND_Y - 190); }
    drawTurkey(ctx, TURKEY.x + state.lean, GROUND_Y, state, 1);
    if (state.zoneBanner > 0 && !state.over) {
      const z = zoneAt(state.distance);
      banner(ctx, z.name.toUpperCase(), z.from === 0 ? 'Run, turkey, run!' : 'The chase heats up…', Math.min(1, state.zoneBanner));
    }
  }
  function drawTitle(state, best) {
    drawPlay({ ...state, items: [], gap: 9 });
    ctx.fillStyle = 'rgba(24,14,4,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 96px Arial';
    ctx.strokeStyle = '#7c3f21'; ctx.lineWidth = 10; ctx.strokeText(GAME_TITLE, W / 2, 190);
    ctx.fillText(GAME_TITLE, W / 2, 190);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Arial';
    ctx.fillText(GAME_TAGLINE, W / 2, 240);
    ctx.font = '22px Arial';
    ctx.fillText('Dinner is at 3000 m. Freedom is too. Outrun the farmer,', W / 2, 452);
    ctx.fillText('dodge the ovens and carving knives, grab corn to breathe.', W / 2, 482);
    ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 28px Arial';
    ctx.fillText('▶  PRESS ENTER OR CLICK TO RUN', W / 2, 540);
    ctx.fillStyle = '#fff'; ctx.font = '19px Arial';
    ctx.fillText('SPACE / ↑ jump · ↓ duck the knives · ←/→ lean · P pause', W / 2, 580);
    if (best > 0) { ctx.font = 'bold 20px Arial'; ctx.fillText(`BEST SCORE ${best}`, W / 2, 622); }
  }
  function drawOver(state, best) {
    drawPlay({ ...state, items: state.items });
    ctx.fillStyle = state.escaped ? 'rgba(10,40,16,0.55)' : 'rgba(46,8,4,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = '#7dd069'; ctx.font = 'bold 92px Arial';
      ctx.fillText('ESCAPED! 🎉', W / 2, 240);
      ctx.fillStyle = '#fff'; ctx.font = '26px Arial';
      ctx.fillText('The turkey reached Freedom Woods — no dinner tonight.', W / 2, 300);
    } else {
      ctx.fillStyle = '#e83a4e'; ctx.font = 'bold 92px Arial';
      ctx.fillText('CAUGHT!', W / 2, 240);
      ctx.fillStyle = '#fff'; ctx.font = '26px Arial';
      ctx.fillText(`The farmer got his dinner at ${Math.floor(state.distance)} m.`, W / 2, 300);
    }
    ctx.font = 'bold 30px Arial'; ctx.fillStyle = '#ffd23c';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, W / 2, 372);
    ctx.fillStyle = '#fff'; ctx.font = '22px Arial';
    ctx.fillText(`Distance ${Math.floor(state.distance)} m · Best combo ×${state.bestCombo} · Best score ${Math.max(best, Math.floor(state.score))}`, W / 2, 410);
    ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 28px Arial';
    ctx.fillText('↻  PRESS R OR CLICK TO RUN AGAIN', W / 2, 478);
  }
  return {
    draw(state, screen, best) {
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) { drawTitle(state, best); drawHUDlessNote(ctx); }
      else if (screen === SCREEN_OVER) { drawOver(state, best); }
      else {
        drawPlay(state); drawHUD(ctx, state, best);
        if (screen === SCREEN_PAUSED) {
          ctx.fillStyle = 'rgba(10,10,14,0.55)'; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 54px Arial'; ctx.textAlign = 'center';
          ctx.fillText('PAUSED', W / 2, H / 2);
        }
      }
    },
  };
}
function drawHUDlessNote() { /* title screen intentionally carries no HUD */ }
