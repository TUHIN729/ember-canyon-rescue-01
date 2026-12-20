// flight-model.js — lift, stall, energy, ground handling and damage for the water bomber.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const riverCentreAt = (z) => Math.sin(z / 880) * 46 + Math.sin(z / 317) * 10;

export function newPlane() {
  return {
    x: 0, z: -260, alt: 0, speed: 0, throttle: 0, pitch: 0, bank: 0,
    heading: 90, vspeed: 0, fuel: 100, hull: 100, water: 0, flaps: false,
    airborne: false, stalled: false, scooping: false, braking: false,
    propAngle: 0, shake: 0, heat: 0,
  };
}

export function stallSpeed(plane) { return plane.flaps ? 21 : 26; }

export function stepFlight(plane, input, dt, weather) {
  const authority = clamp(plane.speed / 46, 0.12, 1);
  if (input.throttleUp) plane.throttle = clamp(plane.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - dt * 0.7, 0, 1);
  const pitchTarget = clamp(input.pitch, -1, 1) * 0.42;
  const bankTarget = clamp(input.bank, -1, 1) * 0.95;
  plane.pitch = lerp(plane.pitch, pitchTarget, 1 - Math.exp(-dt * 3.2 * authority));
  plane.bank = lerp(plane.bank, bankTarget, 1 - Math.exp(-dt * 3.8 * authority));
  plane.braking = !!input.brake;

  const drag = 0.00042 * plane.speed * plane.speed + (plane.flaps ? 0.55 : 0) + (plane.scooping ? 2.4 : 0);
  const thrust = plane.throttle * 13.5;
  const gravityAlongPath = -Math.sin(plane.pitch) * 9.2;
  plane.speed = clamp(plane.speed + (thrust - drag + gravityAlongPath) * dt, 0, 92);
  if (!plane.airborne && plane.braking) plane.speed = Math.max(0, plane.speed - dt * 16);
  if (!plane.airborne && plane.throttle < 0.05) plane.speed = Math.max(0, plane.speed - dt * 3.2);

  plane.stalled = plane.airborne && plane.speed < stallSpeed(plane);
  const liftSink = plane.speed < stallSpeed(plane) ? (stallSpeed(plane) - plane.speed) * 0.55 : 0;
  const gust = weather.gust * Math.sin(weather.time * 1.7 + plane.z / 210);
  let climb = Math.sin(plane.pitch) * plane.speed * 0.82 - liftSink + gust;
  if (!plane.airborne) climb = plane.speed > stallSpeed(plane) + 4 && plane.pitch > 0.06 ? climb : 0;
  plane.vspeed = lerp(plane.vspeed, climb, 1 - Math.exp(-dt * 2.6));
  plane.alt += plane.vspeed * dt;
  if (plane.alt > 6) plane.airborne = true;

  const turnRate = plane.airborne ? Math.sin(plane.bank) * clamp(plane.speed / 55, 0.25, 1.15) * 17 : plane.bank * 4;
  plane.heading = (plane.heading + turnRate * dt + 360) % 360;
  const courseDrift = Math.sin(plane.bank) * plane.speed * 0.34;
  plane.x += (courseDrift + weather.crosswind) * dt;
  plane.z += Math.max(0, plane.speed * Math.cos(plane.pitch)) * dt;
  plane.x = clamp(plane.x, -185, 185);
  plane.alt = clamp(plane.alt, 0, 430);
  plane.fuel = clamp(plane.fuel - dt * (0.22 + plane.throttle * 0.85), 0, 100);
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.5);
  plane.propAngle += dt * (4 + plane.throttle * 46 + plane.speed * 0.22);
  plane.shake = Math.max(0, plane.shake - dt * 2.2) + (plane.stalled ? dt * 0.7 : 0);
  plane.heat = Math.max(0, plane.heat - dt * 9);
  return plane;
}

export function touchdown(plane, surface) {
  const sink = -plane.vspeed;
  let damage = 0;
  if (sink > 7) damage = (sink - 7) * 7;
  if (Math.abs(plane.bank) > 0.55) damage += 16;
  if (surface === 'rock') damage += 34;
  if (surface === 'scrub' && plane.speed > 34) damage += 18;
  plane.hull = clamp(plane.hull - damage, 0, 100);
  plane.alt = 0; plane.vspeed = 0; plane.airborne = false;
  plane.pitch = lerp(plane.pitch, 0, 0.75); plane.bank = lerp(plane.bank, 0, 0.8);
  plane.shake = Math.min(1.4, 0.25 + damage / 28);
  return { damage, crashed: plane.hull <= 0 || sink > 17 };
}

export function surfaceAt(plane) {
  if (plane.z > -330 && plane.z < 240 && Math.abs(plane.x) < 24) return 'runway';
  if (Math.abs(plane.x - riverCentreAt(plane.z)) < 27) return 'river';
  if (Math.abs(plane.x) > 128) return 'rock';
  return 'scrub';
}
