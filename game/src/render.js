// Canvas renderer: the planted BLOOM LANES (pink ribbons a drift paints on
// the road — the fast lane rivals can steal) drawn huge over the asphalt,
// blossom-country circuit with kerbed edges, a start gantry,
// grandstand and lake; detailed top-down karts with drift smoke, boost flames
// and shield bubbles; and a broadcast HUD — lap counter, live standings,
// item slot, speedometer and a minimap with every racer on it.
import { POINTS, COUNT, TRACK_WIDTH, TOTAL_LAPS, SHORTCUT, makeDecor } from './track.js';
import { ITEMS } from './race.js';

const decor = makeDecor(7);
const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 >= 11 && n % 100 <= 13) ? 0 : n % 10]);
const fmtTime = (t) => {
  if (t === null || t === undefined) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeTrack(ctx, width, style, dash) {
  ctx.beginPath();
  for (let i = 0; i <= COUNT; i++) {
    const p = POINTS[i % COUNT];
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.lineWidth = width; ctx.strokeStyle = style;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawWorld(ctx, race, cam, w, h) {
  // Grass with mowing stripes.
  ctx.fillStyle = '#79b657'; ctx.fillRect(cam.x - w, cam.y - h, w * 2, h * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  const stripe = 180, x0 = Math.floor((cam.x - w) / stripe) * stripe;
  for (let x = x0; x < cam.x + w; x += stripe * 2) ctx.fillRect(x, cam.y - h, stripe, h * 2);
  // Lake in the infield.
  ctx.save();
  ctx.translate(120, 40); ctx.rotate(-0.4);
  const lake = ctx.createRadialGradient(0, 0, 40, 0, 0, 430);
  lake.addColorStop(0, '#8fd8f2'); lake.addColorStop(1, '#4aa8d8');
  ctx.fillStyle = lake;
  ctx.beginPath(); ctx.ellipse(0, 0, 430, 265, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(-60, -40, 300, 165, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.restore();
  // Gravel shortcut under the road edges.
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = SHORTCUT.width; ctx.strokeStyle = '#d9c08a'; ctx.lineCap = 'round'; ctx.stroke();
  ctx.lineWidth = SHORTCUT.width - 26; ctx.strokeStyle = '#cbb27c'; ctx.stroke();
  // Road: shadow, kerbs, asphalt, centre dashes.
  ctx.save(); ctx.translate(0, 10); strokeTrack(ctx, TRACK_WIDTH + 26, 'rgba(40,70,30,0.35)'); ctx.restore();
  strokeTrack(ctx, TRACK_WIDTH + 22, '#f5f0e6');
  ctx.save();
  // Red kerb blocks: short dashes over the white edge, both sides read at once.
  strokeTrack(ctx, TRACK_WIDTH + 22, '#e5534b', [46, 46]);
  ctx.restore();
  strokeTrack(ctx, TRACK_WIDTH, '#4a4f5a');
  strokeTrack(ctx, TRACK_WIDTH - 34, '#535966');
  strokeTrack(ctx, 5, 'rgba(255,255,255,0.75)', [34, 40]);
  // BLOOM LANES: ribbons of blossom planted by drifting. Wide, glowing pink
  // so the hook reads from across the room; fades as the lane wilts (14s).
  for (const pass of [[124, 'rgba(255,70,160,'], [88, 'rgba(255,120,190,'], [48, 'rgba(255,195,228,']]) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    let prev = null;
    for (const b of race.bloom) {
      if (Math.abs(b.x - cam.x) > w + 120 || Math.abs(b.y - cam.y) > h + 120) { prev = null; continue; }
      const a = Math.min(1, b.life / 5);
      if (prev && prev.owner === b.owner && Math.hypot(b.x - prev.x, b.y - prev.y) < 90) {
        ctx.strokeStyle = pass[1] + (0.55 * a) + ')';
        ctx.lineWidth = pass[0] * (1 + 0.16 * ((b.chain || 1) - 1));
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      prev = b;
    }
  }
  // Flower heads sprinkled along the bloom lanes.
  for (let i = 0; i < race.bloom.length; i += 2) {
    const b = race.bloom[i];
    if (Math.abs(b.x - cam.x) > w || Math.abs(b.y - cam.y) > h) continue;
    const a = Math.min(1, b.life / 5);
    ctx.fillStyle = `rgba(255,240,248,${0.9 * a})`;
    const fr = 1 + 0.22 * ((b.chain || 1) - 1);
    for (let j = 0; j < 5; j++) {
      const ang = j * 1.257 + i;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(ang) * 16 * fr, b.y + Math.sin(ang) * 16 * fr, 9.5 * fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = (b.chain || 1) >= 3 ? `rgba(255,180,40,${a})` : `rgba(255,209,102,${a})`;
    ctx.beginPath(); ctx.arc(b.x, b.y, 7 * fr, 0, Math.PI * 2); ctx.fill();
  }
  // Start / finish checker line.
  const s = POINTS[0], s2 = POINTS[2];
  const ang = Math.atan2(s2.y - s.y, s2.x - s.x);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#20242e' : '#ffffff';
    ctx.fillRect(-14 + r * 10, -TRACK_WIDTH / 2 + c * (TRACK_WIDTH / 12), 10, TRACK_WIDTH / 12);
  }
  ctx.restore();
  // Grandstand by the start straight.
  ctx.save(); ctx.translate(-40, -920);
  ctx.fillStyle = '#8a5a3b'; roundRect(ctx, -330, -58, 660, 116, 14); ctx.fill();
  for (let row = 0; row < 4; row++) for (let i = 0; i < 44; i++) {
    ctx.fillStyle = ['#ff5d8f', '#ffd166', '#4cc9f0', '#f5f0e6', '#7bd88a'][(i * 7 + row * 3) % 5];
    ctx.beginPath(); ctx.arc(-308 + i * 14.4, -36 + row * 24, 5.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(-330, 44, 660, 14);
  ctx.restore();
  // Flowers and grass tufts.
  for (const f of decor.flowers) {
    if (Math.abs(f.x - cam.x) > w || Math.abs(f.y - cam.y) > h) continue;
    ctx.fillStyle = f.c < 0.4 ? '#ffd7e8' : f.c < 0.7 ? '#ffffff' : '#ffe98a';
    ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,110,46,0.5)'; ctx.lineWidth = 2;
  for (const t of decor.tufts) {
    if (Math.abs(t.x - cam.x) > w || Math.abs(t.y - cam.y) > h) continue;
    ctx.beginPath(); ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + Math.cos(t.a) * 9, t.y + Math.sin(t.a) * 9 - 6); ctx.stroke();
  }
  // Boost pads: glowing chevrons.
  for (const pad of race.pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    const pulse = 0.75 + Math.sin(race.time * 6) * 0.25;
    ctx.fillStyle = `rgba(64,224,255,${0.35 * pulse})`;
    roundRect(ctx, -46, -52, 92, 104, 12); ctx.fill();
    ctx.fillStyle = `rgba(190,250,255,${0.95 * pulse})`;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-30 + i * 26, -34); ctx.lineTo(-6 + i * 26, 0); ctx.lineTo(-30 + i * 26, 34);
      ctx.lineTo(-18 + i * 26, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Petals to collect.
  for (const petal of race.petals) {
    if (!petal.active) continue;
    ctx.save(); ctx.translate(petal.x, petal.y + Math.sin(race.time * 3 + petal.x) * 3);
    ctx.rotate(race.time * 2 + petal.x);
    ctx.fillStyle = '#ff9ec4';
    for (let i = 0; i < 5; i++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath(); ctx.ellipse(0, -9, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Item boxes: spinning gift cubes with a question mark.
  for (const box of race.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(race.time * 3.2 + box.spin) * 4;
    ctx.save(); ctx.translate(box.x, box.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 24 - bob, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(box.spin) * 0.28);
    const g = ctx.createLinearGradient(-22, -22, 22, 22);
    g.addColorStop(0, '#ffe29a'); g.addColorStop(0.5, '#ffb703'); g.addColorStop(1, '#fb8500');
    ctx.fillStyle = g; roundRect(ctx, -23, -23, 46, 46, 9); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; roundRect(ctx, -23, -23, 46, 46, 9); ctx.stroke();
    ctx.fillStyle = '#7a3c00'; ctx.font = `900 32px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
  // Slick puddles.
  for (const slick of race.slicks) {
    ctx.save(); ctx.translate(slick.x, slick.y);
    ctx.fillStyle = 'rgba(38,32,64,0.82)';
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 20, slick.x % 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(150,180,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-8, -6, 13, 6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Particles under karts.
  for (const p of race.particles) {
    const a = Math.max(0, p.life / 0.55);
    if (p.kind === 'flame') ctx.fillStyle = `rgba(255,${140 + Math.floor(a * 90)},40,${a * 0.85})`;
    else if (p.kind === 'spark2') ctx.fillStyle = `rgba(255,90,200,${a})`;
    else if (p.kind === 'spark1') ctx.fillStyle = `rgba(80,200,255,${a})`;
    else if (p.kind === 'cometTrail') ctx.fillStyle = `rgba(255,170,60,${a * 0.8})`;
    else if (p.kind === 'petal') ctx.fillStyle = `rgba(255,120,185,${a})`;
    else ctx.fillStyle = `rgba(240,240,240,${a * 0.5})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === 'flame' ? 13 * a + 4 : 7 * a + 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawKart(ctx, k, race) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(3, 7, 34, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(k.angle + (k.drift !== 0 ? k.drift * 0.34 : 0));
  // Wheels.
  ctx.fillStyle = '#1c1f26';
  for (const [wx, wy] of [[16, -21], [16, 21], [-17, -22], [-17, 22]]) {
    roundRect(ctx, wx - 9, wy - 6, 18, 12, 4); ctx.fill();
    ctx.fillStyle = '#9aa3b2'; ctx.beginPath(); ctx.arc(wx, wy, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1f26';
  }
  // Body: nose, side pods, seat, spoiler.
  const body = ctx.createLinearGradient(-30, 0, 34, 0);
  body.addColorStop(0, k.dark); body.addColorStop(0.55, k.color); body.addColorStop(1, k.color);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(36, 0); ctx.quadraticCurveTo(30, -15, 8, -17); ctx.lineTo(-22, -19);
  ctx.quadraticCurveTo(-32, -12, -32, 0); ctx.quadraticCurveTo(-32, 12, -22, 19);
  ctx.lineTo(8, 17); ctx.quadraticCurveTo(30, 15, 36, 0); ctx.fill();
  ctx.fillStyle = k.dark;
  roundRect(ctx, -38, -24, 10, 48, 4); ctx.fill(); // spoiler
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(22, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = k.dark; ctx.font = `900 13px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(k.id + 1), 22, 1);
  // Driver: suit, arms to the wheel, helmet with visor stripe.
  ctx.fillStyle = k.dark;
  ctx.beginPath(); ctx.ellipse(-6, 0, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = k.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(10, -7); ctx.moveTo(-2, 8); ctx.lineTo(10, 7); ctx.stroke();
  ctx.strokeStyle = '#20242e'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(12, 0, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = k.helmet;
  ctx.beginPath(); ctx.arc(-7, 0, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = k.color;
  ctx.beginPath(); ctx.arc(-7, 0, 10.5, -0.7, 0.7); ctx.lineTo(-7, 0); ctx.fill();
  ctx.fillStyle = '#20242e';
  ctx.beginPath(); ctx.ellipse(-1, 0, 4.4, 7.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Shield bubble and name plate (screen-aligned).
  if (k.shield > 0) {
    ctx.save(); ctx.translate(k.x, k.y);
    ctx.fillStyle = 'rgba(120,220,255,0.20)';
    ctx.strokeStyle = 'rgba(190,245,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 46 + Math.sin(race.time * 5) * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.save(); ctx.translate(k.x, k.y - 52);
  ctx.font = `800 15px ${FONT}`;
  const label = k.isPlayer ? '▼ YOU' : k.name;
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = k.isPlayer ? 'rgba(194,24,91,0.92)' : 'rgba(24,28,38,0.72)';
  roundRect(ctx, -tw / 2, -12, tw, 24, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function drawTrees(ctx, cam, w, h) {
  for (const t of decor.trees) {
    if (Math.abs(t.x - cam.x) > w + 80 || Math.abs(t.y - cam.y) > h + 80) continue;
    ctx.fillStyle = 'rgba(40,80,35,0.30)';
    ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + 12, t.r, t.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    const base = t.blossom ? ['#f7a8c4', '#f48fb8', '#fbc2d6'] : ['#3e8e4f', '#357a43', '#4da35e'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = base[(i + (t.shade * 3 | 0)) % 3];
      ctx.beginPath();
      ctx.arc(t.x + (i - 1) * t.r * 0.42, t.y + (i % 2 ? -t.r * 0.3 : t.r * 0.18), t.r * (0.78 - i * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
    if (t.blossom) {
      ctx.fillStyle = 'rgba(255,240,246,0.8)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(t.x + Math.cos(i * 2.4 + t.shade * 9) * t.r * 0.55, t.y + Math.sin(i * 2.4) * t.r * 0.4, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawGantry(ctx, race) {
  const s = POINTS[0], s2 = POINTS[2];
  const ang = Math.atan2(s2.y - s.y, s2.x - s.x);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
  ctx.fillStyle = '#374151';
  ctx.fillRect(-8, -TRACK_WIDTH / 2 - 34, 16, 30);
  ctx.fillRect(-8, TRACK_WIDTH / 2 + 4, 16, 30);
  const banner = ctx.createLinearGradient(0, -TRACK_WIDTH / 2, 0, TRACK_WIDTH / 2);
  banner.addColorStop(0, '#ff5d8f'); banner.addColorStop(0.5, '#ffb703'); banner.addColorStop(1, '#4cc9f0');
  ctx.fillStyle = banner;
  roundRect(ctx, -17, -TRACK_WIDTH / 2 - 8, 34, TRACK_WIDTH + 16, 8); ctx.fill();
  ctx.save(); ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#fff'; ctx.font = `900 25px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 4;
  ctx.fillText('🌸 DRIFT TO BLOOM 🌸', 0, 1);
  ctx.restore();
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,26,38,0.78)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

function drawHUD(ctx, race, w, h) {
  const p = race.player;
  ctx.textBaseline = 'alphabetic';
  // Lap + race clock, top-left.
  panel(ctx, 18, 16, 330, 140);
  ctx.fillStyle = '#ffd7e8'; ctx.font = `900 21px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('🌸 DRIFT TO BLOOM', 38, 46);
  ctx.fillStyle = '#ffb7d5'; ctx.font = `700 15px ${FONT}`;
  ctx.fillText('drift paints a pink fast lane — rivals can steal it', 38, 70);
  ctx.fillStyle = '#fff'; ctx.font = `900 38px ${FONT}`;
  ctx.fillText(`LAP ${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 36, 112);
  ctx.fillStyle = '#c7d2e0'; ctx.font = `700 17px ${FONT}`;
  const modeName = race.mode === 'elimination' ? 'ELIMINATION' : race.mode === 'timetrial' ? 'TIME TRIAL'
    : race.mode === 'cup' ? `🏆 CUP RACE ${race.cupRace}/3` : 'GRAND PRIX';
  ctx.fillText(`${modeName}${race.night ? ' · NIGHT' : ''}  ${fmtTime(race.time)}  BEST ${fmtTime(p.bestLap)}`, 38, 138);
  ctx.fillStyle = p.onBloom ? '#7CFC9B' : '#ffb7d5'; ctx.font = `900 19px ${FONT}`;
  ctx.fillText(p.chain > 1 ? `🌸 ×${p.chain} +${14 + 7 * (p.chain - 1)}% SPEED`
    : p.onBloom ? '🌸 +14% SPEED' : `🌸 planted ${Math.round(p.bloomMeters)}m`, 196, 112);
  // Position + standings, top-right.
  panel(ctx, w - 252, 16, 234, 252);
  ctx.fillStyle = '#fff'; ctx.font = `900 52px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(ordinal(p.place), w - 232, 72);
  ctx.fillStyle = '#c7d2e0'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText(`/ 8`, w - 138, 72);
  race.standings.forEach((k, i) => {
    const y = 104 + i * 20;
    ctx.fillStyle = k.color; roundRect(ctx, w - 232, y - 12, 14, 14, 4); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#ffd7e8' : '#e8eef6';
    ctx.font = `${k.isPlayer ? 900 : 700} 16px ${FONT}`;
    ctx.fillText(`${i + 1}. ${k.name}`, w - 210, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#93a5bb'; ctx.font = `700 14px ${FONT}`;
    ctx.fillText(k.eliminated ? '✕ OUT' : k.finished ? fmtTime(k.finishTime) : `L${Math.min(k.lap, TOTAL_LAPS)}`, w - 34, y);
    ctx.textAlign = 'left';
  });
  // Minimap, bottom-left.
  const mw = 238, mh = 168, mx = 18, my = h - mh - 18;
  panel(ctx, mx, my, mw, mh);
  const sx = (x) => mx + 16 + ((x + 1400) / 2800) * (mw - 32);
  const sy = (y) => my + 14 + ((y + 1000) / 2000) * (mh - 28);
  ctx.beginPath();
  for (let i = 0; i <= COUNT; i += 4) {
    const pt = POINTS[i % COUNT];
    if (i === 0) ctx.moveTo(sx(pt.x), sy(pt.y)); else ctx.lineTo(sx(pt.x), sy(pt.y));
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx(SHORTCUT.ax), sy(SHORTCUT.ay)); ctx.lineTo(sx(SHORTCUT.bx), sy(SHORTCUT.by)); ctx.stroke();
  for (const k of race.karts) {
    ctx.fillStyle = k.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = k.isPlayer ? 2.6 : 1.4;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 6.4 : 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Item slot + speed, bottom-right.
  panel(ctx, w - 252, h - 150, 234, 132);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, w - 232, h - 132, 72, 72, 14); ctx.fill();
  ctx.strokeStyle = p.item ? '#ffd166' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2.5;
  roundRect(ctx, w - 232, h - 132, 72, 72, 14); ctx.stroke();
  ctx.textAlign = 'center';
  if (p.item) {
    const item = ITEMS[p.item === 'turbo2' ? 'triple' : p.item];
    ctx.font = `900 34px ${FONT}`; ctx.fillStyle = '#fff';
    ctx.fillText(p.itemRoll > 0 ? '?' : item.icon, w - 196, h - 84);
    ctx.font = `800 13px ${FONT}`; ctx.fillStyle = '#ffd166';
    ctx.fillText(p.itemRoll > 0 ? 'ROLLING…' : item.label, w - 196, h - 42);
  } else {
    ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#93a5bb';
    ctx.fillText('ITEM', w - 196, h - 88);
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('grab a ?', w - 196, h - 66);
  }
  const kmh = Math.round(Math.abs(p.speed || 0) * 0.30);
  ctx.fillStyle = '#fff'; ctx.font = `900 46px ${FONT}`; ctx.textAlign = 'right';
  ctx.fillText(String(kmh), w - 84, h - 84);
  ctx.fillStyle = '#93a5bb'; ctx.font = `800 15px ${FONT}`;
  ctx.textAlign = 'left'; ctx.fillText('km/h', w - 76, h - 84); ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd7e8'; ctx.font = `800 16px ${FONT}`;
  ctx.fillText(`🌸 × ${p.petalCount}`, w - 34, h - 48);
  ctx.textAlign = 'left';
  // Drift charge meter under the kart's screen centre.
  if (p.drift !== 0 || p.boost > 0) {
    const bw = 240, bx = (w - bw) / 2, by = h - 64;
    panel(ctx, bx - 14, by - 30, bw + 28, 52);
    ctx.fillStyle = '#ffd7e8'; ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(p.boost > 0 ? '⚡ BOOST!' : p.driftCharge > 1.3 ? 'DRIFT BOOST ×2 READY!' : p.driftCharge > 0.55 ? 'DRIFT BOOST READY!' : 'DRIFTING…', w / 2, by - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, bx, by, bw, 12, 6); ctx.fill();
    ctx.fillStyle = p.driftCharge > 1.3 ? '#ff5dc8' : p.driftCharge > 0.55 ? '#4cc9f0' : '#ffd166';
    roundRect(ctx, bx, by, bw * Math.min(1, (p.boost > 0 ? 1 : p.driftCharge / 1.6)), 12, 6); ctx.fill();
    ctx.textAlign = 'left';
  }
  if (race.mode === 'elimination' && race.phase === 'racing') {
    const alive = race.karts.filter((k) => !k.eliminated).length;
    ctx.textAlign = 'center';
    panel(ctx, w / 2 - 230, 16, 460, 54);
    ctx.fillStyle = race.elimTimer < 6 ? '#ff6b6b' : '#ffd166';
    ctx.font = `900 27px ${FONT}`;
    ctx.fillText(`☠ LAST KART OUT IN ${Math.ceil(race.elimTimer)}s · ${alive} LEFT`, w / 2, 52);
    ctx.textAlign = 'left';
  }
  // Centre messages and countdown lights.
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,26,38,0.72)';
    roundRect(ctx, w / 2 - 190, 92, 380, 150, 22); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `900 44px ${FONT}`;
    ctx.fillText('🌸 DRIFT TO BLOOM 🌸', w / 2, 148);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < 4 - n ? '#ff4757' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(w / 2 - 56 + i * 56, 196, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.font = `800 19px ${FONT}`; ctx.fillStyle = '#ffd7e8';
    ctx.fillText('SHIFT drift = plant a pink fast lane · SPACE item', w / 2, 272);
    ctx.font = `700 16px ${FONT}`; ctx.fillStyle = '#c7d2e0';
    ctx.fillText('1 Grand Prix · 2 Elimination · 3 Time Trial · 4 Cup · N night', w / 2, 298);
    ctx.textAlign = 'left';
  } else if (race.messageT > 0 && race.message) {
    ctx.textAlign = 'center';
    ctx.font = `900 64px ${FONT}`;
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(24,28,38,0.85)';
    ctx.strokeText(race.message, w / 2, 150);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(race.message, w / 2, 150);
    ctx.textAlign = 'left';
  }
  // BLOOM CHAIN multiplier, huge under the centre banner.
  if (p.chain > 1 && race.phase === 'racing') {
    ctx.textAlign = 'center';
    ctx.font = `900 58px ${FONT}`;
    ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(120,10,70,0.9)';
    const label = `🌸 ×${p.chain} BLOOM CHAIN`;
    ctx.strokeText(label, w / 2, 176);
    ctx.fillStyle = p.chain >= 4 ? '#ffd166' : '#ff8fc7';
    ctx.fillText(label, w / 2, 176);
    ctx.textAlign = 'left';
  }
  if (race.phase === 'finished') drawResults(ctx, race, w, h);
}

function drawResults(ctx, race, w, h) {
  const p = race.player;
  ctx.fillStyle = 'rgba(18,22,34,0.55)'; ctx.fillRect(0, 0, w, h);
  const bw = 560, bh = 470, bx = (w - bw) / 2, by = (h - bh) / 2;
  panel(ctx, bx, by, bw, bh);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = `900 52px ${FONT}`;
  ctx.fillText(p.place === 1 ? '🏆 YOU WIN!' : `🏁 ${ordinal(p.place).toUpperCase()} PLACE`, w / 2, by + 72);
  ctx.fillStyle = '#ffd7e8'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText(race.mode === 'cup'
    ? `Cup race ${race.cupRace}/3 · your cup points ${race.cupPoints[0]} · best chain ×${p.bestChain} · 🌸 ${Math.round(p.bloomMeters)}m planted`
    : `Time ${fmtTime(p.finishTime)} · Best lap ${fmtTime(p.bestLap)} · best chain ×${p.bestChain} · 🌸 ${Math.round(p.bloomMeters)}m planted`, w / 2, by + 106);
  race.standings.forEach((k, i) => {
    const y = by + 152 + i * 34;
    if (k.isPlayer) { ctx.fillStyle = 'rgba(255,93,143,0.30)'; roundRect(ctx, bx + 36, y - 24, bw - 72, 32, 10); ctx.fill(); }
    ctx.fillStyle = k.color; roundRect(ctx, bx + 56, y - 19, 20, 20, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `${k.isPlayer ? 900 : 700} 21px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}.  ${k.name}`, bx + 92, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#c7d2e0'; ctx.font = `700 19px ${FONT}`;
    ctx.fillText(race.mode === 'cup' ? `${race.cupPoints[k.id]} pts`
      : k.finished ? fmtTime(k.finishTime) : `lap ${Math.min(k.lap, TOTAL_LAPS)}`, bx + bw - 56, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#fff'; ctx.font = `900 22px ${FONT}`;
  ctx.fillText(race.mode === 'cup' && race.cupRace < 3 ? `Press R for cup race ${race.cupRace + 1}/3`
    : race.mode === 'cup' ? '🏆 Cup complete — press R for a new cup' : 'Press R or click to race again', w / 2, by + bh - 28);
  ctx.textAlign = 'left';
  // Confetti over the podium panel.
  for (let i = 0; i < 90; i++) {
    const x = bx + ((i * 173) % bw), y = by + ((i * 97 + race.time * 90) % bh);
    ctx.fillStyle = ['#ff5d8f', '#ffd166', '#4cc9f0', '#7bd88a'][i % 4];
    ctx.save(); ctx.translate(x, y); ctx.rotate(i + race.time * 3);
    ctx.fillRect(-5, -2.5, 10, 5); ctx.restore();
  }
}

export function render(ctx, race, w, h) {
  const p = race.player;
  const lookAhead = 0.34;
  const cam = {
    x: p.x + (p.vx || 0) * lookAhead,
    y: p.y + (p.vy || 0) * lookAhead,
  };
  const scale = Math.min(w / 1280, h / 720) * 1.02;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, race, cam, w / scale / 2 + 120, h / scale / 2 + 120);
  drawGantry(ctx, race);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, race);
  for (const comet of race.comets) {
    ctx.save(); ctx.translate(comet.x, comet.y);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, '#fff6d8'); g.addColorStop(0.5, '#ffb703'); g.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.font = `24px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('☄', 0, 0);
    ctx.restore();
  }
  drawTrees(ctx, cam, w / scale / 2 + 120, h / scale / 2 + 120);
  if (race.night) {
    ctx.fillStyle = 'rgba(8,12,44,0.42)';
    ctx.fillRect(cam.x - w / scale, cam.y - h / scale, (w / scale) * 2, (h / scale) * 2);
    // Headlight cones and bloom glow punch through the dark.
    for (const k of race.karts) {
      if (k.eliminated) continue;
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.angle);
      const beam = ctx.createRadialGradient(30, 0, 10, 190, 0, 230);
      beam.addColorStop(0, 'rgba(255,244,190,0.5)'); beam.addColorStop(1, 'rgba(255,244,190,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(26, -14); ctx.lineTo(300, -95); ctx.lineTo(300, 95); ctx.lineTo(26, 14); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    for (const b of race.bloom) {
      if (Math.abs(b.x - cam.x) > w / scale || Math.abs(b.y - cam.y) > h / scale) continue;
      ctx.fillStyle = `rgba(255,120,190,${0.35 * Math.min(1, b.life / 5)})`;
      ctx.beginPath(); ctx.arc(b.x, b.y, 40, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  drawHUD(ctx, race, w, h);
}
