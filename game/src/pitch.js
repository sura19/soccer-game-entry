// pitch.js — the ground itself: mown stripes, chalk lines, boxes, spots,
// goals with nets, and the corner flags. Drawn once per frame from the same
// constants the physics uses, so what you see is where the ball can go.
import { PITCH, GOAL, VIEW } from './config.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2, cx = x + w / 2;

  // Apron around the pitch (dark green), then the striped grass.
  ctx.fillStyle = '#2c6b34';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PITCH.stripeA : PITCH.stripeB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }

  ctx.strokeStyle = PITCH.line;
  ctx.fillStyle = PITCH.line;
  ctx.lineWidth = 3;

  // Outer boundary.
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes, six-yard boxes, penalty spots and arcs, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), cy - 150, 150, 300);
    ctx.strokeRect(Math.min(gx, gx + dir * 62), cy - 92, 62, 184);
    ctx.beginPath(); ctx.arc(gx + dir * 108, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 108, cy, 84, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
    // Corner arcs.
    for (const cy2 of [y, y + h]) {
      ctx.beginPath(); ctx.arc(gx, cy2, 14, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? -1 : 1;
    // Net: white mesh fading into the goal.
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const ny = cy - GOAL.half + (GOAL.half * 2 * i) / 6;
      ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx + dir * GOAL.depth, ny); ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const nx = gx + (dir * GOAL.depth * i) / 3;
      ctx.beginPath(); ctx.moveTo(nx, cy - GOAL.half); ctx.lineTo(nx, cy + GOAL.half); ctx.stroke();
    }
    ctx.restore();
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.half); ctx.lineTo(gx + dir * GOAL.depth, cy - GOAL.half);
    ctx.lineTo(gx + dir * GOAL.depth, cy + GOAL.half); ctx.lineTo(gx, cy + GOAL.half);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(gx, cy - GOAL.half, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, cy + GOAL.half, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Corner flags.
  ctx.strokeStyle = '#f6c453';
  ctx.lineWidth = 3;
  for (const [fx, fy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 22); ctx.stroke();
    ctx.fillStyle = '#f6c453';
    ctx.beginPath(); ctx.moveTo(fx, fy - 22); ctx.lineTo(fx + 12, fy - 18); ctx.lineTo(fx, fy - 13); ctx.closePath(); ctx.fill();
  }
}
