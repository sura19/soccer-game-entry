// players.js — the footballers: movement, stamina, dribbling, tackling.
// Each player is a circle in a readable kit with a shirt number. The human
// controls one home outfield player at a time (auto-switch to the one nearest
// the ball); stamina drains while sprinting and slows a gassed player down.
import { PITCH, TUNE, SQUAD } from './config.js';

const R = 15;

export class Player {
  constructor(team, spec, isKeeper) {
    this.team = team;            // 'home' | 'away'
    this.role = spec.role;
    this.num = spec.num;
    this.name = spec.name;
    this.isKeeper = isKeeper;
    this.homeX = 0; this.homeY = 0; // formation spot, set by the match
    this.x = 0; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.face = team === 'home' ? 0 : Math.PI; // facing the opponent's goal
    this.stamina = TUNE.staminaMax;
    this.sprinting = false;
    this.hasBall = false;
    this.tackleCd = 0;
    this.flash = 0;              // hit flash after a tackle
  }

  setFormationSpot(x, y) { this.homeX = x; this.homeY = y; this.x = x; this.y = y; }

  speedLimit() {
    const base = this.isKeeper ? TUNE.keeperSpeed : (this.sprinting && this.stamina > 0 ? TUNE.sprintSpeed : TUNE.walkSpeed);
    const tired = this.stamina < TUNE.staminaLow ? 0.72 : 1;
    return base * tired;
  }

  // Steer toward (tx, ty) at up to `speed`; returns nothing.
  steer(tx, ty, dt, speed) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) { this.vx *= 0.6; this.vy *= 0.6; return; }
    const want = Math.min(speed, d * 6);
    this.vx += (dx / d) * want * 6 * dt;
    this.vy += (dy / d) * want * 6 * dt;
    const sp = Math.hypot(this.vx, this.vy);
    const cap = speed;
    if (sp > cap) { this.vx = (this.vx / sp) * cap; this.vy = (this.vy / sp) * cap; }
    this.face = Math.atan2(this.vy, this.vx);
  }

  applyMove(mx, my, dt, sprinting) {
    this.sprinting = sprinting && (mx !== 0 || my !== 0);
    const cap = this.speedLimit();
    this.vx += mx * TUNE.accel * dt;
    this.vy += my * TUNE.accel * dt;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > cap) { this.vx = (this.vx / sp) * cap; this.vy = (this.vy / sp) * cap; }
    if (mx !== 0 || my !== 0) this.face = Math.atan2(my, mx);
    this._tick(dt);
  }

  // Friction + stamina + clamp inside the pitch (keepers stay near goal).
  _tick(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.82; this.vy *= 0.82;
    const m = 14;
    this.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.w - m, this.x));
    this.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, this.y));
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - TUNE.staminaDrain * dt);
    else this.stamina = Math.min(TUNE.staminaMax, this.stamina + TUNE.staminaRegen * dt);
    if (this.tackleCd > 0) this.tackleCd -= dt;
    if (this.flash > 0) this.flash -= dt;
  }

  // Idle drift back toward the formation spot.
  hold(dt) { this.steer(this.homeX, this.homeY, dt, TUNE.aiSpeed * 0.55); this._tick(dt); }

  draw(ctx, controlled) {
    const kit = this.team === 'home'
      ? { shirt: '#8e2f32', dark: '#6e2225', trim: '#f6c453' }
      : { shirt: '#1f4e79', dark: '#16395a', trim: '#7ec8e3' };
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 10, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Controlled-player ring.
    if (controlled) {
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.x, this.y, R + 6, 0, Math.PI * 2); ctx.stroke();
    }
    // Body: shirt circle with a trim ring, head, number.
    ctx.fillStyle = this.isKeeper ? (this.team === 'home' ? '#f6c453' : '#ff9f1c') : kit.shirt;
    ctx.strokeStyle = kit.dark;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.x, this.y, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = kit.trim;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.x, this.y, R - 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f6d9a0';
    ctx.beginPath(); ctx.arc(this.x, this.y - 4, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(this.num), this.x, this.y + 8);
    // Facing tick so direction reads at a glance.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(this.x + Math.cos(this.face) * (R - 2), this.y + Math.sin(this.face) * (R - 2));
    ctx.lineTo(this.x + Math.cos(this.face) * (R + 5), this.y + Math.sin(this.face) * (R + 5));
    ctx.stroke();
    // Stamina bar under a gassed player.
    if (this.stamina < TUNE.staminaLow) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(this.x - 14, this.y + R + 5, 28, 4);
      ctx.fillStyle = '#ffb020';
      ctx.fillRect(this.x - 14, this.y + R + 5, 28 * (this.stamina / TUNE.staminaMax), 4);
    }
    if (this.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(this.x, this.y, R, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Build a five-a-side squad for a team, placed in formation.
export function buildSquad(team, names) {
  const players = SQUAD.map((spec, i) => {
    const p = new Player(team, { ...spec, name: team === 'home' ? spec.name : names[i] }, spec.role === 'GK');
    const fx = team === 'home' ? spec.fx : 1 - spec.fx;
    p.setFormationSpot(PITCH.x + PITCH.w * fx, PITCH.y + PITCH.h * spec.fy);
    p.face = team === 'home' ? 0 : Math.PI;
    return p;
  });
  return players;
}
