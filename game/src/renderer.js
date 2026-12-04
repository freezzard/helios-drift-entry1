// Painting only: the expedition state in, pixels out. The playfield is a fixed
// 1280x480 frame scaled to the window. Rich corona gradient, never a black sky.
import { FIELD } from './physics.js';
import { FLARE_ARC, FLARE_REACH } from './hazards.js';
import { drawHud, drawOver, drawOverlay, drawPanel, drawWarp } from './hud.js';

export const SCREEN = { TITLE: 'title', PLAY: 'play', WARP: 'warp', PAUSED: 'paused', OVER: 'over' };
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const INK = '#10222e';
const PAPER = '#fdf6e3';

function label(ctx, text, x, y, size, color, align, weight) {
  ctx.font = `${weight || 400} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#c08a2e');
  grad.addColorStop(0.45, '#a87a28');
  grad.addColorStop(0.75, '#4f8ba3');
  grad.addColorStop(1, '#35778f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const blobs = [
    [240, 120, 150, 'rgba(255,220,140,0.30)'],
    [640, 80, 120, 'rgba(150,220,235,0.26)'],
    [820, 380, 130, 'rgba(255,170,100,0.24)'],
    [140, 400, 110, 'rgba(120,200,220,0.26)'],
  ];
  for (let i = 0; i < blobs.length; i += 1) {
    disc(ctx, blobs[i][0], blobs[i][1], blobs[i][2], blobs[i][3]);
  }
  for (let i = 0; i < 90; i += 1) {
    const sx = ((i * 137) % 860) + 4;
    const sy = 44 + ((i * 89) % 420);
    disc(ctx, sx, sy, (i % 3) * 0.6 + 0.7, 'rgba(255,255,255,0.85)');
  }
  const star = state.sector.star;
  disc(ctx, star.x, star.y, star.radius + 16, 'rgba(255,214,120,0.55)');
  disc(ctx, star.x, star.y, star.radius, '#ffdf8a');
  disc(ctx, star.x, star.y, star.radius - 9, '#fff3c4');
  if (star.twin) {
    disc(ctx, star.x + 44, star.y - 18, 13, '#ffe9a8');
  }
}

function drawFlare(ctx, state) {
  const flare = state.flare;
  if (flare.phase === 'idle') {
    return;
  }
  const star = state.sector.star;
  ctx.fillStyle = flare.phase === 'warn' ? 'rgba(232,84,40,0.30)' : 'rgba(232,60,20,0.55)';
  ctx.beginPath();
  ctx.moveTo(star.x, star.y);
  ctx.arc(star.x, star.y, FLARE_REACH, flare.angle - FLARE_ARC, flare.angle + FLARE_ARC);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ff5a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(star.x, star.y, FLARE_REACH, flare.angle - FLARE_ARC, flare.angle + FLARE_ARC);
  ctx.stroke();
  if (flare.phase === 'warn') {
    label(ctx, `FLARE IN ${flare.timer.toFixed(1)}s`, star.x + 150, star.y + 8, 17, '#ffd9c4', 'left', 700);
  }
}

function drawPlanets(ctx, state) {
  const planets = state.sector.planets;
  for (let i = 0; i < planets.length; i += 1) {
    const p = planets[i];
    disc(ctx, p.x, p.y, p.radius + 7, p.halo);
    const grad = ctx.createRadialGradient(p.x - p.radius * 0.3, p.y - p.radius * 0.35, p.radius * 0.15, p.x, p.y, p.radius);
    grad.addColorStop(0, p.body);
    grad.addColorStop(1, p.deep);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    if (p.kind === 'ringed') {
      ctx.strokeStyle = p.ring;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.55, p.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSites(ctx, state) {
  const sites = state.sector.sites;
  for (let i = 0; i < sites.length; i += 1) {
    const site = sites[i];
    if (site.scanned === false) {
      const pulse = 5 + Math.sin(state.time * 3 + i) * 2;
      ctx.strokeStyle = site.tint;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(site.x, site.y, 12 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = site.tint;
      ctx.beginPath();
      ctx.moveTo(site.x, site.y - 9);
      ctx.lineTo(site.x + 8, site.y);
      ctx.lineTo(site.x, site.y + 9);
      ctx.lineTo(site.x - 8, site.y);
      ctx.closePath();
      ctx.fill();
      label(ctx, site.name, site.x, site.y - 22, 11, PAPER, 'center', 700);
    }
  }
}

function drawGate(ctx, state) {
  const gate = state.sector.gate;
  ctx.strokeStyle = gate.open ? '#ffe066' : 'rgba(255,255,255,0.55)';
  ctx.lineWidth = gate.open ? 5 : 3;
  ctx.setLineDash(gate.open ? [] : [8, 7]);
  ctx.beginPath();
  ctx.arc(gate.x, gate.y, gate.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  disc(ctx, gate.x, gate.y, gate.open ? 16 : 9, gate.open ? '#fff3b0' : 'rgba(255,255,255,0.7)');
  label(ctx, gate.open ? 'WARP GATE OPEN' : 'SCAN 3 SITES', gate.x, gate.y - gate.radius - 10, 12, PAPER, 'center', 700);
}

function drawShip(ctx, state) {
  const ship = state.ship;
  const path = state.prediction || [];
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  for (let i = 0; i < path.length; i += 1) {
    if (i === 0) {
      ctx.moveTo(path[i].x, path[i].y);
    }
    ctx.lineTo(path[i].x, path[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const scan = state.scan;
  if (scan.target !== null) {
    const grad = ctx.createLinearGradient(ship.x, ship.y, scan.target.x, scan.target.y);
    grad.addColorStop(0, '#37e0d4');
    grad.addColorStop(1, '#f2c94c');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(scan.target.x, scan.target.y);
    ctx.stroke();
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(scan.target.x, scan.target.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
    ctx.stroke();
    ctx.strokeStyle = '#f2c94c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(scan.target.x, scan.target.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
    ctx.stroke();
    label(ctx, `${Math.round(scan.progress * 100)}%`, scan.target.x, scan.target.y + 42, 14, PAPER, 'center', 700);
  }
  if (state.invulnerable <= 0 || Math.floor(state.time * 10) % 2 === 0) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    ctx.scale(1.3, 1.3);
    if (ship.thrusting) {
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(-24 - Math.sin(state.time * 30) * 3, 0);
      ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f6ff';
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-11, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    disc(ctx, 4, 0, 3.5, '#37e0d4');
    ctx.restore();
  }
  const popups = state.log.popups;
  for (let i = 0; i < popups.length; i += 1) {
    const pop = popups[i];
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = '#a12708';
    ctx.fillText(pop.text, pop.x, pop.y);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }
  function draw(state) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#35778f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(ctx, state);
    drawFlare(ctx, state);
    drawPlanets(ctx, state);
    drawSites(ctx, state);
    drawGate(ctx, state);
    const rocks = state.sector.rocks;
    for (let i = 0; i < rocks.length; i += 1) {
      const rock = rocks[i];
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.angle);
      ctx.fillStyle = '#5a6672';
      ctx.fillRect(-rock.radius, -rock.radius * 0.7, rock.radius * 2, rock.radius * 1.4);
      ctx.fillStyle = '#7c8894';
      ctx.fillRect(-rock.radius * 0.5, -rock.radius * 0.4, rock.radius, rock.radius * 0.8);
      ctx.restore();
    }
    drawShip(ctx, state);
    drawHud(ctx, state);
    drawPanel(ctx, state);
    if (state.screen === SCREEN.TITLE) {
      drawOverlay(ctx, 'HELIOS DRIFT', ['Survey four sectors. Scan the glowing sites.', 'Ride the flare arc to refuel. Reach the warp gate.', 'Arrows / WASD to fly · SPACE or CLICK to scan'], 'Press SPACE or CLICK to launch');
    }
    if (state.screen === SCREEN.WARP) {
      drawWarp(ctx);
    }
    if (state.screen === SCREEN.PAUSED) {
      drawOverlay(ctx, 'PAUSED', ['The drift waits for you.'], 'Press P to resume');
    }
    if (state.screen === SCREEN.OVER) {
      drawOver(ctx, state);
    }
  }
  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
