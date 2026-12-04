// The expedition itself: fresh state, one fixed world step, warp-gate advances
// and upgrade choices. Owns no input and no pixels.
import { freshShip, predictPath, stepShip } from './physics.js';
import { createSeeded } from './rng.js';
import { buildSector } from './sector.js';
import { freshScan, stepScan } from './scanner.js';
import { freshFlare, stepFlare, stepRocks } from './hazards.js';
import { freshLog, stepLog } from './log.js';
import { SCREEN } from './renderer.js';
import { createAudio } from './audio.js';

export const SECTOR_COUNT = 4;
export const GATE_OPEN_SCANS = 3;
const THRUST_DRAIN = 2.5;
const BEST_KEY = 'helios-drift.best';

const audio = createAudio();

export function freshExpedition(seedValue, sectorIndex) {
  const rng = createSeeded(seedValue);
  const sectorRng = createSeeded(seedValue + sectorIndex * 7919 + 13);
  const state = {
    seed: seedValue,
    rng,
    sectorIndex,
    sector: buildSector(sectorRng, sectorIndex),
    ship: freshShip(),
    fuel: 100,
    fuelMax: 100,
    hull: 100,
    hullMax: 100,
    credits: 0,
    chain: 1,
    bestChain: 1,
    scanned: 0,
    sectorScanned: 0,
    scanSpeed: 1,
    scanBoost: 0,
    invulnerable: 0,
    time: 0,
    screen: SCREEN.TITLE,
    victory: false,
    best: 0,
    log: freshLog(),
    flare: freshFlare(rng),
    scan: freshScan(),
    prediction: [],
  };
  state.prediction = predictPath(state);
  return state;
}

export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch (err) {
    void err;
    return 0;
  }
}

export function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch (err) {
    void err;
  }
}

export function openGate(stateValue) {
  if (stateValue.sectorIndex >= SECTOR_COUNT - 1) {
    stateValue.victory = true;
    stateValue.screen = SCREEN.OVER;
    audio.warp();
    return;
  }
  stateValue.sectorIndex += 1;
  const sectorRng = createSeeded(stateValue.seed + stateValue.sectorIndex * 7919 + 13);
  stateValue.sector = buildSector(sectorRng, stateValue.sectorIndex);
  stateValue.ship = freshShip();
  stateValue.sectorScanned = 0;
  stateValue.scan = freshScan();
  stateValue.flare = freshFlare(stateValue.rng);
  stateValue.screen = SCREEN.WARP;
  audio.warp();
}

export function applyUpgrade(stateValue, choice) {
  if (choice === 1) {
    stateValue.fuelMax += 40;
    stateValue.fuel = Math.min(stateValue.fuelMax, stateValue.fuel + 40);
  }
  if (choice === 2) {
    stateValue.scanSpeed = 1.35;
  }
  if (choice === 3) {
    stateValue.hullMax += 30;
    stateValue.hull = Math.min(stateValue.hullMax, stateValue.hull + 30);
  }
  stateValue.screen = SCREEN.PLAY;
  audio.upgrade();
}

export function stepWorld(stateValue, tx, ty, scanHeld, dt) {
  stateValue.time += dt;
  const canThrust = stateValue.fuel > 0;
  const thrustMag = stepShip(stateValue, canThrust ? tx : 0, canThrust ? ty : 0, dt);
  if (thrustMag > 0.05) {
    stateValue.fuel = Math.max(0, stateValue.fuel - THRUST_DRAIN * dt * thrustMag);
  }
  const banked = stepScan(stateValue, scanHeld, dt);
  if (banked > 0) {
    audio.scanDone();
  }
  const flareNote = stepFlare(stateValue, stateValue.rng, dt);
  if (flareNote === 'warn') {
    audio.flareWarn();
  }
  if (flareNote === 'fire') {
    audio.flareFire();
  }
  const rockHit = stepRocks(stateValue, dt);
  if (rockHit) {
    audio.hit();
  }
  stepLog(stateValue, dt);
  stateValue.bestChain = Math.max(stateValue.bestChain, stateValue.chain);
  stateValue.prediction = predictPath(stateValue);
  const gate = stateValue.sector.gate;
  const gateDist = Math.hypot(gate.x - stateValue.ship.x, gate.y - stateValue.ship.y);
  if (gate.open && gateDist < gate.radius + 12 && stateValue.screen === SCREEN.PLAY) {
    openGate(stateValue);
  }
  if (stateValue.hull <= 0 && stateValue.screen === SCREEN.PLAY) {
    stateValue.screen = SCREEN.OVER;
    if (stateValue.credits > stateValue.best) {
      stateValue.best = stateValue.credits;
      saveBest(stateValue.best);
    }
  }
}

export function unlockAudio() {
  audio.unlock();
}
