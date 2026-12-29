(function (MB) {
  class Renderer {
    constructor(ctx) {
      this.ctx = ctx;
      this.playButtonRect = { x: 390, y: 330, width: 180, height: 50 };
    }

    render(state, camera) {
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
      } else {
        this._drawCompactHud(state, w, theme, COLORS);
        this._drawOverlays(state, w, h, theme);
      }
    }

    _drawAmphitheater(state, theme) {
      const { ctx } = this;
      const w = state.level.width;
      const h = state.level.height;
      const cx = w / 2;
      const cy = h * 0.54;
      const beatPhase = (state.elapsed / (state.beatInterval || 0.6)) % 1;
      const pulse = 0.5 + 0.5 * Math.sin(beatPhase * Math.PI * 2);

      // Stage spotlight
      const spot = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.55);
      spot.addColorStop(0, theme.spotlight);
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      // Tiered amphitheater balconies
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

      // Decorative acoustic pillars at corners
      const pillars = [
        { x: 42, y: 42 },
        { x: w - 42, y: 42 },
        { x: 42, y: h - 42 },
        { x: w - 42, y: h - 42 },
      ];
      for (const p of pillars) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#0a1220';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = theme.stageRing;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawVoidAndPlatforms(state, theme) {
      const { ctx } = this;
      const w = state.level.width;
      const h = state.level.height;

      // Deep void chasm backdrop
      ctx.save();
      ctx.fillStyle = 'rgba(4, 3, 12, 0.72)';
      ctx.fillRect(0, 0, w, h);

      // Suspended platforms with drop shadow & glowing edge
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

      // Subtle gameplay path border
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

        // Metallic resonator tube below bar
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

        // Rosewood/mahogany marimba platform base
        const woodGrad = ctx.createLinearGradient(bar.x, y, bar.x + bar.width, y + bar.height);
        woodGrad.addColorStop(0, '#3b1d1a');
        woodGrad.addColorStop(0.5, '#542a22');
        woodGrad.addColorStop(1, '#2a1312');
        ctx.fillStyle = woodGrad;
        ctx.fillRect(bar.x, y, bar.width, bar.height);

        // Glowing acoustic inlay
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

        // Inner core ring instead of text clutter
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

      // Outer aura ring
      ctx.beginPath();
      ctx.arc(player.x, player.y, drawRadius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Player body
      ctx.beginPath();
      ctx.arc(player.x, player.y, drawRadius, 0, Math.PI * 2);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.TEXT_PRIMARY;
      ctx.stroke();

      // Mallet arm & head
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
      ctx.fillStyle = 'rgba(7, 13, 26, 0.72)';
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

      // Selected pitch badge
      ctx.fillStyle = activePitch.color;
      ctx.fillRect(w * 0.64, 21, 56, 22);
      ctx.fillStyle = '#070d1a';
      ctx.fillText(activePitch.label, w * 0.64 + 28, 37);

      ctx.textAlign = 'right';
      ctx.fillStyle = state.timeRemaining < 15 ? '#f43f5e' : theme.accent;
      ctx.fillText(`${state.timeRemaining.toFixed(1)}s`, w - 32, 37);
      ctx.restore();
    }

    _drawMainMenu(state, w, h, theme, COLORS) {
      const { ctx } = this;
      ctx.save();
      ctx.fillStyle = 'rgba(7, 13, 26, 0.82)';
      ctx.fillRect(0, 0, w, h);

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.barGlow;
      ctx.font = 'bold 42px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('MARIMBA BOLOMETER', w / 2, h * 0.36);

      ctx.fillStyle = COLORS.TEXT_MUTED;
      ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('ACOUSTIC THERMAL RESONANCE', w / 2, h * 0.44);

      const btn = this.playButtonRect;
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = 18;
      ctx.fillStyle = theme.accent;
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#070d1a';
      ctx.font = 'bold 20px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('PLAY', w / 2, btn.y + 32);
      ctx.restore();
    }

    _drawOverlays(state, w, h, theme) {
      const { ctx } = this;
      if (state.mode === 'paused') {
        ctx.fillStyle = 'rgba(7, 13, 26, 0.7)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = theme.barGlow;
        ctx.font = 'bold 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', w / 2, h / 2);
      } else if (state.mode === 'failed') {
        ctx.fillStyle = 'rgba(7, 13, 26, 0.78)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CHAMBER FAILED — PRESS R TO RESTART', w / 2, h / 2);
      } else if (state.mode === 'complete') {
        ctx.fillStyle = 'rgba(7, 13, 26, 0.78)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#2dd4bf';
        ctx.font = 'bold 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CHAMBER COMPLETE — PRESS N FOR NEXT', w / 2, h / 2);
      }
    }
  }

  MB.Renderer = Renderer;
})(window.MB = window.MB || {});
