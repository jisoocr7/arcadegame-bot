// Bootstrap + frame loop for Glowmoth Harvest. Owns the canvas, the state
// transitions (title -> playing -> paused / over -> playing again) and the
// ?shot= presets the maker uses for screenshots: start, play, dash and end
// all render the real game in that state, with a fixed seed.

import { createGarden, startGame, updateGarden } from './garden.js';
import { drawGarden } from './render.js';
import { createControls } from './controls.js';
import { unlockAudio, toggleMute } from './audio.js';
import { makePetal, makeWasp, makeLuna } from './entities.js';
import { VIEW_W } from './controls.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const controls = createControls(canvas);
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const g = createGarden(seed);
// Exposed for play-testing (driving the moth onto a petal, checking the
// score): it changes nothing about the game itself.
window.__garden = g;

function presetScene() {
  if (shot === 'play') {
    startGame(g);
    g.score = 480;
    g.wave = 2;
    g.combo = 6;
    g.multiplier = 3;
    g.comboTimer = 2.2;
    g.petalsCollected = 18;
    g.player.x = 480;
    g.player.y = 320;
    for (let i = 0; i < 4; i++) g.petals.push(makePetal(g.rng, 2));
    g.wasps.push(makeWasp(g.rng, 2, g.player.x, g.player.y));
    g.wasps.push(makeWasp(g.rng, 2, g.player.x, g.player.y));
    const luna = makeLuna(g.rng);
    luna.x = 700;
    luna.y = 200;
    luna.dir = -1;
    g.lunas.push(luna);
    g.player.invuln = 0; // no spawn blink in the staged shot
  } else if (shot === 'dash') {
    startGame(g);
    g.score = 860;
    g.wave = 3;
    g.combo = 9;
    g.multiplier = 4;
    g.comboTimer = 2.6;
    g.petalsCollected = 31;
    g.player.x = 430;
    g.player.y = 300;
    g.player.vx = 520;
    g.player.dashTimer = 0.2;
    g.player.dashCooldown = 0.9;
    for (let i = 0; i < 5; i++) g.petals.push(makePetal(g.rng, 3));
    const w = makeWasp(g.rng, 3, g.player.x, g.player.y);
    w.x = 560;
    w.y = 300;
    g.wasps.push(w);
    const luna = makeLuna(g.rng);
    luna.x = 760;
    luna.y = 170;
    luna.dir = -1;
    g.lunas.push(luna);
    g.player.invuln = 0; // no spawn blink in the staged shot
  } else if (shot === 'end') {
    startGame(g);
    g.score = 1240;
    g.wave = 4;
    g.petalsCollected = 58;
    g.waspsBurst = 6;
    g.nearMisses = 11;
    g.lives = 0;
    g.state = 'over';
    g.best = 1240;
    g.player.x = 480;
    g.player.y = 300;
    g.player.invuln = 0;
  } else if (shot === 'start') {
    // Title screen over a gently drifting garden.
    for (let i = 0; i < 6; i++) g.petals.push(makePetal(g.rng, 1));
  }
  // Keep the seeded garden calm behind the title screen.
  if (g.state === 'title' && g.petals.length === 0) {
    for (let i = 0; i < 6; i++) g.petals.push(makePetal(g.rng, 1));
  }
}

presetScene();

function handleKeys() {
  if (controls.pressed('enter')) {
    unlockAudio();
    if (g.state === 'title' || g.state === 'over') startGame(g);
    else if (g.state === 'paused') g.state = 'playing';
  }
  if (controls.pressed('r') && g.state === 'over') {
    unlockAudio();
    startGame(g);
  }
  if (controls.pressed('p')) {
    if (g.state === 'playing') g.state = 'paused';
    else if (g.state === 'paused') g.state = 'playing';
  }
  if (controls.pressed('m')) toggleMute();
  if (controls.consumeClick()) {
    unlockAudio();
    if (g.state === 'title' || g.state === 'over') startGame(g);
    // In play, the click itself is the dash (garden.js reads pointer.down).
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  handleKeys();
  updateGarden(g, controls, dt);
  drawGarden(ctx, g);
  document.getElementById('status').textContent =
    `Glowmoth Harvest. Score ${g.score}, lives ${g.lives}, wave ${g.wave}. ` +
    (g.state === 'over' ? `Game over. Final score ${g.score}.` : g.state === 'title' ? 'Title screen. Press Enter to play.' : 'Playing.');
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
