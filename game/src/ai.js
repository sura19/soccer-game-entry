// ai.js — the brains off the ball: pressing, support runs, keeper dives,
// and the opponent's decisions to pass or shoot. The human's teammates hold
// a shape and offer passing lanes; the opponents press the ball carrier and
// shoot when they smell the goal.
import { PITCH, GOAL, TUNE } from './config.js';

export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// Nearest player of a list to a point.
export function nearest(players, x, y) {
  let best = null, bd = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// Opponent goal centre for a team.
export function attackGoal(team) {
  const cy = PITCH.y + PITCH.h / 2;
  return team === 'home'
    ? { x: PITCH.x + PITCH.w + 10, y: cy }
    : { x: PITCH.x - 10, y: cy };
}

// Where a player should stand when their team has the ball: formation spot
// shifted up the pitch, spread wide so passing lanes stay open.
export function supportSpot(p, ball, team) {
  const dir = team === 'home' ? 1 : -1;
  const shift = 70 * dir;
  const sx = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, p.homeX + shift + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.12));
  const sy = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.18;
  return { x: sx, y: sy };
}

export class Ai {
  // One AI-controlled player for one tick. `ctx` carries the match state the
  // AI is allowed to see: ball, both squads, who has the ball, shoot/pass.
  static step(p, dt, ctx) {
    const { ball, home, away, hasBall } = ctx;
    const mine = p.team === 'home' ? home : away;
    const theirs = p.team === 'home' ? away : home;
    const goal = attackGoal(p.team);
    const myGoal = attackGoal(p.team === 'home' ? 'away' : 'home');
    const goalDist = Math.hypot(goal.x - p.x, goal.y - p.y);

    if (p.isKeeper) { Ai._keeper(p, dt, ball, myGoal); return; }

    const iHaveIt = hasBall === p;
    const myTeamHasIt = hasBall && hasBall.team === p.team;

    if (iHaveIt) {
      // With the ball: dribble upfield, shoot in range, pass when pressed.
      const presser = nearest(theirs.filter((q) => !q.isKeeper), p.x, p.y);
      const pressed = presser && dist(presser, p) < 46;
      if (goalDist < 260 && Math.abs(p.y - goal.y) < 120) {
        ctx.shoot(p, goal);
        return;
      }
      if (pressed && Math.random() < 0.55) { ctx.pass(p); return; }
      const tx = p.x + (p.team === 'home' ? 1 : -1) * 130;
      const ty = goal.y + (p.y - goal.y) * 0.45;
      p.steer(tx, ty, dt, TUNE.aiSpeed * 1.05);
      p._tick(dt);
      return;
    }

    if (myTeamHasIt) {
      // Support: hold shape, drift into space ahead of the ball.
      const s = supportSpot(p, ball, p.team);
      p.steer(s.x, s.y, dt, TUNE.aiSpeed * 0.8);
      p._tick(dt);
      return;
    }

    // Defending: nearest outfielder presses the ball; the rest hold a line
    // between the ball and their own goal.
    const chaser = nearest(mine.filter((q) => !q.isKeeper), ball.x, ball.y);
    if (chaser === p) {
      const d = dist(p, ball);
      const speed = d > TUNE.pressRadius ? TUNE.aiSpeed : TUNE.aiSpeed * 1.12;
      p.steer(ball.x, ball.y, dt, speed);
      p._tick(dt);
      // Tackle when close: a clean poke that knocks the ball loose.
      if (d < TUNE.tackleRange && ball.owner && ball.owner.team !== p.team && p.tackleCd <= 0) {
        ctx.tackle(p);
      }
      return;
    }
    const between = {
      x: p.homeX * 0.6 + ball.x * 0.4 + (p.team === 'home' ? -40 : 40),
      y: p.homeY * 0.6 + ball.y * 0.4,
    };
    p.steer(between.x, between.y, dt, TUNE.aiSpeed * 0.85);
    p._tick(dt);
  }

  // Keeper: shuffle along the goal line, cut the angle, dive at close balls.
  static _keeper(p, dt, ball, myGoal) {
    const cy = PITCH.y + PITCH.h / 2;
    const ballNear = Math.abs(ball.x - myGoal.x) < 300;
    if (ballNear && ball.z < 30) {
      const tx = myGoal.x + (p.team === 'home' ? 26 : -26);
      const ty = Math.max(cy - GOAL.half - 10, Math.min(cy + GOAL.half + 10, ball.y));
      p.steer(tx, ty, dt, TUNE.keeperSpeed);
    } else {
      const ty = cy + (ball.y - cy) * 0.28;
      p.steer(myGoal.x + (p.team === 'home' ? 26 : -26), ty, dt, TUNE.keeperSpeed * 0.6);
    }
    p._tick(dt);
  }
}
