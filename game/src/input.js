// SHADOW BREAKER — keyboard + mouse input, kept as plain state the loop
// and the screenshot autopilot both write. Real input comes from events;
// the autopilot writes the same fields, so staged frames play real rules.
export function makeInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    autoAim: false,
    mouseX: 640,
    mouseY: 300,
    mouseDown: false,
    // Edge-triggered actions, consumed once by the loop.
    pressedPause: false,
    pressedRestart: false,
    pressedNova: false,
    pressedStart: false,
    pressedMute: false,
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'autoAim',
};

export function bindInput(input, canvas, hooks) {
  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      if (event.code === 'Space') input.fire = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') input.pressedPause = true;
    if (event.code === 'KeyR' || event.code === 'Enter') {
      input.pressedRestart = true;
      input.pressedStart = true;
    }
    if (event.code === 'KeyE') input.pressedNova = true;
    if (event.code === 'KeyM') input.pressedMute = true;
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = false;
      if (event.code === 'Space') input.fire = false;
    }
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseDown = true;
      input.fire = true;
    }
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    if (!input.autoAim) input.fire = false;
  });
  canvas.addEventListener('click', () => {
    hooks.onCanvasClick();
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = false;
    input.fire = false;
    input.mouseDown = false;
  });
}
