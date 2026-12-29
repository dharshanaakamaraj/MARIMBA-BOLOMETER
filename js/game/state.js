(function (MB) {
  function createDampeners(level) {
    if (level.dampeners) {
      return level.dampeners.map((d, i) => ({
        id: d.id ?? i + 1,
        x: d.x,
        y: d.y,
        radius: d.radius ?? 24,
        active: false,
        absorbFlash: 0,
      }));
    }
    const w = level.width ?? MB.CONFIG.CANVAS_WIDTH;
    const h = level.height ?? MB.CONFIG.CANVAS_HEIGHT;
    return [
      { id: 1, x: Math.round(w * 0.36), y: Math.round(h * 0.5), radius: 24, active: false, absorbFlash: 0 },
      { id: 2, x: Math.round(w * 0.68), y: Math.round(h * 0.35), radius: 24, active: false, absorbFlash: 0 },
    ];
  }

  function createHazards(level) {
    if (level.hazards) {
      return level.hazards.map((h, i) => ({ ...h, id: h.id ?? i + 1 }));
    }
    const w = level.width ?? MB.CONFIG.CANVAS_WIDTH;
    const h = level.height ?? MB.CONFIG.CANVAS_HEIGHT;
    return [
      {
        id: 1,
        x: Math.round(w * 0.35),
        y: Math.round(h * 0.62),
        startX: Math.round(w * 0.25),
        endX: Math.round(w * 0.55),
        radius: 14,
        speed: 95,
        dir: 1,
      },
      {
        id: 2,
        x: Math.round(w * 0.72),
        y: Math.round(h * 0.28),
        startX: Math.round(w * 0.58),
        endX: Math.round(w * 0.85),
        radius: 14,
        speed: 110,
        dir: -1,
      },
    ];
  }

  function createUnstableTiles(level) {
    if (level.bridges && level.bridges.length > 0) {
      return level.bridges.map((b, i) => ({
        id: b.id ?? i + 1,
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        state: 'intact',
        timer: 2.0,
      }));
    }
    const w = level.width ?? MB.CONFIG.CANVAS_WIDTH;
    const h = level.height ?? MB.CONFIG.CANVAS_HEIGHT;
    const positions = [
      { x: Math.round(w * 0.3), y: Math.round(h * 0.45) },
      { x: Math.round(w * 0.5), y: Math.round(h * 0.32) },
      { x: Math.round(w * 0.5), y: Math.round(h * 0.68) },
      { x: Math.round(w * 0.72), y: Math.round(h * 0.45) },
    ];
    return positions.map((pos, i) => ({
      id: i + 1,
      x: pos.x - 28,
      y: pos.y - 28,
      width: 56,
      height: 56,
      state: 'intact',
      timer: 2.0,
    }));
  }

  function createHeatSources(level) {
    const w = level.width ?? MB.CONFIG.CANVAS_WIDTH;
    const h = level.height ?? MB.CONFIG.CANVAS_HEIGHT;
    return MB.PITCH_BANDS.map((band, i) => {
      let x = Math.round(w * (0.2 + i * 0.2));
      const y = Math.round(h * (i % 2 === 0 ? 0.26 : 0.78));
      if (level.walls) {
        for (const wall of level.walls) {
          if (x + 22 >= wall.x && x - 22 <= wall.x + wall.width && y + 22 >= wall.y && y - 22 <= wall.y + wall.height) {
            x = wall.x - 36;
          }
        }
      }
      return {
        id: i + 1,
        x,
        y,
        radius: 22,
        pitchId: band.id,
        color: band.color,
        revealed: false,
        activated: false,
        glow: 0,
        wrongHitFlash: 0,
      };
    });
  }

  function createInitialState(level, options = {}) {
    const activeLevel = level ?? MB.LEVELS[0];
    const bars = (activeLevel.createBars ? activeLevel.createBars() : []).map((bar, i) => ({
      ...bar,
      pitchId: bar.pitchId ?? MB.PITCH_BANDS[i % MB.PITCH_BANDS.length].id,
    }));

    return {
      mode: options.startInMenu ? 'menu' : 'playing',
      settings: options.settings ?? { screenShake: true, bpmRing: true },
      elapsed: 0,
      timeRemaining: activeLevel.timerSeconds ?? 90,
      bpm: activeLevel.bpm ?? 90,
      beatInterval: 60 / (activeLevel.bpm ?? 90),
      bolometerTemp: 293.15,
      level: activeLevel,
      player: new MB.Player(activeLevel.spawn.x, activeLevel.spawn.y),
      pitchSystem: new MB.PitchSystem(),
      matchedHits: 0,
      mismatchedHits: 0,
      detectedCount: 0,
      lastMatchFeedback: '',
      bars,
      heatSources: createHeatSources(activeLevel),
      sensorNetwork: MB.createSensorNetworkForLevel(activeLevel),
      unstableTiles: createUnstableTiles(activeLevel),
      dampeners: createDampeners(activeLevel),
      hazards: createHazards(activeLevel),
      pulses: [],
      waves: [],
    };
  }

  function spawnThermalWave(state, x, y, angle, pitch) {
    const activePitch = pitch ?? state.pitchSystem.getActivePitch();
    const speed = 380;
    state.waves.push({
      x: x + Math.cos(angle) * 18,
      y: y + Math.sin(angle) * 18,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      pitchId: activePitch.id,
      color: activePitch.color,
      radius: 14,
      alpha: 0.95,
      hitBars: new Set(),
    });
  }

  function triggerBar(state, index, events) {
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

  function updateState(state, dt, input, camera, events) {
    if (state.mode !== 'playing') {
      if (state.mode === 'menu' || state.mode === 'level_select' || state.mode === 'how_to_play' || state.mode === 'settings') {
        state.elapsed += dt;
      }
      return;
    }

    state.elapsed += dt;
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining <= 0) {
      state.mode = 'failed';
      state.lastMatchFeedback = 'TIME EXPIRED';
      events?.emit('level:failed', { reason: 'TIME_EXPIRED' });
      return;
    }
    state.player.update(dt, input, state.level, events, camera);
    camera?.follow(state.player, dt);

    const beatPhase = (state.elapsed / state.beatInterval) % 1;
    const isOffBeat = beatPhase >= 0.5;
    for (const d of state.dampeners) {
      d.active = isOffBeat;
      if (d.absorbFlash > 0) {
        d.absorbFlash = Math.max(0, d.absorbFlash - dt * 2);
      }
    }

    for (const h of state.hazards) {
      h.x += h.speed * h.dir * dt;
      if (h.x >= h.endX) {
        h.x = h.endX;
        h.dir = -1;
      } else if (h.x <= h.startX) {
        h.x = h.startX;
        h.dir = 1;
      }

      const dist = Math.hypot(state.player.x - h.x, state.player.y - h.y);
      if (dist <= state.player.radius + h.radius) {
        state.mode = 'failed';
        state.lastMatchFeedback = 'HAZARD HIT';
        events?.emit('level:failed', { reason: 'HAZARD_HIT', hazard: h });
        return;
      }
    }

    for (const tile of state.unstableTiles) {
      const onTile =
        state.player.x >= tile.x &&
        state.player.x <= tile.x + tile.width &&
        state.player.y >= tile.y &&
        state.player.y <= tile.y + tile.height;

      if (tile.state === 'intact' && onTile) {
        tile.state = 'crumbling';
        tile.timer = 2.0;
        events?.emit('tile:crumbling', tile);
      } else if (tile.state === 'crumbling') {
        tile.timer = Math.max(0, tile.timer - dt);
        if (tile.timer <= 0) {
          tile.state = 'collapsed';
          events?.emit('tile:collapsed', tile);
        }
      } else if (tile.state === 'collapsed' && onTile) {
        state.mode = 'failed';
        state.lastMatchFeedback = 'FLOOR COLLAPSED';
        events?.emit('level:failed', { reason: 'FLOOR_COLLAPSED', tile });
        return;
      }
    }

    if (state.level.platforms && state.level.platforms.length > 0) {
      const px = state.player.x;
      const py = state.player.y;
      const onPlatform = state.level.platforms.some(
        (p) => px >= p.x && px <= p.x + p.width && py >= p.y && py <= p.y + p.height
      );
      const onBridge = state.unstableTiles.some(
        (t) =>
          t.state !== 'collapsed' &&
          px >= t.x &&
          px <= t.x + t.width &&
          py >= t.y &&
          py <= t.y + t.height
      );
      if (!onPlatform && !onBridge) {
        state.mode = 'failed';
        state.lastMatchFeedback = 'FELL INTO VOID';
        events?.emit('level:failed', { reason: 'VOID_CHASM' });
        return;
      }
    }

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

    for (let i = state.waves.length - 1; i >= 0; i--) {
      const w = state.waves[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.radius += dt * 42;
      w.alpha -= dt * 1.35;

      let absorbed = false;
      if (state.level.walls) {
        for (const wall of state.level.walls) {
          if (
            w.x + w.radius >= wall.x &&
            w.x - w.radius <= wall.x + wall.width &&
            w.y + w.radius >= wall.y &&
            w.y - w.radius <= wall.y + wall.height
          ) {
            state.waves.splice(i, 1);
            absorbed = true;
            break;
          }
        }
      }
      if (absorbed) continue;

      for (const d of state.dampeners) {
        if (!d.active) continue;
        if (Math.hypot(w.x - d.x, w.y - d.y) <= w.radius + d.radius) {
          d.absorbFlash = 0.7;
          state.lastMatchFeedback = 'WAVE ABSORBED (OFF-BEAT)';
          events?.emit('wave:absorbed', { dampener: d, wave: w });
          state.waves.splice(i, 1);
          absorbed = true;
          break;
        }
      }
      if (absorbed) continue;

      for (const bar of state.bars) {
        if (w.hitBars.has(bar.index)) continue;
        if (
          w.x + w.radius >= bar.x &&
          w.x - w.radius <= bar.x + bar.width &&
          w.y + w.radius >= bar.y &&
          w.y - w.radius <= bar.y + bar.height
        ) {
          w.hitBars.add(bar.index);
          if (w.pitchId === bar.pitchId) {
            state.matchedHits++;
            state.lastMatchFeedback = `MATCH ${w.pitchId}`;
          } else {
            state.mismatchedHits++;
            state.lastMatchFeedback = `MISS (${w.pitchId} ≠ ${bar.pitchId})`;
          }
          triggerBar(state, bar.index, events);
        }
      }

      for (const source of state.heatSources) {
        if (w.hitBars.has(`hs-${source.id}`)) continue;
        if (Math.hypot(w.x - source.x, w.y - source.y) <= w.radius + source.radius) {
          w.hitBars.add(`hs-${source.id}`);
          if (w.pitchId === source.pitchId) {
            if (!source.activated) {
              source.activated = true;
              source.revealed = true;
              source.glow = 1.0;
              state.detectedCount++;
              state.lastMatchFeedback = `HEAT SOURCE DETECTED: ${source.pitchId}`;
              events?.emit('heatsource:detected', source);
            }
          } else if (!source.activated) {
            source.wrongHitFlash = 0.6;
            state.lastMatchFeedback = `WRONG PITCH (${w.pitchId})`;
          }
        }
      }

      for (const node of state.sensorNetwork.nodes) {
        if (w.hitBars.has(`sn-${node.id}`)) continue;
        if (Math.hypot(w.x - node.x, w.y - node.y) <= w.radius + node.radius) {
          w.hitBars.add(`sn-${node.id}`);
          const res = state.sensorNetwork.tryActivate(node.id, w.pitchId, isOffBeat);
          if (res.ok) {
            state.lastMatchFeedback = res.exitUnlocked
              ? 'MASTER NODE ACTIVE // EXIT UNLOCKED'
              : `SENSOR ${node.id} ACTIVE`;
            events?.emit('sensor:activated', node);
            if (res.exitUnlocked) {
              events?.emit('exit:unlocked', state.level);
            }
          } else if (res.reason === 'DEPENDENCY_LOCKED') {
            state.lastMatchFeedback = `${node.id} LOCKED (NEED PREV)`;
          }
        }
      }

      if (w.alpha <= 0) {
        state.waves.splice(i, 1);
      }
    }

    for (const source of state.heatSources) {
      if (source.wrongHitFlash > 0) {
        source.wrongHitFlash = Math.max(0, source.wrongHitFlash - dt * 1.5);
      }
    }

    for (const node of state.sensorNetwork.nodes) {
      if (node.flash > 0) {
        node.flash = Math.max(0, node.flash - dt * 1.5);
      }
    }

    if (state.detectedCount >= state.heatSources.length && state.sensorNetwork.exitUnlocked) {
      state.mode = 'complete';
      state.lastScore = MB.calculateScore ? MB.calculateScore(state) : 0;
      state.lastMatchFeedback = 'CHAMBER COMPLETE';
      events?.emit('level:complete', { level: state.level, score: state.lastScore, state });
    }
  }

  MB.createInitialState = createInitialState;
  MB.spawnThermalWave = spawnThermalWave;
  MB.triggerBar = triggerBar;
  MB.updateState = updateState;
})(window.MB = window.MB || {});
