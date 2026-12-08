// Sunset Strikers — the match simulation: players, ball physics, AI, goals, clock.
// Pure logic: no DOM, no canvas. Events are returned as a bitmask from step().

import { BALL, BALL_R, FORMATION, GOAL, MATCH_SECONDS, PITCH, PLAYER, SHOOT, STEP, TEAMS } from './config.js';
import { createRandom } from './random.js';

export const EVENT_GOAL = 1;
export const EVENT_KICK = 2;
export const EVENT_SAVE = 4;
export const EVENT_FULLTIME = 8;
export const EVENT_WHISTLE = 16;

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

const CENTRE = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

function makePlayer(team, slot, index) {
  return {
    team, index, role: FORMATION[index].role,
    x: 0, y: 0, vx: 0, vy: 0,
    homeX: 0, homeY: 0,
    face: team === 0 ? 1 : -1,
    sprint: false,
    kickCooldown: 0,
    targetX: 0, targetY: 0,
  };
}

/** Where a formation slot sits on the pitch for a team (x mirrored for away). */
function slotPos(team, index, out) {
  const f = FORMATION[index];
  const fx = TEAMS[team].attacksRight ? f.x : 1 - f.x;
  out.x = PITCH.x + fx * PITCH.w;
  out.y = PITCH.y + f.y * PITCH.h;
  return out;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const players = [];
  for (let t = 0; t < 2; t += 1) {
    for (let i = 0; i < 5; i += 1) players.push(makePlayer(t, 0, i));
  }
  // Deterministic crowd dots for the stands (render reads them).
  const crowd = [];
  for (let i = 0; i < 900; i += 1) {
    crowd.push({
      x: random(), y: random(),
      c: ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e2e8f0'][Math.floor(random() * 6)],
      s: 0.6 + random() * 0.9,
    });
  }

  const world = {
    seed,
    random,
    crowd,
    players,
    ball: { x: CENTRE.x, y: CENTRE.y, vx: 0, vy: 0 },
    score: [0, 0],
    shots: [0, 0],
    saves: [0, 0],
    timeLeft: MATCH_SECONDS,
    phase: PHASE_TITLE,
    phaseT: 0,
    countdown: 3,
    lastGoal: -1,
    goalScorer: -1,
    controlled: 4, // index into players[]: home forward kicks off
    switchT: 0,
    excitement: 0,
    particles: [],
    best: 0,
    // scripted driver for screenshot staging / autopilot (set by shots.js)
    driver: null,
    events: 0,
  };
  resetPositions(world, 0);
  return world;
}

function resetPositions(world, kickoffTeam) {
  const p = { x: 0, y: 0 };
  for (const pl of world.players) {
    slotPos(pl.team, pl.index, p);
    pl.x = p.x; pl.y = p.y; pl.vx = 0; pl.vy = 0;
    pl.homeX = p.x; pl.homeY = p.y;
    pl.face = TEAMS[pl.team].attacksRight ? 1 : -1;
    pl.kickCooldown = 0;
  }
  // Kickoff: the kicking team's forward stands over the ball.
  const kicker = world.players[kickoffTeam * 5 + 4];
  kicker.x = CENTRE.x - (TEAMS[kickoffTeam].attacksRight ? 26 : -26);
  kicker.y = CENTRE.y;
  world.ball.x = CENTRE.x; world.ball.y = CENTRE.y;
  world.ball.vx = 0; world.ball.vy = 0;
  world.controlled = kickoffTeam === 0 ? 4 : 9;
}

export function startMatch(world) {
  world.score = [0, 0];
  world.shots = [0, 0];
  world.saves = [0, 0];
  world.timeLeft = MATCH_SECONDS;
  world.lastGoal = -1;
  world.particles = [];
  world.excitement = 0;
  resetPositions(world, 0);
  world.phase = PHASE_COUNTDOWN;
  world.phaseT = 0;
  world.countdown = 3;
}

function goalKickoff(world, concedingTeam) {
  resetPositions(world, concedingTeam);
  world.phase = PHASE_COUNTDOWN;
  world.phaseT = 0;
  world.countdown = 2;
}

function spawnGoalBurst(world, x, y, team) {
  const cols = [TEAMS[team].primary, TEAMS[team].secondary, '#ffffff', '#ffd23f'];
  for (let i = 0; i < 130; i += 1) {
    const a = world.random() * Math.PI * 2;
    const sp = 120 + world.random() * 420;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160,
      life: 1.1 + world.random() * 0.9, t: 0,
      c: cols[Math.floor(world.random() * cols.length)],
      s: 3 + world.random() * 5,
    });
  }
  world.excitement = 1;
}

/** Aim a shot at the opponent goal from (x, y), with a little spread. */
function aimAtGoal(world, x, y, team, spread) {
  const gx = TEAMS[team].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
  const gy = CENTRE.y + (world.random() * 2 - 1) * GOAL.half * 0.7 * (spread ?? 1);
  const dx = gx - x, dy = gy - y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function kickBall(world, player, dirX, dirY, power) {
  const b = world.ball;
  const d = Math.hypot(b.x - player.x, b.y - player.y) || 1;
  const nx = (b.x - player.x) / d, ny = (b.y - player.y) / d;
  // Kick along the wanted direction, biased by where the ball sits relative to the player.
  let kx = dirX * 0.75 + nx * 0.45, ky = dirY * 0.75 + ny * 0.45;
  const kl = Math.hypot(kx, ky) || 1;
  kx /= kl; ky /= kl;
  b.vx = kx * power; b.vy = ky * power;
  player.kickCooldown = SHOOT.cooldown;
  return EVENT_KICK;
}

/** Move one player toward a target point with acceleration. */
function steerPlayer(pl, tx, ty, dt, sprint) {
  const dx = tx - pl.x, dy = ty - pl.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const max = sprint ? PLAYER.sprintMax : PLAYER.maxSpeed;
  const ax = (dx / d) * PLAYER.accel, ay = (dy / d) * PLAYER.accel;
  pl.vx += ax * dt; pl.vy += ay * dt;
  const sp = Math.hypot(pl.vx, pl.vy);
  if (sp > max) { pl.vx = (pl.vx / sp) * max; pl.vy = (pl.vy / sp) * max; }
  if (Math.abs(pl.vx) > 12) pl.face = pl.vx > 0 ? 1 : -1;
}

/** The AI brain for one non-controlled player. Returns {x, y, sprint, shoot}. */
function aiThink(world, pl) {
  const b = world.ball;
  const ownGoalX = TEAMS[pl.team].attacksRight ? PITCH.x : PITCH.x + PITCH.w;
  const oppGoalX = TEAMS[pl.team].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
  const teamMates = world.players.filter((q) => q.team === pl.team);
  // Am I the closest outfield mate to the ball?
  let closest = null; let closestD = Infinity;
  for (const q of teamMates) {
    if (q.role === 'GK') continue;
    const d = dist2(q.x, q.y, b.x, b.y);
    if (d < closestD) { closestD = d; closest = q; }
  }
  const ballDist = Math.hypot(b.x - pl.x, b.y - pl.y);
  const goalDist = Math.hypot(oppGoalX - b.x, CENTRE.y - b.y);

  if (pl.role === 'GK') {
    // Guard the line, track the ball, rush out when it comes close.
    const gx = ownGoalX + (TEAMS[pl.team].attacksRight ? -34 : 34);
    let tx = gx, ty = CENTRE.y + clamp((b.y - CENTRE.y) * 0.45, -GOAL.half, GOAL.half);
    if (ballDist < 150) { tx = b.x; ty = b.y; }
    const shoot = ballDist < PLAYER.touch + 6;
    return { x: tx, y: ty, sprint: ballDist < 120, shoot };
  }

  if (closest === pl) {
    // Chase the ball; shoot when in range, dribble toward goal otherwise.
    if (ballDist < PLAYER.touch + 8 && goalDist < 330) {
      return { x: b.x, y: b.y, sprint: false, shoot: true };
    }
    return { x: b.x, y: b.y, sprint: ballDist > 120, shoot: false };
  }

  // Off the ball: hold a shifted home position — push up when our team attacks.
  const attackShift = (TEAMS[pl.team].attacksRight ? 1 : -1) * clamp((b.x - CENTRE.x) / PITCH.w, -1, 1) * 120;
  const defendShift = (TEAMS[pl.team].attacksRight ? -1 : 1) * 40;
  const shift = ballDist < 400 ? defendShift : attackShift;
  return { x: pl.homeX + shift, y: pl.homeY + (b.y - CENTRE.y) * 0.18, sprint: false, shoot: false };
}

/** The human-controlled player: input gives a move vector; mouse gives a target. */
function controlThink(world, pl, input, dt) {
  const b = world.ball;
  let mx = 0, my = 0, sprint = false, shoot = false;
  if (input) {
    mx = input.moveX; my = input.moveY; sprint = input.sprint; shoot = input.shoot;
    if (input.mouseActive) {
      const dx = input.mouseX - pl.x, dy = input.mouseY - pl.y;
      const d = Math.hypot(dx, dy);
      if (d > 26) { mx = dx / d; my = dy / d; sprint = true; }
    }
  } else if (world.driver) {
    // Autopilot (screenshot staging): chase the ball, shoot in range.
    const d = Math.hypot(b.x - pl.x, b.y - pl.y);
    const goalX = TEAMS[pl.team].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
    const goalDist = Math.hypot(goalX - b.x, CENTRE.y - b.y);
    if (d > 8) { mx = (b.x - pl.x) / d; my = (b.y - pl.y) / d; sprint = d > 120; }
    shoot = d < PLAYER.touch + 8 && goalDist < 360;
  }
  // Convert a move vector into a target point ahead of the player.
  const tx = pl.x + mx * 120, ty = pl.y + my * 120;
  return { x: tx, y: ty, sprint, shoot, moving: mx !== 0 || my !== 0 };
}

function stepPlayer(world, pl, dt, think) {
  if (pl.kickCooldown > 0) pl.kickCooldown -= dt;
  steerPlayer(pl, think.x, think.y, dt, think.sprint);
  // Friction + integrate.
  const damp = Math.exp(-PLAYER.friction * dt);
  pl.vx *= damp; pl.vy *= damp;
  pl.x += pl.vx * dt; pl.y += pl.vy * dt;
  pl.x = clamp(pl.x, PITCH.x - GOAL.depth - 6, PITCH.x + PITCH.w + GOAL.depth + 6);
  pl.y = clamp(pl.y, PITCH.y - 14, PITCH.y + PITCH.h + 14);
  // Ball contact: dribble it, or shoot on command.
  const b = world.ball;
  const d = Math.hypot(b.x - pl.x, b.y - pl.y);
  if (d < PLAYER.touch + BALL_R) {
    if (think.shoot && pl.kickCooldown <= 0) {
      // A keeper smothering a fast incoming ball counts as a save.
      if (pl.role === 'GK' && Math.hypot(b.vx, b.vy) > 300) {
        world.saves[pl.team] += 1;
        world.events |= EVENT_SAVE;
      }
      const aim = aimAtGoal(world, b.x, b.y, pl.team, 1);
      // Aim follows the player's movement when they are clearly steering.
      let dx = aim.x, dy = aim.y;
      if (think.moving && Math.abs(think.x - pl.x) + Math.abs(think.y - pl.y) > 40) {
        dx = aim.x * 0.7 + ((think.x - pl.x) / 120) * 0.5;
        dy = aim.y * 0.7 + ((think.y - pl.y) / 120) * 0.5;
        const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      }
      world.events |= kickBall(world, pl, dx, dy, SHOOT.power);
      world.shots[pl.team] += 1;
    } else {
      // Gentle touch: push the ball along with the player (dribbling).
      const push = 0.9;
      const nx = (b.x - pl.x) / (d || 1), ny = (b.y - pl.y) / (d || 1);
      const overlap = PLAYER.touch + BALL_R - d;
      b.x += nx * overlap * 0.7; b.y += ny * overlap * 0.7;
      b.vx = b.vx * 0.6 + pl.vx * push;
      b.vy = b.vy * 0.6 + pl.vy * push;
    }
  }
}

function stepBall(world, dt) {
  const b = world.ball;
  const damp = Math.exp(-BALL.friction * dt);
  b.vx *= damp; b.vy *= damp;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > BALL.maxSpeed) { b.vx = (b.vx / sp) * BALL.maxSpeed; b.vy = (b.vy / sp) * BALL.maxSpeed; }
  b.x += b.vx * dt; b.y += b.vy * dt;

  const top = PITCH.y, bottom = PITCH.y + PITCH.h;
  const left = PITCH.x, right = PITCH.x + PITCH.w;
  const inMouth = Math.abs(b.y - CENTRE.y) < GOAL.half;

  // Goal! Ball crossed a goal line inside the mouth.
  if (b.x < left && inMouth) return 'goal-left';
  if (b.x > right && inMouth) return 'goal-right';
  // Net back / sides: bounce inside the goal box.
  if (b.x - BALL_R < left - GOAL.depth) { b.x = left - GOAL.depth + BALL_R; b.vx = Math.abs(b.vx) * BALL.postBounce; }
  if (b.x + BALL_R > right + GOAL.depth) { b.x = right + GOAL.depth - BALL_R; b.vx = -Math.abs(b.vx) * BALL.postBounce; }
  // Goal line outside the mouth: bounce (arcade rules — no throw-ins, play flows).
  if (b.x - BALL_R < left && !inMouth) { b.x = left + BALL_R; b.vx = Math.abs(b.vx) * BALL.wallBounce; }
  if (b.x + BALL_R > right && !inMouth) { b.x = right - BALL_R; b.vx = -Math.abs(b.vx) * BALL.wallBounce; }
  // Touchlines bounce.
  if (b.y - BALL_R < top) { b.y = top + BALL_R; b.vy = Math.abs(b.vy) * BALL.wallBounce; }
  if (b.y + BALL_R > bottom) { b.y = bottom - BALL_R; b.vy = -Math.abs(b.vy) * BALL.wallBounce; }
  // Posts.
  for (const px of [left, right]) {
    for (const py of [CENTRE.y - GOAL.half, CENTRE.y + GOAL.half]) {
      const d = Math.hypot(b.x - px, b.y - py);
      if (d < BALL_R + 5 && d > 0.01) {
        const nx = (b.x - px) / d, ny = (b.y - py) / d;
        const dot = b.vx * nx + b.vy * ny;
        if (dot < 0) {
          b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny;
          b.vx *= BALL.postBounce; b.vy *= BALL.postBounce;
          b.x = px + nx * (BALL_R + 5); b.y = py + ny * (BALL_R + 5);
        }
      }
    }
  }
  return null;
}

/** Pick the home player nearest the ball as the controlled one. */
function autoSwitch(world) {
  const b = world.ball;
  let best = null; let bestD = Infinity;
  for (let i = 0; i < 5; i += 1) {
    const pl = world.players[i];
    const d = dist2(pl.x, pl.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = i; }
  }
  if (best !== null && best !== world.controlled) world.controlled = best;
}

/** Advance the world one fixed step. `input` is the human input state (or null). */
export function stepWorld(world, dt, input) {
  world.events = 0;
  const b = world.ball;

  // Particles and excitement always animate.
  for (const pt of world.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 520 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.t < pt.life);
  world.excitement = Math.max(0, world.excitement - dt * 0.25);

  if (world.phase === PHASE_TITLE || world.phase === PHASE_FULLTIME) {
    // Idle attract mode: ball gently drifts, players hold formation.
    b.x = CENTRE.x + Math.sin(world.phaseT * 0.4) * 30;
    b.y = CENTRE.y + Math.cos(world.phaseT * 0.3) * 18;
    world.phaseT += dt;
    return world.events;
  }

  if (world.phase === PHASE_COUNTDOWN) {
    world.phaseT += dt;
    const n = 3 - Math.floor(world.phaseT / 0.7);
    world.countdown = Math.max(1, n);
    if (world.phaseT >= 2.1) {
      world.phase = PHASE_PLAY;
      world.phaseT = 0;
      world.events |= EVENT_WHISTLE;
    }
    return world.events;
  }

  if (world.phase === PHASE_GOAL) {
    world.phaseT += dt;
    if (world.phaseT >= 2.6) goalKickoff(world, world.lastGoal === 0 ? 1 : 0);
    return world.events;
  }

  // PHASE_PLAY
  world.phaseT += dt;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.phase = PHASE_FULLTIME;
    world.phaseT = 0;
    world.events |= EVENT_FULLTIME | EVENT_WHISTLE;
    return world.events;
  }

  // Auto-switch the controlled player now and then.
  world.switchT -= dt;
  if (world.switchT <= 0) { autoSwitch(world); world.switchT = 0.4; }

  for (let i = 0; i < world.players.length; i += 1) {
    const pl = world.players[i];
    const think = i === world.controlled
      ? controlThink(world, pl, input, dt)
      : aiThink(world, pl);
    stepPlayer(world, pl, dt, think);
  }

  const goal = stepBall(world, dt);
  if (goal) {
    // Home attacks right: a ball in the right goal is home's goal.
    const team = goal === 'goal-right' ? 0 : 1;
    world.score[team] += 1;
    world.lastGoal = team;
    world.goalScorer = team;
    world.phase = PHASE_GOAL;
    world.phaseT = 0;
    const gx = goal === 'goal-right' ? PITCH.x + PITCH.w : PITCH.x;
    spawnGoalBurst(world, gx, CENTRE.y, team);
    world.events |= EVENT_GOAL | EVENT_WHISTLE;
  }
  return world.events;
}

export { STEP };
