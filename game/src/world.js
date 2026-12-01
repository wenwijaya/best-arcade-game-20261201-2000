// Core Rush — game world: state machine, entities, physics, scoring.
// The salvage drone drifts through a debris field, collecting glowing cores
// while dodging mines. Every core in a wave must be collected to open the
// next wave; mines multiply as waves climb. A near miss pays a risk bonus.
import { CONFIG } from './config.js';
import { makeRandom, freshSeed } from './random.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAMEOVER: 'gameover',
};

export class World {
  constructor(sounds) {
    this.sounds = sounds;
    this.rng = makeRandom(freshSeed());
    this.phase = PHASE.TITLE;
    this.score = 0;
    this.lives = CONFIG.startLives;
    this.wave = 1;
    this.combo = 0;
    this.comboTimerMs = 0;
    this.energy = CONFIG.energyMax;
    this.pulseCooldownMs = 0;
    this.invulnerableMs = 0;
    this.elapsedMs = 0;
    this.bestCombo = 0;
    this.coresCollected = 0;
    this.minesDestroyed = 0;
    this.nearMisses = 0;
    this.message = '';
    this.messageTimerMs = 0;
    this.stars = [];
    this.resetEntities();
    this.buildStarfield(freshSeed());
  }

  buildStarfield(seed) {
    const r = makeRandom(seed);
    this.stars = [];
    for (let i = 0; i < CONFIG.starCount; i++) {
      this.stars.push({
        x: r.range(0, CONFIG.width),
        y: r.range(0, CONFIG.height),
        size: r.range(0.6, 2.2),
        twinkle: r.range(0, Math.PI * 2),
        speed: r.range(0.2, 0.9),
      });
    }
  }

  resetEntities() {
    this.player = {
      x: CONFIG.width / 2,
      y: CONFIG.height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: CONFIG.droneRadius,
      thrusting: false,
    };
    this.cores = [];
    this.mines = [];
    this.particles = [];
    this.floaters = [];
    this.pulses = [];
  }

  startGame(seed) {
    this.rng = makeRandom(seed === undefined ? freshSeed() : seed);
    this.score = 0;
    this.lives = CONFIG.startLives;
    this.wave = 1;
    this.combo = 0;
    this.comboTimerMs = 0;
    this.energy = CONFIG.energyMax;
    this.pulseCooldownMs = 0;
    this.invulnerableMs = 0;
    this.elapsedMs = 0;
    this.bestCombo = 0;
    this.coresCollected = 0;
    this.minesDestroyed = 0;
    this.nearMisses = 0;
    this.resetEntities();
    this.spawnWave();
    this.phase = PHASE.PLAYING;
    this.showMessage('WAVE 1 — COLLECT ALL CORES');
    this.sounds.startMusic();
  }

  spawnWave() {
    const coreCount = CONFIG.coresPerWave + Math.floor((this.wave - 1) / 2);
    const mineCount = CONFIG.minesPerWave + (this.wave - 1) * CONFIG.waveMineGrowth;
    for (let i = 0; i < coreCount; i++) this.cores.push(this.spawnAtEdge('core'));
    for (let i = 0; i < mineCount; i++) this.mines.push(this.spawnAtEdge('mine'));
  }

  spawnAtEdge(kind) {
    // Keep spawns away from the drone so a wave never opens on top of it.
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 40; tries++) {
      x = this.rng.range(60, CONFIG.width - 60);
      y = this.rng.range(90, CONFIG.height - 60);
      const d = Math.hypot(x - this.player.x, y - this.player.y);
      if (d > 180) break;
    }
    const angle = this.rng.angle();
    const speed = kind === 'core' ? this.rng.range(12, 42) : this.rng.range(8, 30);
    return {
      kind,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: kind === 'core' ? CONFIG.coreRadius : CONFIG.mineRadius,
      spin: this.rng.range(-1.6, 1.6),
      rot: this.rng.angle(),
      phase: this.rng.angle(),
      grazed: false,
    };
  }

  showMessage(text) {
    this.message = text;
    this.messageTimerMs = 2200;
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || '#ffffff', lifeMs: 1100, maxMs: 1100 });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= CONFIG.particleCap) return;
      const a = this.rng.angle();
      const s = this.rng.range(speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        lifeMs: this.rng.range(300, 800),
        maxMs: 800,
        size: this.rng.range(2, 5),
        color,
      });
    }
  }

  firePulse() {
    if (this.phase !== PHASE.PLAYING) return;
    if (this.pulseCooldownMs > 0 || this.energy < CONFIG.pulseCost) return;
    this.energy -= CONFIG.pulseCost;
    this.pulseCooldownMs = CONFIG.pulseCooldownMs;
    this.pulses.push({ x: this.player.x, y: this.player.y, radius: 8, max: CONFIG.pulseRadius, lifeMs: 320, maxMs: 320 });
    this.sounds.pulse();
    let hits = 0;
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) <= CONFIG.pulseRadius + m.radius) {
        this.burst(m.x, m.y, '#ff9d45', 22, 260);
        this.mines.splice(i, 1);
        this.minesDestroyed += 1;
        hits += 1;
        this.addScore(50, m.x, m.y, '#ff9d45');
      }
    }
    if (hits === 0) this.addFloater(this.player.x, this.player.y - 34, 'NO TARGET', '#8fa3bf');
  }

  addScore(base, x, y, color) {
    this.combo += 1;
    this.comboTimerMs = CONFIG.comboWindowMs;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const bonus = (this.combo - 1) * CONFIG.comboStep;
    const total = base + bonus;
    this.score += total;
    this.addFloater(x, y, `+${total}`, color || '#7dffb0');
  }

  loseLife() {
    this.lives -= 1;
    this.combo = 0;
    this.comboTimerMs = 0;
    this.burst(this.player.x, this.player.y, '#ff5d5d', 40, 340);
    this.sounds.explosion();
    if (this.lives <= 0) {
      this.phase = PHASE.GAMEOVER;
      this.sounds.stopMusic();
      this.sounds.gameOver();
    } else {
      this.invulnerableMs = CONFIG.invulnerableMs;
      this.player.x = CONFIG.width / 2;
      this.player.y = CONFIG.height / 2;
      this.player.vx = 0;
      this.player.vy = 0;
      this.showMessage(this.lives === 1 ? 'LAST DRONE — FLY CAREFUL' : `${this.lives} DRONES LEFT`);
    }
  }

  update(dtMs, input) {
    this.elapsedMs += dtMs;
    for (const s of this.stars) {
      s.twinkle += dtMs / 1000;
      s.y += s.speed * (dtMs / 1000) * 6;
      if (s.y > CONFIG.height) s.y = 0;
    }
    if (this.messageTimerMs > 0) this.messageTimerMs -= dtMs;
    this.updateParticles(dtMs);
    if (this.phase !== PHASE.PLAYING) return;

    const dt = dtMs / 1000;
    const p = this.player;

    // Steering: keyboard thrust; the nose follows the mouse when it is over the canvas.
    const t = input.thrustVector();
    p.vx += t.x * CONFIG.droneThrust * dt;
    p.vy += t.y * CONFIG.droneThrust * dt;
    p.thrusting = t.x !== 0 || t.y !== 0;
    const drag = Math.pow(CONFIG.droneDrag, dtMs / 16.7);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > CONFIG.droneMaxSpeed) {
      p.vx = (p.vx / speed) * CONFIG.droneMaxSpeed;
      p.vy = (p.vy / speed) * CONFIG.droneMaxSpeed;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    // Bounce softly off the arena walls.
    if (p.x < p.radius + 8) { p.x = p.radius + 8; p.vx = Math.abs(p.vx) * 0.6; }
    if (p.x > CONFIG.width - p.radius - 8) { p.x = CONFIG.width - p.radius - 8; p.vx = -Math.abs(p.vx) * 0.6; }
    if (p.y < 64 + p.radius) { p.y = 64 + p.radius; p.vy = Math.abs(p.vy) * 0.6; }
    if (p.y > CONFIG.height - p.radius - 8) { p.y = CONFIG.height - p.radius - 8; p.vy = -Math.abs(p.vy) * 0.6; }
    if (input.mouseInside) {
      p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
    } else if (speed > 30) {
      p.angle = Math.atan2(p.vy, p.vx);
    }

    if (this.pulseCooldownMs > 0) this.pulseCooldownMs -= dtMs;
    if (this.invulnerableMs > 0) this.invulnerableMs -= dtMs;
    if (this.comboTimerMs > 0) {
      this.comboTimerMs -= dtMs;
      if (this.comboTimerMs <= 0) this.combo = 0;
    }
    this.energy = Math.min(CONFIG.energyMax, this.energy + CONFIG.energyRegenPerSec * dt);

    if (input.clicked || input.wasPressed(' ')) this.firePulse();

    this.drift(this.cores, dt);
    this.drift(this.mines, dt);
    this.checkPickups();
    this.checkMines();

    if (this.cores.length === 0 && this.phase === PHASE.PLAYING) {
      const bonus = CONFIG.waveClearBonus + this.wave * 50;
      this.score += bonus;
      this.addFloater(p.x, p.y - 40, `WAVE BONUS +${bonus}`, '#ffd166');
      this.wave += 1;
      this.showMessage(`WAVE ${this.wave} — MORE MINES, MORE CORES`);
      this.sounds.waveClear();
      this.spawnWave();
    }
  }

  drift(list, dt) {
    for (const e of list) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.rot += e.spin * dt;
      e.phase += dt * 2;
      if (e.x < 30 || e.x > CONFIG.width - 30) e.vx *= -1;
      if (e.y < 80 || e.y > CONFIG.height - 30) e.vy *= -1;
      e.x = Math.max(24, Math.min(CONFIG.width - 24, e.x));
      e.y = Math.max(76, Math.min(CONFIG.height - 24, e.y));
    }
  }

  checkPickups() {
    const p = this.player;
    for (let i = this.cores.length - 1; i >= 0; i--) {
      const c = this.cores[i];
      if (Math.hypot(c.x - p.x, c.y - p.y) <= c.radius + p.radius) {
        this.cores.splice(i, 1);
        this.coresCollected += 1;
        this.addScore(CONFIG.coreValue, c.x, c.y);
        this.burst(c.x, c.y, '#7dffb0', 16, 200);
        this.sounds.pickup(this.combo);
      }
    }
  }

  checkMines() {
    const p = this.player;
    for (const m of this.mines) {
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d <= m.radius + p.radius) {
        if (this.invulnerableMs > 0) continue;
        this.mines.splice(this.mines.indexOf(m), 1);
        this.loseLife();
        return;
      }
      // Near miss: skim a mine without touching it for a risk bonus.
      if (!m.grazed && d <= CONFIG.nearMissRadius && d > m.radius + p.radius) {
        m.grazed = true;
        this.nearMisses += 1;
        this.score += CONFIG.nearMissValue;
        this.addFloater(p.x, p.y - 30, `NEAR MISS +${CONFIG.nearMissValue}`, '#ffd166');
        this.sounds.nearMiss();
      }
      if (d > CONFIG.nearMissRadius + 60) m.grazed = false;
    }
  }

  updateParticles(dtMs) {
    const dt = dtMs / 1000;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.lifeMs -= dtMs;
      if (pt.lifeMs <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y -= 34 * dt;
      f.lifeMs -= dtMs;
      if (f.lifeMs <= 0) this.floaters.splice(i, 1);
    }
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pu = this.pulses[i];
      pu.lifeMs -= dtMs;
      pu.radius = pu.max * (1 - pu.lifeMs / pu.maxMs);
      if (pu.lifeMs <= 0) this.pulses.splice(i, 1);
    }
  }

  // Deterministic scenes for screenshots (?shot=play / ?shot=end).
  // Uses a fixed seed so the render is reproducible.
  applyShotMode(mode) {
    if (mode === 'play') {
      this.startGame(20261201);
      // Pre-play: drift the drone toward a core and bank some score.
      this.score = 1240;
      this.wave = 3;
      this.combo = 4;
      this.player.x = 560;
      this.player.y = 380;
      this.player.vx = 120;
      this.player.vy = -40;
      this.player.angle = -0.4;
      this.showMessage('WAVE 3 — COLLECT ALL CORES');
      this.burst(700, 330, '#7dffb0', 10, 120);
      this.addFloater(700, 330, '+100', '#7dffb0');
    } else if (mode === 'end') {
      this.startGame(20261201);
      this.score = 4870;
      this.wave = 5;
      this.coresCollected = 31;
      this.minesDestroyed = 9;
      this.nearMisses = 12;
      this.bestCombo = 7;
      this.lives = 0;
      this.phase = PHASE.GAMEOVER;
      this.message = '';
      this.messageTimerMs = 0;
      this.burst(640, 400, '#ff5d5d', 30, 260);
    }
  }
}
