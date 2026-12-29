import { CONFIG } from '../config.js';
import { Player } from './player.js';

export function createInitialState(level) {
  const activeLevel = level ?? {
    id: 1,
    name: 'CALIBRATION CHAMBER',
    width: CONFIG.CANVAS_WIDTH,
    height: CONFIG.CANVAS_HEIGHT,
    targetTemp: 298.0,
    spawn: { x: 480, y: 150 },
    createBars: null,
  };

  const bars = activeLevel.createBars ? activeLevel.createBars() : [];
  const player = new Player(activeLevel.spawn.x, activeLevel.spawn.y);

  return {
    mode: 'playing',
    elapsed: 0,
    timeRemaining: activeLevel.timerSeconds ?? 90,
    bpm: activeLevel.bpm ?? 90,
    beatInterval: 60 / (activeLevel.bpm ?? 90),
    bolometerTemp: 293.15,
    level: activeLevel,
    player,
    bars,
    pulses: [],
  };
}

export function triggerBar(state, index, events) {
  const bar = state.bars[index];
  if (!bar) return;
  bar.energy = 1.0;
  bar.thermal = Math.min(1.0, bar.thermal + 0.35);
  state.pulses.push({
    x: bar.x + bar.width / 2,
    y: bar.y + bar.height / 2,
    radius: 8,
    alpha: 0.9,
  });
  events?.emit('bar:triggered', { index, bar });
}

export function updateState(state, dt, input, camera, events) {
  if (state.mode === 'paused') return;

  state.elapsed += dt;
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);
  state.player.update(dt, input, state.level, events);
  camera?.follow(state.player, dt);

  if (input.pointer.justPressed) {
    const worldPos = camera ? camera.screenToWorld(input.pointer.x, input.pointer.y) : input.pointer;
    for (const bar of state.bars) {
      if (
        worldPos.x >= bar.x &&
        worldPos.x <= bar.x + bar.width &&
        worldPos.y >= bar.y &&
        worldPos.y <= bar.y + bar.height
      ) {
        triggerBar(state, bar.index, events);
        break;
      }
    }
  }

  let totalThermal = 0;
  for (const bar of state.bars) {
    bar.energy = Math.max(0, bar.energy - dt * 2.2);
    bar.thermal = Math.max(0.15, bar.thermal - dt * 0.18);
    totalThermal += bar.thermal;
  }

  const avgThermal = state.bars.length > 0 ? totalThermal / state.bars.length : 0.15;
  state.bolometerTemp = 293.15 + avgThermal * 12.5;

  for (let i = state.pulses.length - 1; i >= 0; i--) {
    const p = state.pulses[i];
    p.radius += dt * 140;
    p.alpha -= dt * 1.4;
    if (p.alpha <= 0) {
      state.pulses.splice(i, 1);
    }
  }
}
