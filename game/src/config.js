// Core Rush — configuration: every tunable number for the game lives here.
export const CONFIG = {
  width: 1280,
  height: 800,
  // Player drone
  droneRadius: 18,
  droneThrust: 1400,
  droneDrag: 0.92,
  droneMaxSpeed: 420,
  // Pulse blast (mouse click / Space): destroys mines in a radius, costs energy
  pulseRadius: 130,
  pulseCost: 34,
  pulseCooldownMs: 450,
  energyMax: 100,
  energyRegenPerSec: 14,
  // Entities
  coreRadius: 12,
  coreValue: 100,
  mineRadius: 16,
  nearMissRadius: 70,
  nearMissValue: 25,
  // Waves
  coresPerWave: 6,
  minesPerWave: 5,
  waveMineGrowth: 2,
  waveClearBonus: 250,
  // Lives and timing
  startLives: 3,
  invulnerableMs: 2000,
  comboWindowMs: 2500,
  comboStep: 25,
  // Look and feel
  starCount: 140,
  particleCap: 400,
};
