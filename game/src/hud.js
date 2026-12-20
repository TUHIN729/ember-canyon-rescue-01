// hud.js — lit instruments: compass tape, speed and altitude tapes, gauges, route strip.
import { clamp } from './flight-model.js';

const panel = (ctx, x, y, w, h) => {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = 'rgba(18,10,22,.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,96,.65)'; ctx.lineWidth = 1.6; ctx.stroke();
};
const text = (ctx, s, x, y, size, colour = '#ffe9b0', align = 'center', weight = 700) => {
  ctx.font = `${weight} ${size}px Georgia, serif`; ctx.textAlign = align; ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
};

export function drawHud(ctx, state, w, h) {
  const p = state.plane;
  const knots = Math.round(p.speed * 1.944);
  const feet = Math.round(p.alt * 3.281);
  // compass tape
  panel(ctx, w / 2 - 230, 14, 460, 52);
  for (let d = -60; d <= 60; d += 15) {
    const heading = Math.round(((p.heading + d) % 360 + 360) % 360);
    const x = w / 2 + d * 3.4;
    const label = heading === 0 ? 'N' : heading === 90 ? 'E' : heading === 180 ? 'S' : heading === 270 ? 'W' : String(heading).padStart(3, '0');
    text(ctx, label, x, 38, heading % 90 === 0 ? 19 : 13, heading % 90 === 0 ? '#ffd23e' : '#d9c8a8');
    ctx.fillStyle = '#ffb45e'; ctx.fillRect(x - 1, 46, 2, 9);
  }
  ctx.beginPath(); ctx.moveTo(w / 2 - 9, 14); ctx.lineTo(w / 2 + 9, 14); ctx.lineTo(w / 2, 27);
  ctx.closePath(); ctx.fillStyle = '#ff5a3c'; ctx.fill();
  text(ctx, `HDG ${String(Math.round(p.heading)).padStart(3, '0')}°`, w / 2, 62, 14, '#7ef0ff');
  // objective banner
  if (state.objective) {
    panel(ctx, w / 2 - 330, 76, 660, 46);
    text(ctx, state.objective.label, w / 2, 105, 22, '#fff3c4');
  }
  // speed tape, left
  panel(ctx, 18, 150, 118, 330);
  text(ctx, 'AIRSPEED', 77, 176, 13, '#ffb45e');
  for (let v = Math.max(0, knots - 40); v <= knots + 40; v += 10) {
    const y = 315 - (v - knots) * 3.1;
    if (y < 190 || y > 440) continue;
    ctx.fillStyle = v < 52 ? '#ff5a3c' : '#ffe9b0'; ctx.fillRect(34, y, v % 20 === 0 ? 26 : 15, 2);
    if (v % 20 === 0) text(ctx, String(v), 96, y + 5, 14, '#ffe9b0', 'left');
  }
  panel(ctx, 28, 292, 98, 46); text(ctx, `${knots}`, 77, 324, 30, '#7ef0ff'); text(ctx, 'KNOTS', 77, 356, 11, '#ffb45e');
  // altitude tape, right
  panel(ctx, w - 136, 150, 118, 330);
  text(ctx, 'ALTITUDE', w - 77, 176, 13, '#ffb45e');
  for (let v = Math.max(0, Math.floor((feet - 400) / 100) * 100); v <= feet + 400; v += 100) {
    const y = 315 - (v - feet) * 0.31;
    if (y < 190 || y > 440) continue;
    ctx.fillStyle = '#ffe9b0'; ctx.fillRect(w - 118, y, 24, 2);
    text(ctx, String(v), w - 88, y + 5, 13, '#ffe9b0', 'left');
  }
  panel(ctx, w - 126, 292, 98, 46); text(ctx, `${feet}`, w - 77, 324, 27, '#7ef0ff'); text(ctx, 'FEET', w - 77, 356, 11, '#ffb45e');
  text(ctx, `${p.vspeed >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(p.vspeed * 197))} fpm`, w - 77, 462, 13, p.vspeed < -6 ? '#ff8a70' : '#b8e6a0');
  // bottom instrument panel
  panel(ctx, w / 2 - 352, h - 104, 704, 92);
  drawGauge(ctx, w / 2 - 292, h - 64, 31, p.throttle, 'THROTTLE', '#ffb45e');
  drawGauge(ctx, w / 2 - 202, h - 64, 31, p.fuel / 100, 'FUEL', p.fuel < 22 ? '#ff5a3c' : '#ffd23e');
  drawGauge(ctx, w / 2 + 202, h - 64, 31, p.water / 100, 'WATER', '#35c4e8');
  drawGauge(ctx, w / 2 + 292, h - 64, 31, p.hull / 100, 'HULL', p.hull < 35 ? '#ff5a3c' : '#8ee08a');
  drawHorizon(ctx, w / 2, h - 64, 38, p);
  text(ctx, `SCORE ${state.score.toLocaleString('en-US')}`, w / 2 - 102, h - 66, 17, '#fff3c4');
  text(ctx, `COMBO ×${state.combo}`, w / 2 - 102, h - 38, 15, '#ffd23e');
  const mm = String(Math.floor(state.seconds / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.seconds % 60)).padStart(2, '0');
  text(ctx, `${mm}:${ss}`, w / 2 + 128, h - 66, 19, '#fff3c4');
  text(ctx, p.flaps ? 'FLAPS DOWN' : 'FLAPS UP', w / 2 + 128, h - 38, 14, p.flaps ? '#7ef0ff' : '#9a8a76');
  // route strip
  panel(ctx, 18, h - 104, 250, 92);
  text(ctx, 'RESCUE ROUTE', 143, h - 80, 13, '#ffb45e');
  ctx.strokeStyle = 'rgba(255,233,176,.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(38, h - 42);
  for (let i = 0; i <= 20; i++) ctx.lineTo(38 + i * 10.5, h - 42 + Math.sin(i / 3.1) * 12);
  ctx.stroke();
  state.sortie.forEach((o, i) => {
    const x = 38 + clamp(o.z / 11800, 0, 1) * 210;
    const y = h - 42 + Math.sin(clamp(o.z / 11800, 0, 1) * 20 / 3.1) * 12;
    ctx.beginPath(); ctx.arc(x, y, i === state.stage ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = i < state.stage ? '#8ee08a' : i === state.stage ? '#ffd23e' : o.kind === 'fire' ? '#ff5a3c' : '#7ef0ff';
    ctx.fill();
  });
  // warnings
  const warnings = [];
  if (p.stalled) warnings.push('STALL — nose down, add power');
  if (p.fuel < 18) warnings.push('LOW FUEL');
  if (Math.abs(p.x) > 132 && p.alt < 130) warnings.push('CANYON WALL');
  if (p.heat > 55) warnings.push('HEAT — climb away from the fire');
  warnings.forEach((s, i) => {
    panel(ctx, w / 2 - 210, 132 + i * 40, 420, 34);
    text(ctx, `⚠ ${s}`, w / 2, 155 + i * 40, 17, '#ff9a7a');
  });
  if (state.flash && state.flashT > 0) {
    ctx.globalAlpha = clamp(state.flashT, 0, 1);
    text(ctx, state.flash, w / 2, 196, 40, '#fff3c4');
    ctx.globalAlpha = 1;
  }
}

function drawGauge(ctx, x, y, r, frac, label, colour) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#241426'; ctx.fill(); ctx.strokeStyle = 'rgba(255,196,96,.8)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.strokeStyle = '#d9c8a8'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = '#ffe9b0'; ctx.fill();
  text(ctx, label, x, y + r + 14, 10, '#ffb45e');
  text(ctx, `${Math.round(clamp(frac, 0, 1) * 100)}%`, x, y + 20, 12, colour);
}

function drawHorizon(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-plane.bank * 0.85); ctx.translate(0, plane.pitch * 62);
  ctx.fillStyle = '#3d7ea6'; ctx.fillRect(-r - 8, -r - 40, (r + 8) * 2, r + 40);
  ctx.fillStyle = '#8a4c2e'; ctx.fillRect(-r - 8, 0, (r + 8) * 2, r + 40);
  ctx.fillStyle = '#ffe9b0'; ctx.fillRect(-r - 8, -1.5, (r + 8) * 2, 3);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,196,96,.9)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 10, y); ctx.lineTo(x, y + 7); ctx.lineTo(x + 10, y); ctx.lineTo(x + 30, y); ctx.stroke();
  text(ctx, 'ATTITUDE', x, y + r + 14, 10, '#ffb45e');
}

export function drawTitle(ctx, state, w, h) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(26,8,26,.18)'); grad.addColorStop(1, 'rgba(26,8,26,.62)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  panel(ctx, 66, 74, 620, 470);
  text(ctx, 'EMBER CANYON', 376, 158, 62, '#ffd23e');
  text(ctx, 'R E S C U E', 376, 212, 44, '#fff3c4');
  text(ctx, 'One water bomber. Three fires. A river to reload from.', 376, 252, 19, '#f3d9ae');
  const lines = [
    'Take off, thread the smoke gates, skim the river to scoop,',
    'drop water on each fire, then land home before dark.',
    '',
    'W / S throttle      ↑ ↓ pitch      ← → or A / D bank',
    'Mouse steers like a stick      F flaps      B brake',
    'Hold SHIFT to scoop      SPACE / click to drop water',
    'P pause      R restart      M mute',
  ];
  lines.forEach((s, i) => text(ctx, s, 376, 300 + i * 30, 18, i < 2 ? '#ffe9b0' : '#d9c8a8'));
  const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER TO FLY', 376, 516, 27, '#7ef0ff');
  ctx.globalAlpha = 1;
}

export function drawEnd(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(18,6,18,.66)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 330, 120, 660, 430);
  const won = state.mode === 'complete';
  text(ctx, won ? 'CANYON SAVED' : 'SORTIE LOST', w / 2, 205, 54, won ? '#ffd23e' : '#ff8a70');
  text(ctx, state.endLine || '', w / 2, 252, 20, '#fff3c4');
  text(ctx, `SCORE  ${state.score.toLocaleString('en-US')}`, w / 2, 320, 34, '#7ef0ff');
  if (state.grade) {
    text(ctx, `FINAL  ${state.grade.total.toLocaleString('en-US')}`, w / 2, 372, 28, '#ffe9b0');
    text(ctx, state.grade.medal, w / 2, 424, 30, '#ffd23e');
  }
  text(ctx, `Hull ${Math.round(state.plane.hull)}%   ·   Fuel ${Math.round(state.plane.fuel)}%   ·   Fires out ${state.firesOut}/3`, w / 2, 472, 18, '#d9c8a8');
  text(ctx, 'PRESS R TO FLY AGAIN', w / 2, 522, 22, '#7ef0ff');
}

export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(18,6,18,.55)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 220, h / 2 - 90, 440, 180);
  text(ctx, 'PAUSED', w / 2, h / 2 - 18, 44, '#ffd23e');
  text(ctx, 'P to resume · R to restart', w / 2, h / 2 + 34, 19, '#ffe9b0');
}
