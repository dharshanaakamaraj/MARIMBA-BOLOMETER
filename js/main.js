(function (MB) {
  function init() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      throw new Error('Game canvas #game-canvas not found');
    }

    const CONFIG = MB.CONFIG;
    canvas.width = CONFIG.CANVAS_WIDTH;
    canvas.height = CONFIG.CANVAS_HEIGHT;

    const ctx = canvas.getContext('2d');
    const events = new MB.EventBus();
    const input = new MB.InputHandler(canvas, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    const levelManager = new MB.LevelManager();
    let state = MB.createInitialState(levelManager.getCurrentLevel(), { startInMenu: true });
    const camera = new MB.Camera(
      CONFIG.CANVAS_WIDTH,
      CONFIG.CANVAS_HEIGHT,
      state.level.width,
      state.level.height
    );
    const renderer = new MB.Renderer(ctx);

    const selectLevel = (level) => {
      state = MB.createInitialState(level, { startInMenu: false });
      camera.setWorldBounds(level.width, level.height);
      camera.snapTo(state.player);
      events.emit('level:changed', level);
    };

    events.on('bar:triggered', () => {
      camera.shake(2.5, 0.1);
    });

    events.on('player:fire', ({ x, y, angle }) => {
      MB.spawnThermalWave(state, x, y, angle, state.pitchSystem.getActivePitch());
    });

    input.onKeyPress((code, key) => {
      if (state.mode === 'menu') {
        if (code === 'Enter' || code === 'Space') {
          state.mode = 'playing';
        }
        return;
      }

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

    const loop = new MB.GameLoop(
      (dt) => {
        if (state.mode === 'menu' && input.pointer.justPressed) {
          const btn = renderer.playButtonRect;
          const { x, y } = input.pointer;
          if (x >= btn.x && x <= btn.x + btn.width && y >= btn.y && y <= btn.y + btn.height) {
            state.mode = 'playing';
            input.pointer.justPressed = false;
          }
        }
        MB.updateState(state, dt, input, camera, events);
        input.endFrame();
      },
      () => {
        renderer.render(state, camera);
      },
      { fixedDt: 1 / 60, maxDt: CONFIG.MAX_DT }
    );

    loop.start();
  }

  init();
})(window.MB = window.MB || {});
