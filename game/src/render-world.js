// render-world.js — sunset canyon: mesas, strata walls, the bright river, fires and gates.
import { clamp, riverCentreAt } from './flight-model.js';

export function makeCamera(plane, w, h) {
  const horizon = h * 0.40 + plane.pitch * 150 + Math.sin(plane.bank) * 26;
  return {
    w, h, horizon, cx: w / 2 - Math.sin(plane.bank) * 70,
    project(x, y, z) {
      const dz = z - plane.z;
      if (dz < 4) return null;
      const s = 980 / (dz + 130);
      return { x: this.cx + (x - plane.x) * s * 2.55, y: horizon + (plane.alt - y) * s * 1.28, s, dz };
    },
  };
}

function poly(ctx, pts, fill) {
  if (pts.some((p) => !p)) return;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
const seeded = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function drawSky(ctx, cam, plane, time) {
  const { w, h, horizon } = cam;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 90);
  sky.addColorStop(0, '#2b1b4d'); sky.addColorStop(0.34, '#7c2d5e');
  sky.addColorStop(0.66, '#e45a3c'); sky.addColorStop(1, '#ffb45e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const sunX = w * 0.68 - plane.x * 0.25, sunY = horizon - 118;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255,236,170,.95)'); glow.addColorStop(0.22, 'rgba(255,170,80,.55)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fillStyle = '#ffe9a8'; ctx.fill();
  ctx.fillStyle = 'rgba(255,214,150,.42)';
  for (let i = 0; i < 26; i++) {
    const cx = ((seeded(i) * 1500 - plane.z * 0.012 * (1 + i % 3)) % 1500 + 1500) % 1500 - 110;
    const cy = 26 + seeded(i + 40) * 104, cw = 46 + seeded(i + 80) * 96;
    ctx.beginPath(); ctx.ellipse(cx, cy, cw, 5 + seeded(i + 9) * 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // distant flat-top mesas, two parallax layers
  for (const [base, col, par] of [[horizon + 6, '#8a3b52', 0.02], [horizon + 26, '#6e2c42', 0.045]]) {
    ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= w; x += 64) {
      const n = seeded(Math.floor((x + plane.z * par) / 64) + par * 1000);
      ctx.lineTo(x, base - 34 - n * 92); ctx.lineTo(x + 42, base - 34 - n * 92);
    }
    ctx.lineTo(w, base); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  void time;
}

export function drawTerrain(ctx, cam, plane) {
  const bands = [];
  for (let dz = 2600; dz > 0; dz -= dz > 900 ? 260 : dz > 380 ? 130 : 62) bands.push(dz);
  bands.push(6);
  for (let i = 0; i < bands.length - 1; i++) {
    const zFar = plane.z + bands[i], zNear = plane.z + bands[i + 1];
    const shade = Math.floor(zFar / 130) % 2 === 0;
    poly(ctx, [cam.project(-340, 0, zFar), cam.project(340, 0, zFar), cam.project(340, 0, zNear), cam.project(-340, 0, zNear)],
      shade ? '#9c5a34' : '#8a4c2e');
    // scrub patches
    poly(ctx, [cam.project(-150, 0, zFar), cam.project(-58, 0, zFar), cam.project(-58, 0, zNear), cam.project(-150, 0, zNear)],
      shade ? 'rgba(96,104,52,.55)' : 'rgba(80,92,46,.55)');
    poly(ctx, [cam.project(64, 0, zFar), cam.project(152, 0, zFar), cam.project(152, 0, zNear), cam.project(64, 0, zNear)],
      shade ? 'rgba(110,112,54,.5)' : 'rgba(92,98,48,.5)');
    // the river, bright with sunset
    const rf = riverCentreAt(zFar), rn = riverCentreAt(zNear);
    const river = ctx.createLinearGradient(0, cam.horizon, 0, cam.h);
    river.addColorStop(0, '#ffd98a'); river.addColorStop(0.35, '#3fa7b8'); river.addColorStop(1, '#176b87');
    const midZ = (zFar + zNear) / 2;
    if (!((midZ > -360 && midZ < 360) || (midZ > 11240 && midZ < 11960)))
      poly(ctx, [cam.project(rf - 27, 0, zFar), cam.project(rf + 27, 0, zFar), cam.project(rn + 27, 0, zNear), cam.project(rn - 27, 0, zNear)], river);
    // canyon walls with strata
    for (const side of [-1, 1]) {
      const inner = side * 138, outer = side * 330;
      poly(ctx, [cam.project(inner, 0, zFar), cam.project(outer, 118, zFar), cam.project(outer, 118, zNear), cam.project(inner, 0, zNear)],
        shade ? '#7a3b2e' : '#6b3229');
      poly(ctx, [cam.project(side * 178, 38, zFar), cam.project(side * 330, 118, zFar), cam.project(side * 330, 118, zNear), cam.project(side * 178, 38, zNear)],
        shade ? 'rgba(214,120,70,.55)' : 'rgba(190,96,58,.55)');
      poly(ctx, [cam.project(side * 232, 76, zFar), cam.project(side * 330, 118, zFar), cam.project(side * 330, 118, zNear), cam.project(side * 232, 76, zNear)],
        'rgba(255,178,102,.35)');
    }
    // home runway and the landing strip at course end
    for (const rz of [0, 11600]) {
      if (zFar > rz - 340 && zNear < rz + 340) {
        poly(ctx, [cam.project(-23, 0.4, zFar), cam.project(23, 0.4, zFar), cam.project(23, 0.4, zNear), cam.project(-23, 0.4, zNear)], '#3c3540');
        if (Math.floor(zFar / 62) % 2 === 0)
          poly(ctx, [cam.project(-1.6, 0.6, zFar), cam.project(1.6, 0.6, zFar), cam.project(1.6, 0.6, zNear), cam.project(-1.6, 0.6, zNear)], '#ffe9b0');
      }
    }
  }
}

export function drawScenery(ctx, cam, plane, time) {
  const items = [];
  const start = Math.floor(plane.z / 46) * 46;
  for (let z = start; z < plane.z + 2400; z += 46) {
    const r = seeded(z / 46);
    if (r < 0.72) items.push({ kind: 'tree', z, x: (r < 0.36 ? -1 : 1) * (66 + r * 120), s: 0.8 + r });
    if (r > 0.93) items.push({ kind: 'hut', z: z + 20, x: (r > 0.965 ? -1 : 1) * 96, s: 1 });
    if (r > 0.55 && r < 0.62) items.push({ kind: 'rock', z: z + 12, x: (r > 0.585 ? -1 : 1) * (118 + r * 40), s: 1 + r });
  }
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    const p = cam.project(it.x, 0, it.z); if (!p) continue;
    const u = p.s * 9 * it.s;
    if (it.kind === 'tree') {
      ctx.fillStyle = '#4a2c1c'; ctx.fillRect(p.x - u * 0.06, p.y - u * 0.7, u * 0.12, u * 0.7);
      ctx.fillStyle = '#33512e';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - u * 2.15); ctx.lineTo(p.x - u * 0.62, p.y - u * 0.55);
      ctx.lineTo(p.x + u * 0.62, p.y - u * 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,80,.35)';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - u * 2.15); ctx.lineTo(p.x + u * 0.62, p.y - u * 0.55);
      ctx.lineTo(p.x, p.y - u * 0.55); ctx.closePath(); ctx.fill();
    } else if (it.kind === 'hut') {
      ctx.fillStyle = '#e8d3ae'; ctx.fillRect(p.x - u * 0.9, p.y - u * 0.85, u * 1.8, u * 0.85);
      ctx.fillStyle = '#a63d2a'; ctx.beginPath();
      ctx.moveTo(p.x - u * 1.05, p.y - u * 0.85); ctx.lineTo(p.x, p.y - u * 1.55); ctx.lineTo(p.x + u * 1.05, p.y - u * 0.85);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd873'; ctx.fillRect(p.x - u * 0.18, p.y - u * 0.62, u * 0.36, u * 0.4);
    } else {
      ctx.fillStyle = '#8a4a34'; ctx.beginPath();
      ctx.moveTo(p.x - u, p.y); ctx.lineTo(p.x - u * 0.3, p.y - u * 0.95); ctx.lineTo(p.x + u * 0.55, p.y - u * 0.7);
      ctx.lineTo(p.x + u, p.y); ctx.closePath(); ctx.fill();
    }
  }
  void time;
}

export function drawObjective(ctx, cam, obj, plane, time, active) {
  const p = cam.project(obj.x, obj.alt, obj.z);
  if (!p || p.dz > 2600) return;
  const pulse = 1 + Math.sin(time * 4) * 0.05;
  if (obj.kind === 'ring') {
    const r = clamp(p.s * 46, 12, 190) * pulse;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.92);
    ctx.lineWidth = clamp(p.s * 4.2, 3, 15);
    ctx.strokeStyle = active ? '#ffd23e' : 'rgba(255,210,62,.45)';
    ctx.shadowColor = '#ff9a2e'; ctx.shadowBlur = active ? 26 : 6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth *= 0.38;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      const a = time * 1.4 + i * Math.PI / 4;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.92, clamp(p.s * 2.4, 2, 8), 0, Math.PI * 2);
      ctx.fillStyle = '#fff0b0'; ctx.fill();
    }
  } else if (obj.kind === 'fire') {
    const base = cam.project(obj.x, 0, obj.z); if (!base) return;
    const u = clamp(p.s * 15, 5, 92);
    const health = (obj.health ?? 100) / 100;
    for (let i = 0; i < 9; i++) {
      const fx = base.x + (seeded(obj.z + i) - 0.5) * u * 2.5;
      const fh = u * (1.5 + seeded(i * 7 + obj.z) * 1.7) * health * (1 + Math.sin(time * 9 + i * 2.1) * 0.16);
      const grad = ctx.createLinearGradient(0, base.y, 0, base.y - fh);
      grad.addColorStop(0, '#c22e12'); grad.addColorStop(0.55, '#f26a1b'); grad.addColorStop(1, '#ffd23e');
      ctx.beginPath(); ctx.moveTo(fx - u * 0.42, base.y);
      ctx.quadraticCurveTo(fx - u * 0.1, base.y - fh * 0.6, fx + Math.sin(time * 6 + i) * u * 0.18, base.y - fh);
      ctx.quadraticCurveTo(fx + u * 0.3, base.y - fh * 0.55, fx + u * 0.42, base.y);
      ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      const rise = ((time * 0.14 + i / 6) % 1);
      ctx.beginPath();
      ctx.ellipse(base.x + Math.sin(time + i * 2) * u * 0.5 + rise * u * 1.6, base.y - u * (2.1 + rise * 3.4),
        u * (0.55 + rise * 0.9), u * (0.4 + rise * 0.55), 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(52,38,48,${0.5 * (1 - rise)})`; ctx.fill();
    }
    if (active) {
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(base.x, base.y, u * 1.9, u * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
  } else if (obj.kind === 'scoop') {
    const base = cam.project(obj.x, 0, obj.z); if (!base) return;
    const u = clamp(p.s * 18, 6, 110);
    ctx.strokeStyle = active ? '#7ef0ff' : 'rgba(126,240,255,.4)'; ctx.lineWidth = clamp(p.s * 2, 2, 7);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.ellipse(base.x, base.y, u * (1 + i * 0.55) * pulse, u * 0.26 * (1 + i * 0.4), 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (active && p.dz > 90) {
    const label = `${Math.round(p.dz)} m`;
    ctx.font = `700 ${clamp(p.s * 7, 13, 30)}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,8,16,.72)';
    const wdt = ctx.measureText(label).width + 22;
    ctx.beginPath(); ctx.roundRect(p.x - wdt / 2, p.y - clamp(p.s * 58, 44, 215), wdt, 30, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(label, p.x, p.y - clamp(p.s * 58, 44, 215) + 21);
  }
  void plane;
}

export function drawParticles(ctx, cam, particles) {
  for (const pt of particles) {
    const p = cam.project(pt.x, pt.y, pt.z); if (!p) continue;
    const r = clamp(p.s * pt.size, 1.5, 26);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = pt.colour; ctx.globalAlpha = clamp(pt.life, 0, 1); ctx.fill(); ctx.globalAlpha = 1;
  }
}
