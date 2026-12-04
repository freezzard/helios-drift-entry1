// Hazards: the telegraphed solar flare and the drifting asteroid belt. The flare
// warns first with a red-orange arc and a countdown, then fires; a ship caught in
// the arc takes hull damage and loses its chain, while a ship riding the warning arc
// siphons fuel and doubles its next scan.
export const FLARE_ARC = 0.62;
export const FLARE_REACH = 430;

export function freshFlare(rng) {
  return {
    phase: 'idle',
    timer: rng.range(9, 15),
    angle: rng.range(0.2, 1.1),
    sweep: rng.range(-0.12, 0.12),
  };
}

export function shipInArc(state) {
  const star = state.sector.star;
  const dx = state.ship.x - star.x;
  const dy = state.ship.y - star.y;
  const dist = Math.hypot(dx, dy);
  if (dist > FLARE_REACH) {
    return false;
  }
  let delta = Math.atan2(dy, dx) - state.flare.angle;
  if (delta > Math.PI) {
    delta -= Math.PI * 2;
  }
  if (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return Math.abs(delta) < FLARE_ARC;
}

// One step of the flare clock. Returns a note for the sound layer when the flare
// changes phase: 'warn', 'fire' or 'calm'.
export function stepFlare(state, rng, dt) {
  const flare = state.flare;
  flare.angle += flare.sweep * dt;
  flare.timer -= dt;
  if (flare.phase === 'idle' && flare.timer <= 0) {
    flare.phase = 'warn';
    flare.timer = 3;
    return 'warn';
  }
  if (flare.phase === 'warn') {
    if (shipInArc(state)) {
      state.fuel = Math.min(state.fuelMax, state.fuel + 20 * dt);
      state.scanBoost = 1;
    }
    if (flare.timer <= 0) {
      flare.phase = 'fire';
      flare.timer = 1.2;
      if (shipInArc(state)) {
        state.hull = Math.max(0, state.hull - 25);
        state.chain = 1;
      }
      return 'fire';
    }
    return '';
  }
  if (flare.phase === 'fire' && flare.timer <= 0) {
    flare.phase = 'idle';
    flare.timer = rng.range(12, 20);
    return 'calm';
  }
  return '';
}

// Drift the rocks and bounce the ship off any it touches. Returns true on a hit.
export function stepRocks(state, dt) {
  const ship = state.ship;
  let hit = false;
  const rocks = state.sector.rocks;
  for (let i = 0; i < rocks.length; i += 1) {
    const rock = rocks[i];
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 16 || rock.x > 852) {
      rock.vx = -rock.vx;
    }
    if (rock.y < 56 || rock.y > 464) {
      rock.vy = -rock.vy;
    }
    const dist = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (dist < rock.radius + 11 && state.invulnerable <= 0) {
      state.hull = Math.max(0, state.hull - 8);
      state.chain = 1;
      state.invulnerable = 1;
      ship.vx = -ship.vx * 0.6;
      ship.vy = -ship.vy * 0.6;
      hit = true;
    }
  }
  if (state.invulnerable > 0) {
    state.invulnerable -= dt;
  }
  return hit;
}
