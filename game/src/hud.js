// Interface panels: the thin HUD strip, the right-hand column with the mini
// star-map and the discovery log, and the full overlays for warp choice, pause,
// title and expedition summary.
import { FIELD } from './physics.js';
import { formatGain, summaryLines } from './log.js';

const PANEL_X = 876;
const PANEL_W = 396;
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

export function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(16,34,46,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 36);
  const fuel = Math.round((state.fuel / state.fuelMax) * 100);
  const hull = Math.round((state.hull / state.hullMax) * 100);
  const credits = state.credits.toLocaleString('en-US');
  label(ctx, `FUEL ${fuel}%  |  HULL ${hull}%  |  CREDITS ${credits}  |  SECTOR ${state.sectorIndex + 1}/4  |  CHAIN x${state.chain}`, 16, 24, 16, PAPER, 'left', 600);
  label(ctx, state.sector.name, FIELD.width - 16, 24, 15, '#ffe9a8', 'right', 700);
}

export function drawPanel(ctx, state) {
  ctx.fillStyle = 'rgba(253,246,227,0.92)';
  ctx.fillRect(PANEL_X, 44, PANEL_W, 428);
  ctx.strokeStyle = '#10222e';
  ctx.lineWidth = 2;
  ctx.strokeRect(PANEL_X, 44, PANEL_W, 428);
  label(ctx, 'MINI STAR-MAP', PANEL_X + 16, 74, 14, INK, 'left', 700);
  const nodes = [
    [PANEL_X + 40, 130],
    [PANEL_X + 150, 105],
    [PANEL_X + 260, 135],
    [PANEL_X + 350, 105],
  ];
  ctx.strokeStyle = '#3f8fb5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i += 1) {
    if (i === 0) {
      ctx.moveTo(nodes[i][0], nodes[i][1]);
    }
    ctx.lineTo(nodes[i][0], nodes[i][1]);
  }
  ctx.stroke();
  for (let i = 0; i < nodes.length; i += 1) {
    const done = i < state.sectorIndex;
    const here = i === state.sectorIndex;
    ctx.fillStyle = done ? '#69b455' : here ? '#e8a33d' : '#8b93a3';
    ctx.beginPath();
    ctx.arc(nodes[i][0], nodes[i][1], here ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nodes[i][0], nodes[i][1], here ? 13 : 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  label(ctx, `${state.sectorScanned} / ${state.sector.sites.length} ARTIFACTS`, PANEL_X + PANEL_W - 16, 74, 13, '#a12708', 'right', 700);
  label(ctx, 'FIELD DISCOVERY LOG', PANEL_X + 16, 200, 14, INK, 'left', 700);
  ctx.strokeStyle = 'rgba(16,34,46,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PANEL_X + 16, 212);
  ctx.lineTo(PANEL_X + PANEL_W - 16, 212);
  ctx.stroke();
  const entries = state.log.entries;
  if (entries.length === 0) {
    label(ctx, 'No discoveries yet. Fly to a', PANEL_X + 16, 244, 13, '#44566b', 'left', 400);
    label(ctx, 'glowing site and hold SPACE', PANEL_X + 16, 264, 13, '#44566b', 'left', 400);
    label(ctx, 'or CLICK it to scan.', PANEL_X + 16, 284, 13, '#44566b', 'left', 400);
  }
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const y = 244 + i * 52;
    label(ctx, formatGain(entry), PANEL_X + 16, y, 15, '#a12708', 'left', 700);
    label(ctx, entry.name, PANEL_X + 110, y, 14, INK, 'left', 700);
    label(ctx, entry.region, PANEL_X + 16, y + 20, 12, '#44566b', 'left', 400);
  }
  label(ctx, 'Arrows / WASD thrust · SPACE scan · P pause · R restart', PANEL_X + 16, 452, 12, '#44566b', 'left', 400);
}

export function drawOverlay(ctx, title, lines, prompt) {
  ctx.fillStyle = 'rgba(16,34,46,0.45)';
  ctx.fillRect(0, 36, 868, 444);
  ctx.fillStyle = 'rgba(253,246,227,0.96)';
  ctx.fillRect(134, 110, 600, 260);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(134, 110, 600, 260);
  label(ctx, title, 434, 172, 40, INK, 'center', 800);
  for (let i = 0; i < lines.length; i += 1) {
    label(ctx, lines[i], 434, 216 + i * 30, 17, '#33465a', 'center', 400);
  }
  label(ctx, prompt, 434, 336, 17, '#a12708', 'center', 700);
}

export function drawWarp(ctx) {
  ctx.fillStyle = 'rgba(16,34,46,0.45)';
  ctx.fillRect(0, 36, 868, 444);
  label(ctx, 'WARP GATE OPEN', 434, 110, 34, PAPER, 'center', 800);
  label(ctx, 'Choose one upgrade to carry into the next sector', 434, 142, 16, PAPER, 'center', 400);
  const cards = [
    { key: '1', name: 'FUEL TANKS', text: '+40 max fuel, refill 40%' },
    { key: '2', name: 'SCAN ARRAY', text: 'Scan 35% faster' },
    { key: '3', name: 'HULL PLATING', text: '+30 max hull, repair 30' },
  ];
  for (let i = 0; i < cards.length; i += 1) {
    const x = 84 + i * 240;
    ctx.fillStyle = 'rgba(253,246,227,0.96)';
    ctx.fillRect(x, 170, 220, 150);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 170, 220, 150);
    label(ctx, `[ ${cards[i].key} ]`, x + 110, 212, 15, '#a12708', 'center', 700);
    label(ctx, cards[i].name, x + 110, 248, 19, INK, 'center', 700);
    label(ctx, cards[i].text, x + 110, 282, 13, '#33465a', 'center', 400);
  }
  label(ctx, 'Press 1, 2 or 3 — or click a card', 434, 360, 16, PAPER, 'center', 700);
}

export function drawOver(ctx, state) {
  drawOverlay(ctx, state.victory ? 'EXPEDITION COMPLETE' : 'EXPEDITION ENDED', summaryLines(state), 'Press R to fly again');
}
