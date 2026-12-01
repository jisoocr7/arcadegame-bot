// All sound is synthesized with WebAudio oscillators — no audio files, no
// network. The context is created lazily on the first player gesture, so the
// game stays silent (and error-free) until someone plays.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensure();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Sound is garnish; a failed beep must never break the game.
  }
}

export const sfx = {
  collect(combo) {
    // Pitch climbs with the combo, so a streak sounds like a streak.
    const base = 520 + Math.min(combo, 8) * 45;
    tone(base, 0.12, 'sine', 0.16);
    tone(base * 1.5, 0.16, 'sine', 0.1);
  },
  sunpetal() {
    tone(660, 0.1, 'triangle', 0.18);
    setTimeout(() => tone(990, 0.18, 'triangle', 0.16), 70);
  },
  luna() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'sine', 0.15), i * 55));
  },
  dash() {
    tone(300, 0.18, 'sawtooth', 0.07, 900);
  },
  waspBurst() {
    tone(180, 0.2, 'square', 0.12, 60);
    tone(1200, 0.08, 'sine', 0.1, 300);
  },
  hurt() {
    tone(220, 0.3, 'sawtooth', 0.16, 70);
  },
  nearMiss() {
    tone(1400, 0.06, 'sine', 0.07);
  },
  wave() {
    [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.14), i * 80));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.14), i * 160));
  },
  start() {
    [262, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'sine', 0.13), i * 70));
  },
};
