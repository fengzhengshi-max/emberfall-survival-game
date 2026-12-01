// Keyboard + mouse state. Keys are tracked by code (KeyW, Space, ...)
// so layouts do not matter; the mouse is tracked in screen pixels and
// converted to world coordinates by the game loop.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    // Keys pressed since the last frame, consumed once by pressed().
    // A quick tap must register even if keyup lands before the next frame.
    this.justPressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this._onKeyDown = (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.justPressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this._onMouseUp = () => { this.mouse.down = false; };
    this._onBlur = () => { this.keys.clear(); this.mouse.down = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('blur', this._onBlur);
  }
  down(...codes) {
    return codes.some((c) => this.keys.has(c));
  }
  // True once for a key press; callers must consume it each frame.
  // Reads the just-pressed queue, so a tap shorter than one frame still counts.
  pressed(code) {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }
  consumeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }
  // Mouse position in world coordinates, given the camera's top-left.
  worldMouse(camX, camY) {
    return { x: this.mouse.x + camX, y: this.mouse.y + camY };
  }
}
