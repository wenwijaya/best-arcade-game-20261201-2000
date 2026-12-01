// Core Rush — bootstrap and main loop.
// Modes from the URL: ?shot=start (title screen), ?shot=play (mid-play),
// ?shot=end (game-over screen). Screenshot mode is deterministic: it uses a
// fixed seed and pre-plays a scene so a still frame shows real gameplay.
// Without a shot parameter the game starts on the title screen.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World, PHASE } from './world.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World(sounds);
const renderer = new Renderer(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot === 'play' || shot === 'end') {
  world.applyShotMode(shot);
  // Keep the play shot lively: advance a few frames so particles show.
  if (shot === 'play') {
    for (let i = 0; i < 12; i++) world.update(16.7, input);
  }
}

let lastMs = performance.now();

function frame(nowMs) {
  const dtMs = Math.min(50, nowMs - lastMs);
  lastMs = nowMs;

  // Global keys.
  if (input.wasPressed('m')) {
    const muted = sounds.toggleMute();
    world.showMessage(muted ? 'SOUND OFF' : 'SOUND ON');
  }
  if (input.wasPressed('enter') || input.clicked) {
    sounds.unlock();
    if (world.phase === PHASE.TITLE || world.phase === PHASE.GAMEOVER) {
      world.startGame();
      // The click that started the game must not also fire a pulse.
      input.clicked = false;
    }
  }
  if (input.wasPressed('p') && world.phase === PHASE.PLAYING) {
    world.phase = PHASE.PAUSED;
    sounds.stopMusic();
  } else if (input.wasPressed('p') && world.phase === PHASE.PAUSED) {
    world.phase = PHASE.PLAYING;
    sounds.startMusic();
  }
  if (input.wasPressed(' ') && world.phase === PHASE.TITLE) sounds.unlock();

  world.update(dtMs, input);
  renderer.draw(world);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
