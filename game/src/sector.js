// Sector building: one deterministic star system per sector index, drawn from the
// expedition seed. Planets, anomaly sites, the warp gate and the asteroid belt all
// come from the seeded stream, so a sector is identical on every run.
import { ARENA } from './physics.js';

export const SECTOR_NAMES = ['HELIOS REACH', 'TWIN EMBER', 'PALE BELT', 'QUIET THRONE'];

const PLANET_KINDS = [
  { kind: 'ringed', body: '#e8a33d', deep: '#b97a1e', ring: '#f7d774', halo: '#f2c14e' },
  { kind: 'ocean', body: '#3fb7c9', deep: '#1e7d94', ring: '#8fe3ee', halo: '#5cc8d8' },
  { kind: 'ember', body: '#e2603a', deep: '#9c3416', ring: '#f7a05a', halo: '#e8784a' },
  { kind: 'frost', body: '#bcd9ea', deep: '#6d9db8', ring: '#e8f4fa', halo: '#cfe6f2' },
  { kind: 'verdant', body: '#69b455', deep: '#357a2c', ring: '#a5dd8f', halo: '#7cc46a' },
];

export const SITE_KINDS = [
  { name: 'BIOLUME REEF', value: 340, tint: '#4de3b8' },
  { name: 'DYSON WRECK', value: 500, tint: '#f2c94c' },
  { name: 'ANCIENT CORE', value: 420, tint: '#ff9d5c' },
  { name: 'FUEL CACHE', value: 0, tint: '#7dd7f0', fuel: 40 },
  { name: 'STAR CHART', value: 250, tint: '#c9a7f5' },
  { name: 'VOID BLOOM', value: 380, tint: '#f07fb0' },
  { name: 'ECHO MONOLITH', value: 460, tint: '#e8e4d8' },
];

function siteNear(rng, planet, index, kind) {
  const angle = index * 2.4 + rng.range(-0.4, 0.4);
  const gap = planet.radius + rng.range(52, 96);
  const x = Math.max(ARENA.left + 40, Math.min(ARENA.right - 40, planet.x + Math.cos(angle) * gap));
  const y = Math.max(ARENA.top + 44, Math.min(ARENA.bottom - 40, planet.y + Math.sin(angle) * gap));
  return { x, y, name: kind.name, value: kind.value, tint: kind.tint, fuel: kind.fuel || 0, scanned: false, progress: 0 };
}

export function buildSector(rng, index) {
  const planetCount = 3 + (index % 3);
  const planets = [];
  for (let p = 0; p < planetCount; p += 1) {
    const look = PLANET_KINDS[(index + p * 2) % PLANET_KINDS.length];
    const slot = (ARENA.right - ARENA.left - 160) / planetCount;
    planets.push({
      x: ARENA.left + 90 + slot * p + rng.range(0, slot * 0.5),
      y: ARENA.top + 90 + rng.range(0, ARENA.bottom - ARENA.top - 190),
      radius: Math.max(30, Math.min(64, Math.round(48 + rng.gauss() * 9))),
      kind: look.kind,
      body: look.body,
      deep: look.deep,
      ring: look.ring,
      halo: look.halo,
    });
  }
  const kinds = rng.shuffle(SITE_KINDS);
  const sites = [];
  for (let s = 0; s < planets.length + 2; s += 1) {
    sites.push(siteNear(rng, planets[s % planets.length], s, kinds[s % kinds.length]));
  }
  const rocks = [];
  const rockCount = index === 2 ? 12 : 4;
  for (let r = 0; r < rockCount; r += 1) {
    rocks.push({
      x: rng.range(ARENA.left + 30, ARENA.right - 30),
      y: rng.range(ARENA.top + 50, ARENA.bottom - 30),
      radius: rng.range(7, 15),
      vx: rng.range(-14, 14),
      vy: rng.range(-10, 10),
      spin: rng.range(-1.2, 1.2),
      angle: rng.range(0, Math.PI * 2),
    });
  }
  const star = {
    x: ARENA.left + rng.range(40, 150),
    y: ARENA.top + rng.range(30, 80),
    radius: 26,
    twin: index === 1,
  };
  return {
    index,
    name: SECTOR_NAMES[index % SECTOR_NAMES.length],
    planets,
    sites,
    rocks,
    star,
    gate: { x: ARENA.right - 52, y: (ARENA.top + ARENA.bottom) / 2, open: false, radius: 34 },
  };
}
