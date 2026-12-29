export class Player {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = options.radius ?? 14;
    this.speed = options.speed ?? 260;
    this.pulseCooldown = 0;
  }

  update(dt, input, worldBounds, events) {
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

    this.vx = moveX * this.speed;
    this.vy = moveY * this.speed;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.x = Math.min(Math.max(this.radius, this.x), worldBounds.width - this.radius);
    this.y = Math.min(Math.max(this.radius, this.y), worldBounds.height - this.radius);

    if (this.pulseCooldown > 0) {
      this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    }

    if (input.wasKeyPressed('KeyE') && this.pulseCooldown <= 0) {
      this.pulseCooldown = 0.2;
      events?.emit('player:strike', { x: this.x, y: this.y });
    }
  }
}
