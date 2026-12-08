// Sunset Strikers — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// The game moves between title, countdown, play, goal, paused and full-time screens.
//
// ?seed=N fixes the random pattern. ?shot=start|play|goal|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FULLTIME, EVENT_GOAL, EVENT_KICK, EVENT_WHISTLE, PHASE_FULLTIME, PHASE_PLAY, PHASE_TITLE, startMatch, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') || 7;

const world = createWorld(seed);
try {
  const saved = localStorage.getItem(BEST_KEY);
  if (saved) world.best = saved;
} catch { /* private mode: no best score kept */ }

const renderer = createRenderer(canvas);
const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
const sound = createSound();

let screen = SCREEN_TITLE;
let paused = false;
let last = performance.now();
let accumulator = 0;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function bestLabel() {
  if (world.score[0] > world.score[1]) return `${world.score[0]}–${world.score[1]} win`;
  return 0;
}

function saveBest() {
  const label = bestLabel();
  if (!label) return;
  try { localStorage.setItem(BEST_KEY, label); world.best = label; } catch { /* ignore */ }
}

function handleEvents(events) {
  if (events & EVENT_KICK) sound.kick();
  if (events & EVENT_GOAL) { sound.goal(); setStatus(`Goal! ${world.score[0]} – ${world.score[1]}`); }
  if (events & EVENT_WHISTLE) sound.whistle(world.phase === PHASE_FULLTIME ? 3 : 1);
  if (events & EVENT_FULLTIME) {
    screen = SCREEN_FULLTIME;
    saveBest();
    setStatus(`Full time: Sunset Strikers ${world.score[0]}, Azure Waves ${world.score[1]}`);
  }
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    const muted = sound.toggleMute();
    setStatus(muted ? 'Sound off' : 'Sound on');
  }
  if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
    paused = !paused;
    setStatus(paused ? 'Paused' : 'Playing');
  }
  if (actions & ACTION_RESTART && (screen === SCREEN_FULLTIME || screen === SCREEN_PLAY)) {
    paused = false;
    startMatch(world);
    screen = SCREEN_PLAY;
    setStatus('Rematch — kick-off');
  }
  if (screen === SCREEN_TITLE && (actions & ACTION_CONFIRM)) {
    sound.unlock();
    sound.click();
    startMatch(world);
    screen = SCREEN_PLAY;
    setStatus('Kick-off! You are the orange team.');
  } else if (screen === SCREEN_FULLTIME && (actions & ACTION_CONFIRM)) {
    startMatch(world);
    screen = SCREEN_PLAY;
    setStatus('Rematch — kick-off');
  }

  if (!paused && screen === SCREEN_PLAY) {
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 8) {
      const events = stepWorld(world, STEP, input);
      handleEvents(events);
      accumulator -= STEP;
      guard += 1;
    }
    if (guard === 8) accumulator = 0;
  } else if (screen === SCREEN_TITLE) {
    stepWorld(world, dt, null);
  }

  renderer.draw(world, screen, now / 1000, paused);
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
window.__world = world;
window.__screen = () => screen;
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  world.best = staged.best || world.best;
  renderer.draw(world, screen, 1.2, false);
  renderer.draw(world, screen, 1.2, false);
  window.__shotReady = true;
  setStatus(`Screenshot scene: ${shot}`);
} else {
  setStatus('Sunset Strikers — press Space or click to kick off.');
  requestAnimationFrame(frame);
}

void createRandom;
void PHASE_TITLE;
void PHASE_FULLTIME;
void PHASE_PLAY;
