// ball.js — the ball: position, velocity, height (for rising shots), spin.
// A shot lifts off the grass (z > 0) and falls back under gravity; its shadow
// stays on the grass so the eye reads the height at speed.
import { BALL_R, PITCH, GOAL, TUNE } from './config.js';

export class Ball {
  constructor() {
    this.trail = []; // recent positions, for the speed trail
    this.reset();
  }

  reset(x, y) {
    this.x = x ?? PITCH.x + PITCH.w / 2;
    this.y = y ?? PITCH.y + PITCH.h / 2;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;       // height above the grass
    this.spin = 0;
    this.lastTouch = null;         // 'home' | 'away' | null
    this.owner = null;             // player currently dribbling it, if any
    this.trail = [];
  }

  kick(angle, speed, rise = 0) {
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.vz = rise;
    this.owner = null;
  }

  update(dt) {
    const drag = Math.pow(TUNE.friction, dt * 60);
    this.vx *= drag; this.vy *= drag;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Height: a rising ball arcs and lands.
    if (this.z > 0 || this.vz > 0) {
      this.vz -= TUNE.gravity * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; }
    }
    this.spin += Math.hypot(this.vx, this.vy) * dt * 0.02;
    // Keep a short trail while the ball is fast, so it reads at speed.
    if (this.speed() > 260) {
      this.trail.push({ x: this.x, y: this.y - this.z });
      if (this.trail.length > 7) this.trail.shift();
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }
    this._bounceOffWalls();
  }

  _bounceOffWalls() {
    const { x, y, w, h } = PITCH;
    const cy = y + h / 2;
    const inMouth = Math.abs(this.y - cy) < GOAL.half;
    // Left / right: the goal mouth is open; everywhere else the ball bounces.
    if (this.x < x + BALL_R && !inMouth) { this.x = x + BALL_R; this.vx = Math.abs(this.vx) * 0.72; }
    if (this.x > x + w - BALL_R && !inMouth) { this.x = x + w - BALL_R; this.vx = -Math.abs(this.vx) * 0.72; }
    if (this.y < y + BALL_R) { this.y = y + BALL_R; this.vy = Math.abs(this.vy) * 0.72; }
    if (this.y > y + h - BALL_R) { this.y = y + h - BALL_R; this.vy = -Math.abs(this.vy) * 0.72; }
  }

  // True when the ball has crossed a goal line inside the mouth.
  goalSide() {
    const { x, w } = PITCH;
    const cy = PITCH.y + PITCH.h / 2;
    if (Math.abs(this.y - cy) >= GOAL.half) return null;
    if (this.x < x - 4) return 'away'; // home's goal is on the left: away scores
    if (this.x > x + w + 4) return 'home';
    return null;
  }

  speed() { return Math.hypot(this.vx, this.vy); }

  draw(ctx) {
    // Speed trail: fading dots behind a fast ball.
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.10 + (i / this.trail.length) * 0.22})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, BALL_R * (0.4 + (i / this.trail.length) * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    // Shadow on the grass, shrinking as the ball rises.
    const shScale = Math.max(0.45, 1 - this.z / 220);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, BALL_R * shScale, BALL_R * 0.45 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    const by = this.y - this.z;
    // Ball: white with a dark pentagon patch that spins, so it reads at speed.
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(this.x, by, BALL_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d2733';
    ctx.save();
    ctx.translate(this.x, by);
    ctx.rotate(this.spin);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const px = Math.cos(a) * 4.4, py = Math.sin(a) * 4.4;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(this.x - 3, by - 3, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}
