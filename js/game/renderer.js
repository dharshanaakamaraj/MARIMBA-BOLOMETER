(function (MB) {
  class Renderer {
    constructor(ctx) {
      this.ctx = ctx;
      this.buttons = [];
    }

    getClickedButton(x, y) {
      for (const btn of this.buttons) {
        if (x >= btn.x && x <= btn.x + btn.width && y >= btn.y && y <= btn.y + btn.height) {
          return btn;
        }
      }
      return null;
    }

    render(state, camera) {
      this.buttons = [];
      const { ctx } = this;
      const { CANVAS_WIDTH: w, CANVAS_HEIGHT: h, COLORS } = MB.CONFIG;
      const theme = state.level.theme ?? {
        bgTop: '#070d1a',
        bgBottom: '#0d192e',
        grid: 'rgba(34, 211, 238, 0.14)',
        stageRing: 'rgba(20, 184, 166, 0.22)',
        accent: '#2dd4bf',
        barGlow: '#fbbf24',
        spotlight: 'rgba(34, 211, 238, 0.12)',
      };

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, theme.bgTop);
      bgGrad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const offset = camera ? camera.getRenderOffset() : { x: 0, y: 0 };

      ctx.save();
      ctx.translate(offset.x, offset.y);
      this._drawAmphitheater(state, theme);
      if (state.level.platforms) {
        this._drawVoidAndPlatforms(state, theme);
      } else {
        this._drawFloorTiles(state.level.width, state.level.height, theme);
      }
      this._drawUnstableTiles(state);
      this._drawMazeWalls(state, theme);
      this._drawBars(state, theme);
      this._drawDampeners(state);
      this._drawHazards(state);
      this._drawSensorNetwork(state);
      this._drawHeatSources(state, COLORS);
      this._drawPulses(state, theme);
      this._drawWaves(state, theme);
      this._drawPlayer(state.player, theme, COLORS);
      ctx.restore();

      this._drawVignette(w, h);

      if (state.mode === 'menu') {
        this._drawMainMenu(state, w, h, theme, COLORS);
      } else if (state.mode === 'level_select') {
        this._drawLevelSelect(w, h, theme, COLORS);
      } else if (state.mode === 'scoreboard') {
        this._drawScoreboard(state, w, h, theme, COLORS);
      } else if (state.mode === 'how_to_play') {
        this._drawHowToPlay(w, h, theme, COLORS);
      } else if (state.mode === 'settings') {
        this._drawSettings(state, w, h, theme, COLORS);
      } else {
        this._drawCompactHud(state, w, theme, COLORS);
        if (state.mode === 'playing' && state.settings?.touchControls) {
          this._drawTouchControls(w, h, theme);
        }
        if (state.mode === 'paused') {
          this._drawPauseMenu(w, h, theme, COLORS);
        } else if (state.mode === 'failed') {
          this._drawGameOver(state, w, h, theme, COLORS);
        } else if (state.mode === 'complete') {
          this._drawVictory(state, w, h, theme, COLORS);
        }
      }
    }

    _drawAmphitheater(state, theme) {
      const { ctx } = this;
      const w = state.level.width;
      const h = state.level.height;
      const cx = w / 2;
      const cy = h * 0.54;
      const showRing = state.settings?.bpmRing !== false;
      const beatPhase = (state.elapsed / (state.beatInterval || 0.6)) % 1;
      const pulse = showRing ? 0.5 + 0.5 * Math.sin(beatPhase * Math.PI * 2) : 0;

      const spot = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.55);
      spot.addColorStop(0, theme.spotlight);
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      for (let i = 1; i <= 5; i++) {
        const rx = 200 + i * 115 + pulse * 3;
        const ry = 110 + i * 65 + pulse * 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.strokeStyle = theme.stageRing;
        ctx.lineWidth = i === 1 ? 2.5 : 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawVoidAndPlatforms(state, theme) {
      const { ctx } = this;
      ctx.save();
      ctx.fillStyle = 'rgba(4, 3, 12, 0.72)';
      ctx.fillRect(0, 0, state.level.width, state.level.height);

      for (const p of state.level.platforms) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(p.x + 8, p.y + 14, p.width, p.height);

        const platGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.height);
        platGrad.addColorStop(0, '#171530');
        platGrad.addColorStop(1, '#0e0c20');
        ctx.fillStyle = platGrad;
        ctx.fillRect(p.x, p.y, p.width, p.height);

        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = p.x + 48; gx < p.x + p.width; gx += 48) {
          ctx.moveTo(gx, p.y);
          ctx.lineTo(gx, p.y + p.height);
        }
        for (let gy = p.y + 48; gy < p.y + p.height; gy += 48) {
          ctx.moveTo(p.x, gy);
          ctx.lineTo(p.x + p.width, gy);
        }
        ctx.stroke();

        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.width, p.height);
      }
      ctx.restore();
    }

    _drawFloorTiles(w, h, theme) {
      const { ctx } = this;
      const step = 48;
      ctx.save();
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.restore();
    }

    _drawMazeWalls(state, theme) {
      const { ctx } = this;
      if (!state.level.walls) return;

      ctx.save();
      for (const wall of state.level.walls) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(wall.x + 6, wall.y + 8, wall.width, wall.height);

        const wallGrad = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.width, wall.y);
        wallGrad.addColorStop(0, '#2b1218');
        wallGrad.addColorStop(0.5, '#3e1a22');
        wallGrad.addColorStop(1, '#220e13');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);

        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x, wall.y, wall.width, wall.height);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    _drawUnstableTiles(state) {
      const { ctx } = this;
      if (!state.unstableTiles) return;

      for (const tile of state.unstableTiles) {
        ctx.save();
        if (tile.state === 'collapsed') {
          ctx.fillStyle = 'rgba(4, 6, 10, 0.94)';
          ctx.fillRect(tile.x, tile.y, tile.width, tile.height);
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(tile.x, tile.y, tile.width, tile.height);
        } else {
          const shakeX = tile.state === 'crumbling' ? Math.sin(state.elapsed * 45) * 3 : 0;
          const shakeY = tile.state === 'crumbling' ? Math.cos(state.elapsed * 38) * 2 : 0;
          const x = tile.x + shakeX;
          const y = tile.y + shakeY;

          ctx.fillStyle =
            tile.state === 'crumbling' ? 'rgba(244, 63, 94, 0.28)' : 'rgba(245, 158, 11, 0.14)';
          ctx.fillRect(x, y, tile.width, tile.height);

          ctx.strokeStyle = tile.state === 'crumbling' ? '#f43f5e' : 'rgba(245, 158, 11, 0.55)';
          ctx.lineWidth = tile.state === 'crumbling' ? 2 : 1;
          ctx.strokeRect(x, y, tile.width, tile.height);

          if (tile.state === 'crumbling') {
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(x + 4, y + tile.height - 8, (tile.width - 8) * (tile.timer / 2.0), 4);
          }
        }
        ctx.restore();
      }
    }

    _drawBars(state, theme) {
      const { ctx } = this;
      for (const bar of state.bars) {
        const lift = bar.energy * 8;
        const y = bar.y - lift;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(bar.x + 10, bar.y + bar.height - 4, bar.width - 20, 22);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bar.x + 10, bar.y + bar.height - 4, bar.width - 20, 22);

        ctx.save();
        if (bar.energy > 0.05) {
          ctx.shadowColor = theme.barGlow;
          ctx.shadowBlur = 22 * bar.energy;
        }

        const woodGrad = ctx.createLinearGradient(bar.x, y, bar.x + bar.width, y + bar.height);
        woodGrad.addColorStop(0, '#3b1d1a');
        woodGrad.addColorStop(0.5, '#542a22');
        woodGrad.addColorStop(1, '#2a1312');
        ctx.fillStyle = woodGrad;
        ctx.fillRect(bar.x, y, bar.width, bar.height);

        const glowGrad = ctx.createLinearGradient(bar.x, y, bar.x, y + bar.height);
        glowGrad.addColorStop(0, theme.barGlow);
        glowGrad.addColorStop(1, theme.accent);
        ctx.globalAlpha = 0.22 + bar.thermal * 0.65;
        ctx.fillStyle = glowGrad;
        ctx.fillRect(bar.x + 6, y + 6, bar.width - 12, bar.height - 12);
        ctx.globalAlpha = 1;

        ctx.strokeStyle = bar.energy > 0.05 ? theme.barGlow : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = bar.energy > 0.05 ? 2.5 : 1.5;
        ctx.strokeRect(bar.x, y, bar.width, bar.height);
        ctx.restore();
      }
    }

    _drawDampeners(state) {
      const { ctx } = this;
      if (!state.dampeners) return;

      for (const d of state.dampeners) {
        ctx.save();
        if (d.active) {
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = d.absorbFlash > 0 ? 24 : 14;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#c084fc';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(139, 155, 180, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawHazards(state) {
      const { ctx } = this;
      if (!state.hazards) return;

      for (const h of state.hazards) {
        ctx.save();
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fde047';
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawSensorNetwork(state) {
      const { ctx } = this;
      const net = state.sensorNetwork;
      if (!net) return;

      for (const link of net.links) {
        const fromNode = net.nodeMap.get(link.from);
        const toNode = net.nodeMap.get(link.to);
        if (!fromNode || !toNode) continue;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(toNode.x, toNode.y);
        ctx.strokeStyle = fromNode.activated ? toNode.color : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = fromNode.activated ? 3 : 1.5;
        ctx.stroke();
        ctx.restore();
      }

      const beatPhase = (state.elapsed / (state.beatInterval || 0.6)) % 1;
      const isOffBeat = beatPhase >= 0.5;

      for (const node of net.nodes) {
        ctx.save();
        if (node.activated) {
          ctx.shadowColor = node.color;
          ctx.shadowBlur = 18;
        } else if (
          (node.beatWindow === 'on' && !isOffBeat) ||
          (node.beatWindow === 'off' && isOffBeat)
        ) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = node.color;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = node.activated ? node.color : 'rgba(15, 23, 42, 0.9)';
        ctx.fill();
        ctx.lineWidth = node.isMaster ? 3 : 2;
        ctx.strokeStyle = node.flash > 0 ? '#f43f5e' : node.color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = node.activated ? '#070d1a' : node.color;
        ctx.fill();
        ctx.restore();
      }
    }

    _drawHeatSources(state, COLORS) {
      const { ctx } = this;
      if (!state.heatSources) return;

      for (const src of state.heatSources) {
        if (src.activated && src.revealed) {
          const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 5 + src.id);
          ctx.save();
          ctx.shadowColor = src.color;
          ctx.shadowBlur = 24 + pulse * 10;

          ctx.beginPath();
          ctx.arc(src.x, src.y, src.radius + pulse * 5, 0, Math.PI * 2);
          ctx.fillStyle = src.color;
          ctx.globalAlpha = 0.28;
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(src.x, src.y, src.radius * 0.6, 0, Math.PI * 2);
          ctx.fillStyle = src.color;
          ctx.fill();

          ctx.lineWidth = 2;
          ctx.strokeStyle = COLORS.TEXT_PRIMARY;
          ctx.stroke();
          ctx.restore();
        } else if (src.wrongHitFlash > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(src.x, src.y, src.radius, 0, Math.PI * 2);
          ctx.strokeStyle = '#f43f5e';
          ctx.globalAlpha = src.wrongHitFlash;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    _drawPulses(state, theme) {
      const { ctx } = this;
      for (const p of state.pulses) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawWaves(state, theme) {
      const { ctx } = this;
      for (const w of state.waves) {
        const waveColor = w.color ?? theme.barGlow;
        ctx.save();
        ctx.shadowColor = waveColor;
        ctx.shadowBlur = 14;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.strokeStyle = waveColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, w.angle - 0.65, w.angle + 0.65);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawPlayer(player, theme, COLORS) {
      const { ctx } = this;
      const pulse = Math.sin(player.animTime) * (player.isMoving ? 2.4 : 1.0);
      const drawRadius = player.radius + pulse * 0.4;

      ctx.save();
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = player.isMoving ? 20 : 14;

      ctx.beginPath();
      ctx.arc(player.x, player.y, drawRadius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(player.x, player.y, drawRadius, 0, Math.PI * 2);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.TEXT_PRIMARY;
      ctx.stroke();

      const swingOffset = Math.sin(player.malletSwing * Math.PI) * 0.7;
      const malletAngle = player.aimAngle + swingOffset;
      const malletDist = drawRadius + 15;
      const mx = player.x + Math.cos(malletAngle) * malletDist;
      const my = player.y + Math.sin(malletAngle) * malletDist;

      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(mx, my);
      ctx.strokeStyle = COLORS.TEXT_PRIMARY;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fillStyle = theme.barGlow;
      ctx.fill();
      ctx.restore();
    }

    _drawVignette(w, h) {
      const { ctx } = this;
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    _drawCompactHud(state, w, theme, COLORS) {
      const { ctx } = this;
      const activePitch = state.pitchSystem.getActivePitch();

      ctx.save();
      ctx.fillStyle = 'rgba(7, 13, 26, 0.75)';
      ctx.fillRect(18, 14, w - 36, 36);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(18, 14, w - 36, 36);

      ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.TEXT_PRIMARY;
      ctx.fillText(state.level.name, 32, 37);

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.barGlow;
      ctx.fillText(`HEAT ${state.detectedCount}/${state.heatSources.length}`, w * 0.48, 37);

      ctx.fillStyle = activePitch.color;
      ctx.fillRect(w * 0.62, 21, 52, 22);
      ctx.fillStyle = '#070d1a';
      ctx.fillText(activePitch.label, w * 0.62 + 26, 37);

      ctx.textAlign = 'right';
      ctx.fillStyle = state.timeRemaining < 15 ? '#f43f5e' : theme.accent;
      ctx.fillText(`${state.timeRemaining.toFixed(1)}s`, w - 110, 37);

      // Pause button inside HUD
      const pauseBtn = { x: w - 92, y: 19, width: 64, height: 26, action: 'pause', label: 'PAUSE' };
      this.buttons.push(pauseBtn);
      ctx.fillStyle = 'rgba(19, 24, 34, 0.9)';
      ctx.fillRect(pauseBtn.x, pauseBtn.y, pauseBtn.width, pauseBtn.height);
      ctx.strokeStyle = theme.accent;
      ctx.strokeRect(pauseBtn.x, pauseBtn.y, pauseBtn.width, pauseBtn.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.TEXT_PRIMARY;
      ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('PAUSE', pauseBtn.x + pauseBtn.width / 2, pauseBtn.y + 17);
      ctx.restore();
    }

    _drawCard(w, h, cardW, cardH, title, subtitle, theme, COLORS) {
      const { ctx } = this;
      ctx.fillStyle = 'rgba(7, 13, 26, 0.84)';
      ctx.fillRect(0, 0, w, h);

      const x = (w - cardW) / 2;
      const y = (h - cardH) / 2;

      ctx.save();
      ctx.fillStyle = '#0d1526';
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cardW, cardH);

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.barGlow;
      ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(title, w / 2, y + 48);

      if (subtitle) {
        ctx.fillStyle = COLORS.TEXT_MUTED;
        ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(subtitle, w / 2, y + 74);
      }
      ctx.restore();
      return { x, y, width: cardW, height: cardH };
    }

    _drawButton(x, y, width, height, label, action, theme, primary = false) {
      const { ctx } = this;
      const btn = { x, y, width, height, action, label };
      this.buttons.push(btn);

      ctx.save();
      ctx.fillStyle = primary ? theme.accent : '#131d33';
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = primary ? 2 : 1.5;
      ctx.strokeRect(x, y, width, height);

      ctx.textAlign = 'center';
      ctx.fillStyle = primary ? '#070d1a' : '#e6edf7';
      ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(label, x + width / 2, y + height / 2 + 5);
      ctx.restore();
    }

    _drawMainMenu(state, w, h, theme, COLORS) {
      const playerName = state.playerName ?? 'GUEST';
      const card = this._drawCard(w, h, 420, 420, 'MARIMBA BOLOMETER', `PLAYER: ${playerName}`, theme, COLORS);
      const bw = 240;
      const bh = 38;
      const bx = (w - bw) / 2;
      this._drawButton(bx, card.y + 96, bw, bh, 'PLAY', 'play', theme, true);
      this._drawButton(bx, card.y + 144, bw, bh, 'LEVEL SELECT', 'level_select', theme);
      this._drawButton(bx, card.y + 192, bw, bh, 'SCOREBOARD', 'scoreboard', theme);
      this._drawButton(bx, card.y + 240, bw, bh, 'PROFILE', 'profile', theme);
      this._drawButton(bx, card.y + 288, bw, bh, 'HOW TO PLAY', 'how_to_play', theme);
      this._drawButton(bx, card.y + 336, bw, bh, 'SETTINGS', 'settings', theme);
    }

    _drawScoreboard(state, w, h, theme, COLORS) {
      const card = this._drawCard(w, h, 560, 380, 'SCOREBOARD', 'TOP PERFORMANCES', theme, COLORS);
      const { ctx } = this;
      const entries = state.leaderboard ?? [];

      ctx.save();
      ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = theme.accent;
      ctx.textAlign = 'left';
      ctx.fillText('RANK  PLAYER', card.x + 36, card.y + 112);
      ctx.textAlign = 'center';
      ctx.fillText('CHAMBER', card.x + 310, card.y + 112);
      ctx.textAlign = 'right';
      ctx.fillText('SCORE   TIME', card.x + card.width - 36, card.y + 112);

      ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      if (entries.length === 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.TEXT_MUTED;
        ctx.fillText('NO COMPLETED CHAMBERS YET', w / 2, card.y + 185);
      } else {
        entries.slice(0, 6).forEach((entry, idx) => {
          const ry = card.y + 142 + idx * 28;
          ctx.textAlign = 'left';
          ctx.fillStyle = idx === 0 ? theme.barGlow : COLORS.TEXT_PRIMARY;
          ctx.fillText(`#${idx + 1}    ${entry.name}`, card.x + 36, ry);
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.TEXT_MUTED;
          ctx.fillText(`L${entry.levelId}`, card.x + 310, ry);
          ctx.textAlign = 'right';
          ctx.fillStyle = COLORS.TEXT_PRIMARY;
          ctx.fillText(`${entry.score}   ${entry.completionTime.toFixed(1)}s`, card.x + card.width - 36, ry);
        });
      }
      ctx.restore();
      this._drawButton((w - 160) / 2, card.y + 324, 160, 38, 'BACK', 'back_menu', theme, true);
    }

    _drawLevelSelect(w, h, theme, COLORS) {
      const card = this._drawCard(w, h, 500, 400, 'LEVEL SELECT', 'CHOOSE A CHAMBER', theme, COLORS);
      const bw = 380;
      const bh = 38;
      const bx = (w - bw) / 2;
      MB.LEVELS.forEach((lvl, i) => {
        this._drawButton(
          bx,
          card.y + 96 + i * 48,
          bw,
          bh,
          `${lvl.id}. ${lvl.name} (${lvl.timerSeconds}s | ${lvl.bpm} BPM)`,
          `select_level:${lvl.id}`,
          theme,
          i === 0
        );
      });
      this._drawButton((w - 160) / 2, card.y + 344, 160, 36, 'BACK', 'back_menu', theme);
    }

    _drawHowToPlay(w, h, theme, COLORS) {
      const card = this._drawCard(w, h, 520, 360, 'HOW TO PLAY', 'CONTROLS & OBJECTIVES', theme, COLORS);
      const { ctx } = this;
      const lines = [
        'MOVE: W A S D or ARROW KEYS',
        'AIM: MOUSE or I J K L KEYS',
        'FIRE WAVE: LEFT CLICK or SPACEBAR',
        'SELECT PITCH: 1 2 3 4 or Q / E',
        'PAUSE / RESUME: P or ESC',
        'GOAL: ACTIVATE HEAT SOURCES & SENSOR NETWORK',
      ];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.TEXT_PRIMARY;
      ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, card.y + 118 + i * 30);
      });
      ctx.restore();
      this._drawButton((w - 160) / 2, card.y + 304, 160, 38, 'BACK', 'back_menu', theme, true);
    }

    _drawSettings(state, w, h, theme, COLORS) {
      const card = this._drawCard(w, h, 440, 340, 'SETTINGS', 'AUDIO & VISUAL OPTIONS', theme, COLORS);
      const bw = 280;
      const bh = 40;
      const bx = (w - bw) / 2;
      const shakeLabel = `SCREEN SHAKE: ${state.settings?.screenShake !== false ? 'ON' : 'OFF'}`;
      const bpmLabel = `BPM PULSE RING: ${state.settings?.bpmRing !== false ? 'ON' : 'OFF'}`;
      const audioLabel = `SOUND & MUSIC: ${state.settings?.audioEnabled !== false ? 'ON' : 'OFF'}`;
      const touchLabel = `TOUCH CONTROLS: ${state.settings?.touchControls ? 'ON' : 'OFF'}`;
      this._drawButton(bx, card.y + 98, bw, bh, shakeLabel, 'toggle_shake', theme);
      this._drawButton(bx, card.y + 146, bw, bh, bpmLabel, 'toggle_bpm_ring', theme);
      this._drawButton(bx, card.y + 194, bw, bh, audioLabel, 'toggle_audio', theme);
      this._drawButton(bx, card.y + 242, bw, bh, touchLabel, 'toggle_touch', theme);
      this._drawButton((w - 160) / 2, card.y + 292, 160, 36, 'BACK', 'back_menu', theme, true);
    }

    _drawTouchControls(w, h, theme) {
      this._drawButton(32, h - 96, 44, 44, '◀', 'touch_left', theme);
      this._drawButton(128, h - 96, 44, 44, '▶', 'touch_right', theme);
      this._drawButton(80, h - 144, 44, 44, '▲', 'touch_up', theme);
      this._drawButton(80, h - 48, 44, 44, '▼', 'touch_down', theme);
      this._drawButton(w - 156, h - 96, 64, 44, 'PITCH', 'touch_pitch', theme);
      this._drawButton(w - 84, h - 96, 64, 44, 'FIRE', 'touch_fire', theme, true);
    }

    _drawPauseMenu(w, h, theme, COLORS) {
      const card = this._drawCard(w, h, 380, 320, 'PAUSED', 'CHAMBER SUSPENDED', theme, COLORS);
      const bw = 220;
      const bh = 40;
      const bx = (w - bw) / 2;
      this._drawButton(bx, card.y + 98, bw, bh, 'RESUME', 'resume', theme, true);
      this._drawButton(bx, card.y + 148, bw, bh, 'RESTART', 'restart', theme);
      this._drawButton(bx, card.y + 198, bw, bh, 'LEVEL SELECT', 'level_select', theme);
      this._drawButton(bx, card.y + 248, bw, bh, 'MAIN MENU', 'main_menu', theme);
    }

    _drawGameOver(state, w, h, theme, COLORS) {
      const reason = state.lastMatchFeedback || 'CHAMBER FAILED';
      const card = this._drawCard(w, h, 400, 290, 'GAME OVER', reason, theme, COLORS);
      const bw = 220;
      const bh = 40;
      const bx = (w - bw) / 2;
      this._drawButton(bx, card.y + 106, bw, bh, 'RETRY', 'retry', theme, true);
      this._drawButton(bx, card.y + 158, bw, bh, 'LEVEL SELECT', 'level_select', theme);
      this._drawButton(bx, card.y + 210, bw, bh, 'MAIN MENU', 'main_menu', theme);
    }

    _drawVictory(state, w, h, theme, COLORS) {
      const score = state.lastScore ?? 0;
      const sub = `${state.level.name} // SCORE: ${score} // ${state.timeRemaining.toFixed(1)}s LEFT`;
      const card = this._drawCard(w, h, 420, 290, 'VICTORY', sub, theme, COLORS);
      const bw = 220;
      const bh = 40;
      const bx = (w - bw) / 2;
      const hasNext = state.level.id < MB.LEVELS.length;
      this._drawButton(
        bx,
        card.y + 106,
        bw,
        bh,
        hasNext ? 'NEXT LEVEL' : 'PLAY AGAIN',
        hasNext ? 'next_level' : 'restart',
        theme,
        true
      );
      this._drawButton(bx, card.y + 158, bw, bh, 'RESTART', 'restart', theme);
      this._drawButton(bx, card.y + 210, bw, bh, 'MAIN MENU', 'main_menu', theme);
    }
  }

  MB.Renderer = Renderer;
})(window.MB = window.MB || {});
