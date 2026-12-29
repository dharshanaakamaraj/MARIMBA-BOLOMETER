(function (MB) {
  class InputHandler {
    constructor(canvas, width, height) {
      this.canvas = canvas;
      this.width = width;
      this.height = height;
      this.keysDown = new Set();
      this.keysPressed = new Set();
      this.pointer = { x: width / 2, y: height / 2, isDown: false, justPressed: false };
      this._keyCallbacks = [];

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      canvas.addEventListener('pointerdown', this._onPointerDown);
      canvas.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }

    isKeyDown(code) {
      return this.keysDown.has(code);
    }

    wasKeyPressed(code) {
      return this.keysPressed.has(code);
    }

    onKeyPress(callback) {
      this._keyCallbacks.push(callback);
    }

    _toCanvasCoords(event) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.width / rect.width;
      const scaleY = this.height / rect.height;
      return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      };
    }

    _onKeyDown(event) {
      if (!this.keysDown.has(event.code)) {
        this.keysDown.add(event.code);
        this.keysPressed.add(event.code);
        for (const cb of this._keyCallbacks) {
          cb(event.code, event.key);
        }
      }
    }

    _onKeyUp(event) {
      this.keysDown.delete(event.code);
    }

    _onPointerDown(event) {
      const pos = this._toCanvasCoords(event);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.isDown = true;
      this.pointer.justPressed = true;
    }

    _onPointerMove(event) {
      const pos = this._toCanvasCoords(event);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
    }

    _onPointerUp() {
      this.pointer.isDown = false;
    }

    endFrame() {
      this.pointer.justPressed = false;
      this.keysPressed.clear();
    }

    destroy() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
    }
  }

  MB.InputHandler = InputHandler;
})(window.MB = window.MB || {});
