// input.js — keyboard and mouse-stick controls, edge-triggered actions.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { active: false, x: 0, y: 0 };
  addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => pressed.add('MouseDrop'));
  return {
    read() {
      let pitch = (keys.has('ArrowUp') ? 1 : 0) + (keys.has('ArrowDown') ? -1 : 0);
      let bank = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) + (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0);
      if (mouse.active && pitch === 0 && bank === 0) { pitch = -mouse.y * 0.9; bank = mouse.x * 1.05; }
      const out = {
        pitch, bank,
        throttleUp: keys.has('KeyW'), throttleDown: keys.has('KeyS'),
        brake: keys.has('KeyB'), scoop: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        drop: pressed.has('Space') || pressed.has('MouseDrop'),
        flap: pressed.has('KeyF'), pause: pressed.has('KeyP') || pressed.has('Escape'),
        restart: pressed.has('KeyR'), start: pressed.has('Enter') || pressed.has('Space'),
        mute: pressed.has('KeyM'),
      };
      pressed.clear();
      return out;
    },
  };
}
