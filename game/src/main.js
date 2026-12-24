// Tidebell Vale — sail a paper boat across a flooded valley, walk its
// islands, and relight seven beacons before the tide bell tolls.
// WASD/arrows move · Shift sprint · E board, talk, light · Tab map · P pause

import { WORLD, ISLANDS, BEACONS, NPCS, SHELLS, islandById, beaconPos, landness, isLand } from './world.js';
import { drawWater, drawIsland, drawBeacon, drawKeeper, drawBoat, drawNpc, drawShell } from './art.js';
import { startAudio, tickAudio, sfx, toggleMute } from './audio.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 720;
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  mode: 'title', t: 0, time: 0, started: 0,
  px: 700, py: 2330, dir: 1, walk: 0, sailing: false,
  boat: { x: 830, y: 2420, ang: -0.5 },
  lit: BEACONS.map(() => false), shells: new Set(), talkIdx: {},
  toast: '', toastUntil: 0, dialog: null, dialogUntil: 0,
  fireworks: [], crabs: [], birds: [], paused: false, muted: false, won: false,
  cam: { x: 900, y: 2200, z: 0.9 },
};
for (let i = 0; i < 26; i++) {
  const isl = ISLANDS[i % ISLANDS.length];
  S.crabs.push({ isl, a: Math.random() * 6.28, sp: 0.05 + Math.random() * 0.08, ph: Math.random() * 9 });
}
for (let i = 0; i < 14; i++) S.birds.push({ x: Math.random() * WORLD.w, y: Math.random() * WORLD.h, sp: 26 + Math.random() * 30, ph: Math.random() * 9 });

const nextBeacon = () => S.lit.findIndex((l) => !l);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function toast(msg, secs = 4.5) {
  S.toast = msg; S.toastUntil = S.t + secs;
  if (status) status.textContent = msg;
}

function questText() {
  const n = nextBeacon();
  if (S.won) return 'The vale is lit. Sail anywhere — it is yours.';
  if (n === -1) return 'All seven lit! Ring the Tidebell at the lighthouse (E).';
  const b = BEACONS[n], isl = islandById(b.island);
  return `Light the ${b.name} on ${isl.name}`;
}

// ---- shot staging: real game states, posed for the screenshots ----
function stageShot() {
  if (shot) S.t = 12.5;
  if (shot === 'cover') {
    S.mode = 'title'; S.lit = [true, true, true, true, true, true, false];
    S.sailing = true; S.px = 3070; S.py = 730; S.boat = { x: 3070, y: 730, ang: -0.85 };
    S.cam = { x: 3030, y: 760, z: 0.62 }; S.shells = new Set([0, 1, 2, 3, 4]);
  } else if (shot === 'map') {
    S.mode = 'map'; S.lit = [true, true, false, false, false, false, false];
    S.sailing = true; S.px = 1330; S.py = 1330; S.boat = { x: 1330, y: 1330, ang: -2.2 };
    S.shells = new Set([0, 1, 2]);
  } else if (shot === 'village') {
    S.mode = 'play'; S.lit = [false, false, false, false, false, false, false];
    S.px = 1010; S.py = 1900; S.boat = { x: 1330, y: 2050, ang: 0.4 };
    S.cam = { x: 1060, y: 1820, z: 1.0 };
    S.dialog = { name: 'Miller Bram', text: 'Wind’s fair from the west today. Your paper boat will fly.' };
    S.dialogUntil = 1e9;
  } else if (shot === 'win') {
    S.mode = 'won'; S.won = true; S.lit = BEACONS.map(() => true);
    S.px = 3260; S.py = 520; S.boat = { x: 3020, y: 780, ang: -0.9 };
    S.cam = { x: 3200, y: 660, z: 0.62 }; S.shells = new Set(SHELLS.map((s) => s.id));
    for (let i = 0; i < 24; i++) S.fireworks.push(firework(true));
  }
}

function firework(anywhere) {
  return {
    x: S.cam.x + (Math.random() - 0.5) * 1500, y: S.cam.y - 260 + Math.random() * 320,
    hue: Math.random() * 360, born: S.t - (anywhere ? Math.random() * 1.6 : 0),
    seed: Math.random() * 9,
  };
}

// ---- input ----
const keys = new Set();
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  startAudio();
  if (S.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) begin();
  else if (e.code === 'Tab') S.mode = S.mode === 'map' ? 'play' : (S.mode === 'play' ? 'map' : S.mode);
  else if (e.code === 'KeyP' && (S.mode === 'play' || S.mode === 'won')) S.paused = !S.paused;
  else if (e.code === 'KeyN') { S.muted = toggleMute(); toast(S.muted ? 'Sound off' : 'Sound on', 1.6); }
  else if (e.code === 'KeyE') interact();
  else if (e.code === 'KeyR' && S.mode === 'won') location.reload();
});
addEventListener('keyup', (e) => keys.delete(e.code));
cv.addEventListener('pointerdown', () => { startAudio(); if (S.mode === 'title') begin(); });

function begin() {
  S.mode = 'play'; S.started = S.t;
  toast('Grandma Wren: “Seven beacons dark, love. Your boat waits at the dock — press E to board.”', 6);
}

function interact() {
  if (S.mode !== 'play' && S.mode !== 'won') return;
  const n = nextBeacon();
  // Light the next beacon (or ring the bell when all are lit).
  for (let i = 0; i < BEACONS.length; i++) {
    const p = beaconPos(BEACONS[i]);
    if (dist(S.px, S.py, p.x, p.y) < 95 && !S.sailing) {
      if (!S.lit[i] && i === n) {
        S.lit[i] = true; sfx.beacon(i);
        const left = BEACONS.length - S.lit.filter(Boolean).length;
        toast(left ? `${BEACONS[i].name} wakes! ${left} beacon${left > 1 ? 's' : ''} still dark.`
                   : 'The last beacon wakes! Now ring the Tidebell — press E here again.', 5.5);
        for (let k = 0; k < 26; k++) S.fireworks.push({ ...firework(false), x: p.x + (Math.random() - 0.5) * 260, y: p.y - 160 - Math.random() * 140 });
        return;
      }
      if (i === BEACONS.length - 1 && S.lit.every(Boolean) && !S.won) {
        S.won = true; S.mode = 'won'; sfx.bell(); setTimeout(() => sfx.win(), 900);
        const mins = Math.floor((S.t - S.started) / 60), secs = Math.floor((S.t - S.started) % 60);
        toast(`The Tidebell tolls and the whole vale answers. Lit in ${mins}:${String(secs).padStart(2, '0')} · ${S.shells.size}/12 star shells. Press R to sail again.`, 12);
        return;
      }
      if (!S.lit[i] && i !== n) { toast('This beacon sleeps out of turn — follow the golden route.', 3.5); return; }
    }
  }
  // Talk.
  for (const npc of NPCS) {
    const isl = islandById(npc.island);
    if (!S.sailing && dist(S.px, S.py, isl.x + npc.dx, isl.y + npc.dy) < 85) {
      const idx = (S.talkIdx[npc.name] || 0) % npc.lines.length;
      S.talkIdx[npc.name] = idx + 1;
      S.dialog = { name: npc.name, text: npc.lines[idx] };
      S.dialogUntil = S.t + 5.5; sfx.talk();
      return;
    }
  }
  // Board / step ashore.
  if (!S.sailing && dist(S.px, S.py, S.boat.x, S.boat.y) < 110) {
    S.sailing = true; S.px = S.boat.x; S.py = S.boat.y; sfx.board();
    toast('Aboard the paper boat. WASD to sail, Shift for a fair wind, E to step ashore.', 4);
  } else if (S.sailing) {
    if (landness(S.px, S.py) > 0.72) {
      S.sailing = false; sfx.splash();
      toast('Ashore. The boat will wait in the shallows.', 2.6);
    } else toast('Too deep to step off here — sail into the pale shallows by a shore.', 3.2);
  }
}

// ---- simulation ----
function step(dt) {
  S.t += dt;
  tickAudio(dt, S.sailing);
  for (const b of S.birds) { b.x += b.sp * dt; b.y += Math.sin(S.t + b.ph) * 9 * dt; if (b.x > WORLD.w + 80) b.x = -80; }
  for (const c of S.crabs) c.a += c.sp * dt;
  S.fireworks = S.fireworks.filter((f) => S.t - f.born < 2.2);
  if (S.mode === 'won' && Math.random() < dt * 2.4) S.fireworks.push(firework(false));
  if (S.mode !== 'play' && S.mode !== 'won') return;

  let mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  let my = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  const mag = Math.hypot(mx, my);
  if (mag > 0) {
    mx /= mag; my /= mag;
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    let speed = S.sailing ? (sprint ? 470 : 330) : (sprint ? 300 : 205);
    if (!S.sailing && !isLand(S.px, S.py)) speed *= 0.45; // wading / swimming
    if (S.sailing && isLand(S.px + mx * 46, S.py + my * 46) && landness(S.px + mx * 46, S.py + my * 46) > 0.98) {
      speed *= 0.25; // hull scraping the shallows
    }
    S.px = Math.max(40, Math.min(WORLD.w - 40, S.px + mx * speed * dt));
    S.py = Math.max(40, Math.min(WORLD.h - 40, S.py + my * speed * dt));
    if (mx !== 0) S.dir = Math.sign(mx);
    S.walk += dt * (S.sailing ? 3.2 : speed / 26);
    if (S.sailing) {
      S.boat.x = S.px; S.boat.y = S.py;
      const target = Math.atan2(my, mx);
      let d = target - S.boat.ang;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      S.boat.ang += d * Math.min(1, dt * 5);
      if (Math.random() < dt * 7) sfx.splash();
    } else if (Math.random() < dt * 4.5) sfx.step();
  }
  // Star shells.
  for (const sh of SHELLS) {
    if (!S.shells.has(sh.id) && dist(S.px, S.py, sh.x, sh.y) < 52) {
      S.shells.add(sh.id); sfx.shell();
      toast(`Star shell found — ${S.shells.size} of 12.`, 3);
    }
  }
  // Camera follows, easing; zoom breathes out while sailing fast.
  const targetZ = S.sailing ? 0.82 : 1.0;
  S.cam.x += (S.px - S.cam.x) * Math.min(1, dt * 3.2);
  S.cam.y += (S.py - S.cam.y) * Math.min(1, dt * 3.2);
  S.cam.z += (targetZ - S.cam.z) * Math.min(1, dt * 1.6);
}

// ---- drawing ----
function worldTransform() {
  ctx.translate(W / 2, H / 2); ctx.scale(S.cam.z, S.cam.z); ctx.translate(-S.cam.x, -S.cam.y);
}
const inView = (x, y, r) =>
  Math.abs(x - S.cam.x) < W / S.cam.z / 2 + r && Math.abs(y - S.cam.y) < H / S.cam.z / 2 + r;

function drawRoute() {
  const n = nextBeacon();
  if (n === -1 && !S.won) return;
  const target = n === -1 ? beaconPos(BEACONS[6]) : beaconPos(BEACONS[n]);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([3, 30]); ctx.lineDashOffset = -S.t * 52;
  const mx = (S.px + target.x) / 2, my = (S.py + target.y) / 2 - 120;
  for (const [style, width] of [['rgba(122,72,0,0.60)', 12], ['rgba(255,217,61,0.95)', 7]]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(S.px, S.py);
    ctx.quadraticCurveTo(mx, my, target.x, target.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawWorld() {
  drawWater(ctx, S.cam, S.t, W, H);
  ctx.save(); worldTransform();
  for (const isl of ISLANDS) if (inView(isl.x, isl.y, 620)) drawIsland(ctx, isl, S.t);
  drawRoute();
  // Crabs patrolling the sand.
  ctx.fillStyle = '#e0524d';
  for (const c of S.crabs) {
    const x = c.isl.x + Math.cos(c.a) * c.isl.rx * 0.93, y = c.isl.y + Math.sin(c.a) * c.isl.ry * 0.93;
    if (!inView(x, y, 60)) continue;
    ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 11, y - 5, 4.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 11, y - 5, 4.5, 0, 7); ctx.fill();
  }
  for (const sh of SHELLS) if (!S.shells.has(sh.id) && inView(sh.x, sh.y, 80)) drawShell(ctx, sh.x, sh.y, S.t);
  BEACONS.forEach((b, i) => {
    const p = beaconPos(b);
    if (inView(p.x, p.y, 700)) drawBeacon(ctx, b, S.lit[i], i === nextBeacon(), S.t);
  });
  for (const npc of NPCS) {
    const isl = islandById(npc.island), x = isl.x + npc.dx, y = isl.y + npc.dy;
    if (inView(x, y, 120)) drawNpc(ctx, npc, x, y, S.t);
  }
  drawBoat(ctx, S.boat.x, S.boat.y, S.boat.ang, S.t, S.sailing);
  drawKeeper(ctx, S.px, S.py - (S.sailing ? 16 : 0), S.dir, S.walk, S.sailing);
  // Birds.
  ctx.strokeStyle = 'rgba(30,50,70,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const b of S.birds) {
    if (!inView(b.x, b.y, 80)) continue;
    const f = Math.sin(S.t * 7 + b.ph) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y - f); ctx.quadraticCurveTo(b.x - 4, b.y + 3, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y + 3, b.x + 13, b.y - f);
    ctx.stroke();
  }
  // Fireworks.
  for (const fw of S.fireworks) {
    const age = S.t - fw.born, p = age / 2.2;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + fw.seed;
      const r = p * 150, x = fw.x + Math.cos(a) * r, y = fw.y + Math.sin(a) * r + p * p * 70;
      ctx.fillStyle = `hsla(${fw.hue},95%,${68 - p * 18}%,${1 - p})`;
      ctx.beginPath(); ctx.arc(x, y, 4.2 * (1 - p) + 1, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  // Golden-hour wash + vignette.
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, 'rgba(255,170,80,0.14)'); wash.addColorStop(0.6, 'rgba(255,170,80,0)');
  wash.addColorStop(1, 'rgba(20,40,90,0.16)');
  ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,24,38,0.38)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function panel(x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(8,38,54,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,130,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawMinimap(x, y, w, h, big) {
  panel(x - 8, y - 8, w + 16, h + 16, 16);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#1b7f9e'); g.addColorStop(1, '#0d5273');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const sx = (wx) => x + (wx / WORLD.w) * w, sy = (wy) => y + (wy / WORLD.h) * h;
  for (const isl of ISLANDS) {
    ctx.fillStyle = '#f2ddab';
    ctx.beginPath(); ctx.ellipse(sx(isl.x), sy(isl.y), (isl.rx / WORLD.w) * w, (isl.ry / WORLD.h) * h, 0, 0, 7); ctx.fill();
    ctx.fillStyle = isl.kind === 'volcano' ? '#8a7a68' : isl.kind === 'frost' ? '#e8f4f8' : '#5da83e';
    ctx.beginPath(); ctx.ellipse(sx(isl.x), sy(isl.y), (isl.rx / WORLD.w) * w * 0.84, (isl.ry / WORLD.h) * h * 0.84, 0, 0, 7); ctx.fill();
  }
  if (big) {
    ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
    for (const isl of ISLANDS) {
      const lx = sx(isl.x), ly = sy(isl.y) + (isl.ry / WORLD.h) * h + 17;
      ctx.strokeStyle = 'rgba(240,250,255,0.85)'; ctx.lineWidth = 4;
      ctx.strokeText(isl.name, lx, ly);
      ctx.fillStyle = 'rgba(8,38,54,0.92)';
      ctx.fillText(isl.name, lx, ly);
    }
  }
  // Sailing route through every beacon.
  ctx.strokeStyle = 'rgba(255,217,61,0.9)'; ctx.lineWidth = big ? 3.5 : 2.5;
  ctx.setLineDash([1, big ? 11 : 8]); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(830), sy(2420));
  for (const b of BEACONS) { const p = beaconPos(b); ctx.lineTo(sx(p.x), sy(p.y)); }
  ctx.stroke(); ctx.setLineDash([]);
  BEACONS.forEach((b, i) => {
    const p = beaconPos(b);
    ctx.fillStyle = S.lit[i] ? '#ffd93d' : '#5a6b74';
    ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), big ? 9 : 6, 0, 7); ctx.fill(); ctx.stroke();
    if (i === nextBeacon()) {
      ctx.strokeStyle = `rgba(255,217,61,${0.6 + 0.4 * Math.sin(S.t * 4)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), (big ? 15 : 10) + Math.sin(S.t * 4) * 2.5, 0, 7); ctx.stroke();
    }
  });
  for (const sh of SHELLS) {
    if (S.shells.has(sh.id) || !big) continue;
    ctx.fillStyle = 'rgba(255,220,130,0.9)';
    ctx.beginPath(); ctx.arc(sx(sh.x), sy(sh.y), 3.5, 0, 7); ctx.fill();
  }
  // Keeper.
  ctx.fillStyle = '#ffc53c'; ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(sx(S.px), sy(S.py), big ? 8 : 6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawHud() {
  // Quest card (the win banner takes its place at the end).
  if (S.mode !== 'won') {
  panel(18, 16, 470, 96);
  ctx.textAlign = 'left';
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = '#ffd98a';
  ctx.fillText('✦  THE KEEPER’S ROUTE', 38, 44);
  ctx.font = '600 21px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(questText(), 38, 74, 440);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const lit = S.lit.filter(Boolean).length;
  ctx.fillText(`${'●'.repeat(lit)}${'○'.repeat(7 - lit)}  ${lit}/7 beacons    ★ ${S.shells.size}/12 star shells`, 38, 100);
  }
  drawMinimap(W - 252, 24, 220, 162, false);
  ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd98a';
  ctx.fillText('TIDEBELL VALE · Tab for map', W - 142, 208);
  // Controls.
  panel(18, H - 52, 640, 38, 12);
  ctx.font = '16px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(S.sailing
    ? 'WASD sail · Shift fair wind · E step ashore · Tab map · P pause · N sound'
    : 'WASD walk · Shift run · E board / talk / light · Tab map · P pause · N sound', 36, H - 27);
  // Compass to the next beacon.
  const n = nextBeacon();
  if (n !== -1 || !S.won) {
    const target = n === -1 ? beaconPos(BEACONS[6]) : beaconPos(BEACONS[n]);
    const a = Math.atan2(target.y - S.py, target.x - S.px);
    const cx = W - 70, cy = H - 78;
    ctx.save(); ctx.translate(cx, cy);
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7);
    ctx.fillStyle = 'rgba(8,38,54,0.78)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,130,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.rotate(a);
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-8, -9); ctx.lineTo(-3, 0); ctx.lineTo(-8, 9);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${Math.round(dist(S.px, S.py, target.x, target.y) / 10)} m`, cx, cy + 52);
  }
  if (S.toast && S.t < S.toastUntil) {
    ctx.font = '600 20px Georgia, serif';
    const w = Math.min(980, ctx.measureText(S.toast).width + 56);
    panel((W - w) / 2, H - 128, w, 52, 16);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText(S.toast, W / 2, H - 95, w - 40);
  }
  if (S.dialog && S.t < S.dialogUntil) {
    panel(240, H - 238, 800, 92, 16);
    ctx.textAlign = 'left';
    ctx.font = '700 18px Georgia, serif'; ctx.fillStyle = '#ffd98a';
    ctx.fillText(S.dialog.name, 268, H - 206);
    ctx.font = '21px Georgia, serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(S.dialog.text, 268, H - 172, 750);
  }
  if (S.paused) {
    ctx.fillStyle = 'rgba(4,24,38,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.font = '700 54px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('Paused — the tide waits', W / 2, H / 2);
  }
}

function drawTitle() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(10,30,60,0.42)'); g.addColorStop(0.55, 'rgba(10,30,60,0)');
  g.addColorStop(1, 'rgba(10,30,60,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '700 96px Georgia, serif';
  ctx.fillStyle = 'rgba(6,30,46,0.65)'; ctx.fillText('TIDEBELL VALE', W / 2 + 4, 138);
  ctx.fillStyle = '#fff8e6'; ctx.fillText('TIDEBELL VALE', W / 2, 134);
  ctx.font = 'italic 600 29px Georgia, serif'; ctx.fillStyle = '#ffd98a';
  ctx.fillText('Sail a paper boat. Walk eleven islands. Relight seven beacons.', W / 2, 182);
  panel(W / 2 - 330, H - 168, 660, 118, 18);
  ctx.font = '600 22px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('The flood took the roads and left the water. You are the keeper.', W / 2, H - 126);
  ctx.font = '20px Georgia, serif'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('WASD move · E board, talk, light · Tab map · Shift hurry', W / 2, H - 94);
  const pulse = 0.72 + 0.28 * Math.sin(S.t * 3.2);
  ctx.font = '700 25px Georgia, serif'; ctx.fillStyle = `rgba(255,217,61,${pulse})`;
  ctx.fillText('— press Enter or click to set sail —', W / 2, H - 62);
}

function drawMap() {
  ctx.fillStyle = 'rgba(4,24,38,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '700 44px Georgia, serif'; ctx.fillStyle = '#fff8e6';
  ctx.fillText('TIDEBELL VALE', W / 2, 66);
  ctx.font = 'italic 600 21px Georgia, serif'; ctx.fillStyle = '#ffd98a';
  ctx.fillText('Eleven islands · seven beacons · one golden route', W / 2, 98);
  drawMinimap(140, 122, 1000, 520, true);
  ctx.font = '600 19px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`${questText()}    ·    ★ ${S.shells.size}/12 star shells    ·    Tab to return`, W / 2, 688);
}

function drawWon() {
  panel(W / 2 - 430, 54, 860, 132, 20);
  ctx.textAlign = 'center';
  ctx.font = '700 52px Georgia, serif'; ctx.fillStyle = '#ffd93d';
  ctx.fillText('🔔  THE VALE IS LIT  🔔', W / 2, 116);
  ctx.font = '600 23px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`Seven beacons burning · ★ ${S.shells.size}/12 star shells · the tide bell has tolled`, W / 2, 156);
}

stageShot();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.paused) step(shot ? dt * 0.35 : dt);
  drawWorld();
  if (S.mode === 'title') drawTitle();
  else if (S.mode === 'map') drawMap();
  else { drawHud(); if (S.mode === 'won') drawWon(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
