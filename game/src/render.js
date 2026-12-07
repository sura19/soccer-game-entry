// render.js — draws one frame: crowd, pitch, goals, players, ball, then the
// scoreboard on top. Nothing here decides the game; it only shows the state.
import { drawPitch, drawGoals } from './pitch.js';
import { VIEW } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = VIEW.W;
    canvas.height = VIEW.H;
  }

  frame(world) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW.W, VIEW.H);
    drawPitch(ctx);
    // Crowd after the pitch: the pitch paints its apron over the whole
    // canvas, and the stands sit on top of that apron.
    world.crowd.draw(ctx);
    drawGoals(ctx);
    // Players sorted by y so lower ones overlap upper ones, like depth.
    const all = [...world.home, ...world.away].sort((a, b) => a.y - b.y);
    for (const p of all) p.draw(ctx, p === world.controlled);
    world.ball.draw(ctx);
    world.scoreboard.draw(ctx, {
      scoreHome: world.scoreHome,
      scoreAway: world.scoreAway,
      elapsed: world.elapsed,
      controlled: world.controlled,
      message: world.message,
      messageSub: world.messageSub,
    });
    if (world.phase === 'title') world.scoreboard.drawTitle(ctx);
    if (world.phase === 'fulltime') {
      world.scoreboard.drawFullTime(ctx, world.scoreHome, world.scoreAway, world.scorers);
    }
  }
}
