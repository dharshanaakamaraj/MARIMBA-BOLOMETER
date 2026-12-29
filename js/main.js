import { CONFIG } from './config.js';
import { EventBus } from './engine/events.js';
import { GameLoop } from './engine/loop.js';
import { InputHandler } from './engine/input.js';
import { Camera } from './engine/camera.js';
import { LevelManager } from './game/levels.js';
import { createInitialState, spawnThermalWave, triggerBar, updateState } from './game/state.js';
import { Renderer } from './game/renderer.js';

function init() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Game canvas #game-canvas not found');
  }

  canvas.width = CONFIG.CANVAS_WIDTH;
  canvas.height = CONFIG.CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  const events = new EventBus();
  const input = new InputHandler(canvas, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
  const levelManager = new LevelManager();
  let state = createInitialState(levelManager.getCurrentLevel());
  const camera = new Camera(
    CONFIG.CANVAS_WIDTH,
    CONFIG.CANVAS_HEIGHT,
    state.level.width,
    state.level.height
  );
  const renderer = new Renderer(ctx);

  const selectLevel = (level) => {
    state = createInitialState(level);
    camera.setWorldBounds(level.width, level.height);
    camera.snapTo(state.player);
    events.emit('level:changed', level);
  };

  const selectorEl = document.getElementById('level-selector');
  if (selectorEl) {
    for (const lvl of levelManager.getAllLevels()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `L${lvl.id}`;
      btn.title = `${lvl.name} (${lvl.timerSeconds}s, ${lvl.bpm} BPM)`;
      btn.style.cssText =
        'margin:0 3px;padding:2px 6px;background:#131822;color:#e6edf7;border:1px solid #252e3f;cursor:pointer;font:inherit;';
      btn.addEventListener('click', () => {
        const selected = levelManager.selectLevelById(lvl.id);
        if (selected) selectLevel(selected);
      });
      selectorEl.appendChild(btn);
    }
  }

  events.on('bar:triggered', () => {
    camera.shake(2.5, 0.1);
  });

  events.on('player:fire', ({ x, y, angle }) => {
    spawnThermalWave(state, x, y, angle, state.pitchSystem.getActivePitch());
  });

  events.on('player:strike', ({ x, y }) => {
    for (const bar of state.bars) {
      const cx = bar.x + bar.width / 2;
      const cy = bar.y + bar.height / 2;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= Math.max(bar.width, bar.height) * 0.75) {
        triggerBar(state, bar.index, events);
      }
    }
  });

  input.onKeyPress((code, key) => {
    const num = Number(key);
    if (num >= 1 && num <= 4) {
      state.pitchSystem.selectByIndex(num - 1);
      events.emit('pitch:changed', state.pitchSystem.getActivePitch());
    } else if (code === 'KeyQ') {
      state.pitchSystem.cyclePrev();
      events.emit('pitch:changed', state.pitchSystem.getActivePitch());
    } else if (code === 'KeyE') {
      state.pitchSystem.cycleNext();
      events.emit('pitch:changed', state.pitchSystem.getActivePitch());
    } else if (code === 'KeyP') {
      state.mode = state.mode === 'paused' ? 'playing' : 'paused';
    } else if (code === 'KeyN') {
      selectLevel(levelManager.nextLevel());
    } else if (code === 'KeyR') {
      selectLevel(levelManager.getCurrentLevel());
    }
  });

  const loop = new GameLoop(
    (dt) => {
      updateState(state, dt, input, camera, events);
      input.endFrame();
    },
    () => {
      renderer.render(state, camera, loop.fps);
    },
    { fixedDt: 1 / 60, maxDt: CONFIG.MAX_DT }
  );

  loop.start();
}

init();
