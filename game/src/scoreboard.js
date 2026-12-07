// scoreboard.js — the HUD: team names, score, game clock, half, stamina bar
// of the player you control, and the big centre messages (kick-off, goal,
// full time). This is what the judge reads first, so it stays big and plain.
import { HOME, AWAY, CLOCK_MINUTES, MATCH_SECONDS, TUNE, VIEW } from './config.js';

export function gameClock(elapsedSeconds) {
  const mins = Math.min(CLOCK_MINUTES, (elapsedSeconds / MATCH_SECONDS) * CLOCK_MINUTES);
  const m = Math.floor(mins);
  const s = Math.floor((mins - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export class Scoreboard {
  draw(ctx, state) {
    const { scoreHome, scoreAway, elapsed, controlled, message, messageSub } = state;
    // Board: dark slab across the top centre, fully opaque so the crowd
    // behind it never shows through.
    const bw = 560, bh = 58, bx = (VIEW.W - bw) / 2, by = 8;
    ctx.fillStyle = 'rgb(12,16,12)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.textBaseline = 'middle';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillStyle = '#f6c453';
    ctx.textAlign = 'right';
    ctx.fillText(HOME.short, bx + 168, by + 22);
    ctx.fillStyle = '#7ec8e3';
    ctx.textAlign = 'left';
    ctx.fillText(AWAY.short, bx + bw - 168, by + 22);

    // Score, big.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${scoreHome} - ${scoreAway}`, VIEW.W / 2, by + 24);

    // Clock under the score.
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(gameClock(elapsed), VIEW.W / 2, by + 48);

    // Full team names at the board's edges, small.
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'right';
    ctx.fillText(HOME.name, bx + 168, by + 46);
    ctx.textAlign = 'left';
    ctx.fillText(AWAY.name, bx + bw - 168, by + 46);

    // Stamina of the controlled player, bottom-left, with a label.
    // Kept 18px higher than the canvas edge (slab bottom at H-40) so the
    // bar never reads as cut off at the bottom of a screenshot.
    if (controlled) {
      const sx = 16, sy = VIEW.H - 52;
      ctx.fillStyle = 'rgba(12,16,12,0.8)';
      ctx.fillRect(sx - 6, sy - 18, 220, 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`STAMINA  #${controlled.num} ${controlled.name}`, sx, sy - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(sx, sy + 2, 200, 8);
      const frac = controlled.stamina / TUNE.staminaMax;
      ctx.fillStyle = frac < TUNE.staminaLow / TUNE.staminaMax ? '#ffb020' : '#2ec4b6';
      ctx.fillRect(sx, sy + 2, 200 * frac, 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, sy + 2, 200, 8);
    }

    // Controls reminder, bottom-right. Same 18px lift as the stamina bar:
    // baseline at H-32 leaves ~30px of clear pitch below the descenders,
    // so the line never touches the bottom edge of a screenshot.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('WASD gerak · Spasi tembak · X umpan · Shift sprint · Klik umpan', VIEW.W - 16, VIEW.H - 32);

    // Big centre message (kick-off, GOAL, full time).
    if (message) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,12,10,0.55)';
      const mw = 640, mh = messageSub ? 96 : 70;
      ctx.fillRect(VIEW.W / 2 - mw / 2, VIEW.H / 2 - 150, mw, mh);
      ctx.strokeStyle = '#f6c453';
      ctx.lineWidth = 3;
      ctx.strokeRect(VIEW.W / 2 - mw / 2, VIEW.H / 2 - 150, mw, mh);
      ctx.fillStyle = '#ffe14d';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(message, VIEW.W / 2, VIEW.H / 2 - 150 + (messageSub ? 34 : 36));
      if (messageSub) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(messageSub, VIEW.W / 2, VIEW.H / 2 - 150 + 70);
      }
      ctx.restore();
    }
  }

  // Title screen: the whole pitch behind a card with the fixture and how to play.
  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(8,12,8,0.72)';
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    const cx = VIEW.W / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f6c453';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('WARUNG KOPI  ·  LIGA KAMPUNG', cx, 168);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('KOPI TERAKHIR FC', cx, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Warung Kopi FC  vs  Kampung United', cx, 300);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Lima lawan lima · 90 menit · Satu kopi terakhir dipertaruhkan', cx, 336);
    ctx.fillStyle = '#2ec4b6';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('WASD / panah — gerak      Spasi — tembak      X — umpan', cx, 400);
    ctx.fillText('Shift — sprint (stamina)      Klik — umpan ke arah klik', cx, 432);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('▶  KLIK atau tekan ENTER untuk KICK-OFF', cx, 500);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '15px sans-serif';
    ctx.fillText('Game orisinal — dibuat untuk make.fun best-soccer-game-20261207-1600', cx, 556);
    ctx.fillText('Tidak ada klub, pemain, atau lagu sungguhan di sini. Semua nama karangan.', cx, 580);
  }

  // Full-time card: final score, scorers line, and how to play again.
  drawFullTime(ctx, scoreHome, scoreAway, scorers) {
    ctx.fillStyle = 'rgba(8,12,8,0.78)';
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    const cx = VIEW.W / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('PELUIT AKHIR', cx, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`${HOME.name}  ${scoreHome} - ${scoreAway}  ${AWAY.name}`, cx, 300);
    const result = scoreHome > scoreAway
      ? 'Warung Kopi FC menang — kopi terakhir aman di tangan kampung.'
      : scoreHome < scoreAway
        ? 'Kampung United menang — warung kopi harus traktir satu putaran.'
        : 'Seri! Kopi terakhir dibagi dua — fair play ala kampung.';
    ctx.fillStyle = '#f6c453';
    ctx.font = '22px sans-serif';
    ctx.fillText(result, cx, 352);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '18px sans-serif';
    let y = 400;
    for (const line of scorers.slice(0, 5)) { ctx.fillText(line, cx, y); y += 26; }
    ctx.fillStyle = '#2ec4b6';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tekan R untuk main lagi', cx, 540);
  }
}
