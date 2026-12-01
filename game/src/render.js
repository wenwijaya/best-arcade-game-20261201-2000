// Core Rush — all drawing: arena, drone, cores, mines, particles and HUD.
// The HUD is fixed: SCORE across the top, lives (drones) in the top-left
// corner, WAVE in the top-right, so the required readouts are always visible.
import { CONFIG } from './config.js';
import { PHASE } from './world.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world) {
    const ctx = this.ctx;
    const W = CONFIG.width;
    const H = CONFIG.height;
    this.drawBackground(ctx, world, W, H);
    this.drawCores(ctx, world);
    this.drawMines(ctx, world);
    this.drawParticles(ctx, world);
    if (world.phase === PHASE.PLAYING || world.phase === PHASE.PAUSED) {
      this.drawDrone(ctx, world);
    }
    this.drawPulses(ctx, world);
    this.drawFloaters(ctx, world);
    this.drawHud(ctx, world, W);
    if (world.phase === PHASE.TITLE) this.drawTitle(ctx, world, W, H);
    if (world.phase === PHASE.PAUSED) this.drawPaused(ctx, W, H);
    if (world.phase === PHASE.GAMEOVER) this.drawGameOver(ctx, world, W, H);
  }

  drawBackground(ctx, world, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1030');
    g.addColorStop(0.55, '#0d1b3d');
    g.addColorStop(1, '#12082e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Nebula blobs.
    ctx.globalAlpha = 0.16;
    this.blob(ctx, W * 0.22, H * 0.3, 260, '#274b8f');
    this.blob(ctx, W * 0.8, H * 0.7, 300, '#5b2a86');
    this.blob(ctx, W * 0.65, H * 0.15, 180, '#1d6f6a');
    ctx.globalAlpha = 1;
    // Stars.
    for (const s of world.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(s.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe4ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    // Arena frame and the HUD divider.
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 58, W - 20, H - 68);
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(W, 56);
    ctx.stroke();
  }

  blob(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDrone(ctx, world) {
    const p = world.player;
    const blink = world.invulnerableMs > 0 && Math.floor(world.elapsedMs / 120) % 2 === 0;
    if (blink) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    // Thruster flame.
    if (p.thrusting) {
      const flick = 14 + Math.random() * 10;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-14 - flick, 0);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a chunky salvage drone.
    ctx.fillStyle = '#37e0a0';
    ctx.strokeStyle = '#0b3d2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-12, -14);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit and claw arms.
    ctx.fillStyle = '#e8fff4';
    ctx.beginPath();
    ctx.arc(6, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#37e0a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(20, -16);
    ctx.moveTo(10, 10);
    ctx.lineTo(20, 16);
    ctx.stroke();
    ctx.restore();
  }

  drawCores(ctx, world) {
    for (const c of world.cores) {
      const pulse = 1 + 0.18 * Math.sin(c.phase * 2);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, c.radius * 2.4);
      glow.addColorStop(0, 'rgba(125, 255, 176, 0.55)');
      glow.addColorStop(1, 'rgba(125, 255, 176, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
      // A faceted green crystal.
      ctx.fillStyle = '#7dffb0';
      ctx.strokeStyle = '#1d7a4a';
      ctx.lineWidth = 2;
      const r = c.radius * pulse;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.8, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eafff2';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(r * 0.35, 0);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(-r * 0.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawMines(ctx, world) {
    for (const m of world.mines) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, m.radius * 2.2);
      glow.addColorStop(0, 'rgba(255, 93, 93, 0.4)');
      glow.addColorStop(1, 'rgba(255, 93, 93, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Spiked mine: dark shell, red core, eight spikes.
      ctx.strokeStyle = '#ff5d5d';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * m.radius * 0.7, Math.sin(a) * m.radius * 0.7);
        ctx.lineTo(Math.cos(a) * (m.radius + 7), Math.sin(a) * (m.radius + 7));
        ctx.stroke();
      }
      ctx.fillStyle = '#2b2b3a';
      ctx.strokeStyle = '#ff5d5d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const blink = 0.5 + 0.5 * Math.sin(m.phase * 3);
      ctx.fillStyle = `rgba(255, 60, 60, ${0.55 + 0.45 * blink})`;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.lifeMs / pt.maxMs);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  drawPulses(ctx, world) {
    for (const pu of world.pulses) {
      const a = Math.max(0, pu.lifeMs / pu.maxMs);
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#7dd7ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, pu.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(125, 215, 255, 0.4)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, pu.radius * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, f.lifeMs / f.maxMs);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world, W) {
    // Lives / drones: top-left corner.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#e8fff4';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText('DRONES', 18, 24);
    for (let i = 0; i < Math.max(0, world.lives); i++) {
      this.miniDrone(ctx, 30 + i * 30, 40);
    }
    if (world.lives <= 0 && world.phase !== PHASE.GAMEOVER) {
      ctx.fillStyle = '#ff5d5d';
      ctx.fillText('NONE', 18, 46);
    }
    // Score: across the top, centered.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fa3bf';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText('SCORE', W / 2, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 48);
    // Wave: top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa3bf';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText('WAVE', W - 18, 20);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.fillText(String(world.wave), W - 18, 48);
    // Combo + energy, only while playing.
    if (world.phase === PHASE.PLAYING || world.phase === PHASE.PAUSED) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fa3bf';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText('PULSE ENERGY', 18, 78);
      ctx.fillStyle = '#12303f';
      ctx.fillRect(18, 84, 180, 10);
      ctx.fillStyle = world.energy >= CONFIG.pulseCost ? '#7dd7ff' : '#3a6a86';
      ctx.fillRect(18, 84, 180 * (world.energy / CONFIG.energyMax), 10);
      ctx.strokeStyle = 'rgba(125, 215, 255, 0.5)';
      ctx.strokeRect(18, 84, 180, 10);
      if (world.combo >= 2) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 18px "Segoe UI", sans-serif';
        ctx.fillText(`COMBO x${world.combo}`, W - 18, 92);
      }
    }
    // Transient centre message.
    if (world.messageTimerMs > 0 && world.message) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, world.messageTimerMs / 500);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.fillText(world.message, W / 2, 150);
      ctx.globalAlpha = 1;
    }
  }

  miniDrone(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#37e0a0';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(6, 12, 28, 0.82)';
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();
  }

  drawTitle(ctx, world, W, H) {
    ctx.fillStyle = 'rgba(4, 8, 22, 0.55)';
    ctx.fillRect(0, 56, W, H - 56);
    this.panel(ctx, W / 2 - 360, 150, 720, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 64px "Segoe UI", sans-serif';
    ctx.fillText('CORE RUSH', W / 2, 240);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillText('SALVAGE THE CORES. DODGE THE MINES.', W / 2, 278);
    ctx.fillStyle = '#dfe9ff';
    ctx.font = '18px "Segoe UI", sans-serif';
    const lines = [
      'Pilot your salvage drone through the debris field.',
      'Collect every glowing core to clear the wave —',
      'each wave adds more mines and more cores.',
      'Skim a mine for a NEAR MISS bonus. Click or press',
      'SPACE to fire a pulse blast that shatters nearby mines.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 330 + i * 28));
    ctx.fillStyle = '#7dd7ff';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      CLICK / SPACE — pulse', W / 2, 500);
    ctx.fillText('P — pause      M — mute', W / 2, 528);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    const blink = Math.floor(world.elapsedMs / 450) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', W / 2, 585);
  }

  drawPaused(ctx, W, H) {
    ctx.fillStyle = 'rgba(4, 8, 22, 0.6)';
    ctx.fillRect(0, 56, W, H - 56);
    this.panel(ctx, W / 2 - 200, H / 2 - 70, 400, 140);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Segoe UI", sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 8);
    ctx.fillStyle = '#8fa3bf';
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText('Press P to resume', W / 2, H / 2 + 32);
  }

  drawGameOver(ctx, world, W, H) {
    ctx.fillStyle = 'rgba(8, 4, 12, 0.62)';
    ctx.fillRect(0, 56, W, H - 56);
    this.panel(ctx, W / 2 - 330, 170, 660, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 56px "Segoe UI", sans-serif';
    ctx.fillText('GAME OVER', W / 2, 250);
    ctx.fillStyle = '#8fa3bf';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px "Segoe UI", sans-serif';
    ctx.fillText(String(world.score), W / 2, 368);
    ctx.fillStyle = '#dfe9ff';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText(`Reached WAVE ${world.wave}  •  ${world.coresCollected} cores salvaged`, W / 2, 420);
    ctx.fillText(`${world.minesDestroyed} mines shattered  •  ${world.nearMisses} near misses  •  best combo x${world.bestCombo}`, W / 2, 452);
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    const blink = Math.floor(world.elapsedMs / 450) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO FLY AGAIN', W / 2, 560);
  }
}
