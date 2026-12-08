// Sunset Strikers — all drawing: stadium, pitch, players, ball, HUD and screens.
// One canvas, logical 1280x720, scaled to the window with letterboxing.

import { BALL_R, FIELD, GOAL, PALETTE, PITCH, TEAMS } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FULLTIME = 'fulltime';

const CENTRE = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1, offX = 0, offY = 0;

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    offX = (canvas.width - FIELD.width * scale) / 2;
    offY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  /** Convert CSS pixels (relative to the canvas) into logical field coords. */
  function toLogical(cssX, cssY) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return {
      x: (cssX * dpr - offX) / scale,
      y: (cssY * dpr - offY) / scale,
    };
  }

  function drawStadium(world, t) {
    // Sunset sky.
    const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun low over the stands.
    const sun = ctx.createRadialGradient(1010, 62, 4, 1010, 62, 90);
    sun.addColorStop(0, 'rgba(255,214,120,0.95)');
    sun.addColorStop(0.4, 'rgba(255,150,80,0.55)');
    sun.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(880, 0, 260, 130);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(1010, 58, 26, 0, Math.PI * 2); ctx.fill();
    // Floodlight towers.
    for (const fx of [150, 640, 1130]) {
      ctx.fillStyle = '#1e1a2e';
      ctx.fillRect(fx - 5, 0, 10, 34);
      ctx.fillStyle = '#fde68a';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath(); ctx.arc(fx + i * 16, 40, 5, 0, Math.PI * 2); ctx.fill();
      }
      const glow = ctx.createRadialGradient(fx, 40, 2, fx, 40, 70);
      glow.addColorStop(0, 'rgba(253,230,138,0.35)');
      glow.addColorStop(1, 'rgba(253,230,138,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 70, -20, 140, 120);
    }
    // Stands with the crowd.
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 84, FIELD.width, 12);
    ctx.fillRect(0, PITCH.y + PITCH.h, FIELD.width, 96);
    ctx.fillStyle = PALETTE.standEdge;
    ctx.fillRect(0, 92, FIELD.width, 4);
    ctx.fillRect(0, PITCH.y + PITCH.h, FIELD.width, 4);
    const bob = world.excitement > 0.4 ? 2.2 : 0.8;
    for (let i = 0; i < world.crowd.length; i += 1) {
      const c = world.crowd[i];
      const inTop = i % 2 === 0;
      const x = 8 + c.x * (FIELD.width - 16);
      const baseY = inTop ? 86 : PITCH.y + PITCH.h + 8;
      const y = baseY + c.y * 8 + Math.sin(t * 3 + i * 0.7) * bob * c.s;
      ctx.fillStyle = c.c;
      ctx.fillRect(x, y, 3.4 * c.s, 3.4 * c.s);
    }
    // Bottom board / ad strip.
    ctx.fillStyle = '#0f0d1f';
    ctx.fillRect(0, FIELD.height - 34, FIELD.width, 34);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★ SUNSET STRIKERS ★  ·  5-A-SIDE UNDER THE LIGHTS  ·  MAKE.FUN CUP  ★', FIELD.width / 2, FIELD.height - 17);
  }

  function drawPitch() {
    // Mowed stripes.
    const stripes = 12;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(CENTRE.x, PITCH.y); ctx.lineTo(CENTRE.x, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(CENTRE.x, CENTRE.y, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath(); ctx.arc(CENTRE.x, CENTRE.y, 4, 0, Math.PI * 2); ctx.fill();
    // Penalty boxes and six-yard boxes.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeStyle = PALETTE.line;
      ctx.strokeRect(Math.min(x0, x0 + dir * 168), CENTRE.y - 150, 168, 300);
      ctx.strokeRect(Math.min(x0, x0 + dir * 66), CENTRE.y - 92, 66, 184);
      ctx.beginPath(); ctx.arc(x0 + dir * 118, CENTRE.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Corner arcs.
    ctx.strokeStyle = PALETTE.lineSoft;
    for (const [cx, cy, a0] of [
      [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
      [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
    ]) {
      ctx.beginPath(); ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2); ctx.stroke();
    }
  }

  function drawGoal(side) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    const gx = x0 + dir * GOAL.depth;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(x0, gx), CENTRE.y - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = PALETTE.net;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i += 1) {
      const y = CENTRE.y - GOAL.half + (i * GOAL.half * 2) / 6;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(gx, y); ctx.stroke();
    }
    for (let i = 0; i <= 3; i += 1) {
      const x = x0 + (i * GOAL.depth * dir) / 3;
      ctx.beginPath(); ctx.moveTo(x, CENTRE.y - GOAL.half); ctx.lineTo(x, CENTRE.y + GOAL.half); ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = PALETTE.post;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, CENTRE.y - GOAL.half); ctx.lineTo(x0, CENTRE.y + GOAL.half); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, CENTRE.y - GOAL.half); ctx.lineTo(gx, CENTRE.y - GOAL.half); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, CENTRE.y + GOAL.half); ctx.lineTo(gx, CENTRE.y + GOAL.half); ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawPlayer(pl, world, t, isControlled) {
    const team = TEAMS[pl.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(pl.x + 3, pl.y + 13, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (isControlled) {
      // Ring + arrow above the player you control.
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, 25 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      const ay = pl.y - 36 + Math.sin(t * 5) * 3;
      ctx.beginPath();
      ctx.moveTo(pl.x, ay + 10); ctx.lineTo(pl.x - 8, ay - 2); ctx.lineTo(pl.x + 8, ay - 2);
      ctx.closePath(); ctx.fill();
    }
    // Body: jersey circle with darker trim and number.
    const grad = ctx.createRadialGradient(pl.x - 6, pl.y - 7, 3, pl.x, pl.y, 20);
    grad.addColorStop(0, team.secondary);
    grad.addColorStop(0.45, team.primary);
    grad.addColorStop(1, team.dark);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(pl.x, pl.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pl.x + pl.face * 8, pl.y);
    ctx.lineTo(pl.x + pl.face * 16, pl.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(pl.index + 1), pl.x, pl.y + 0.5);
    // GK gets gloves: a white band.
    if (pl.role === 'GK') {
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, 13, -0.6, 0.6); ctx.stroke();
    }
  }

  function drawBall(world, t) {
    const b = world.ball;
    const speed = Math.hypot(b.vx, b.vy);
    const shadowScale = 1 + Math.min(speed / 1200, 0.5);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(b.x + 4, b.y + 9, 11 * shadowScale, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    // Motion trail when it flies.
    if (speed > 320) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x - (b.vx / speed) * 34, b.y - (b.vy / speed) * 34);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Spinning pentagon patches.
    const rot = t * (speed / 60) + b.x * 0.02;
    ctx.fillStyle = '#1e293b';
    for (let i = 0; i < 3; i += 1) {
      const a = rot + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 5.5, b.y + Math.sin(a) * 5.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  function drawParticles(world) {
    for (const pt of world.particles) {
      const a = 1 - pt.t / pt.life;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = pt.c;
      ctx.fillRect(pt.x - pt.s / 2, pt.y - pt.s / 2, pt.s, pt.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawHUD(world) {
    const w = 460, h = 54, x = (FIELD.width - w) / 2, y = 8;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    rr(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Home (left) and away (right) chips.
    ctx.fillStyle = TEAMS[0].primary;
    rr(ctx, x + 10, y + 10, 118, 34, 8); ctx.fill();
    ctx.fillStyle = TEAMS[1].primary;
    rr(ctx, x + w - 128, y + 10, 118, 34, 8); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('SUN', x + 69, y + 28);
    ctx.fillText('AZU', x + w - 69, y + 28);
    // Score.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(`${world.score[0]}  –  ${world.score[1]}`, FIELD.width / 2, y + 21);
    // Clock.
    ctx.fillStyle = world.timeLeft <= 15 && world.phase === PHASE_PLAY ? '#f87171' : PALETTE.gold;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(fmtClock(world.timeLeft), FIELD.width / 2, y + 44);
    // Shots tally under the bar.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Shots ${world.shots[0]}`, 16, 30);
    ctx.textAlign = 'right';
    ctx.fillText(`Shots ${world.shots[1]}`, FIELD.width - 16, 30);
    ctx.textAlign = 'center';
  }

  function drawHint(world) {
    ctx.fillStyle = 'rgba(10,10,26,0.6)';
    rr(ctx, FIELD.width / 2 - 330, FIELD.height - 66, 660, 22, 11); ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('WASD / arrows — move    ·    SPACE — shoot    ·    SHIFT — sprint    ·    Click pitch — run there    ·    P — pause    ·    M — sound', FIELD.width / 2, FIELD.height - 55);
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(12,8,28,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('★  THE MAKE.FUN CUP  ★', FIELD.width / 2, 168);
    ctx.fillStyle = '#fff';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText('SUNSET', FIELD.width / 2, 258);
    ctx.fillStyle = TEAMS[0].primary;
    ctx.fillText('STRIKERS', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('5-a-side arcade soccer under the lights — two minutes, one cup.', FIELD.width / 2, 396);
    const pulse = 0.65 + Math.sin(performance.now() / 350) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to kick off', FIELD.width / 2, 470);
    ctx.globalAlpha = 1;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('You are the orange team — the ring marks the player you control. Score more than Azure Waves before the clock runs out.', FIELD.width / 2, 512);
    if (world.best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(`Best result so far: ${world.best}`, FIELD.width / 2, 548);
    }
  }

  function drawCountdown(world) {
    ctx.fillStyle = 'rgba(12,8,28,0.35)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '900 120px system-ui, sans-serif';
    ctx.fillText(String(world.countdown), FIELD.width / 2, 360);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('KICK-OFF', FIELD.width / 2, 440);
  }

  function drawGoalBanner(world) {
    const team = TEAMS[world.goalScorer];
    ctx.fillStyle = 'rgba(12,8,28,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const pop = Math.min(1, world.phaseT * 4);
    ctx.save();
    ctx.translate(FIELD.width / 2, 330);
    ctx.scale(pop, pop);
    ctx.fillStyle = team.primary;
    ctx.font = '900 110px system-ui, sans-serif';
    ctx.fillText('GOAL!', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(`${team.name}  ${world.score[0]} – ${world.score[1]}`, FIELD.width / 2, 420);
  }

  function drawPause() {
    ctx.fillStyle = 'rgba(12,8,28,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Press P to resume · R to restart the match', FIELD.width / 2, 396);
  }

  function drawFullTime(world) {
    ctx.fillStyle = 'rgba(12,8,28,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const [a, b] = world.score;
    const result = a > b ? 'YOU WIN THE CUP!' : a < b ? 'AZURE WAVES TAKE IT' : 'A HARD-FOUGHT DRAW';
    ctx.fillStyle = a > b ? PALETTE.gold : '#fff';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('FULL TIME', FIELD.width / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(result, FIELD.width / 2, 268);
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[0].short}  ${a} – ${b}  ${TEAMS[1].short}`, FIELD.width / 2, 372);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(`Shots  ${world.shots[0]} – ${world.shots[1]}    ·    Saves  ${world.saves[0]} – ${world.saves[1]}`, FIELD.width / 2, 428);
    const pulse = 0.65 + Math.sin(performance.now() / 350) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('Press R or click for a rematch', FIELD.width / 2, 500);
    ctx.globalAlpha = 1;
  }

  return {
    toLogical,
    /** Paint the world for `screen` (title | play | fulltime). */
    draw(world, screen, t, paused) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0b0817';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offX, offY);
      drawStadium(world, t);
      drawPitch();
      drawGoal(0);
      drawGoal(1);
      // Players sorted by y so lower ones overlap upper ones.
      const order = [...world.players].sort((a, b) => a.y - b.y);
      for (const pl of order) {
        const idx = world.players.indexOf(pl);
        drawPlayer(pl, world, t, screen === SCREEN_PLAY && idx === world.controlled && !paused);
      }
      drawBall(world, t);
      drawParticles(world);
      drawHUD(world);
      if (screen === SCREEN_PLAY) drawHint(world);
      if (screen === SCREEN_TITLE) drawTitle(world);
      else if (world.phase === PHASE_COUNTDOWN) drawCountdown(world);
      else if (world.phase === PHASE_GOAL) drawGoalBanner(world);
      else if (screen === SCREEN_FULLTIME) drawFullTime(world);
      if (paused) drawPause();
    },
  };
}
