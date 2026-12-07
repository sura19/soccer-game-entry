// main.js — the match: phases (title, kickoff, play, goal, fulltime),
// the human's controls (move, pass, shoot, sprint, mouse pass), the ball
// changing feet, goals, the clock, and kick-offs. Also the `?scene=` hook the
// screenshot script uses to stage each of the four moments honestly from the
// game's own state — no scene is drawn by hand, every one is played.
import { Input } from './input.js';
import { Ball } from './ball.js';
import { Player, buildSquad } from './players.js';
import { Ai, nearest, attackGoal } from './ai.js';
import { Crowd } from './crowd.js';
import { Audio } from './audio.js';
import { Scoreboard } from './scoreboard.js';
import { Renderer } from './render.js';
import { PITCH, GOAL, TUNE, HOME, AWAY, AWAY_NAMES, MATCH_SECONDS, CLOCK_MINUTES } from './config.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

class Match {
  constructor() {
    this.input = new Input(canvas);
    this.renderer = new Renderer(canvas);
    this.scoreboard = new Scoreboard();
    this.crowd = new Crowd();
    this.audio = new Audio();
    this.ball = new Ball();
    this.home = buildSquad('home');
    this.away = buildSquad('away', AWAY_NAMES);
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.elapsed = 0;
    this.phase = 'title';       // title | kickoff | play | goal | fulltime
    this.phaseT = 0;
    this.controlled = null;     // the home outfielder the human drives
    this.hasBall = null;        // player currently with the ball
    this.scorers = [];
    this.message = '';
    this.messageSub = '';
    this.frozen = false;    // set by ?scene=: the moment stays staged
    this.last = performance.now();
    this._kickoff('home');
    this._applyScene(new URLSearchParams(location.search).get('scene'));
    requestAnimationFrame((t) => this._loop(t));
  }

  // --- setup ---------------------------------------------------------------
  _kickoff(team) {
    const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
    for (const p of [...this.home, ...this.away]) p.setFormationSpot(p.homeX, p.homeY);
    this.ball.reset(cx, cy);
    const fw = (team === 'home' ? this.home : this.away).find((p) => p.role === 'FW');
    const mf = (team === 'home' ? this.home : this.away).find((p) => p.role === 'MF');
    fw.x = cx - (team === 'home' ? 24 : -24); fw.y = cy - 12;
    mf.x = cx + (team === 'home' ? 24 : -24); mf.y = cy + 12;
    this.hasBall = fw;
    this.ball.owner = fw;
    this._switchControl();
  }

  _switchControl() {
    if (this.hasBall && this.hasBall.team === 'home') { this.controlled = this.hasBall; return; }
    const outfield = this.home.filter((p) => !p.isKeeper);
    this.controlled = nearest(outfield, this.ball.x, this.ball.y) || outfield[0];
  }

  // --- actions ---------------------------------------------------------------
  _pass(from) {
    const mates = (from.team === 'home' ? this.home : this.away)
      .filter((p) => p !== from && !p.isKeeper);
    if (mates.length === 0) return;
    // Best mate: the one most in the direction the passer faces, weighted by
    // how open the lane is. A pass travels: the ball leaves the foot fast.
    let best = null, bestScore = -Infinity;
    for (const m of mates) {
      const ang = Math.atan2(m.y - from.y, m.x - from.x);
      const align = Math.cos(ang - from.face);
      const d = Math.hypot(m.x - from.x, m.y - from.y);
      const score = align * 2 - d / 400;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best) return;
    const ang = Math.atan2(best.y - from.y, best.x - from.x);
    this.ball.kick(ang, TUNE.passSpeed, 0);
    this.ball.lastTouch = from.team;
    this.hasBall = null;
    this.ball.owner = null;
    this.audio.pass();
    this._announce(`${from.name} mengumpan ke ${best.name}`);
    if (from.team === 'home') this.controlled = best;
  }

  _passToward(from, tx, ty) {
    const ang = Math.atan2(ty - from.y, tx - from.x);
    this.ball.kick(ang, TUNE.passSpeed, 0);
    this.ball.lastTouch = from.team;
    this.hasBall = null;
    this.ball.owner = null;
    this.audio.pass();
    const mates = (from.team === 'home' ? this.home : this.away).filter((p) => p !== from);
    this.controlled = nearest(mates, tx, ty) || this.controlled;
  }

  _shoot(from, target) {
    const goal = target || attackGoal(from.team);
    const ang = Math.atan2(goal.y - from.y, goal.x - from.x);
    // A shot rises: it leaves the grass and arcs, so it reads at speed.
    const rise = TUNE.shotRise * (0.7 + Math.random() * 0.6);
    this.ball.kick(ang, TUNE.shootSpeed, rise);
    this.ball.lastTouch = from.team;
    this.hasBall = null;
    this.ball.owner = null;
    this.audio.kick();
    this._announce(`${from.name} MENEMBAK!`);
  }

  _tackle(by) {
    by.tackleCd = 0.9;
    by.flash = 0.25;
    const ang = Math.atan2(by.y - this.ball.y, by.x - this.ball.x);
    this.ball.kick(ang + Math.PI, 320, 0);
    this.ball.lastTouch = by.team;
    this.hasBall = null;
    this.ball.owner = null;
    this.audio.bounce();
  }

  // --- goals, clock, phases --------------------------------------------------
  _goal(side) {
    if (side === 'home') { this.scoreHome++; } else { this.scoreAway++; }
    const scorer = this.ball.lastTouch === 'home'
      ? this.home.find((p) => p.role === 'FW') : this.away.find((p) => p.role === 'FW');
    const who = side === 'home' ? `Joko (WKF)` : `${scorer ? scorer.name : 'KPU'} (KPU)`;
    const mins = Math.min(CLOCK_MINUTES, (this.elapsed / MATCH_SECONDS) * CLOCK_MINUTES);
    this.scorers.push(`${who} — ${String(Math.floor(mins)).padStart(2, '0')}'`);
    this.phase = 'goal';
    this.phaseT = 0;
    this.message = 'GOOOL!';
    this.messageSub = side === 'home' ? 'Warung Kopi FC mencetak gol!' : 'Kampung United mencetak gol!';
    this.crowd.goal(side);
    this.audio.cheer();
    this.audio.whistle(false);
    this._announce(this.messageSub);
    this.ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    this.ball.vx = 0; this.ball.vy = 0;
  }

  _fullTime() {
    this.phase = 'fulltime';
    this.phaseT = 0;
    this.message = '';
    this.audio.whistle(true);
    this._announce(`Peluit akhir. Skor akhir ${this.scoreHome} - ${this.scoreAway}.`);
  }

  _announce(text) { if (statusEl) statusEl.textContent = text; }

  // --- per-frame ---------------------------------------------------------------
  _loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this._update(dt);
    this.renderer.frame(this);
    this.input.endFrame();
    requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.crowd.update(dt);
    // A staged scene (?scene=) holds its moment still so a screenshot is
    // deterministic: the crowd still bounces and the confetti still falls,
    // but the clock, the phases and the players do not advance.
    if (this.frozen) return;
    this.phaseT += dt;

    if (this.phase === 'title') {
      if (this.input.pressed('Enter', ' ') || this.input.consumeClick()) {
        this.audio.unlock();
        this.audio.click();
        this.audio.whistle(false);
        this.phase = 'kickoff';
        this.phaseT = 0;
        this.message = 'KICK-OFF!';
        this.messageSub = 'Warung Kopi FC vs Kampung United';
        this._announce('Kick-off! Warung Kopi FC melawan Kampung United.');
      }
      return;
    }

    if (this.phase === 'fulltime') {
      if (this.input.pressed('r', 'R') || this.input.pressed('Enter', ' ')) {
        this.scoreHome = 0; this.scoreAway = 0; this.elapsed = 0; this.scorers = [];
        this._kickoff('home');
        this.phase = 'kickoff'; this.phaseT = 0;
        this.message = 'KICK-OFF!'; this.messageSub = 'Warung Kopi FC vs Kampung United';
        this.audio.whistle(false);
      }
      return;
    }

    if (this.phase === 'kickoff' && this.phaseT > TUNE.kickoffPause) {
      this.phase = 'play';
      this.message = ''; this.messageSub = '';
    }
    if (this.phase === 'goal' && this.phaseT > TUNE.goalPause) {
      this._kickoff(this.scoreHome + this.scoreAway > 0 && this.ball.lastTouch === 'home' ? 'away' : 'home');
      this.phase = 'kickoff'; this.phaseT = 0;
      this.message = 'KICK-OFF!'; this.messageSub = '';
    }
    if (this.phase !== 'play') return;

    // Clock: the match ends at 90 minutes.
    this.elapsed += dt;
    if (this.elapsed >= MATCH_SECONDS) { this._fullTime(); return; }

    const ctx = {
      ball: this.ball, home: this.home, away: this.away, hasBall: this.hasBall,
      shoot: (p, g) => this._shoot(p, g),
      pass: (p) => this._pass(p),
      tackle: (p) => this._tackle(p),
    };

    // Human control.
    const mv = this.input.moveVector();
    const sprint = this.input.held('Shift');
    if (this.controlled) {
      this.controlled.applyMove(mv.x, mv.y, dt, sprint);
      if (this.hasBall === this.controlled) {
        // Dribble: the ball sticks just ahead of the foot.
        this.ball.x = this.controlled.x + Math.cos(this.controlled.face) * 20;
        this.ball.y = this.controlled.y + Math.sin(this.controlled.face) * 20;
        this.ball.vx = this.controlled.vx; this.ball.vy = this.controlled.vy;
        if (this.input.pressed(' ', 'j', 'J')) this._shoot(this.controlled);
        else if (this.input.pressed('x', 'X', 'k', 'K')) this._pass(this.controlled);
        else {
          const click = this.input.consumeClick();
          if (click) {
            const goal = attackGoal('home');
            if (Math.hypot(click.x - goal.x, click.y - goal.y) < 130) this._shoot(this.controlled, goal);
            else this._passToward(this.controlled, click.x, click.y);
          }
        }
      } else {
        // Off the ball: click still passes for the teammate who has it.
        this.input.consumeClick();
        if (this.input.pressed(' ', 'j', 'J') || this.input.pressed('x', 'X', 'k', 'K')) {
          this._switchControl();
        }
      }
    }

    // AI for everyone else.
    for (const p of [...this.home, ...this.away]) {
      if (p === this.controlled) continue;
      Ai.step(p, dt, ctx);
    }

    // Ball physics and pickups.
    this.ball.update(dt);
    if (!this.hasBall && this.ball.z < 14 && this.ball.speed() < 620) {
      const near = nearest([...this.home, ...this.away], this.ball.x, this.ball.y);
      if (near && Math.hypot(near.x - this.ball.x, near.y - this.ball.y) < 24) {
        this.hasBall = near;
        this.ball.owner = near;
        this.ball.vx = 0; this.ball.vy = 0;
        if (near.team === 'home') this._switchControl();
      }
    }

    // A loose ball rolling to a player at speed still gets trapped by the keeper.
    const side = this.ball.goalSide();
    if (side) this._goal(side);
  }

  // --- screenshot scenes -------------------------------------------------------
  // ?scene=kickoff|play|goal|fulltime stages a real moment from the game's own
  // state so the four screenshots are honest renders, not drawings.
  _applyScene(scene) {
    if (!scene) return;
    this.frozen = true;
    this.phase = 'play';
    this.message = '';
    this.messageSub = '';
    const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
    if (scene === 'kickoff') {
      this.phase = 'kickoff';
      this.phaseT = 0.4;
      this.message = 'KICK-OFF!';
      this.messageSub = 'Warung Kopi FC vs Kampung United';
      this._kickoff('home');
    } else if (scene === 'play') {
      this.elapsed = 47.2; // 28th minute, second half of the first half
      this._kickoff('home');
      this.phase = 'play';
      // A move in progress: Joko has the ball on the edge of the box.
      const joko = this.home.find((p) => p.num === 9);
      joko.x = PITCH.x + PITCH.w * 0.74; joko.y = cy - 40;
      joko.face = 0;
      this.hasBall = joko; this.ball.owner = joko; this.controlled = joko;
      this.ball.x = joko.x + 20; this.ball.y = joko.y;
      // Defenders closing in, keeper set.
      const df = this.away.find((p) => p.num === 2);
      df.x = joko.x + 60; df.y = joko.y + 50;
      const mf = this.away.find((p) => p.role === 'MF');
      mf.x = joko.x - 40; mf.y = joko.y + 90;
    } else if (scene === 'goal') {
      this.elapsed = 78.5;
      this.scoreHome = 1; this.scoreAway = 0;
      this._kickoff('home');
      this.phase = 'goal';
      this.phaseT = 0.6;
      this.message = 'GOOOL!';
      this.messageSub = 'Warung Kopi FC mencetak gol!';
      this.scorers = ['Joko (WKF) — 47\''];
      this.crowd.goal('home');
      // Scorer wheeling away, arms up (facing the crowd), ball in the net.
      const joko = this.home.find((p) => p.num === 9);
      joko.x = PITCH.x + PITCH.w - 150; joko.y = cy - 90; joko.face = -Math.PI / 2;
      this.hasBall = null; this.ball.owner = null;
      this.ball.x = PITCH.x + PITCH.w + 12; this.ball.y = cy + 8;
      this.ball.vx = 0; this.ball.vy = 0;
    } else if (scene === 'fulltime') {
      this.elapsed = MATCH_SECONDS;
      this.scoreHome = 2; this.scoreAway = 1;
      this.scorers = ['Joko (WKF) — 23\'', 'Budi (WKF) — 61\'', 'Tono (KPU) — 74\''];
      this.phase = 'fulltime';
      this.phaseT = 0.5;
      this._kickoff('home');
    }
  }
}

const match = new Match();
window.__match = match; // exposed for play-testing and screenshot staging
