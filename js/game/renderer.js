import { CONFIG } from '../config.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  render(state, camera, fps = 60) {
    const { ctx } = this;
    const { CANVAS_WIDTH: w, CANVAS_HEIGHT: h, COLORS } = CONFIG;

    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, w, h);

    const offset = camera ? camera.getRenderOffset() : { x: 0, y: 0 };

    ctx.save();
    ctx.translate(offset.x, offset.y);
    this._drawGrid(state.level.width, state.level.height, COLORS.GRID);
    this._drawWorldBounds(state.level.width, state.level.height, COLORS.BAR_BORDER);
    this._drawBars(state, COLORS);
    this._drawPulses(state, COLORS);
    this._drawPlayer(state.player, COLORS);
    ctx.restore();

    this._drawHud(state, w, COLORS, fps);
  }

  _drawGrid(w, h, color) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    const step = 32;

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

  _drawWorldBounds(w, h, color) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }

  _drawBars(state, COLORS) {
    const { ctx } = this;
    for (const bar of state.bars) {
      const lift = bar.energy * 6;
      const y = bar.y - lift;

      ctx.fillStyle = COLORS.BAR_BASE;
      ctx.fillRect(bar.x, y, bar.width, bar.height);

      ctx.fillStyle = `rgba(245, 158, 11, ${0.15 + bar.thermal * 0.65})`;
      ctx.fillRect(bar.x + 4, y + 4, bar.width - 8, bar.height - 8);

      ctx.strokeStyle = bar.energy > 0.05 ? COLORS.ACCENT_AMBER : COLORS.BAR_BORDER;
      ctx.lineWidth = bar.energy > 0.05 ? 2 : 1;
      ctx.strokeRect(bar.x, y, bar.width, bar.height);

      ctx.fillStyle = COLORS.TEXT_PRIMARY;
      ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bar.label, bar.x + bar.width / 2, y + bar.height - 14);
    }
  }

  _drawPulses(state, COLORS) {
    const { ctx } = this;
    for (const p of state.pulses) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(34, 211, 238, ${p.alpha})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  _drawPlayer(player, COLORS) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ACCENT_CYAN;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.TEXT_PRIMARY;
    ctx.stroke();
  }

  _drawHud(state, w, COLORS, fps) {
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
    ctx.fillStyle = COLORS.ACCENT_CYAN;
    ctx.fillText(
      `TIME: ${state.timeRemaining.toFixed(1)}s // ${state.bpm} BPM // ${state.bolometerTemp.toFixed(2)} K // ${fps} FPS`,
      w - 28,
      34
    );

    if (state.mode === 'paused') {
      ctx.fillStyle = 'rgba(11, 14, 20, 0.65)';
      ctx.fillRect(0, 0, w, CONFIG.CANVAS_HEIGHT);
      ctx.fillStyle = COLORS.ACCENT_AMBER;
      ctx.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED (PRESS P TO RESUME)', w / 2, CONFIG.CANVAS_HEIGHT / 2);
    }
  }
}
