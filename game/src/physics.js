// Flight: thrust, drag, gravity wells around planets, arena bounds and the dashed
// prediction line. All motion runs in fixed 1/60 s steps.
export const FIELD = { width: 1280, height: 480 };
export const ARENA = { left: 0, right: 868, top: 40, bottom: 480 };
export const STEP = 1 / 60;

const THRUST = 300;
const DRAG = 0.12;
const GRAVITY_PULL = 26000;
const GRAVITY_CAP = 170;
const GRAVITY_RANGE = 430;

export function freshShip() {
  return { x: 120, y: 300, vx: 0, vy: 0, angle: 0, thrusting: false };
}

function gravityAt(state, x, y) {
  let ax = 0;
  let ay = 0;
  const planets = state.sector.planets;
  for (let i = 0; i < planets.length; i += 1) {
    const planet = planets[i];
    const dx = planet.x - x;
    const dy = planet.y - y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq);
    if (dist <= GRAVITY_RANGE && dist >= planet.radius + 4) {
      const pull = Math.min(GRAVITY_PULL / distSq, GRAVITY_CAP);
      ax += (dx / dist) * pull;
      ay += (dy / dist) * pull;
    }
  }
  return { ax, ay };
}

export function stepShip(state, tx, ty, dt) {
  const ship = state.ship;
  const push = gravityAt(state, ship.x, ship.y);
  const mag = Math.hypot(tx, ty);
  const norm = mag > 1 ? 1 / mag : 1;
  ship.vx += (tx * norm * THRUST + push.ax) * dt;
  ship.vy += (ty * norm * THRUST + push.ay) * dt;
  const damp = 1 - DRAG * dt;
  ship.vx *= damp;
  ship.vy *= damp;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.thrusting = mag > 0.05;
  if (ship.vx * ship.vx + ship.vy * ship.vy > 4) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  if (ship.x < ARENA.left + 12) {
    ship.x = ARENA.left + 12;
    ship.vx = Math.abs(ship.vx) * 0.5;
  }
  if (ship.x > ARENA.right - 12) {
    ship.x = ARENA.right - 12;
    ship.vx = -Math.abs(ship.vx) * 0.5;
  }
  if (ship.y < ARENA.top + 12) {
    ship.y = ARENA.top + 12;
    ship.vy = Math.abs(ship.vy) * 0.5;
  }
  if (ship.y > ARENA.bottom - 12) {
    ship.y = ARENA.bottom - 12;
    ship.vy = -Math.abs(ship.vy) * 0.5;
  }
  return mag;
}

// Dashed slingshot forecast: where the ship drifts under gravity alone, no thrust.
export function predictPath(state) {
  const points = [];
  let x = state.ship.x;
  let y = state.ship.y;
  let vx = state.ship.vx;
  let vy = state.ship.vy;
  const hop = 1 / 30;
  for (let i = 0; i < 40; i += 1) {
    const push = gravityAt(state, x, y);
    vx += push.ax * hop;
    vy += push.ay * hop;
    x += vx * hop;
    y += vy * hop;
    if (i % 2 === 0) {
      points.push({ x, y });
    }
  }
  return points;
}
