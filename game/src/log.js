// The expedition record: the FIELD DISCOVERY LOG panel, the floating pop-ups
// that announce a find where it happened, and the lines the summary screen reads.
export function freshLog() {
  return { entries: [], popups: [] };
}

export function addDiscovery(state, site, gained) {
  const entry = {
    name: site.name,
    region: state.sector.name,
    value: gained,
    fuel: site.fuel,
    time: state.time,
  };
  state.log.entries.unshift(entry);
  if (state.log.entries.length > 4) {
    state.log.entries.length = 4;
  }
}

export function formatGain(entry) {
  if (entry.fuel > 0) {
    return `+${entry.fuel}% FUEL`;
  }
  return `+${entry.value}`;
}

export function summaryLines(state) {
  return [
    `Sectors charted: ${state.sectorIndex + 1} of 4`,
    `Discoveries logged: ${state.scanned}  ·  Best chain: x${state.bestChain}`,
    `Final credits: ${state.credits.toLocaleString('en-US')}`,
    state.victory ? 'All four sectors surveyed. The drift is complete.' : 'The hull gave out. The drift ends here.',
  ];
}

export function addPopup(state, text, x, y) {
  let placedY = y;
  const popups = state.log.popups;
  for (let i = 0; i < popups.length; i += 1) {
    const other = popups[i];
    if (Math.abs(other.x - x) < 190 && Math.abs(other.y - placedY) < 30) {
      placedY -= 26;
    }
  }
  popups.push({ text, x, y: placedY, age: 0 });
  if (popups.length > 6) {
    popups.shift();
  }
}

export function stepLog(state, dt) {
  const popups = state.log.popups;
  for (let i = popups.length - 1; i >= 0; i -= 1) {
    popups[i].age += dt;
    popups[i].y -= 14 * dt;
    if (popups[i].age > 2.5) {
      popups.splice(i, 1);
    }
  }
}
