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
    const profileStore = new MB.ProfileStore();
    const settings = { screenShake: true, bpmRing: true };
    let state = MB.createInitialState(levelManager.getCurrentLevel(), { startInMenu: true, settings });
    state.playerName = profileStore.data.name;
    const camera = new MB.Camera(
      CONFIG.CANVAS_WIDTH,
      CONFIG.CANVAS_HEIGHT,
      state.level.width,
      state.level.height
    );
    const renderer = new MB.Renderer(ctx);

    const loadChamber = (level, startInMenu = false) => {
      state = MB.createInitialState(level, { startInMenu, settings });
      state.playerName = profileStore.data.name;
      camera.setWorldBounds(level.width, level.height);
      camera.snapTo(state.player);
      events.emit('level:changed', level);
    };

    const handleAction = (action) => {
      if (action === 'play') {
        loadChamber(levelManager.getCurrentLevel(), false);
      } else if (action === 'level_select') {
        state.mode = 'level_select';
      } else if (action === 'how_to_play') {
        state.mode = 'how_to_play';
      } else if (action === 'settings') {
        state.mode = 'settings';
      } else if (action === 'profile') {
        const entered = window.prompt('Enter Player Name (2–20 chars):', profileStore.data.name);
        if (entered !== null) {
          const res = profileStore.register(entered);
          if (res.valid) {
            state.playerName = res.name;
          } else {
            window.alert(res.error);
          }
        }
      } else if (action === 'back_menu' || action === 'main_menu') {
        loadChamber(levelManager.getCurrentLevel(), true);
      } else if (action.startsWith('select_level:')) {
        const id = Number(action.split(':')[1]);
        const lvl = levelManager.selectLevelById(id);
        if (lvl) loadChamber(lvl, false);
      } else if (action === 'toggle_shake') {
        settings.screenShake = !settings.screenShake;
      } else if (action === 'toggle_bpm_ring') {
        settings.bpmRing = !settings.bpmRing;
      } else if (action === 'pause') {
        if (state.mode === 'playing') state.mode = 'paused';
      } else if (action === 'resume') {
        if (state.mode === 'paused') state.mode = 'playing';
      } else if (action === 'retry' || action === 'restart') {
        loadChamber(levelManager.getCurrentLevel(), false);
      } else if (action === 'next_level') {
        loadChamber(levelManager.nextLevel(), false);
      }
    };

    events.on('bar:triggered', () => {
      if (settings.screenShake) {
        camera.shake(2.5, 0.1);
      }
    });

    events.on('level:complete', ({ level, score, state: completedState }) => {
      const sensorActive = completedState.sensorNetwork.nodes.filter((n) => n.activated).length;
      profileStore.recordCompletion({
        levelId: level.id,
        score,
        objectivesCompleted: completedState.detectedCount + sensorActive,
      });
    });

    events.on('player:fire', ({ x, y, angle }) => {
      MB.spawnThermalWave(state, x, y, angle, state.pitchSystem.getActivePitch());
    });

    input.onKeyPress((code, key) => {
      if (state.mode === 'menu') {
        if (code === 'Enter' || code === 'Space') handleAction('play');
        return;
      }
      if (state.mode === 'level_select' || state.mode === 'how_to_play' || state.mode === 'settings') {
        if (code === 'Escape') handleAction('back_menu');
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
      } else if (code === 'KeyP' || code === 'Escape') {
        if (state.mode === 'playing') handleAction('pause');
        else if (state.mode === 'paused') handleAction('resume');
      } else if (code === 'KeyN') {
        handleAction('next_level');
      } else if (code === 'KeyR') {
        handleAction('restart');
      }
    });

    const loop = new MB.GameLoop(
      (dt) => {
        if (input.pointer.justPressed) {
          const btn = renderer.getClickedButton(input.pointer.x, input.pointer.y);
          if (btn) {
            handleAction(btn.action);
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
