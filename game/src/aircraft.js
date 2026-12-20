// aircraft.js — the red-and-cream water bomber in chase view, floats, tank and spinning prop.
import { clamp } from './flight-model.js';

export function drawAircraft(ctx, plane, w, h, time) {
  const cx = w / 2 + Math.sin(plane.bank) * 36;
  const cy = h * 0.66 - plane.pitch * 92 + Math.sin(time * 2.3) * 3;
  const shake = plane.shake * 5;
  ctx.save();
  ctx.translate(cx + (Math.random() - 0.5) * shake, cy + (Math.random() - 0.5) * shake);
  ctx.rotate(plane.bank * 0.82);
  const s = 1.18;
  ctx.scale(s, s);
  // soft shadow glow under the hull
  ctx.beginPath(); ctx.ellipse(0, 86, 190, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30,8,14,.28)'; ctx.fill();
  // main wing, cream with red tips, slight dihedral
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, '#b8331f'); wing.addColorStop(0.14, '#f3e2bc'); wing.addColorStop(0.5, '#fff3d0');
  wing.addColorStop(0.86, '#f3e2bc'); wing.addColorStop(1, '#b8331f');
  ctx.beginPath();
  ctx.moveTo(-268, -34); ctx.lineTo(-58, -58); ctx.lineTo(58, -58); ctx.lineTo(268, -34);
  ctx.lineTo(252, -8); ctx.lineTo(54, -26); ctx.lineTo(-54, -26); ctx.lineTo(-252, -8);
  ctx.closePath(); ctx.fillStyle = wing; ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,20,.55)'; ctx.lineWidth = 2; ctx.stroke();
  // wing roundels and stripes
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * 196, -30, 17, 0, Math.PI * 2); ctx.fillStyle = '#176b87'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 196, -30, 9, 0, Math.PI * 2); ctx.fillStyle = '#ffd23e'; ctx.fill();
    ctx.fillStyle = '#b8331f'; ctx.fillRect(side > 0 ? 118 : -146, -48, 28, 26);
  }
  // tailplane and fin
  ctx.beginPath(); ctx.moveTo(-96, 52); ctx.lineTo(96, 52); ctx.lineTo(78, 70); ctx.lineTo(-78, 70);
  ctx.closePath(); ctx.fillStyle = '#e9d3a4'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-13, 58); ctx.lineTo(0, -2); ctx.lineTo(16, 58); ctx.closePath();
  ctx.fillStyle = '#c63a20'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('07', 1, 44);
  // fuselage, tapered boat hull
  const hull = ctx.createLinearGradient(0, -72, 0, 78);
  hull.addColorStop(0, '#fff6da'); hull.addColorStop(0.42, '#f0d9a8'); hull.addColorStop(0.72, '#c63a20'); hull.addColorStop(1, '#8e2415');
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.bezierCurveTo(38, -80, 52, -40, 50, 6);
  ctx.bezierCurveTo(48, 46, 30, 72, 0, 78);
  ctx.bezierCurveTo(-30, 72, -48, 46, -50, 6);
  ctx.bezierCurveTo(-52, -40, -38, -80, 0, -84);
  ctx.closePath(); ctx.fillStyle = hull; ctx.fill(); ctx.strokeStyle = 'rgba(80,26,16,.6)'; ctx.stroke();
  // canopy with lit glass and pilot silhouette
  const glass = ctx.createLinearGradient(0, -78, 0, -28);
  glass.addColorStop(0, '#bfefff'); glass.addColorStop(0.55, '#2e7d9b'); glass.addColorStop(1, '#123c52');
  ctx.beginPath(); ctx.ellipse(0, -52, 30, 27, 0, 0, Math.PI * 2); ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = '#5a2418'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -50, 10, 0, Math.PI * 2); ctx.fillStyle = '#2a1a20'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-11, -63, 12, 6, -0.6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  // side windows
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.roundRect(side * 34 - 7, -18 + i * 20, 14, 11, 4);
    ctx.fillStyle = '#17475e'; ctx.fill(); ctx.strokeStyle = 'rgba(255,240,200,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // water tank band and level window
  ctx.fillStyle = '#176b87'; ctx.fillRect(-49, 22, 98, 17);
  ctx.fillStyle = '#7ef0ff'; ctx.fillRect(-45, 26, 90 * clamp(plane.water / 100, 0, 1), 9);
  ctx.fillStyle = '#eaffff'; ctx.font = '700 11px Georgia, serif';
  ctx.fillText(plane.water > 4 ? `WATER ${Math.round(plane.water)}%` : 'TANK EMPTY', 0, 34);
  // engine nacelles on the wing
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 104, -38, 27, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#d84a26'; ctx.fill(); ctx.strokeStyle = 'rgba(80,26,16,.6)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(side * 104, -38, 12, 10, 0, 0, Math.PI * 2); ctx.fillStyle = '#3a2028'; ctx.fill();
  }
  // floats on struts
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#6b3a26'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 30, 34); ctx.lineTo(side * 86, 74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 96, -18); ctx.lineTo(side * 88, 72); ctx.stroke();
    const fg = ctx.createLinearGradient(0, 66, 0, 96);
    fg.addColorStop(0, '#fff0c8'); fg.addColorStop(1, '#b8331f');
    ctx.beginPath(); ctx.ellipse(side * 88, 82, 58, 13, side * 0.05, 0, Math.PI * 2);
    ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = 'rgba(80,26,16,.55)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // propeller blur disc at the nose, drawn last so it reads as motion
  ctx.save(); ctx.translate(0, -88); ctx.scale(1, 0.34);
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(40,24,30,${0.10 + plane.throttle * 0.16})`; ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,180,.5)'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = plane.propAngle + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
    ctx.strokeStyle = 'rgba(46,28,24,.75)'; ctx.lineWidth = 9; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -88, 11, 0, Math.PI * 2); ctx.fillStyle = '#ffd23e'; ctx.fill();
  ctx.strokeStyle = '#8e5a14'; ctx.lineWidth = 2; ctx.stroke();
  // navigation lights
  const blink = Math.sin(time * 6) > 0;
  ctx.beginPath(); ctx.arc(-266, -30, 6, 0, Math.PI * 2); ctx.fillStyle = blink ? '#ff3b30' : '#7a1d18'; ctx.fill();
  ctx.beginPath(); ctx.arc(266, -30, 6, 0, Math.PI * 2); ctx.fillStyle = blink ? '#35e065' : '#176b37'; ctx.fill();
  ctx.restore();
}
