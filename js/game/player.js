(function (MB) {
  class Player {
    constructor(x, y, options = {}) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = options.radius ?? 14;
      this.speed = options.speed ?? 210;
      this.pulseCooldown = 0;
      this.fireCooldown = 0;
      this.fireCooldownDuration = options.fireCooldownDuration ?? 0.22;
      this.isMoving = false;
      this.facingAngle = 0;
      this.aimAngle = 0;
      this.aimMode = 'mouse';
      this.animTime = 0;
      this.strikeAnim = 0;
      this.malletSwing = 0;
      this.hitWall = false;
    }

    update(dt, input, worldBounds, events, camera) {
      let moveX = 0;
      let moveY = 0;

      if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) moveX -= 1;
      if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) moveX += 1;
      if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) moveY -= 1;
      if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) moveY += 1;

      if (moveX !== 0 && moveY !== 0) {
        const inv = 1 / Math.SQRT2;
        moveX *= inv;
        moveY *= inv;
      }

      this.isMoving = moveX !== 0 || moveY !== 0;
      if (this.isMoving) {
        this.facingAngle = Math.atan2(moveY, moveX);
        this.animTime += dt * 8;
      } else {
        this.animTime += dt * 2.5;
      }

      this.vx = moveX * this.speed;
      this.vy = moveY * this.speed;

      const nextX = this.x + this.vx * dt;
      const nextY = this.y + this.vy * dt;

      const minX = this.radius;
      const maxX = worldBounds.width - this.radius;
      const minY = this.radius;
      const maxY = worldBounds.height - this.radius;

      this.hitWall = false;
      if (nextX < minX || nextX > maxX) {
        this.vx = 0;
        this.hitWall = true;
      }
      if (nextY < minY || nextY > maxY) {
        this.vy = 0;
        this.hitWall = true;
      }

      this.x = Math.min(Math.max(minX, nextX), maxX);
      this.y = Math.min(Math.max(minY, nextY), maxY);

      let aimX = 0;
      let aimY = 0;
      if (input.isKeyDown('KeyJ')) aimX -= 1;
      if (input.isKeyDown('KeyL')) aimX += 1;
      if (input.isKeyDown('KeyI')) aimY -= 1;
      if (input.isKeyDown('KeyK')) aimY += 1;

      if (aimX !== 0 || aimY !== 0) {
        this.aimMode = 'keyboard';
        this.aimAngle = Math.atan2(aimY, aimX);
      } else if (input.pointer) {
        const worldPtr = camera ? camera.screenToWorld(input.pointer.x, input.pointer.y) : input.pointer;
        const dx = worldPtr.x - this.x;
        const dy = worldPtr.y - this.y;
        if (Math.hypot(dx, dy) > 2) {
          this.aimMode = 'mouse';
          this.aimAngle = Math.atan2(dy, dx);
        }
      }

      if (this.pulseCooldown > 0) {
        this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
      }
      if (this.fireCooldown > 0) {
        this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      }
      if (this.strikeAnim > 0) {
        this.strikeAnim = Math.max(0, this.strikeAnim - dt * 4);
      }
      if (this.malletSwing > 0) {
        this.malletSwing = Math.max(0, this.malletSwing - dt * 5);
      }

      const wantsFire = input.isKeyDown('Space') || input.pointer?.justPressed;
      if (wantsFire && this.fireCooldown <= 0) {
        this.fireCooldown = this.fireCooldownDuration;
        this.malletSwing = 1;
        events?.emit('player:fire', {
          x: this.x,
          y: this.y,
          angle: this.aimAngle,
        });
      }
    }
  }

  MB.Player = Player;
})(window.MB = window.MB || {});
