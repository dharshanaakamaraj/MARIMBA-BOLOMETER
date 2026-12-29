(function (MB) {
  class Camera {
    constructor(viewportWidth, viewportHeight, worldWidth = viewportWidth, worldHeight = viewportHeight) {
      this.viewportWidth = viewportWidth;
      this.viewportHeight = viewportHeight;
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
      this.x = 0;
      this.y = 0;
      this.smoothness = 8;
      this.shakeTime = 0;
      this.shakeIntensity = 0;
    }

    setWorldBounds(worldWidth, worldHeight) {
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
      this._clamp();
    }

    snapTo(target) {
      this.x = target.x - this.viewportWidth / 2;
      this.y = target.y - this.viewportHeight / 2;
      this._clamp();
    }

    follow(target, dt) {
      const targetX = target.x - this.viewportWidth / 2;
      const targetY = target.y - this.viewportHeight / 2;
      const blend = Math.min(1, this.smoothness * dt);

      this.x += (targetX - this.x) * blend;
      this.y += (targetY - this.y) * blend;
      this._clamp();

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
    }

    shake(intensity = 4, duration = 0.15) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    _clamp() {
      const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
      const maxY = Math.max(0, this.worldHeight - this.viewportHeight);
      this.x = Math.min(Math.max(0, this.x), maxX);
      this.y = Math.min(Math.max(0, this.y), maxY);
    }

    getRenderOffset() {
      if (this.shakeTime <= 0) {
        return { x: -this.x, y: -this.y };
      }
      const sx = (Math.random() * 2 - 1) * this.shakeIntensity;
      const sy = (Math.random() * 2 - 1) * this.shakeIntensity;
      return { x: -this.x + sx, y: -this.y + sy };
    }

    screenToWorld(screenX, screenY) {
      return { x: screenX + this.x, y: screenY + this.y };
    }
  }

  MB.Camera = Camera;
})(window.MB = window.MB || {});
