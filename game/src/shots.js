// Screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, with the controlled player
// driven by the world's autopilot (world.driver = true), so the frame is what a real
// match looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, startMatch, stepWorld } from './world.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Run the world forward `seconds` of play (countdown included), autopilot on. */
function simulate(world, seconds) {
  world.driver = true;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(world, STEP, null);
  world.driver = false;
}

export function stageShot(name, world) {
  startMatch(world);
  if (name === 'play') {
    // Skip the kickoff countdown, then play ~35 s of real football.
    simulate(world, 2.2);
    simulate(world, 33);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'goal') {
    // Play until somebody scores (cap 100 s), then hold the celebration frame.
    world.driver = true;
    let scored = false;
    for (let i = 0; i < Math.round(100 / STEP); i += 1) {
      stepWorld(world, STEP, null);
      if (world.phase === PHASE_GOAL) { scored = true; break; }
    }
    if (!scored) {
      // Force a goal for the frame: put the ball on the line and tap it in.
      world.ball.x = 1150; world.ball.y = 360; world.ball.vx = 420; world.ball.vy = 0;
      for (let i = 0; i < Math.round(1.5 / STEP); i += 1) stepWorld(world, STEP, null);
    }
    world.driver = false;
    // Let the confetti burst fill the frame.
    for (let i = 0; i < 40; i += 1) stepWorld(world, STEP, null);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // Play the whole match through to full time (clock pauses for celebrations,
    // so allow well over 120 s of wall-clock steps).
    world.driver = true;
    for (let i = 0; i < Math.round(220 / STEP); i += 1) {
      stepWorld(world, STEP, null);
      if (world.phase === PHASE_FULLTIME) break;
    }
    world.driver = false;
    return { screen: SCREEN_FULLTIME, best: world.score[0] > world.score[1] ? `${world.score[0]}–${world.score[1]} win` : 0 };
  }
  // start (default): title screen over a settled pitch.
  world.phase = 'title';
  world.phaseT = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
