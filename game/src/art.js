// Tidebell Vale — all art drawn with canvas shapes, no image files.
// The vale at golden hour: teal water, sand rims, green hearts, and the
// landmarks that make each island readable from across the water.

import { ISLANDS, BEACONS, beaconPos, shoreWobble, scatter } from './world.js';

const SCATTER = new Map(ISLANDS.map((i) => [i.id, scatter(i)]));

function islandPath(ctx, isl, scale) {
  ctx.beginPath();
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const w = shoreWobble(isl, a) * scale;
    const x = isl.x + Math.cos(a) * isl.rx * w, y = isl.y + Math.sin(a) * isl.ry * w;
    if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

const GRASS = {
  village: ['#7ec850', '#5da83e'], crystal: ['#8fd8c8', '#5fb3a4'], ruin: ['#a8c686', '#7fa35e'],
  bones: ['#d9e6a3', '#b5c47a'], falls: ['#6fce7e', '#46a85c'], volcano: ['#8a7a68', '#66584a'],
  orchard: ['#92d66a', '#67b44a'], turtle: ['#7ec850', '#4f9a52'], frost: ['#e8f4f8', '#bcd9e8'],
  lighthouse: ['#86cf6e', '#5cab4c'],
};

export function drawWater(ctx, cam, t, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b7f9e'); g.addColorStop(0.55, '#146b8c'); g.addColorStop(1, '#0d5273');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Drifting light bands and sparkle, in world space so they scroll past.
  ctx.save();
  ctx.translate(-cam.x * cam.z + W / 2, -cam.y * cam.z + H / 2); ctx.scale(cam.z, cam.z);
  ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 3 / cam.z; ctx.lineCap = 'round';
  const x0 = cam.x - W / cam.z / 2 - 80, x1 = cam.x + W / cam.z / 2 + 80;
  const y0 = cam.y - H / cam.z / 2 - 80, y1 = cam.y + H / cam.z / 2 + 80;
  for (let gy = Math.floor(y0 / 90) * 90; gy < y1; gy += 90) {
    for (let gx = Math.floor(x0 / 150) * 150; gx < x1; gx += 150) {
      const ph = Math.sin(gx * 0.013 + gy * 0.021 + t * 0.9) * 22;
      const len = 34 + 26 * (0.5 + 0.5 * Math.sin(gx * 0.007 - gy * 0.011 + t * 0.6));
      ctx.beginPath(); ctx.moveTo(gx + ph, gy); ctx.lineTo(gx + ph + len, gy); ctx.stroke();
    }
  }
  // Golden sun-path shimmer down the middle of the vale.
  const sg = ctx.createLinearGradient(1500, 0, 2300, 0);
  sg.addColorStop(0, 'rgba(255,190,90,0)'); sg.addColorStop(0.5, 'rgba(255,190,90,0.16)');
  sg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = sg; ctx.fillRect(1500, y0, 800, y1 - y0);
  ctx.restore();
}

function tree(ctx, x, y, s, frost) {
  ctx.fillStyle = 'rgba(30,60,30,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 8 * s, 20 * s, 8 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 14 * s);
  const greens = frost ? ['#cfe8f2', '#a8d0e4', '#e8f6fb'] : ['#2e7d46', '#3f9e57', '#57b96e'];
  [[0, -26, 24], [-15, -14, 17], [15, -14, 17]].forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i];
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill();
  });
}

function palm(ctx, x, y, s, t, r) {
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8 * s, y - 26 * s, x + 20 * s, y - 42 * s); ctx.stroke();
  ctx.strokeStyle = '#3f9e57'; ctx.lineWidth = 4 * s;
  for (let i = 0; i < 6; i++) {
    const a = -0.4 - i * 0.5 + Math.sin(t * 1.3 + r * 9 + i) * 0.05;
    ctx.beginPath(); ctx.moveTo(x + 20 * s, y - 42 * s);
    ctx.quadraticCurveTo(x + 20 * s + Math.cos(a) * 26 * s, y - 42 * s + Math.sin(a) * 20 * s - 8 * s,
      x + 20 * s + Math.cos(a) * 40 * s, y - 42 * s + Math.sin(a) * 30 * s + 8 * s);
    ctx.stroke();
  }
}

function house(ctx, x, y, s, r) {
  const roofs = ['#d95f4b', '#e8863a', '#c74b6e', '#7a5fb0'];
  ctx.fillStyle = 'rgba(30,50,30,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 16 * s, 34 * s, 10 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff4e0'; ctx.fillRect(x - 26 * s, y - 18 * s, 52 * s, 36 * s);
  ctx.fillStyle = roofs[Math.floor(r * 4)];
  ctx.beginPath(); ctx.moveTo(x - 32 * s, y - 16 * s); ctx.lineTo(x, y - 44 * s);
  ctx.lineTo(x + 32 * s, y - 16 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6238'; ctx.fillRect(x - 7 * s, y - 2 * s, 14 * s, 20 * s);
  ctx.fillStyle = '#ffd873';
  ctx.fillRect(x - 20 * s, y - 10 * s, 9 * s, 9 * s); ctx.fillRect(x + 11 * s, y - 10 * s, 9 * s, 9 * s);
}

function landmark(ctx, isl, t) {
  const { x, y } = isl;
  ctx.save(); ctx.translate(x, y);
  if (isl.kind === 'village' && isl.id === 'windmill') {
    ctx.fillStyle = '#f7ead2';
    ctx.beginPath(); ctx.moveTo(-26, 30); ctx.lineTo(-16, -95); ctx.lineTo(16, -95); ctx.lineTo(26, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d95f4b';
    ctx.beginPath(); ctx.moveTo(-22, -92); ctx.lineTo(0, -128); ctx.lineTo(22, -92); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -92); ctx.rotate(t * 0.55);
    ctx.fillStyle = 'rgba(255,250,235,0.95)';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(4, -9, 86, 18); }
    ctx.restore();
    ctx.fillStyle = '#8a6238'; ctx.beginPath(); ctx.arc(0, -92, 9, 0, 7); ctx.fill();
  } else if (isl.kind === 'crystal') {
    const cols = ['#7fe3f2', '#b79bf2', '#8ff2c8', '#f2a7d8'];
    [[-70, 10, 120], [-20, -30, 175], [45, 0, 140], [95, 30, 90], [-120, 40, 80]].forEach(([dx, dy, h], i) => {
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.88;
      ctx.beginPath(); ctx.moveTo(dx - 24, dy + 40); ctx.lineTo(dx, dy - h);
      ctx.lineTo(dx + 24, dy + 40); ctx.lineTo(dx, dy + 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.moveTo(dx - 4, dy + 30); ctx.lineTo(dx, dy - h); ctx.lineTo(dx + 10, dy + 30);
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    });
  } else if (isl.kind === 'ruin') {
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 13;
    [[-90, 0], [-30, -14], [35, -8], [95, 6]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(dx, dy + 46); ctx.lineTo(dx, dy - 52); ctx.stroke();
    });
    ctx.fillStyle = '#b8c6cc'; ctx.fillRect(-118, -78, 236, 20);
    // The great bell, half sunk, green with age.
    ctx.fillStyle = '#5fae9e';
    ctx.beginPath(); ctx.moveTo(-38, 78); ctx.quadraticCurveTo(-34, 6, 0, -6);
    ctx.quadraticCurveTo(34, 6, 38, 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#478a7d'; ctx.fillRect(-44, 74, 88, 13);
    ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(0, 96, 10, 0, 7); ctx.fill();
  } else if (isl.kind === 'bones') {
    ctx.strokeStyle = '#f4ecd8'; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.lineWidth = 11 - i * 0.7;
      ctx.beginPath();
      ctx.arc(-130 + i * 52, 44, 96 - i * 7, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(-190, 52); ctx.quadraticCurveTo(0, 6, 210, 48); ctx.stroke();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.ellipse(238, 40, 52, 30, 0.25, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a7a5a'; ctx.beginPath(); ctx.arc(252, 32, 9, 0, 7); ctx.fill();
  } else if (isl.kind === 'falls') {
    ctx.fillStyle = '#7d8a96';
    ctx.beginPath(); ctx.moveTo(-120, 60); ctx.lineTo(-70, -150); ctx.lineTo(60, -170);
    ctx.lineTo(120, 60); ctx.closePath(); ctx.fill();
    const cols = ['#ff6b6b', '#ffa94d', '#ffd93d', '#6bcb77', '#4d96ff', '#9b5de5'];
    cols.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(0, -60, 150 - i * 11, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    const fg = ctx.createLinearGradient(0, -150, 0, 90);
    fg.addColorStop(0, 'rgba(200,240,255,0.95)'); fg.addColorStop(1, 'rgba(140,210,245,0.55)');
    ctx.fillStyle = fg; ctx.fillRect(-26, -152, 52, 240);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const fx = -18 + i * 9, off = (t * 260 + i * 47) % 240;
      ctx.beginPath(); ctx.moveTo(fx, -150 + off); ctx.lineTo(fx, -118 + off); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(-40 + i * 14, 92 + Math.sin(t * 3 + i * 2) * 4, 20, 8, 0, 0, 7); ctx.fill();
    }
  } else if (isl.kind === 'volcano') {
    ctx.fillStyle = '#6e5a4e';
    ctx.beginPath(); ctx.moveTo(-230, 90); ctx.lineTo(-52, -190); ctx.lineTo(52, -190);
    ctx.lineTo(230, 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#57463c';
    ctx.beginPath(); ctx.moveTo(0, -190); ctx.lineTo(52, -190); ctx.lineTo(230, 90);
    ctx.lineTo(60, 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.ellipse(0, -190, 54, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffc53c'; ctx.beginPath(); ctx.ellipse(0, -192, 34, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff8a4d'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -182); ctx.quadraticCurveTo(-40, -80, -86, 40); ctx.stroke();
    ctx.strokeStyle = '#ffb03c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(20, -182); ctx.quadraticCurveTo(46, -60, 96, 52); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.09 + i / 6) % 1;
      ctx.fillStyle = `rgba(240,240,245,${0.5 * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(Math.sin(p * 5 + i) * 26 + p * 90, -205 - p * 190, 20 + p * 44, 0, 7); ctx.fill();
    }
  } else if (isl.kind === 'orchard') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, lx = Math.cos(a) * 150, ly = Math.sin(a) * 105;
      ctx.strokeStyle = 'rgba(90,60,40,0.7)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -118); ctx.quadraticCurveTo(lx / 2, -70, lx, ly - 34); ctx.stroke();
      const bob = Math.sin(t * 1.6 + i * 1.7) * 4;
      const cols = ['#ff8fab', '#ffd166', '#8ecae6', '#b8f28e'];
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.ellipse(lx, ly - 18 + bob, 13, 17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,230,0.9)';
      ctx.beginPath(); ctx.ellipse(lx, ly - 18 + bob, 6, 9, 0, 0, 7); ctx.fill();
    }
  } else if (isl.kind === 'turtle') {
    ctx.fillStyle = '#4f9a52';
    ctx.beginPath(); ctx.ellipse(0, 0, 190, 130, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a7a42'; ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.ellipse(0, 0, 60 + Math.abs(i) * 52, 42 + Math.abs(i) * 36, 0, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = '#6fbf73';
    ctx.beginPath(); ctx.arc(215, 26, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#20402a';
    ctx.beginPath(); ctx.arc(228, 18, 4.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#20402a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(232, 34, 9, 0.2, 1.6); ctx.stroke();
  } else if (isl.kind === 'frost') {
    ctx.fillStyle = '#dceef6';
    ctx.beginPath(); ctx.moveTo(-130, 60); ctx.lineTo(-30, -140); ctx.lineTo(45, -95);
    ctx.lineTo(130, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-62, -78); ctx.lineTo(-30, -140); ctx.lineTo(8, -102);
    ctx.lineTo(-16, -70); ctx.lineTo(-38, -88); ctx.closePath(); ctx.fill();
  } else if (isl.kind === 'lighthouse') {
    // The Tidebell Light itself, drawn by drawBeacon with its beam.
  }
  ctx.restore();
}

export function drawIsland(ctx, isl, t) {
  // Shallows, foam ring, sand, grass.
  islandPath(ctx, isl, 1.14); ctx.fillStyle = 'rgba(120,220,225,0.35)'; ctx.fill();
  islandPath(ctx, isl, 1.045); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  islandPath(ctx, isl, 1.0); ctx.fillStyle = '#f2ddab'; ctx.fill();
  islandPath(ctx, isl, 0.86);
  const [g1, g2] = GRASS[isl.kind] || GRASS.village;
  const g = ctx.createRadialGradient(isl.x - isl.rx * 0.3, isl.y - isl.ry * 0.35, 40, isl.x, isl.y, isl.rx);
  g.addColorStop(0, g1); g.addColorStop(1, g2);
  ctx.fillStyle = g; ctx.fill();

  const sc = SCATTER.get(isl.id);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const f of sc.flowers) {
    ctx.fillStyle = ['#ffffff', '#ffd6e8', '#fff3a6'][Math.floor(f.r * 3)];
    ctx.beginPath(); ctx.arc(f.x, f.y, 3.2, 0, 7); ctx.fill();
  }
  for (const r of sc.rocks) {
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 15 * r.s, 10 * r.s, r.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#c3ccd2';
    ctx.beginPath(); ctx.ellipse(r.x - 4 * r.s, r.y - 4 * r.s, 8 * r.s, 5 * r.s, r.r, 0, 7); ctx.fill();
  }
  landmark(ctx, isl, t);
  const sorted = [
    ...sc.trees.map((o) => ({ ...o, k: 'tree' })),
    ...sc.palms.map((o) => ({ ...o, k: 'palm' })),
    ...sc.houses.map((o) => ({ ...o, k: 'house' })),
  ].sort((a, b) => a.y - b.y);
  for (const o of sorted) {
    if (o.k === 'tree') tree(ctx, o.x, o.y, o.s, isl.kind === 'frost');
    else if (o.k === 'palm') palm(ctx, o.x, o.y, o.s, t, o.r);
    else house(ctx, o.x, o.y, o.s, o.r);
  }
  // Island name, small and friendly, on the sand.
  ctx.font = '600 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,50,60,0.55)';
  ctx.fillText(isl.name, isl.x, isl.y + isl.ry * 0.98 + 26);
}

export function drawBeacon(ctx, b, lit, isNext, t) {
  const { x, y } = beaconPos(b);
  const big = b.island === 'lighthouse';
  const h = big ? 210 : 96, w = big ? 44 : 26;
  ctx.save(); ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, -h, 4, 0, -h, big ? 340 : 190);
    glow.addColorStop(0, `hsla(${b.hue},95%,72%,0.55)`);
    glow.addColorStop(1, `hsla(${b.hue},95%,72%,0)`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -h, big ? 340 : 190, 0, 7); ctx.fill();
    // Rotating beam.
    ctx.save(); ctx.translate(0, -h); ctx.rotate(t * (big ? 0.35 : 0.6) + b.hue);
    const beam = ctx.createLinearGradient(0, 0, big ? 620 : 360, 0);
    beam.addColorStop(0, `hsla(${b.hue},95%,80%,0.40)`);
    beam.addColorStop(1, `hsla(${b.hue},95%,80%,0)`);
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(big ? 620 : 360, -46);
    ctx.lineTo(big ? 620 : 360, 46); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(30,50,40,0.28)';
  ctx.beginPath(); ctx.ellipse(6, 8, w * 1.15, 11, 0, 0, 7); ctx.fill();
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const yy = -h * (i / 5), hh = h / 5;
    const wBot = w * (1 - i * 0.09), wTop = w * (1 - (i + 1) * 0.09);
    ctx.fillStyle = i % 2 ? '#f7f2e4' : '#e0524d';
    ctx.beginPath();
    ctx.moveTo(-wBot / 2, yy); ctx.lineTo(wBot / 2, yy);
    ctx.lineTo(wTop / 2, yy - hh); ctx.lineTo(-wTop / 2, yy - hh);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#5a4632'; ctx.fillRect(-w * 0.42, -h - 8, w * 0.84, 10);
  // Lamp room.
  ctx.fillStyle = lit ? `hsl(${b.hue},95%,74%)` : '#8fa3ad';
  ctx.beginPath(); ctx.arc(0, -h - 20, big ? 19 : 13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#e0524d';
  ctx.beginPath(); ctx.moveTo(-w * 0.52, -h - 30); ctx.lineTo(0, -h - (big ? 66 : 50));
  ctx.lineTo(w * 0.52, -h - 30); ctx.closePath(); ctx.fill();
  if (big) { // the Tidebell hangs under the lamp
    ctx.fillStyle = '#f2b544';
    ctx.beginPath(); ctx.moveTo(-17, -h + 26); ctx.quadraticCurveTo(-14, -h - 2, 0, -h - 6);
    ctx.quadraticCurveTo(14, -h - 2, 17, -h + 26); ctx.closePath(); ctx.fill();
    ctx.fillRect(-20, -h + 24, 40, 7);
  }
  if (isNext && !lit) {
    const bob = Math.sin(t * 3) * 7;
    ctx.fillStyle = '#ffd93d'; ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -h - 92 + bob); ctx.lineTo(15, -h - 118 + bob); ctx.lineTo(-15, -h - 118 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = `rgba(255,217,61,${0.55 + 0.35 * Math.sin(t * 3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 6, 52 + Math.sin(t * 3) * 6, 17, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

export function drawKeeper(ctx, x, y, dir, walkPhase, sailing) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,40,50,0.30)';
  ctx.beginPath(); ctx.ellipse(2, 16, 15, 6, 0, 0, 7); ctx.fill();
  const bob = sailing ? Math.sin(walkPhase * 2) * 2 : Math.abs(Math.sin(walkPhase)) * -3;
  ctx.translate(0, bob);
  const step = sailing ? 0 : Math.sin(walkPhase) * 7;
  ctx.strokeStyle = '#37506b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-5 + step, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(5 - step, 16); ctx.stroke();
  // Yellow raincoat — the keeper is findable in every frame.
  ctx.fillStyle = '#ffc53c';
  ctx.beginPath(); ctx.moveTo(-11, 8); ctx.quadraticCurveTo(-13, -14, 0, -16);
  ctx.quadraticCurveTo(13, -14, 11, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2a93b'; ctx.fillRect(-11, 2, 22, 5);
  ctx.strokeStyle = '#f2a93b'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(-15, 4 - step * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -8); ctx.lineTo(15, 4 + step * 0.5); ctx.stroke();
  // Lantern in hand.
  ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(17, 8 + step * 0.5, 5.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2; ctx.stroke();
  // Head + sou'wester hat.
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -22, 9.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#20402a';
  ctx.beginPath(); ctx.arc(-3.5 + dir * 2, -22, 1.7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(3.5 + dir * 2, -22, 1.7, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff9f2e';
  ctx.beginPath(); ctx.ellipse(0, -29, 15, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -30, 9, Math.PI, 0); ctx.fill();
  ctx.restore();
}

export function drawBoat(ctx, x, y, ang, t, occupied) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(-34, 0, 30 + Math.sin(t * 4) * 5, 9, 0, 0, 7); ctx.fill();
  // A paper boat, folded from one enormous sheet.
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.moveTo(-42, 12); ctx.lineTo(46, 12); ctx.lineTo(26, 26); ctx.lineTo(-24, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  ctx.beginPath(); ctx.moveTo(-42, 12); ctx.lineTo(0, -34); ctx.lineTo(46, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(30, 10); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d9c69a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 12); ctx.stroke();
  // Little flag.
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -52); ctx.stroke();
  ctx.fillStyle = '#e0524d';
  ctx.beginPath(); ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(14, -50 + Math.sin(t * 6) * 3, 24, -44);
  ctx.quadraticCurveTo(12, -42, 0, -40); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (occupied) { /* keeper drawn separately, standing in the fold */ }
}

export function drawNpc(ctx, npc, x, y, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + x) * 1.5);
  ctx.fillStyle = 'rgba(20,40,50,0.28)';
  ctx.beginPath(); ctx.ellipse(2, 15, 13, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = npc.color;
  ctx.beginPath(); ctx.moveTo(-10, 14); ctx.quadraticCurveTo(-11, -12, 0, -14);
  ctx.quadraticCurveTo(11, -12, 10, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -20, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath(); ctx.arc(0, -24, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#20402a';
  ctx.beginPath(); ctx.arc(-3, -20, 1.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -20, 1.5, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawShell(ctx, x, y, t) {
  const bob = Math.sin(t * 2.4 + x * 0.05) * 3;
  ctx.save(); ctx.translate(x, y + bob);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, 'rgba(255,220,130,0.65)'); glow.addColorStop(1, 'rgba(255,220,130,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd93d'; ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 7 : 15;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
