// shots.js — deterministic scenes for the entry screenshots (?shot=cover|bank|drop|landing).
export function applyShot(state, name) {
  const p = state.plane;
  state.mode = 'flying'; state.frozen = true; state.time = 42.5; state.seconds = 138;
  if (name === 'cover') {
    Object.assign(p, { x: -14, z: 980, alt: 118, speed: 57, throttle: 0.86, pitch: 0.10, bank: -0.22, heading: 86, fuel: 88, hull: 100, water: 0, airborne: true });
    state.stage = 1; state.score = 1450; state.combo = 2;
    state.flash = ''; state.flashT = 0;
  } else if (name === 'bank') {
    Object.assign(p, { x: 6, z: 2050, alt: 152, speed: 62, throttle: 0.78, pitch: 0.04, bank: 0.72, heading: 104, fuel: 76, hull: 96, water: 0, airborne: true, flaps: false });
    state.stage = 2; state.score = 3300; state.combo = 3;
    state.flash = ''; state.flashT = 0;
  } else if (name === 'drop') {
    Object.assign(p, { x: 14, z: 4240, alt: 104, speed: 54, throttle: 0.72, pitch: -0.05, bank: -0.18, heading: 92, fuel: 64, hull: 94, water: 100, airborne: true });
    state.stage = 4; state.score = 6100; state.combo = 3; state.firesOut = 0;
    state.flash = ''; state.flashT = 0;
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      state.particles.push({
        x: p.x + (Math.sin(i * 12.9) * 5) - t * 34, y: p.alt - 10 - t * t * 96,
        z: p.z + 40 + t * 340, size: 1.1 + t * 1.7, life: 0.95,
        colour: i % 3 ? '#7ef0ff' : '#eaffff',
      });
    }
  } else if (name === 'landing') {
    Object.assign(p, { x: -4, z: 11210, alt: 58, speed: 39, throttle: 0.34, pitch: 0.07, bank: 0.08, heading: 90, fuel: 31, hull: 91, water: 12, airborne: true, flaps: true });
    state.stage = 10; state.score = 11800; state.combo = 4; state.firesOut = 3; state.seconds = 286;
    state.flash = ''; state.flashT = 0;
  } else {
    state.mode = 'title'; state.frozen = true;
    Object.assign(p, { x: -10, z: 760, alt: 126, speed: 58, throttle: 0.84, pitch: 0.08, bank: -0.3, heading: 88, fuel: 92, hull: 100, water: 64, airborne: true });
    state.stage = 1; state.score = 0;
  }
  state.objective = state.sortie[state.stage] || null;
  return state;
}
