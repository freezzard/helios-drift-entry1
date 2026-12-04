// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play, warp
// choice, paused and game over.
//
// ?seed=N fixes the sector layout. ?shot=cover|warp|belt|summary (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { FIELD, STEP } from './physics.js';
import { SCREEN, createRenderer } from './renderer.js';
import { applyUpgrade, freshExpedition, readBest, stepWorld, unlockAudio } from './world.js';
import { runShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261204;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
let state = freshExpedition(seed, 0);

function runGame() {
  const keys = new Set();
  const pointer = { held: false, x: 0, y: 0 };
  let best = readBest();
  state.best = best;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    state = freshExpedition(seed, 0);
    state.best = best;
    state.screen = SCREEN.PLAY;
    accumulator = 0;
    announce('Playing. Scan three sites to open the warp gate.');
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      return;
    }
    keys.add(event.code);
    unlockAudio();
    if (event.code === 'Space' || event.code === 'Enter') {
      if (state.screen === SCREEN.TITLE || state.screen === SCREEN.OVER) {
        startGame();
      }
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (state.screen === SCREEN.PLAY) {
        state.screen = SCREEN.PAUSED;
        announce('Paused.');
      }
      if (state.screen === SCREEN.PAUSED) {
        state.screen = SCREEN.PLAY;
        announce('Playing.');
      }
    }
    if (event.code === 'KeyR') {
      startGame();
    }
    if (state.screen === SCREEN.WARP) {
      if (event.code === 'Digit1') {
        applyUpgrade(state, 1);
      }
      if (event.code === 'Digit2') {
        applyUpgrade(state, 2);
      }
      if (event.code === 'Digit3') {
        applyUpgrade(state, 3);
      }
    }
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown' || event.code === 'ArrowLeft' || event.code === 'ArrowRight' || event.code === 'Space') {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pointer.held = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const rect = canvas.getBoundingClientRect();
    const scale = FIELD.width / rect.width;
    const x = (event.clientX - rect.left) * scale;
    const y = (event.clientY - rect.top) * scale;
    if (state.screen === SCREEN.TITLE || state.screen === SCREEN.OVER) {
      startGame();
      return;
    }
    if (state.screen === SCREEN.WARP) {
      for (let i = 0; i < 3; i += 1) {
        if (x >= 84 + i * 240 && x <= 304 + i * 240 && y >= 170 && y <= 320) {
          applyUpgrade(state, i + 1);
        }
      }
      return;
    }
    pointer.held = true;
    pointer.x = x;
    pointer.y = y;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = FIELD.width / rect.width;
    pointer.x = (event.clientX - rect.left) * scale;
    pointer.y = (event.clientY - rect.top) * scale;
  });
  window.addEventListener('pointerup', () => {
    pointer.held = false;
  });

  function readThrust() {
    let tx = 0;
    let ty = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) {
      tx -= 1;
    }
    if (keys.has('ArrowRight') || keys.has('KeyD')) {
      tx += 1;
    }
    if (keys.has('ArrowUp') || keys.has('KeyW')) {
      ty -= 1;
    }
    if (keys.has('ArrowDown') || keys.has('KeyS')) {
      ty += 1;
    }
    if (pointer.held) {
      const dx = pointer.x - state.ship.x;
      const dy = pointer.y - state.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        tx = dx / dist;
        ty = dy / dist;
      }
    }
    return { tx, ty };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (state.screen === SCREEN.TITLE) {
      while (accumulator >= STEP) {
        stepWorld(state, 0, 0, false, STEP);
        accumulator -= STEP;
      }
      renderer.draw(state);
      return;
    }
    if (state.screen === SCREEN.PLAY) {
      const thrust = readThrust();
      const scanHeld = keys.has('Space') || pointer.held;
      while (accumulator >= STEP && state.screen === SCREEN.PLAY) {
        stepWorld(state, thrust.tx, thrust.ty, scanHeld, STEP);
        accumulator -= STEP;
      }
      if (state.screen === SCREEN.OVER && state.credits > best) {
        best = state.credits;
      }
      renderer.draw(state);
      return;
    }
    renderer.draw(state);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.screen === SCREEN.PLAY) {
      state.screen = SCREEN.PAUSED;
      announce('Paused.');
    }
  });

  announce('Helios Drift. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

window.__helios = { get state() { return state; } };

if (shot) {
  runShot(shot, seed, renderer);
}
if (shot === null) {
  runGame();
}
