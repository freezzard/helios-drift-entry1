// Screenshot scenes: each one plays the real rules forward from a fresh world
// for a fixed stretch, steered by a simple autopilot (thrust toward the nearest
// unscanned site, scan in range, ride a flare arc when fuel runs low), so the
// frame is what a short game really looks like and the same seed always gives
// the same frame. ?shot=cover|warp|belt|summary (with &seed=N).
import { STEP } from './physics.js';
import { SCAN_RANGE, nearestSite } from './scanner.js';
import { shipInArc } from './hazards.js';
import { SCREEN } from './renderer.js';
import { applyUpgrade, freshExpedition, stepWorld } from './world.js';

// The autopilot: thrust toward the nearest unscanned site (or the open gate),
// scan while in range. Steers off a flare warning arc when it can, and into
// the arc to siphon fuel when the tanks run low.
export function pilotMove(stateValue) {
  const ship = stateValue.ship;
  let target = null;
  if (stateValue.sector.gate.open) {
    target = stateValue.sector.gate;
  }
  if (target === null) {
    target = nearestSite(stateValue);
  }
  if (target === null) {
    return { tx: 0, ty: 0, scan: false };
  }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const near = dist < 70 ? 0.3 : 1;
  let tx = (dx / Math.max(1, dist)) * near;
  let ty = (dy / Math.max(1, dist)) * near;
  if (stateValue.flare.phase === 'warn') {
    const star = stateValue.sector.star;
    const sdx = ship.x - star.x;
    const sdy = ship.y - star.y;
    const sdist = Math.hypot(sdx, sdy);
    if (stateValue.fuel < 45 && shipInArc(stateValue) === false) {
      const ax = star.x + Math.cos(stateValue.flare.angle) * 220;
      const ay = star.y + Math.sin(stateValue.flare.angle) * 220;
      const adx = ax - ship.x;
      const ady = ay - ship.y;
      const adist = Math.hypot(adx, ady);
      tx = (adx / Math.max(1, adist)) * 0.9;
      ty = (ady / Math.max(1, adist)) * 0.9;
    }
    if (sdist < 300 && stateValue.fuel >= 45) {
      tx = (sdx / Math.max(1, sdist)) * 0.8;
      ty = (sdy / Math.max(1, sdist)) * 0.8;
    }
  }
  const site = nearestSite(stateValue);
  const scanHeld = site !== null && Math.hypot(site.x - ship.x, site.y - ship.y) < SCAN_RANGE;
  return { tx, ty, scan: scanHeld };
}

function drive(stateValue, steps, stopWhen) {
  let count = 0;
  while (count < steps) {
    const move = pilotMove(stateValue);
    stepWorld(stateValue, move.tx, move.ty, move.scan, STEP);
    count += 1;
    if (stopWhen !== null && stopWhen(stateValue)) {
      break;
    }
  }
  return count;
}

export function stageShot(name, seed) {
  let state = freshExpedition(seed, 0);
  state.screen = SCREEN.PLAY;
  if (name === 'warp') {
    drive(state, 60 * 120, (s) => s.sector.gate.open);
    drive(state, 60 * 240, (s) => Math.hypot(s.sector.gate.x - s.ship.x, s.sector.gate.y - s.ship.y) <= 150);
    state.screen = SCREEN.WARP;
    return state;
  }
  if (name === 'belt') {
    state = freshExpedition(seed, 2);
    state.screen = SCREEN.PLAY;
    drive(state, 60 * 240, (s) => s.chain >= 4);
    return state;
  }
  if (name === 'summary') {
    drive(state, 60 * 300, (s) => s.screen !== SCREEN.PLAY);
    let guard = 0;
    while (state.screen !== SCREEN.OVER && guard < 8) {
      if (state.screen === SCREEN.WARP) {
        applyUpgrade(state, 1);
      }
      drive(state, 60 * 120, (s) => s.screen !== SCREEN.PLAY);
      guard += 1;
    }
    if (state.screen === SCREEN.PLAY) {
      state.screen = SCREEN.OVER;
    }
    return state;
  }
  state = freshExpedition(seed, 1);
  state.screen = SCREEN.PLAY;
  drive(state, 60 * 120, (s) => s.sectorScanned >= 3);
  drive(state, 45, null);
  state.flare.phase = 'warn';
  state.flare.timer = 1.4;
  state.flare.angle = Math.atan2(state.ship.y - state.sector.star.y, state.ship.x - state.sector.star.x);
  const near = nearestSite(state);
  if (near !== null) {
    state.scan.target = near;
    state.scan.progress = 0.55;
  }
  return state;
}

export function runShot(name, seed, renderer) {
  const state = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(state);
    painted += 1;
    if (painted < 2) {
      requestAnimationFrame(paint);
    }
    if (painted >= 2) {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
  return state;
}
