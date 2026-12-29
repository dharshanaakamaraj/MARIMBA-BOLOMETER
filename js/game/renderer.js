import { CONFIG } from '../config.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  render(state, camera, fps = 60) {
    const { ctx } = this;
    const { CANVAS_WIDTH: w, CANVAS_HEIGHT: h, COLORS } = CONFIG;
    const theme = state.level.theme ?? {
      bgTop: COLORS.BACKGROUND,
      bgBottom: '#131b28',
      grid: COLORS.GRID,
      stageRing: 'rgba(245, 158, 11, 0.18)',
      accent: COLORS.ACCENT_CYAN,
      barGlow: COLORS.ACCENT_AMBER,
      spotlight: 'rgba(34, 211, 238, 0.1)',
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
    this._drawGrid(state.level.width, state.level.height, theme.grid);
    this._drawUnstableTiles(state);
    this._drawWorldBounds(state.level.width, state.level.height, theme.accent);
    this._drawBars(state, theme, COLORS);
    this._drawDampeners(state);
    this._drawHazards(state);
    this._drawSensorNetwork(state, COLORS);
    this._drawHeatSources(state, COLORS);
    this._drawPulses(state, theme);
    this._drawWaves(state, theme);
    this._drawPlayer(state.player, theme, COLORS);
    ctx.restore();

    this._drawVignette(w, h);
    this._drawHud(state, w, theme, COLORS, fps);
  }

  _drawAmphitheater(state, theme) {
    const { ctx } = this;
    const cx = state.level.width / 2;
    const cy = state.level.height * 0.56;
    const beatPhase = (state.elapsed / (state.beatInterval || 0.6)) % 1;
    const pulse = 0.5 + 0.5 * Math.sin(beatPhase * Math.PI * 2);

    const spot = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(state.level.width, state.level.height) * 0.55);
    spot.addColorStop(0, theme.spotlight);
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, state.level.width, state.level.height);

    ctx.save();
    for (let i = 1; i <= 5; i++) {
      const rx = 180 + i * 110 + pulse * 4;
      const ry = 100 + i * 62 + pulse * 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = theme.stageRing;
      ctx.lineWidth = i === 1 ? 2 : 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawGrid(w, h, color) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    const step = 40;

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
  }

  _drawUnstableTiles(state) {
    const { ctx } = this;
    if (!state.unstableTiles) return;

    for (const tile of state.unstableTiles) {
      ctx.save();
      if (tile.state === 'collapsed') {
        ctx.fillStyle = 'rgba(5, 7, 11, 0.92)';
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
          tile.state === 'crumbling' ? 'rgba(244, 63, 94, 0.25)' : 'rgba(245, 158, 11, 0.12)';
        ctx.fillRect(x, y, tile.width, tile.height);

        ctx.strokeStyle = tile.state === 'crumbling' ? '#f43f5e' : 'rgba(245, 158, 11, 0.5)';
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

  _drawWorldBounds(w, h, color) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.globalAlpha = 1;
  }

  _drawBars(state, theme, COLORS) {
    const { ctx } = this;
    for (const bar of state.bars) {
      const lift = bar.energy * 7;
      const y = bar.y - lift;

      // Resonator tube shadow underneath
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(bar.x + 6, bar.y + bar.height - 6, bar.width - 12, 18);

      ctx.save();
      if (bar.energy > 0.05) {
        ctx.shadowColor = theme.barGlow;
        ctx.shadowBlur = 18 * bar.energy;
      }

      ctx.fillStyle = COLORS.BAR_BASE;
      ctx.fillRect(bar.x, y, bar.width, bar.height);

      const barGrad = ctx.createLinearGradient(bar.x, y, bar.x, y + bar.height);
      barGrad.addColorStop(0, theme.barGlow);
      barGrad.addColorStop(1, theme.accent);
      ctx.globalAlpha = 0.18 + bar.thermal * 0.62;
      ctx.fillStyle = barGrad;
      ctx.fillRect(bar.x + 4, y + 4, bar.width - 8, bar.height - 8);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = bar.energy > 0.05 ? theme.barGlow : COLORS.BAR_BORDER;
      ctx.lineWidth = bar.energy > 0.05 ? 2 : 1;
      ctx.strokeRect(bar.x, y, bar.width, bar.height);
      ctx.restore();

      ctx.fillStyle = COLORS.TEXT_PRIMARY;
      ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bar.pitchId ?? bar.label, bar.x + bar.width / 2, y + bar.height - 14);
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
        ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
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
      ctx.shadowBlur = 14;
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

  _drawSensorNetwork(state, COLORS) {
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
      ctx.strokeStyle = fromNode.activated ? toNode.color : 'rgba(139, 155, 180, 0.25)';
      ctx.lineWidth = fromNode.activated ? 2.5 : 1.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const node of net.nodes) {
      ctx.save();
      if (node.activated) {
        ctx.shadowColor = node.color;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.activated ? node.color : 'rgba(19, 24, 34, 0.85)';
      ctx.fill();
      ctx.lineWidth = node.isMaster ? 2.5 : 1.5;
      ctx.strokeStyle = node.flash > 0 ? '#f43f5e' : node.color;
      ctx.stroke();

      ctx.fillStyle = node.activated ? '#0b0e14' : COLORS.TEXT_PRIMARY;
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(node.isMaster ? 'M' : node.pitchId, node.x, node.y + 3);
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
        ctx.shadowBlur = 22 + pulse * 10;

        ctx.beginPath();
        ctx.arc(src.x, src.y, src.radius + pulse * 4, 0, Math.PI * 2);
        ctx.fillStyle = src.color;
        ctx.globalAlpha = 0.28;
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(src.x, src.y, src.radius * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = src.color;
        ctx.fill();

        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.TEXT_PRIMARY;
        ctx.stroke();

        ctx.fillStyle = COLORS.TEXT_PRIMARY;
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(src.pitchId, src.x, src.y + 4);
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
      ctx.shadowBlur = 12;
      ctx.globalAlpha = Math.max(0, w.alpha);
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, w.angle - 0.65, w.angle + 0.65);
      ctx.stroke();

      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius * 0.72, w.angle - 0.5, w.angle + 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPlayer(player, theme, COLORS) {
    const { ctx } = this;
    const pulse = Math.sin(player.animTime) * (player.isMoving ? 2.2 : 1.0);
    const drawRadius = player.radius + pulse * 0.4;

    ctx.save();
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = player.isMoving ? 18 : 12;

    if (player.strikeAnim > 0) {
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius + (1 - player.strikeAnim) * 20, 0, Math.PI * 2);
      ctx.strokeStyle = theme.barGlow;
      ctx.globalAlpha = player.strikeAnim;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.beginPath();
    ctx.arc(player.x, player.y, drawRadius, 0, Math.PI * 2);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.TEXT_PRIMARY;
    ctx.stroke();

    // Mallet & aim indicator
    const swingOffset = Math.sin(player.malletSwing * Math.PI) * 0.7;
    const malletAngle = player.aimAngle + swingOffset;
    const malletDist = drawRadius + 14;
    const mx = player.x + Math.cos(malletAngle) * malletDist;
    const my = player.y + Math.sin(malletAngle) * malletDist;

    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(mx, my);
    ctx.strokeStyle = COLORS.TEXT_PRIMARY;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = theme.barGlow;
    ctx.fill();
    ctx.restore();
  }

  _drawVignette(w, h) {
    const { ctx } = this;
    const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  _drawHud(state, w, theme, COLORS, fps) {
    const { ctx } = this;
    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `UNIT: ${CONFIG.PROJECT_NAME} ${CONFIG.PROJECT_ID} // LVL ${state.level.id}: ${state.level.name}`,
      28,
      34
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.accent;
    ctx.fillText(
      `TIME: ${state.timeRemaining.toFixed(1)}s // ${state.bpm} BPM // HEAT: ${state.detectedCount}/${state.heatSources.length} // ${fps} FPS`,
      w - 28,
      34
    );

    // Pitch selector HUD
    if (state.pitchSystem) {
      const active = state.pitchSystem.getActivePitch();
      let px = 28;
      const py = 58;
      ctx.textAlign = 'left';
      for (let i = 0; i < state.pitchSystem.bands.length; i++) {
        const band = state.pitchSystem.bands[i];
        const isSelected = band.id === active.id;
        ctx.fillStyle = isSelected ? band.color : 'rgba(19, 24, 34, 0.85)';
        ctx.fillRect(px, py - 14, 118, 20);
        ctx.strokeStyle = band.color;
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.strokeRect(px, py - 14, 118, 20);
        ctx.fillStyle = isSelected ? '#0b0e14' : COLORS.TEXT_PRIMARY;
        ctx.font = isSelected
          ? 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
          : '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(`${i + 1}:${band.label} ${band.freq.toFixed(2)}Hz`, px + 6, py);
        px += 126;
      }

      if (state.lastMatchFeedback) {
        ctx.textAlign = 'right';
        ctx.fillStyle = state.lastMatchFeedback.startsWith('MATCH') ? '#34d399' : '#f43f5e';
        ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(state.lastMatchFeedback, w - 28, py);
      }
    }

    if (state.mode === 'paused') {
      ctx.fillStyle = 'rgba(11, 14, 20, 0.65)';
      ctx.fillRect(0, 0, w, CONFIG.CANVAS_HEIGHT);
      ctx.fillStyle = theme.barGlow;
      ctx.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED (PRESS P TO RESUME)', w / 2, CONFIG.CANVAS_HEIGHT / 2);
    } else if (state.mode === 'failed') {
      ctx.fillStyle = 'rgba(11, 14, 20, 0.75)';
      ctx.fillRect(0, 0, w, CONFIG.CANVAS_HEIGHT);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      const reason = state.lastMatchFeedback || 'CHAMBER FAILED';
      ctx.fillText(`${reason} — PRESS R TO RESTART`, w / 2, CONFIG.CANVAS_HEIGHT / 2);
    }
  }
}
