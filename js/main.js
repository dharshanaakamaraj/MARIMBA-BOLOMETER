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
    const audio = new MB.AudioEngine();
    const input = new MB.InputHandler(canvas, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    const levelManager = new MB.LevelManager();
    const profileStore = new MB.ProfileStore();
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const settings = { screenShake: true, bpmRing: true, audioEnabled: true, touchControls: isTouchDevice };
    let state = MB.createInitialState(levelManager.getCurrentLevel(), { startInMenu: true, settings });
    state.playerName = profileStore.data.name;
    state.leaderboard = profileStore.getLeaderboard();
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
      state.leaderboard = profileStore.getLeaderboard();
      camera.setWorldBounds(level.width, level.height);
      camera.snapTo(state.player);
      if (startInMenu) audio.stopMusic();
      else audio.startMusic(level.bpm);
      events.emit('level:changed', level);
    };

    const handleAction = (action) => {
      if (action === 'play') {
        loadChamber(levelManager.getCurrentLevel(), false);
      } else if (action === 'level_select') {
        state.mode = 'level_select';
      } else if (action === 'scoreboard') {
        state.leaderboard = profileStore.getLeaderboard();
        state.mode = 'scoreboard';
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
      } else if (action === 'toggle_audio') {
        settings.audioEnabled = !settings.audioEnabled;
        audio.enabled = settings.audioEnabled;
        if (!audio.enabled) audio.stopMusic();
      } else if (action === 'toggle_touch') {
        settings.touchControls = !settings.touchControls;
      } else if (action === 'touch_pitch') {
        state.pitchSystem.cycleNext();
      } else if (action === 'touch_fire') {
        const pitch = state.pitchSystem.getActivePitch();
        MB.spawnThermalWave(state, state.player.x, state.player.y, state.player.aimAngle, pitch);
        audio.playMarimba(pitch.freq);
      } else if (action === 'touch_left') {
        state.player.x = Math.max(state.player.radius, state.player.x - 24);
      } else if (action === 'touch_right') {
        state.player.x = Math.min(state.level.width - state.player.radius, state.player.x + 24);
      } else if (action === 'touch_up') {
        state.player.y = Math.max(state.player.radius, state.player.y - 24);
      } else if (action === 'touch_down') {
        state.player.y = Math.min(state.level.height - state.player.radius, state.player.y + 24);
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
      audio.stopMusic();
      audio.playSuccess();
      const sensorActive = completedState.sensorNetwork.nodes.filter((n) => n.activated).length;
      profileStore.recordCompletion({
        levelId: level.id,
        levelName: level.name,
        score,
        completionTime: completedState.elapsed,
        objectivesCompleted: completedState.detectedCount + sensorActive,
      });
      state.leaderboard = profileStore.getLeaderboard();
    });

    events.on('level:failed', () => {
      audio.stopMusic();
      audio.playFail();
    });

    events.on('heatsource:detected', () => {
      audio.playSuccess();
    });

    events.on('player:fire', ({ x, y, angle }) => {
      const pitch = state.pitchSystem.getActivePitch();
      MB.spawnThermalWave(state, x, y, angle, pitch);
      audio.playMarimba(pitch.freq);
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
