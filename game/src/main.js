// Boot and wiring for Sunpatch Garden: canvas scaling, the animation loop,
// the ?shot= / ?seed= hooks for screenshots and replays, and a few tiny
// WebAudio blips so planting, watering and harvesting answer at once.
import { newGarden } from './garden.js';
import { drawGame, VIEW_H, VIEW_W } from './draw.js';
import { makeInput } from './input.js';
import { stageShot } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const shot = params.get('shot');

let garden = newGarden(seed);
let audio = null;

function blip(kind) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    const notes = { use: 520, tool: 340, seed: 440, sell: 660, endday: 240 };
    osc.frequency.value = notes[kind] ?? 440;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Sound is garnish: a browser without audio still plays.
  }
}

const input = makeInput(garden, {
  onAction(kind) {
    blip(kind);
    announce();
  },
  onRestart(next) {
    garden = next;
    input.setGarden(next);
    announce();
  },
});

if (shot) {
  const hover = stageShot(shot, garden);
  input.setGarden(garden);
  if (hover) input.ui.hover = hover;
  document.title = `Sunpatch Garden — ${shot}`;
}

function announce() {
  statusEl.textContent = garden.message;
}

/** Fit the 1280x720 view into the window, letterboxed. */
function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale);
  canvas.height = Math.round(VIEW_H * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

function toView(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toView(event.clientX, event.clientY);
  input.ui.mouse = p;
  input.refreshHover(p.x, p.y);
});
canvas.addEventListener('pointerleave', () => {
  input.ui.mouse = null;
  input.ui.hover = null;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toView(event.clientX, event.clientY);
  input.click(p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  input.key(event.key);
});
window.addEventListener('resize', resize);

resize();
announce();

let lastMessage = '';
function frame(t) {
  const g = input.garden;
  garden = g;
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  drawGame(ctx, g, input.ui, t);
  if (g.message !== lastMessage) {
    lastMessage = g.message;
    announce();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: the play-test drives and inspects the live garden through this.
window.__sunpatch = {
  get garden() {
    return input.garden;
  },
  input,
};
