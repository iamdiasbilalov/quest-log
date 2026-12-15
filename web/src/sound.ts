/** Звуки синтезируются на лету через Web Audio — без файлов. */
const KEY = 'questlog.sound';
let ctx: AudioContext | null = null;

export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const setSound = (on: boolean) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ } };

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.18) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = ctx.currentTime + start;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const SOUNDS = {
  complete: () => { tone(660, 0, 0.12); tone(990, 0.08, 0.18); },
  coin: () => { tone(1320, 0, 0.08, 'square', 0.08); tone(1760, 0.06, 0.14, 'square', 0.08); },
  undo: () => { tone(440, 0, 0.1); tone(330, 0.07, 0.14); },
  chest: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.16)); },
  level: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.1, i === 5 ? 0.5 : 0.14, 'square', 0.12)); },
  hit: () => { tone(160, 0, 0.18, 'sawtooth', 0.12); },
  grow: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.12, 0.6, 'sine', 0.12)); },
  crack: () => { tone(220, 0, 0.25, 'sawtooth', 0.1); tone(147, 0.15, 0.4, 'sawtooth', 0.08); },
};

/** Звук + лёгкая вибрация (вибрация работает на Android; iPhone её из браузера не поддерживает). */
export function play(name: keyof typeof SOUNDS) {
  try { navigator.vibrate?.(name === 'level' ? [30, 40, 60] : 15); } catch { /* ignore */ }
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    SOUNDS[name]();
  } catch { /* звук недоступен */ }
}
