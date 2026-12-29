(function (MB) {
  class GameLoop {
    constructor(updateFn, renderFn, options = {}) {
      this.updateFn = updateFn;
      this.renderFn = renderFn;
      this.fixedDt = options.fixedDt ?? 1 / 60;
      this.maxDt = options.maxDt ?? 0.05;
      this.maxSubsteps = options.maxSubsteps ?? 5;

      this.running = false;
      this.rafId = null;
      this.lastTime = 0;
      this.accumulator = 0;
      this.fps = 60;
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      this._tick = this._tick.bind(this);
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      this.accumulator = 0;
      this.rafId = requestAnimationFrame(this._tick);
    }

    stop() {
      this.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _tick(now) {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      const safeDt = Math.min(Math.max(rawDt, 0), this.maxDt);
      this.accumulator += safeDt;

      let steps = 0;
      while (this.accumulator >= this.fixedDt && steps < this.maxSubsteps) {
        this.updateFn(this.fixedDt);
        this.accumulator -= this.fixedDt;
        steps++;
      }

      if (steps >= this.maxSubsteps) {
        this.accumulator = 0;
      }

      this._fpsFrames++;
      this._fpsTimer += safeDt;
      if (this._fpsTimer >= 0.5) {
        this.fps = Math.round(this._fpsFrames / this._fpsTimer);
        this._fpsFrames = 0;
        this._fpsTimer = 0;
      }

      this.renderFn(this.accumulator / this.fixedDt);
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  MB.GameLoop = GameLoop;
})(window.MB = window.MB || {});
