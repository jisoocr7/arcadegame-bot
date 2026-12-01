// Garden state: the rules of Glowmoth Harvest. One screen, one moth, three
// lantern-lives. Gather moonpetals to build a combo multiplier; sunpetals and
// luna moths pay more; ember wasps cost a life on touch — unless you dash
// straight through one, which bursts it for +40. Every 12 petals the wave
// rises: faster falls, faster wasps, one more wasp on the hunt.

import { mulberry32, range } from './rng.js';
import { VIEW_W, VIEW_H } from './controls.js';
import { makePetal, makeLuna, makeWasp, makeBurst, updatePetal, updateLuna, updateWasp, updateParticle } from './entities.js';
import { sfx } from './audio.js';

export const PETALS_PER_WAVE = 12;
export const MAX_LIVES = 3;
export const DASH_COOLDOWN = 1.8;
export const DASH_TIME = 0.32;

export function createGarden(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * VIEW_H * 0.62, r: range(rng, 0.6, 1.8), tw: range(rng, 0, Math.PI * 2) });
  }
  const blooms = [];
  for (let i = 0; i < 26; i++) {
    blooms.push({ x: 20 + rng() * (VIEW_W - 40), y: VIEW_H - range(rng, 4, 46), h: range(rng, 14, 34), hue: Math.floor(rng() * 4) });
  }
  return {
    rng,
    stars,
    blooms,
    state: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    best: 0,
    lives: MAX_LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    petalsCollected: 0,
    waspsBurst: 0,
    nearMisses: 0,
    petals: [],
    lunas: [],
    wasps: [],
    particles: [],
    floaters: [], // floating "+10" score popups
    spawnTimer: 0,
    lunaTimer: 7,
    waspTimer: 3,
    player: {
      x: VIEW_W / 2,
      y: VIEW_H / 2 + 60,
      vx: 0,
      vy: 0,
      face: 1,
      flap: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invuln: 0,
      trail: [],
    },
  };
}

export function startGame(g) {
  g.state = 'playing';
  g.score = 0;
  g.lives = MAX_LIVES;
  g.wave = 1;
  g.combo = 0;
  g.comboTimer = 0;
  g.multiplier = 1;
  g.petalsCollected = 0;
  g.waspsBurst = 0;
  g.nearMisses = 0;
  g.petals = [];
  g.lunas = [];
  g.wasps = [];
  g.particles = [];
  g.floaters = [];
  g.spawnTimer = 0;
  g.lunaTimer = 7;
  g.waspTimer = 3;
  g.player.x = VIEW_W / 2;
  g.player.y = VIEW_H / 2 + 60;
  g.player.vx = 0;
  g.player.vy = 0;
  g.player.dashTimer = 0;
  g.player.dashCooldown = 0;
  g.player.invuln = 1;
  g.player.trail = [];
  for (let i = 0; i < 7; i++) g.petals.push(makePetal(g.rng, g.wave));
  sfx.start();
}

function addScore(g, base, x, y, label) {
  const pts = base * g.multiplier;
  g.score += pts;
  g.floaters.push({ x, y, text: `+${pts}${label ? ' ' + label : ''}`, life: 0.9, max: 0.9 });
  return pts;
}

function bumpCombo(g) {
  g.combo += 1;
  g.comboTimer = 3;
  g.multiplier = Math.min(5, 1 + Math.floor(g.combo / 3));
}

function loseLife(g, x, y) {
  g.lives -= 1;
  g.combo = 0;
  g.multiplier = 1;
  g.comboTimer = 0;
  g.player.invuln = 1.4;
  g.particles.push(...makeBurst(x, y, '#ff7a4d', 18, g.rng));
  sfx.hurt();
  if (g.lives <= 0) {
    g.state = 'over';
    g.best = Math.max(g.best, g.score);
    sfx.gameOver();
  }
}

export function updateGarden(g, controls, dt) {
  g.time += dt;
  const p = g.player;

  if (g.state !== 'playing') {
    // Idle drift behind the title / game-over screens.
    for (const pt of g.petals) updatePetal(pt, dt * 0.4, g.time);
    for (const pt of g.particles) updateParticle(pt, dt);
    g.particles = g.particles.filter((pt) => pt.life > 0);
    return;
  }

  // --- combo decay ---
  if (g.comboTimer > 0) {
    g.comboTimer -= dt;
    if (g.comboTimer <= 0) {
      g.combo = 0;
      g.multiplier = 1;
    }
  }

  // --- steering: keys win; otherwise the moth follows the pointer ---
  const steer = controls.steer();
  let ax = 0;
  let ay = 0;
  if (steer.x !== 0 || steer.y !== 0) {
    ax = steer.x;
    ay = steer.y;
  } else if (controls.pointer.active) {
    const dx = controls.pointer.x - p.x;
    const dy = controls.pointer.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      ax = dx / d;
      ay = dy / d;
    }
  }
  const accel = 1500;
  p.vx += ax * accel * dt;
  p.vy += ay * accel * dt;
  const drag = Math.exp(-4.2 * dt);
  p.vx *= drag;
  p.vy *= drag;

  // --- dash: Space or click. Invulnerable, fast, and it bursts wasps ---
  const wantDash = controls.pressed(' ') || controls.pointer.down;
  if (wantDash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    p.dashTimer = DASH_TIME;
    p.dashCooldown = DASH_COOLDOWN;
    sfx.dash();
  }
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if (p.invuln > 0) p.invuln -= dt;

  const speedCap = p.dashTimer > 0 ? 640 : 265;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speedCap) {
    p.vx = (p.vx / sp) * speedCap;
    p.vy = (p.vy / sp) * speedCap;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(16, Math.min(VIEW_W - 16, p.x));
  p.y = Math.max(56, Math.min(VIEW_H - 14, p.y));
  if (Math.abs(p.vx) > 12) p.face = p.vx > 0 ? 1 : -1;
  p.flap += dt * (10 + Math.min(14, sp / 24));
  p.trail.unshift({ x: p.x, y: p.y, life: 0.28 });
  if (p.trail.length > 14) p.trail.pop();
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);

  // --- spawns ---
  g.spawnTimer -= dt;
  if (g.spawnTimer <= 0) {
    g.spawnTimer = Math.max(0.55, 1.5 - g.wave * 0.09);
    if (g.petals.length < 9 + g.wave) g.petals.push(makePetal(g.rng, g.wave));
  }
  g.lunaTimer -= dt;
  if (g.lunaTimer <= 0) {
    g.lunaTimer = range(g.rng, 9, 14);
    const m = makeLuna(g.rng);
    m.dir = m.x < 0 ? 1 : -1;
    g.lunas.push(m);
  }
  g.waspTimer -= dt;
  const waspCap = Math.min(2 + g.wave, 8);
  if (g.waspTimer <= 0 && g.wasps.length < waspCap) {
    g.waspTimer = Math.max(1.2, 4.2 - g.wave * 0.35);
    g.wasps.push(makeWasp(g.rng, g.wave, p.x, p.y));
  }

  // --- petals: drift, then collect ---
  for (const pt of g.petals) updatePetal(pt, dt, g.time);
  g.petals = g.petals.filter((pt) => {
    const d = Math.hypot(pt.x - p.x, pt.y - p.y);
    if (d < pt.r + 15) {
      bumpCombo(g);
      g.petalsCollected += 1;
      if (pt.kind === 'sun') {
        addScore(g, 25, pt.x, pt.y, 'SUNPETAL');
        g.particles.push(...makeBurst(pt.x, pt.y, '#ffd34d', 14, g.rng));
        sfx.sunpetal();
      } else {
        addScore(g, 10, pt.x, pt.y, '');
        g.particles.push(...makeBurst(pt.x, pt.y, '#bfe9ff', 8, g.rng));
        sfx.collect(g.combo);
      }
      if (g.petalsCollected % PETALS_PER_WAVE === 0) {
        g.wave += 1;
        g.floaters.push({ x: VIEW_W / 2, y: VIEW_H / 2 - 40, text: `WAVE ${g.wave}`, life: 1.4, max: 1.4 });
        sfx.wave();
      }
      return false;
    }
    return true;
  });

  // --- luna moths: fast, erratic, worth 50 ---
  for (const m of g.lunas) updateLuna(m, dt, g.time);
  g.lunas = g.lunas.filter((m) => {
    if (m.life <= 0 || m.x < -60 || m.x > VIEW_W + 60) return false;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < m.r + 15) {
      bumpCombo(g);
      addScore(g, 50, m.x, m.y, 'LUNA!');
      g.particles.push(...makeBurst(m.x, m.y, '#ffe9a8', 22, g.rng));
      sfx.luna();
      return false;
    }
    return true;
  });

  // --- wasps: chase, near-miss bonus, dash-burst, or a lost life ---
  for (const w of g.wasps) updateWasp(w, dt, g.time, p.x, p.y);
  g.wasps = g.wasps.filter((w) => {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < 54 && d >= 30 && !w.nearMissed) {
      w.nearMissed = true;
      g.nearMisses += 1;
      addScore(g, 5, p.x, p.y - 24, 'CLOSE!');
      sfx.nearMiss();
    }
    if (d > 90) w.nearMissed = false;
    if (d < w.r + 13) {
      if (p.dashTimer > 0) {
        // Dashing through a wasp bursts it: the risk that pays.
        g.waspsBurst += 1;
        bumpCombo(g);
        addScore(g, 40, w.x, w.y, 'BURST!');
        g.particles.push(...makeBurst(w.x, w.y, '#ff9a3d', 24, g.rng));
        sfx.waspBurst();
        return false;
      }
      if (p.invuln <= 0) loseLife(g, p.x, p.y);
    }
    return true;
  });

  // --- particles + floating score popups ---
  for (const pt of g.particles) updateParticle(pt, dt);
  g.particles = g.particles.filter((pt) => pt.life > 0);
  for (const f of g.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  g.floaters = g.floaters.filter((f) => f.life > 0);
}
