// missions.js — the rescue sortie: gates, river scoops, three fires, then home.
import { riverCentreAt } from './flight-model.js';

export const COURSE_END = 11800;

export function buildSortie() {
  return [
    { kind: 'takeoff', label: 'TAKE OFF — full throttle, rotate at 65 kt', x: 0, z: 240, alt: 45, points: 400 },
    { kind: 'ring', label: 'THREAD THE SMOKE GATE', x: -28, z: 1250, alt: 120, points: 700 },
    { kind: 'ring', label: 'GATE 2 — bank through the canyon bend', x: 42, z: 2350, alt: 155, points: 800 },
    { kind: 'scoop', label: 'SCOOP — skim the river, hold SHIFT', x: riverCentreAt(3500), z: 3500, alt: 8, points: 600 },
    { kind: 'fire', label: 'FIRE 1 — drop water with SPACE', x: -78, z: 4650, alt: 0, points: 1400, health: 100 },
    { kind: 'scoop', label: 'SCOOP AGAIN — low over the bright water', x: riverCentreAt(5800), z: 5800, alt: 8, points: 600 },
    { kind: 'ring', label: 'GATE 3 — climb for the high gate', x: 18, z: 6900, alt: 210, points: 900 },
    { kind: 'fire', label: 'FIRE 2 — village edge, mind the heat', x: 84, z: 8050, alt: 0, points: 1600, health: 100 },
    { kind: 'scoop', label: 'LAST SCOOP — tank full for the ridge', x: riverCentreAt(9200), z: 9200, alt: 8, points: 600 },
    { kind: 'fire', label: 'FIRE 3 — ridge fire, drop true', x: -52, z: 10350, alt: 0, points: 1800, health: 100 },
    { kind: 'land', label: 'LAND HOME — gentle, centred, stop', x: 0, z: 11600, alt: 0, points: 1500 },
  ];
}

export function gradeDrop(distance) {
  if (distance < 34) return { label: 'DIRECT HIT', points: 900, douse: 100 };
  if (distance < 70) return { label: 'GOOD DROP', points: 550, douse: 72 };
  if (distance < 120) return { label: 'PARTIAL SOAK', points: 260, douse: 40 };
  return { label: 'MISSED THE FIRE', points: 0, douse: 0 };
}

export function sortieGrade(score, hull, fuel, seconds) {
  const total = score + Math.round(hull * 9 + fuel * 5 - Math.max(0, seconds - 240) * 2);
  const medal = total >= 12500 ? 'EMBER ACE' : total >= 9800 ? 'CANYON CAPTAIN' : total >= 7000 ? 'RIVER PILOT' : 'SMOKE CHASER';
  return { total, medal };
}
