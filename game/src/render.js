// Every pixel of Glowmoth Harvest is drawn here on one canvas: the night
// garden, the glowing moth, the petals and wasps, the HUD (score on top,
// lantern-lives in the corner, wave number), and the title / pause /
// game-over screens. No images are loaded anywhere.

import { VIEW_W, VIEW_H } from './controls.js';
import { MAX_LIVES } from './garden.js';

function glowCircle(ctx, x, y, r, inner, outer) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, g) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0a1030');
  sky.addColorStop(0.55, '#12224e');
  sky.addColorStop(1, '#1d3a2a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Moon, upper right.
  glowCircle(ctx, 838, 84, 90, 'rgba(255, 246, 200, 0.28)', 'rgba(255, 246, 200, 0)');
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(838, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 200, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(828, 76, 7, 0, Math.PI * 2);
  ctx.arc(848, 94, 5, 0, Math.PI * 2);
  ctx.fill();

  // Twinkling stars.
  for (const s of g.stars) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(g.time * 1.4 + s.tw));
    ctx.fillStyle = `rgba(210, 228, 255, ${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hill + flower bed at the bottom.
  ctx.fillStyle = '#0d2b1e';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, VIEW_H - 52);
  ctx.quadraticCurveTo(240, VIEW_H - 96, 480, VIEW_H - 58);
  ctx.quadraticCurveTo(720, VIEW_H - 24, VIEW_W, VIEW_H - 62);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();

  const petalColors = ['#ff9ecf', '#bfe9ff', '#ffd34d', '#c9b8ff'];
  for (const b of g.blooms) {
    ctx.strokeStyle = '#2f7a4e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x, VIEW_H);
    ctx.lineTo(b.x, VIEW_H - b.h);
    ctx.stroke();
    ctx.fillStyle = petalColors[b.hue];
    ctx.beginPath();
    ctx.arc(b.x, VIEW_H - b.h - 3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.arc(b.x, VIEW_H - b.h - 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPetal(ctx, pt) {
  const pulse = 0.75 + 0.25 * Math.sin(pt.phase);
  if (pt.kind === 'sun') {
    glowCircle(ctx, pt.x, pt.y, 26 * pulse, 'rgba(255, 211, 77, 0.55)', 'rgba(255, 211, 77, 0)');
    ctx.fillStyle = '#ffd34d';
  } else {
    glowCircle(ctx, pt.x, pt.y, 20 * pulse, 'rgba(160, 220, 255, 0.5)', 'rgba(160, 220, 255, 0)');
    ctx.fillStyle = '#bfe9ff';
  }
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, pt.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(pt.x - 3, pt.y - 3, pt.r * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawLuna(ctx, m) {
  const flap = Math.sin(m.phase * 6) * 0.5;
  glowCircle(ctx, m.x, m.y, 40, 'rgba(255, 233, 168, 0.5)', 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = '#ffe9a8';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(m.x + s * 10, m.y - 6 + flap * s, 12, 7, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8a6d1f';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, 4, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWasp(ctx, w, time) {
  const flap = Math.sin(time * 34 + w.wobble) * 0.6;
  glowCircle(ctx, w.x, w.y, 30, 'rgba(255, 122, 61, 0.35)', 'rgba(255, 122, 61, 0)');
  // Buzzing wings.
  ctx.fillStyle = 'rgba(220, 235, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(w.x - 8, w.y - 12, 10, 4, -0.5 + flap * 0.3, 0, Math.PI * 2);
  ctx.ellipse(w.x + 8, w.y - 12, 10, 4, 0.5 - flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Striped ember body.
  ctx.fillStyle = '#2b1a08';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.ellipse(w.x - 4, w.y, 4, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(w.x + 5, w.y, 3, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Angry eyes face the moth.
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(w.x - 8, w.y - 3, 2.2, 0, Math.PI * 2);
  ctx.arc(w.x - 8, w.y + 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoth(ctx, g) {
  const p = g.player;
  const blink = p.invuln > 0 && Math.floor(g.time * 12) % 2 === 0;
  // Dash trail.
  for (const t of p.trail) {
    ctx.fillStyle = `rgba(150, 255, 210, ${(t.life * 0.9).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 7 * (t.life / 0.28), 0, Math.PI * 2);
    ctx.fill();
  }
  if (blink) return; // invulnerability blink
  glowCircle(ctx, p.x, p.y, 46, 'rgba(140, 255, 200, 0.55)', 'rgba(140, 255, 200, 0)');
  const flap = Math.sin(p.flap) * 0.7;
  // Wings.
  ctx.fillStyle = '#a8f5d2';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(p.x + s * 13 * p.face, p.y - 8, 14, 8, s * flap * 0.5 + s * 0.35 * p.face, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.x + s * 11 * p.face, p.y + 8, 10, 6, s * flap * 0.4 - s * 0.3 * p.face, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body + glow spots.
  ctx.fillStyle = '#1d4d33';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8ffe9';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 2, 3, 0, Math.PI * 2);
  ctx.arc(p.x, p.y + 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#a8f5d2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(p.x - 3, p.y - 10);
  ctx.quadraticCurveTo(p.x - 8, p.y - 18, p.x - 12, p.y - 18);
  ctx.moveTo(p.x + 3, p.y - 10);
  ctx.quadraticCurveTo(p.x + 8, p.y - 18, p.x + 12, p.y - 18);
  ctx.stroke();
}

function drawHud(ctx, g) {
  // Top bar.
  ctx.fillStyle = 'rgba(5, 10, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 52);
  ctx.fillStyle = 'rgba(150, 200, 255, 0.25)';
  ctx.fillRect(0, 52, VIEW_W, 1);

  // Lives: lanterns, top left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#9db8e8';
  ctx.fillText('LIVES', 16, 20);
  for (let i = 0; i < MAX_LIVES; i++) {
    const x = 78 + i * 26;
    const lit = i < g.lives;
    ctx.fillStyle = lit ? '#ffd34d' : 'rgba(120, 130, 160, 0.35)';
    ctx.beginPath();
    ctx.arc(x, 20, 8, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(x, 20, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = lit ? '#c89b2e' : 'rgba(120, 130, 160, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 5, 12);
    ctx.lineTo(x + 5, 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#9db8e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`x ${g.lives}`, 78 + MAX_LIVES * 26 + 4, 20);

  // Score, top center.
  ctx.textAlign = 'center';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(g.score).padStart(6, '0'), VIEW_W / 2, 22);
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = '#9db8e8';
  ctx.fillText('S C O R E', VIEW_W / 2, 42);

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#9db8e8';
  ctx.fillText('WAVE', VIEW_W - 96, 20);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(String(g.wave), VIEW_W - 24, 22);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#9db8e8';
  ctx.fillText(`petals ${g.petalsCollected}`, VIEW_W - 96, 40);

  // Combo + dash, under the score while playing.
  if (g.state === 'playing') {
    if (g.multiplier > 1) {
      ctx.textAlign = 'center';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillStyle = '#ff9ecf';
      ctx.fillText(`COMBO x${g.multiplier}`, VIEW_W / 2, 74);
      ctx.fillStyle = 'rgba(255, 158, 207, 0.35)';
      ctx.fillRect(VIEW_W / 2 - 40, 82, 80 * Math.max(0, g.comboTimer / 3), 4);
    }
    const p = g.player;
    const ready = p.dashCooldown <= 0;
    const dashLabel = ready ? 'DASH READY  [SPACE / CLICK]' : 'DASH …';
    ctx.font = '700 11px system-ui, sans-serif';
    const dw = ctx.measureText(dashLabel).width + 18;
    ctx.fillStyle = 'rgba(5, 10, 28, 0.55)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - dw / 2, VIEW_H - 26, dw, 20, 10);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = ready ? '#8dffc9' : 'rgba(157, 184, 232, 0.7)';
    ctx.fillText(dashLabel, VIEW_W / 2, VIEW_H - 15);
    if (!ready) {
      ctx.fillStyle = 'rgba(141, 255, 201, 0.4)';
      ctx.fillRect(VIEW_W / 2 - 50, VIEW_H - 28, 100 * (1 - p.dashCooldown / 1.8), 3);
    }
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 8, 22, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, 190);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#e8f0ff';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 262 + i * 30));
}

export function drawGarden(ctx, g) {
  drawBackground(ctx, g);
  for (const pt of g.petals) drawPetal(ctx, pt);
  for (const m of g.lunas) drawLuna(ctx, m);
  for (const w of g.wasps) drawWasp(ctx, w, g.time);
  for (const pt of g.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (g.state !== 'title') drawMoth(ctx, g);
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.textAlign = 'center';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, g);

  if (g.state === 'title') {
    overlay(ctx, 'GLOWMOTH HARVEST', [
      'You are Pip, a little glowmoth in the night garden.',
      'Gather moonpetals — chain them fast to raise your combo up to x5.',
      'Golden sunpetals are worth 25, luna moths 50. Skim a wasp for +5 CLOSE!',
      'Ember wasps sting: 3 lantern-lives. Dash (SPACE / CLICK) straight',
      'through a wasp to burst it for +40 — the risk that pays.',
      '',
      'Move: WASD / arrows / mouse      Dash: SPACE or click      Pause: P',
      '',
      'Press ENTER or click to fly',
    ], '#a8f5d2');
  } else if (g.state === 'paused') {
    overlay(ctx, 'PAUSED', ['The garden waits.', '', 'Press P or ENTER to keep flying'], '#bfe9ff');
  } else if (g.state === 'over') {
    ctx.fillStyle = 'rgba(4, 8, 22, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff9ecf';
    ctx.font = '800 52px system-ui, sans-serif';
    ctx.fillText("NIGHT'S END", VIEW_W / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW_W / 2, 222);
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillStyle = '#ffd34d';
    ctx.fillText(String(g.score), VIEW_W / 2, 280);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#e8f0ff';
    ctx.fillText(`Wave ${g.wave}  ·  ${g.petalsCollected} petals  ·  ${g.waspsBurst} wasps burst  ·  ${g.nearMisses} close calls`, VIEW_W / 2, 348);
    ctx.fillText(`Best tonight: ${g.best}`, VIEW_W / 2, 380);
    ctx.fillStyle = '#a8f5d2';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('Press R or ENTER to fly again', VIEW_W / 2, 440);
  }
}
