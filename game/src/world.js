// The run itself: the turkey, the farmer behind it, the obstacles and pickups scrolling past,
// and the distance to the forest gate. Pure rules, no drawing, no sound: the renderer and the
// screenshot stager both drive this same world, so a screenshot is a real game state.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLES,
  PICKUPS,
  POOL_SIZE,
  PX_PER_METRE,
  SPAWN,
  SPEED,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;

export const KIND_OBSTACLE = 'obstacle';
export const KIND_PICKUP = 'pickup';

/** An obstacle the turkey must jump or slide past, or a pickup it can grab. */
function makeItem() {
  return {
    active: false,
    kind: KIND_OBSTACLE,
    type: 'oven',
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    move: 'jump',
    scored: false,
    points: 0,
    bobPhase: 0,
  };
}

export function createWorld(random) {
  const pool = [];
  for (let i = 0; i < POOL_SIZE; i += 1) pool.push(makeItem());

  const state = {
    score: 0,
    distance: 0,
    lives: LIVES,
    farmerGap: FARMER.startGap,
    speed: SPEED.start,
    time: 0,
    items: pool,
    player: {
      x: TURKEY.x,
      y: FIELD.groundY - TURKEY.height,
      width: TURKEY.width,
      height: TURKEY.height,
      vy: 0,
      onGround: true,
      jumpsUsed: 0,
      sliding: false,
      slideTimer: 0,
      invulnerable: 0,
      runPhase: 0,
    },
    outcome: null,
    best: 0,
  };

  let spawnIn = SPAWN.firstGapPx;
  let distanceAtSpawn = 0;

  function reset() {
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.farmerGap = FARMER.startGap;
    state.speed = SPEED.start;
    state.time = 0;
    state.outcome = null;
    state.best = 0;
    state.player.y = FIELD.groundY - TURKEY.height;
    state.player.vy = 0;
    state.player.onGround = true;
    state.player.jumpsUsed = 0;
    state.player.sliding = false;
    state.player.slideTimer = 0;
    state.player.invulnerable = 0;
    state.player.runPhase = 0;
    for (const item of pool) item.active = false;
    spawnIn = SPAWN.firstGapPx;
    distanceAtSpawn = 0;
  }

  function spawn(kind, type, x, y, width, height, extra) {
    for (const item of pool) {
      if (item.active) continue;
      item.active = true;
      item.kind = kind;
      item.type = type;
      item.x = x;
      item.y = y;
      item.width = width;
      item.height = height;
      item.scored = false;
      item.bobPhase = random.range(0, Math.PI * 2);
      Object.assign(item, extra ?? {});
      return item;
    }
    return null;
  }

  function spawnObstacle(type, x) {
    const spec = OBSTACLES[type];
    const height = type === 'knife' ? spec.bladeTop : spec.height;
    const y = FIELD.groundY - height;
    spawn(KIND_OBSTACLE, type, x, y, spec.width, spec.height, {
      move: spec.move,
      points: spec.dodgePoints,
    });
  }

  function spawnPickup(type, x, y) {
    const spec = PICKUPS[type];
    spawn(KIND_PICKUP, type, x, y, spec.size * 2, spec.size * 2, { points: spec.points });
  }

  /** Lay the next stretch of farm: an obstacle (sometimes two), and corn to chase over it. */
  function spawnStretch() {
    const x = FIELD.width + 80;
    const roll = random.next();
    let type = 'fence';
    if (roll < 0.24) type = 'oven';
    else if (roll < 0.44) type = 'fence';
    else if (roll < 0.6) type = 'hay';
    else if (roll < 0.76) type = 'pumpkin';
    else type = 'knife';
    spawnObstacle(type, x);
    let maxOffset = 0;
    // A line of corn arcs over jumpable obstacles so a good jump pays twice.
    if (type !== 'knife' && random.chance(SPAWN.cornLineChance)) {
      const top = FIELD.groundY - OBSTACLES[type].height - 46;
      spawnPickup('corn', x - 30, FIELD.groundY - 30);
      spawnPickup('corn', x + 16, top);
      spawnPickup('corn', x + 62, FIELD.groundY - 30);
    } else if (type === 'knife' && random.chance(0.5)) {
      spawnPickup('corn', x + 130, FIELD.groundY - 30);
    }
    if (random.chance(SPAWN.pieChance)) spawnPickup('pie', x + 190, FIELD.groundY - 110);
    if (random.chance(SPAWN.featherChance)) spawnPickup('feather', x + 260, FIELD.groundY - 150);
    if (random.chance(SPAWN.doubleChance)) {
      // The second obstacle waits a full jump's travel past the first, so the turkey can land
      // and jump again instead of landing on it; the offset grows with the run's speed.
      const second = random.pick(['pumpkin', 'fence', 'knife']);
      const secondOffset = state.speed * 1.3 + random.range(0, 90);
      spawnObstacle(second, x + secondOffset);
      maxOffset = Math.max(maxOffset, secondOffset + OBSTACLES[second].width);
    }
    // The next stretch waits well over a jump's travel after this one's LAST obstacle,
    // in time not pixels, so the turkey always lands with ground time to spare before
    // the next jump — the gap stays fair as the run speeds up.
    spawnIn = Math.max(420, maxOffset + state.speed * random.range(1.4, 1.9));
    distanceAtSpawn = state.distance;
  }

  function playerBox() {
    const p = state.player;
    const height = p.sliding ? TURKEY.slideHeight : TURKEY.height;
    // Airborne the box rides at the turkey's real height; on the ground it stands on the grass.
    // The box is a few pixels narrower than the drawing, so a graze on a wing feather is not a hit.
    const y = p.sliding || p.onGround ? FIELD.groundY - height : p.y;
    return { x: p.x + 8, y, width: p.width - 16, height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  /**
   * Advance the run one fixed step. `action` is { jump, slide } for this step; jump is an edge
   * (only the frame it is pressed), slide is held. Returns an event bitmask.
   */
  function step(dt, action, attract) {
    if (state.outcome) return EVENT_NONE;
    state.time += dt;
    const speed = Math.min(SPEED.max, SPEED.start + state.distance * SPEED.perMetre);
    state.speed = speed;
    const dx = speed * dt;
    state.distance += dx / PX_PER_METRE;
    const p = state.player;
    p.runPhase += dt * (speed / 28);

    // The turkey: jump, gravity, landing, and sliding low under the knife. One jump from the
    // ground and one more in the air, so a tight pair of obstacles can be chained over. A jump
    // out of a slide stands the turkey back up first — a slide must never trap it.
    if (action.jump) {
      if (p.onGround) {
        p.sliding = false;
        p.slideTimer = 0;
        p.vy = TURKEY.jumpVelocity;
        p.onGround = false;
        p.jumpsUsed = 1;
      } else if (p.jumpsUsed < 2 && p.vy > -300) {
        // The second jump waits until the first has risen past its burst, so a double
        // tap cannot burn it in the same breath as the takeoff.
        p.vy = TURKEY.jumpVelocity;
        p.onGround = false;
        p.jumpsUsed = 2;
      }
    }
    if (action.slide && p.onGround) {
      p.sliding = true;
      p.slideTimer = 0.6;
    }
    if (p.slideTimer > 0) {
      p.slideTimer -= dt;
      if (p.slideTimer <= 0) p.sliding = false;
    }
    if (!p.onGround) {
      p.vy += TURKEY.gravity * dt;
      p.y += p.vy * dt;
      if (p.y >= FIELD.groundY - TURKEY.height) {
        p.y = FIELD.groundY - TURKEY.height;
        p.vy = 0;
        p.onGround = true;
        p.jumpsUsed = 0;
      }
    }
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // The farmer: clean running opens the gap, a stumble closes it fast.
    if (!attract) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSecond * dt);
    }

    // Spawn the next stretch once the last one has scrolled far enough in.
    spawnIn -= dx;
    if (spawnIn <= 0) spawnStretch();

    let events = EVENT_NONE;
    const box = playerBox();
    for (const item of pool) {
      if (!item.active) continue;
      item.x -= dx;
      item.bobPhase += dt * 3;
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (item.kind === KIND_PICKUP) {
        const bob = Math.sin(item.bobPhase) * 4;
        const pickupBox = { x: item.x, y: item.y + bob, width: item.width, height: item.height };
        if (overlaps(box, pickupBox)) {
          item.active = false;
          state.score += item.points;
          events |= EVENT_PICKUP;
        }
        continue;
      }
      // Obstacles: the knife hangs low — a sliding turkey passes under its blade.
      let hitBox = { x: item.x, y: item.y, width: item.width, height: item.height };
      if (item.type === 'knife') {
        hitBox = {
          x: item.x + 6,
          y: FIELD.groundY - OBSTACLES.knife.bladeTop,
          width: item.width - 12,
          height: OBSTACLES.knife.bladeTop - 26,
        };
      }
      if (!item.scored && item.x + item.width < p.x) {
        item.scored = true;
        state.score += item.points;
      }
      if (p.invulnerable <= 0 && overlaps(box, hitBox)) {
        item.active = false;
        state.lives -= 1;
        state.farmerGap -= FARMER.hitGain;
        p.invulnerable = TURKEY.invulnerable;
        p.vy = -260;
        p.onGround = false;
        p.sliding = false;
        p.slideTimer = 0;
        events |= EVENT_HIT;
        if (state.lives <= 0 || state.farmerGap <= 0) {
          state.outcome = 'caught';
          return events | EVENT_OVER;
        }
      }
    }

    if (state.distance >= ESCAPE_DISTANCE) {
      state.outcome = 'escaped';
      state.score += 500;
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    state.score += dx / PX_PER_METRE;
    return events;
  }

  reset();
  return { state, reset, step };
}
