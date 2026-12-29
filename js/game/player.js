export class Player {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = options.radius ?? 14;
    this.speed = options.speed ?? 210;
    this.pulseCooldown = 0;
    this.isMoving = false;
    this.facingAngle = 0;
    this.animTime = 0;
    this.strikeAnim = 0;
    this.hitWall = false;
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

    if (this.pulseCooldown > 0) {
      this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    }
    if (this.strikeAnim > 0) {
      this.strikeAnim = Math.max(0, this.strikeAnim - dt * 4);
    }

    if (input.wasKeyPressed('KeyE') && this.pulseCooldown <= 0) {
      this.pulseCooldown = 0.2;
      this.strikeAnim = 1;
      events?.emit('player:strike', { x: this.x, y: this.y });
    }
  }
}
