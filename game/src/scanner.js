// Active scan: the beam locks the nearest unscanned site in range, fills its ring,
// and on completion banks the discovery, grows the chain and writes the log.
import { addDiscovery, addPopup } from './log.js';

export const SCAN_RANGE = 280;
export const SCAN_SECONDS = 2.2;

export function freshScan() {
  return { target: null, progress: 0 };
}

export function nearestSite(state) {
  let found = null;
  let best = SCAN_RANGE;
  const sites = state.sector.sites;
  for (let i = 0; i < sites.length; i += 1) {
    const site = sites[i];
    if (site.scanned === false) {
      const dist = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
      if (dist < best) {
        best = dist;
        found = site;
      }
    }
  }
  return found;
}

function completeScan(state, site) {
  site.scanned = true;
  site.progress = 1;
  state.scanned += 1;
  state.sectorScanned += 1;
  const boost = state.scanBoost > 0 ? 2 : 1;
  state.scanBoost = 0;
  const gained = site.value * boost * state.chain;
  if (site.fuel > 0) {
    state.fuel = Math.min(state.fuelMax, state.fuel + (state.fuelMax * site.fuel) / 100);
  }
  if (gained > 0) {
    state.credits += gained;
    state.chain = Math.min(9, state.chain + 1);
  }
  addDiscovery(state, site, gained);
  const popupText = site.fuel > 0 ? `+${site.fuel}% FUEL ${site.name}` : `+${gained} ${site.name}`;
  addPopup(state, popupText, site.x, site.y - 26);
  if (state.sectorScanned >= 3) {
    state.sector.gate.open = true;
  }
  return gained;
}

// Advance the beam one step. `wantScan` is true while the player holds the scan key
// or the pointer. Returns the credits banked when a scan finished this step, 0 when none did.
export function stepScan(state, wantScan, dt) {
  const scan = state.scan;
  if (wantScan === false || state.fuel <= 0) {
    scan.target = null;
    scan.progress = 0;
    return 0;
  }
  const site = nearestSite(state);
  if (site === null) {
    scan.target = null;
    scan.progress = 0;
    return 0;
  }
  scan.target = site;
  const rate = dt / (SCAN_SECONDS * state.scanSpeed);
  scan.progress += rate;
  state.fuel = Math.max(0, state.fuel - 2 * dt);
  if (scan.progress < 1) {
    return 0;
  }
  scan.progress = 0;
  scan.target = null;
  return completeScan(state, site);
}
