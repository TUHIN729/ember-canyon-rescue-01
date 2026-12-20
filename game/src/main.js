// main.js — Ember Canyon Rescue: game loop, sortie stages, drops, scoops and scoring.
import { clamp, newPlane, stepFlight, touchdown, surfaceAt, riverCentreAt } from './flight-model.js';
import { buildSortie, gradeDrop, sortieGrade } from './missions.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeCamera, drawSky, drawTerrain, drawScenery, drawObjective, drawParticles } from './render-world.js';
import { drawAircraft } from './aircraft.js';
import { drawHud, drawTitle, drawEnd, drawPaused } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const input = createInput(canvas);
const audio = createAudio();
const shotName = new URLSearchParams(location.search).get('shot');

function freshState() {
  const sortie = buildSortie();
  return {
    mode: 'title', plane: newPlane(), sortie, stage: 0, objective: sortie[0],
    score: 0, combo: 1, seconds: 0, time: 0, particles: [], drops: [],
    flash: '', flashT: 0, firesOut: 0, grade: null, endLine: '', frozen: false,
    warnedStall: false, scoopTick: 0,
  };
}
let state = freshState();
if (shotName) state = applyShot(state, shotName);

function announce(text, seconds = 2.4) { state.flash = text; state.flashT = seconds; }

function advance(points, label) {
  const gained = Math.round(points * (1 + (state.combo - 1) * 0.25));
  state.score += gained;
  announce(`${label}  +${gained.toLocaleString('en-US')}`);
  audio.chime();
  state.stage += 1;
  state.objective = state.sortie[state.stage] || null;
  if (!state.objective) finish(true, 'Every fire is out and the bomber is home.');
}

function finish(won, line) {
  if (state.mode === 'complete' || state.mode === 'crashed') return;
  state.mode = won ? 'complete' : 'crashed';
  state.endLine = line;
  state.grade = sortieGrade(state.score, state.plane.hull, state.plane.fuel, state.seconds);
  if (won) audio.chime(); else audio.thud();
}

function spawnSpray(x, y, z, count, colour, spread = 9, rise = 4) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * spread, y: y + Math.random() * rise,
      z: z + (Math.random() - 0.5) * spread, size: 1.6 + Math.random() * 2.6,
      life: 0.75 + Math.random() * 0.5, colour,
      vx: (Math.random() - 0.5) * 7, vy: Math.random() * 5, vz: (Math.random() - 0.5) * 7,
    });
  }
}

function dropWater() {
  const p = state.plane;
  if (p.water < 18) { announce('TANK TOO LOW — scoop from the river'); audio.warn(); return; }
  const amount = p.water; p.water = 0;
  state.drops.push({ x: p.x, y: Math.max(4, p.alt - 6), z: p.z + 24, vx: Math.sin(p.bank) * 9, vy: -3, vz: p.speed * 0.92, amount });
  announce('WATER AWAY');
  audio.splash();
}

function resolveDrop(drop) {
  let best = null, bestDist = Infinity;
  for (const o of state.sortie) {
    if (o.kind !== 'fire' || (o.health ?? 0) <= 0) continue;
    const d = Math.hypot(drop.x - o.x, drop.z - o.z);
    if (d < bestDist) { bestDist = d; best = o; }
  }
  spawnSpray(drop.x, 5, drop.z, 42, '#bdf3ff', 34, 13);
  if (!best) return;
  const grade = gradeDrop(bestDist);
  if (grade.douse > 0) {
    best.health = Math.max(0, best.health - grade.douse * (drop.amount / 100));
    spawnSpray(best.x, 18, best.z, 34, '#e8f4f2', 42, 26);
    if (best.health <= 0) {
      state.firesOut += 1; state.combo = Math.min(6, state.combo + 1);
      if (state.objective === best) advance(best.points + grade.points, `${grade.label} — FIRE OUT`);
      else { state.score += best.points + grade.points; announce(`${grade.label} — FIRE OUT`); }
      return;
    }
    announce(`${grade.label} — fire at ${Math.round(best.health)}%, scoop again`);
    state.score += grade.points;
    if (state.objective === best) {
      // A partial soak sends the pilot back to the river: insert a fresh scoop stage.
      state.sortie.splice(state.stage + 1, 0, {
        kind: 'scoop', label: 'SCOOP AGAIN — finish that fire', x: riverCentreAt(state.plane.z + 900),
        z: state.plane.z + 900, alt: 8, points: 300,
      });
      state.stage += 1; state.objective = state.sortie[state.stage];
      state.sortie.splice(state.stage + 1, 0, best);
    }
  } else {
    state.combo = 1;
    announce(grade.label + ' — scoop and try again');
    if (state.objective?.kind === 'fire') {
      const fire = state.objective;
      state.sortie.splice(state.stage + 1, 0,
        { kind: 'scoop', label: 'SCOOP AGAIN — line up the drop', x: riverCentreAt(state.plane.z + 900), z: state.plane.z + 900, alt: 8, points: 300 },
        fire);
      state.stage += 1; state.objective = state.sortie[state.stage];
    }
  }
}

function update(dt) {
  const ctl = input.read();
  if (ctl.mute) announce(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2);
  if (state.frozen) return;
  state.time += dt;
  if (state.flashT > 0) state.flashT -= dt;
  if (ctl.restart && state.mode !== 'title') { state = freshState(); state.mode = 'flying'; audio.start(); return; }
  if (state.mode === 'title') {
    // Attract flight behind the title panel.
    const p = state.plane;
    Object.assign(p, { x: Math.sin(state.time * 0.24) * 26, z: 700 + (state.time * 34) % 900, alt: 128 + Math.sin(state.time * 0.5) * 14, speed: 58, throttle: 0.84, pitch: 0.06, bank: Math.sin(state.time * 0.24) * 0.42, heading: 90 + Math.sin(state.time * 0.24) * 14, airborne: true, water: 64 });
    p.propAngle += dt * 42;
    if (ctl.start) { state = freshState(); state.mode = 'flying'; audio.start(); announce('FULL THROTTLE — W to spool up', 3); }
    return;
  }
  if (ctl.pause && (state.mode === 'flying' || state.mode === 'paused')) {
    state.mode = state.mode === 'paused' ? 'flying' : 'paused';
  }
  if (state.mode !== 'flying') return;
  state.seconds += dt;
  const p = state.plane;
  if (ctl.flap) { p.flaps = !p.flaps; announce(p.flaps ? 'FLAPS DOWN — slower, steadier' : 'FLAPS UP', 1.4); }
  if (ctl.drop) dropWater();
  const weather = {
    time: state.time,
    gust: 0.35 + state.stage * 0.22,
    crosswind: Math.sin(state.time * 0.31) * (1.2 + state.stage * 0.35),
  };
  const wasAirborne = p.airborne;
  p.scooping = false;
  stepFlight(p, ctl, dt, weather);
  audio.update(p);
  if (p.stalled && !state.warnedStall) { audio.warn(); state.warnedStall = true; }
  if (!p.stalled) state.warnedStall = false;

  // Scooping: low, slow enough, over the river, holding SHIFT.
  const overRiver = Math.abs(p.x - riverCentreAt(p.z)) < 27;
  if (ctl.scoop && overRiver && p.alt < 17 && p.speed > 30 && p.speed < 68) {
    p.scooping = true;
    p.water = clamp(p.water + dt * 34, 0, 100);
    p.alt = Math.max(5, p.alt - dt * 5);
    state.scoopTick += dt;
    if (state.scoopTick > 0.08) { state.scoopTick = 0; spawnSpray(p.x, 3, p.z - 18, 5, '#c9f4ff', 16, 8); }
    if (p.water >= 100 && state.objective?.kind === 'scoop') {
      state.combo = Math.min(6, state.combo + 1);
      advance(state.objective.points, 'TANK FULL');
    }
  }
  // Ground contact.
  if (p.alt <= 0.01 && (wasAirborne || p.vspeed < 0)) {
    const surface = surfaceAt(p);
    if (surface === 'river' && p.speed > 30 && ctl.scoop) {
      p.alt = 4; p.vspeed = 0; // planing on the step while scooping
    } else {
      const hit = touchdown(p, surface);
      spawnSpray(p.x, 3, p.z, 26, surface === 'river' ? '#bdf3ff' : '#d8a06a', 24, 9);
      if (hit.crashed) { finish(false, surface === 'rock' ? 'The canyon wall won that one.' : 'A landing the hull could not forgive.'); return; }
      if (hit.damage > 4) { announce(`HARD TOUCHDOWN — hull ${Math.round(p.hull)}%`); audio.thud(); state.combo = 1; }
      else if (wasAirborne) announce(surface === 'runway' ? 'TOUCHDOWN — brake with B' : 'DOWN ON THE ' + surface.toUpperCase(), 1.8);
    }
  }
  if (Math.abs(p.x) > 168 && p.alt < 112 && p.airborne) {
    p.hull = clamp(p.hull - dt * 26, 0, 100); p.shake = 1.1;
    if (p.hull <= 0) { finish(false, 'Clipped the canyon wall once too often.'); return; }
  }
  // Fire heat.
  for (const o of state.sortie) {
    if (o.kind === 'fire' && (o.health ?? 0) > 0 && Math.abs(p.z - o.z) < 130 && Math.abs(p.x - o.x) < 70 && p.alt < 75) {
      p.heat = clamp(p.heat + dt * 42, 0, 100);
      if (p.heat > 88) { p.hull = clamp(p.hull - dt * 9, 0, 100); }
    }
  }
  if (p.fuel <= 0 && !p.airborne && p.speed < 2) { finish(false, 'Out of fuel on the canyon floor.'); return; }

  // Objective checks.
  const obj = state.objective;
  if (obj) {
    if (obj.kind === 'takeoff' && p.airborne && p.alt > 42) advance(obj.points, 'AIRBORNE');
    else if (obj.kind === 'ring' && Math.abs(p.z - obj.z) < 46) {
      const off = Math.hypot(p.x - obj.x, (p.alt - obj.alt) * 0.8);
      if (off < 52) { state.combo = Math.min(6, state.combo + 1); advance(obj.points + (off < 20 ? 350 : 0), off < 20 ? 'DEAD CENTRE' : 'THROUGH THE GATE'); }
      else if (p.z > obj.z + 30) { state.combo = 1; advance(0, 'GATE MISSED'); }
    } else if (obj.kind === 'scoop' && p.z > obj.z + 700 && p.water < 100) {
      // Missed the marked stretch: the river is still there, keep the stage, move the marker on.
      obj.z = p.z + 650; obj.x = riverCentreAt(obj.z);
      announce('KEEP SKIMMING — scoop marker moved on', 1.8);
    } else if (obj.kind === 'land' && !p.airborne && p.speed < 3 && Math.abs(p.x) < 26 && p.z > obj.z - 420) {
      advance(obj.points, 'HOME AND STOPPED');
    } else if (obj.kind === 'land' && p.z > obj.z + 900) {
      finish(state.firesOut === 3, state.firesOut === 3 ? 'Fires out, but the strip slipped past.' : 'The canyon needed more water.');
    }
  }
  // Falling water.
  for (const d of state.drops) {
    d.vy -= dt * 21; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
    spawnSpray(d.x, d.y, d.z, 2, '#9fe8ff', 7, 2);
    if (d.y <= 2) { d.done = true; resolveDrop(d); }
  }
  state.drops = state.drops.filter((d) => !d.done);
  for (const pt of state.particles) {
    pt.life -= dt * 0.85; pt.x += (pt.vx || 0) * dt; pt.y += (pt.vy || 0) * dt; pt.z += (pt.vz || 0) * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
}

function render() {
  const p = state.plane;
  const cam = makeCamera(p, W, H);
  ctx.save();
  if (p.shake > 0.02 && !state.frozen) ctx.translate((Math.random() - 0.5) * p.shake * 7, (Math.random() - 0.5) * p.shake * 7);
  drawSky(ctx, cam, p, state.time);
  drawTerrain(ctx, cam, p);
  drawScenery(ctx, cam, p, state.time);
  const objectives = [...state.sortie].sort((a, b) => b.z - a.z);
  for (const o of objectives) drawObjective(ctx, cam, o, p, state.time, o === state.objective);
  drawParticles(ctx, cam, state.particles);
  drawAircraft(ctx, p, W, H, state.time);
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(20,4,16,0)'); vg.addColorStop(1, 'rgba(20,4,16,.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (state.mode === 'title') drawTitle(ctx, state, W, H);
  else {
    drawHud(ctx, state, W, H);
    if (state.mode === 'paused') drawPaused(ctx, W, H);
    if (state.mode === 'complete' || state.mode === 'crashed') drawEnd(ctx, state, W, H);
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
