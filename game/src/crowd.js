// crowd.js — the stands: rows of little supporters around the pitch who
// bounce and wave when their side scores, plus the confetti that rains on a
// goal. The crowd is drawn from a fixed seed so the stands look the same
// every load, but the cheer is live: it reacts to the ball crossing the line.
import { PITCH, VIEW, HOME, AWAY } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHIRTS = ['#f6c453', '#ffffff', '#ff9f1c', '#7ec8e3', '#e4572e', '#8e2f32', '#1f4e79', '#2ec4b6'];

export class Crowd {
  constructor() {
    const rnd = mulberry32(20261207);
    this.fans = [];
    // Stands: top and bottom bands, left and right strips.
    const bands = [
      { x0: 8, y0: 8, x1: VIEW.W - 8, y1: PITCH.y - 22, rows: 3 },
      { x0: 8, y0: PITCH.y + PITCH.h + 22, x1: VIEW.W - 8, y1: VIEW.H - 8, rows: 3 },
      { x0: 8, y0: PITCH.y - 10, x1: PITCH.x - 22, y1: PITCH.y + PITCH.h + 10, rows: 4 },
      { x0: PITCH.x + PITCH.w + 22, y0: PITCH.y - 10, x1: VIEW.W - 8, y1: PITCH.y + PITCH.h + 10, rows: 4 },
    ];
    for (const b of bands) {
      for (let r = 0; r < b.rows; r++) {
        const y = b.y0 + 12 + ((b.y1 - b.y0 - 24) * r) / Math.max(1, b.rows - 1);
        for (let x = b.x0 + 10; x < b.x1 - 8; x += 13) {
          if (rnd() < 0.10) continue; // a few empty seats
          this.fans.push({
            x: x + (rnd() - 0.5) * 5, y,
            shirt: SHIRTS[(rnd() * SHIRTS.length) | 0],
            phase: rnd() * Math.PI * 2,
            amp: 1 + rnd() * 2.2,
          });
        }
      }
    }
    this.cheer = 0;        // 0..1, how loud the crowd is right now
    this.cheerSide = null; // 'home' | 'away' | null
    this.confetti = [];
    this.t = 0;
  }

  goal(side) {
    this.cheer = 1;
    this.cheerSide = side;
    // Confetti from the stands on the scoring side.
    const cy = PITCH.y + PITCH.h / 2;
    for (let i = 0; i < 160; i++) {
      this.confetti.push({
        x: PITCH.x + Math.random() * PITCH.w,
        y: PITCH.y - 10 - Math.random() * 60,
        vy: 40 + Math.random() * 90,
        vx: (Math.random() - 0.5) * 60,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        color: ['#f6c453', '#ffffff', '#e4572e', '#2ec4b6', '#ff9f1c'][(Math.random() * 5) | 0],
        size: 4 + Math.random() * 5,
      });
    }
  }

  update(dt) {
    this.t += dt;
    if (this.cheer > 0) this.cheer = Math.max(0, this.cheer - dt * 0.35);
    for (const c of this.confetti) {
      c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt; c.vy += 30 * dt;
    }
    this.confetti = this.confetti.filter((c) => c.y < VIEW.H + 20);
  }

  draw(ctx) {
    // Stand floor: lighter than the pitch apron so the crowd reads.
    ctx.fillStyle = '#46684c';
    ctx.fillRect(0, 0, VIEW.W, PITCH.y - 14);
    ctx.fillRect(0, PITCH.y + PITCH.h + 14, VIEW.W, VIEW.H - (PITCH.y + PITCH.h + 14));
    ctx.fillRect(0, PITCH.y - 14, PITCH.x - 14, PITCH.h + 28);
    ctx.fillRect(PITCH.x + PITCH.w + 14, PITCH.y - 14, VIEW.W - (PITCH.x + PITCH.w + 14), PITCH.h + 28);
    // Row guides so the stands read as rows even at a glance.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let yy = 26; yy < PITCH.y - 14; yy += 26) ctx.fillRect(0, yy, VIEW.W, 2);
    for (let yy = PITCH.y + PITCH.h + 40; yy < VIEW.H; yy += 26) ctx.fillRect(0, yy, VIEW.W, 2);
    // Fans: heads + shoulders, bouncing with the cheer.
    for (const f of this.fans) {
      const bounce = this.cheer > 0 ? Math.abs(Math.sin(this.t * 9 + f.phase)) * 7 * f.amp * this.cheer : Math.sin(this.t * 1.4 + f.phase) * 0.8;
      ctx.fillStyle = f.shirt;
      ctx.beginPath(); ctx.arc(f.x, f.y - 3 - bounce, 5.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0c297';
      ctx.beginPath(); ctx.arc(f.x, f.y - 9 - bounce, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    // "GOOOL" ribbon across the top stand, below the scoreboard, while the
    // cheer is loud.
    if (this.cheer > 0.55) {
      const side = this.cheerSide === 'home' ? HOME.short : AWAY.short;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (this.cheer - 0.55) * 4);
      ctx.fillStyle = 'rgba(20,20,20,0.72)';
      ctx.fillRect(VIEW.W / 2 - 210, 70, 420, 38);
      ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2;
      ctx.strokeRect(VIEW.W / 2 - 210, 70, 420, 38);
      ctx.fillStyle = '#ffe14d';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`GOOOL!  ${side}  GOOOL!`, VIEW.W / 2, 90);
      ctx.restore();
    }
    // Confetti.
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
  }
}
