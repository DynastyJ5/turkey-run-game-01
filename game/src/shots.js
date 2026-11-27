// The screenshot scenes behind ?shot=start|play|chase|escape. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (jump
// the next jumpable obstacle, slide under the next knife, grab corn when it is safe), so the
// frame is what a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER, KIND_OBSTACLE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const CHASE_SECONDS = 14;
const ESCAPE_LIMIT_SECONDS = 200;
/**
 * How far ahead, in pixels, the autopilot reacts: the play and escape pilots see far and
 * survive; the chase pilot sees only a little ahead, so it stumbles once and the farmer
 * closes in — the frame the chase scene needs.
 */
const LOOKAHEAD_PLAY = 420;
const LOOKAHEAD_CHASE = 150;
const SAMPLE = 1 / 30;

/** The nearest live obstacle ahead of the turkey, or null. */
function nextObstacle(state) {
  let best = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_OBSTACLE) continue;
    if (item.x + item.width < state.player.x) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** Jump the next jumpable, slide the next knife; hold the slide while the blade is overhead.
 *  The air jump is spent when the turkey is already airborne and the next obstacle is close —
 *  that is how a tight pair is chained over, and how a knife is cleared from mid-jump. */
function autopilot(state, lookahead) {
  const player = state.player;
  const obstacle = nextObstacle(state);
  if (!obstacle) return { jump: false, slide: false };
  const gap = obstacle.x - (player.x + player.width);
  const canJump = player.onGround || (player.jumpsUsed < 2 && player.vy > -300);
  if (obstacle.move === 'slide') {
    if (!player.onGround && player.jumpsUsed < 2 && player.vy > -300 && gap < 60) return { jump: true, slide: false };
    const under = gap < 30 && obstacle.x + obstacle.width > player.x;
    return { jump: false, slide: under || (gap < lookahead * 0.4 && player.onGround) };
  }
  // Jump when close enough that the arc clears the obstacle, not so early it lands on it:
  // the jump's arc is a fixed time, so the trigger distance grows with the run's speed.
  const jumpAt = Math.min(lookahead, state.speed * 0.3);
  if (gap < jumpAt && canJump) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

/**
 * Set `world` to the named scene (start, play, chase or escape; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'escape') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { jump: false, slide: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escape') {
    for (let i = 0; i < ESCAPE_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, LOOKAHEAD_PLAY), false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  const limit = name === 'chase' ? CHASE_SECONDS : PLAY_SECONDS;
  const lookahead = name === 'chase' ? LOOKAHEAD_CHASE : LOOKAHEAD_PLAY;
  if (name === 'chase') {
    // The chase pilot runs blind at first, so it stumbles twice and the farmer closes right
    // in — then it recovers, so the frame shows the chase at its tensest, not its end.
    let hits = 0;
    for (let i = 0; i < limit / STEP && hits < 2; i += 1) {
      const events = world.step(STEP, { jump: false, slide: false }, false);
      if (events & EVENT_OVER) break;
      if (world.state.lives < 3 - hits) hits += 1;
    }
    for (let i = 0; i < 2 / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, LOOKAHEAD_PLAY), false) & EVENT_OVER) break;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, lookahead), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
