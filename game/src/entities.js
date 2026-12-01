// The things that live in the garden: moonpetals to gather, sunpetals and luna
// moths worth more, ember wasps to dodge (or dash through), and the spark
// particles every pickup and burst leaves behind. Pure data + movement; the
// scoring rules live in garden.js.

import { range } from './rng.js';
import { VIEW_W, VIEW_H } from './controls.js';

export function makePetal(rng, wave) {
  const sun = rng() < 0.14; // rare golden sunpetal
  return {
    kind: sun ? 'sun' : 'moon',
    x: range(rng, 30, VIEW_W - 30),
    y: range(rng, -40, VIEW_H * 0.45),
    r: sun ? 13 : 10,
    fall: range(rng, 12, 22) + wave * 2,
    sway: range(rng, 0, Math.PI * 2),
    swaySpeed: range(rng, 0.8, 1.6),
    phase: range(rng, 0, Math.PI * 2),
  };
}

export function makeLuna(rng) {
  return {
    kind: 'luna',
    x: rng() < 0.5 ? -30 : VIEW_W + 30,
    y: range(rng, 70, VIEW_H - 180),
    r: 16,
    dir: 0, // set by caller from spawn side
    speed: range(rng, 55, 80),
    life: 9, // seconds on screen, then it flutters away
    phase: range(rng, 0, Math.PI * 2),
  };
}

export function makeWasp(rng, wave, px, py) {
  // Spawn at a screen edge, never on top of the player.
  let x;
  let y;
  do {
    const edge = Math.floor(rng() * 4);
    if (edge === 0) { x = range(rng, 0, VIEW_W); y = -24; }
    else if (edge === 1) { x = range(rng, 0, VIEW_W); y = VIEW_H + 24; }
    else if (edge === 2) { x = -24; y = range(rng, 0, VIEW_H); }
    else { x = VIEW_W + 24; y = range(rng, 0, VIEW_H); }
  } while (Math.hypot(x - px, y - py) < 220);
  return {
    kind: 'wasp',
    x,
    y,
    r: 15,
    speed: 52 + wave * 9 + rng() * 18,
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 2.2, 3.6),
    nearMissed: false, // +5 once per close pass
    vx: 0,
    vy: 0,
  };
}

export function makeBurst(x, y, color, count, rng) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const sp = range(rng, 40, 170);
    out.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: range(rng, 0.35, 0.8), max: 0.8, color, r: range(rng, 2, 4.5) });
  }
  return out;
}

export function updatePetal(p, dt, time) {
  p.y += p.fall * dt;
  p.x += Math.sin(time * p.swaySpeed + p.sway) * 22 * dt;
  p.phase += dt * 3;
  // A petal that drifts off the bottom re-enters at the top: the garden never runs dry.
  if (p.y > VIEW_H + 20) {
    p.y = -20;
    p.x = range(Math.random, 30, VIEW_W - 30);
  }
}

export function updateLuna(m, dt, time) {
  m.life -= dt;
  m.x += m.dir * m.speed * dt;
  m.y += Math.sin(time * 3.1 + m.phase) * 55 * dt;
  m.phase += dt * 2;
}

export function updateWasp(w, dt, time, px, py) {
  const dx = px - w.x;
  const dy = py - w.y;
  const d = Math.hypot(dx, dy) || 1;
  const wob = Math.sin(time * w.wobbleSpeed + w.wobble) * 0.55;
  const nx = dx / d;
  const ny = dy / d;
  // Chase the player, with a sideways wobble so the path stays readable.
  w.vx = (nx + -ny * wob) * w.speed;
  w.vy = (ny + nx * wob) * w.speed;
  w.x += w.vx * dt;
  w.y += w.vy * dt;
}

export function updateParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.96;
  p.vy *= 0.96;
  p.life -= dt;
}
