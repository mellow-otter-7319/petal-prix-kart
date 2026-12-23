// Race simulation. THE HOOK — DRIFT TO BLOOM: drifting plants a pink blossom
// lane on the tarmac behind you. Anyone driving on a bloom lane (you, or a
// rival stealing your line) gets +14% top speed and full grip, even off-road.
// So every corner is a choice: drift wide to paint a fast lane for next lap,
// knowing the kart behind you may use it first. BLOOM CHAIN: drift ON a
// rival's ribbon and the multiplier climbs x2, x3, x4 — each step another
// +7% top speed (up to +35%) with a blossom burst, so stealing a line and
// sliding on it is the fastest thing in the game. Plus seven AI rivals with
// mild rubber-banding, comeback items (turbo, bubble shield, slick puddle,
// homing comet), boost pads, petal pickups, and three modes: Grand Prix
// (3 laps), Elimination (last kart out every ~20s), Time Trial (ghost AI)
// and Championship Cup (3 races, 15-12-10-8-6-4-2-1 points).
// Pure state + step(): rendering and input live elsewhere, so screenshot scenes
// and the headless self-test drive exactly the rules a player gets.
import { LENGTH, TRACK_WIDTH, TOTAL_LAPS, pointAt, nearest, onShortcut, ITEM_ROWS, BOOST_PADS, PETAL_ARCS } from './track.js';

export const RACERS = [
  { name: 'YOU', color: '#ff5d8f', dark: '#c2185b', helmet: '#fff3f8' },
  { name: 'MISO', color: '#ffb703', dark: '#b97e04', helmet: '#fff8e1' },
  { name: 'PIP', color: '#4cc9f0', dark: '#1976a8', helmet: '#e8f8ff' },
  { name: 'JUNIPER', color: '#7bd88a', dark: '#2e7d46', helmet: '#eaffef' },
  { name: 'COBALT', color: '#5a6cff', dark: '#2f3aa8', helmet: '#eef0ff' },
  { name: 'EMBER', color: '#ff7b54', dark: '#b33a1e', helmet: '#fff0e8' },
  { name: 'VIOLET', color: '#b388ff', dark: '#6a3ec9', helmet: '#f6efff' },
  { name: 'BISCUIT', color: '#f4e3c1', dark: '#a8843f', helmet: '#fffaf0' },
];
export const ITEMS = {
  turbo: { label: 'TURBO', icon: '⚡' },
  triple: { label: 'TRIPLE TURBO', icon: '⚡⚡' },
  shield: { label: 'BUBBLE SHIELD', icon: '◯' },
  slick: { label: 'SLICK PUDDLE', icon: '●' },
  comet: { label: 'COMET', icon: '☄' },
};

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Race {
  constructor(seed = 1, mode = 'gp', night = false) {
    this.rngState = (seed * 2246822519) >>> 0 || 1;
    this.mode = mode; // 'gp' | 'elimination' | 'timetrial' | 'cup'
    this.night = night;
    this.cupPoints = RACERS.map(() => 0);
    this.cupRace = 1;
    this.reset();
  }
  setMode(mode, night) {
    this.mode = mode; if (night !== undefined) this.night = night;
    if (mode === 'cup') { this.cupPoints = RACERS.map(() => 0); this.cupRace = 1; }
    this.reset();
  }
  nextCupRace() { if (this.cupRace < 3) this.cupRace++; this.reset(); }
  rnd() {
    let s = this.rngState;
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.rngState = s >>> 0;
    return this.rngState / 4294967296;
  }
  reset() {
    this.phase = 'countdown'; // countdown -> racing -> finished
    this.countdown = 3.6;
    this.time = 0;
    this.message = '';
    this.messageT = 0;
    this.events = [];
    this.slicks = [];
    this.comets = [];
    this.bloom = []; // planted blossom-lane points {x,y,life,owner}
    this.cupAwarded = false;
    this.elimTimer = 22;
    this.elimCount = 0;
    this.particles = [];
    this.boxes = [];
    for (const d of ITEM_ROWS) for (const lane of [-58, 0, 58]) {
      const p = pointAt(d);
      this.boxes.push({ x: p.x - p.ty * lane, y: p.y + p.tx * lane, active: true, respawn: 0, spin: this.rnd() * 6 });
    }
    this.petals = [];
    for (const d of PETAL_ARCS) for (let i = 0; i < 6; i++) {
      const p = pointAt(d + i * 34), lane = Math.sin(i * 1.1) * 52;
      this.petals.push({ x: p.x - p.ty * lane, y: p.y + p.tx * lane, active: true, respawn: 0 });
    }
    this.pads = BOOST_PADS.map((d) => { const p = pointAt(d); return { ...p, angle: Math.atan2(p.ty, p.tx) }; });
    // Starting grid: two columns behind the line, player fifth.
    const gridOrder = [1, 2, 3, 4, 0, 5, 6, 7];
    this.karts = RACERS.map((r, i) => {
      const slot = gridOrder.indexOf(i);
      const back = 70 + Math.floor(slot / 2) * 86, lane = slot % 2 === 0 ? -46 : 46;
      const p = pointAt(LENGTH - back);
      return {
        ...r, id: i, isPlayer: i === 0,
        x: p.x - p.ty * lane, y: p.y + p.tx * lane,
        angle: Math.atan2(p.ty, p.tx), vx: 0, vy: 0,
        sample: p.index, progress: -back, lap: 1, lapStart: 0, bestLap: null,
        item: null, itemRoll: 0, boost: 0, shield: 0, spin: 0, drift: 0, driftCharge: 0,
        offroad: false, finished: false, finishTime: null, place: slot + 1,
        skill: 0.95 + this.rnd() * 0.08, laneBias: (this.rnd() - 0.5) * 90,
        bloomMeters: 0, onBloom: false, bloomOwner: -1, lastBloomX: 1e9, lastBloomY: 1e9,
        chain: 1, chainT: 0, bestChain: 1,
        eliminated: false, elimOrder: 0,
        itemTimer: 2 + this.rnd() * 4, petalCount: 0, padCooldown: 0, aiWobble: this.rnd() * 10,
      };
    });
    this.player = this.karts[0];
    this.updatePlaces();
  }
  say(text) { this.message = text; this.messageT = 2.4; }
  emit(type, kart) { this.events.push({ type, kart: kart ? kart.id : -1 }); }

  updatePlaces() {
    const sorted = [...this.karts].sort((a, b) =>
      (a.eliminated - b.eliminated) ||
      (a.eliminated ? b.elimOrder - a.elimOrder :
       (b.finished - a.finished) || (a.finished ? a.finishTime - b.finishTime : b.progress - a.progress)));
    sorted.forEach((k, i) => { k.place = i + 1; });
    this.standings = sorted;
  }

  /** AI steering: chase a point up the racing line, ease off for sharp bends. */
  aiInput(k, dt) {
    const look = 130 + Math.hypot(k.vx, k.vy) * 0.42;
    const wobble = Math.sin(this.time * 0.35 + k.aiWobble) * 34;
    const p = pointAt(k.progress + look);
    const lane = Math.max(-70, Math.min(70, k.laneBias + wobble));
    const target = { x: p.x - p.ty * lane, y: p.y + p.tx * lane };
    const want = Math.atan2(target.y - k.y, target.x - k.x);
    const diff = wrapAngle(want - k.angle);
    const ahead = pointAt(k.progress + 320);
    const bend = Math.abs(wrapAngle(Math.atan2(ahead.ty, ahead.tx) - k.angle));
    return {
      steer: Math.max(-1, Math.min(1, diff * 2.4)),
      throttle: bend > 0.85 && Math.hypot(k.vx, k.vy) > 330 ? 0.25 : 1,
      brake: bend > 1.15 && Math.hypot(k.vx, k.vy) > 400,
      drift: Math.abs(diff) > 0.55 && Math.hypot(k.vx, k.vy) > 300,
      useItem: false,
    };
  }

  giveItem(k) {
    // Comeback weighting: the back of the field rolls the strong items.
    const r = this.rnd();
    if (k.place >= 6) k.item = r < 0.34 ? 'comet' : r < 0.62 ? 'triple' : r < 0.84 ? 'turbo' : 'shield';
    else if (k.place >= 3) k.item = r < 0.30 ? 'turbo' : r < 0.55 ? 'shield' : r < 0.80 ? 'slick' : 'comet';
    else k.item = r < 0.45 ? 'slick' : r < 0.75 ? 'shield' : 'turbo';
    k.itemRoll = 0.7;
    if (k.isPlayer) this.emit('item', k);
  }

  useItem(k) {
    if (!k.item || k.itemRoll > 0 || k.spin > 0) return;
    const item = k.item;
    if (item === 'turbo' || item === 'triple') {
      k.boost = Math.max(k.boost, item === 'triple' ? 2.6 : 1.5);
      k.item = item === 'triple' ? 'turbo' : null; // triple spends down in stages
      if (item === 'triple') k.item = 'turbo2';
      this.emit('boost', k);
    } else if (item === 'turbo2') {
      k.boost = Math.max(k.boost, 1.5); k.item = 'turbo'; this.emit('boost', k);
    } else if (item === 'shield') {
      k.shield = 9; k.item = null; this.emit('shield', k);
    } else if (item === 'slick') {
      this.slicks.push({ x: k.x - Math.cos(k.angle) * 46, y: k.y - Math.sin(k.angle) * 46, owner: k.id, age: 0 });
      k.item = null; this.emit('slick', k);
    } else if (item === 'comet') {
      // The comet hunts the nearest kart ahead, not the race leader.
      const ahead = this.karts
        .filter((o) => o.id !== k.id && !o.finished && o.progress > k.progress + 40)
        .sort((a, b) => a.progress - b.progress)[0];
      this.comets.push({ x: k.x, y: k.y, vx: Math.cos(k.angle) * 520, vy: Math.sin(k.angle) * 520, target: ahead ? ahead.id : -1, owner: k.id, life: 7 });
      k.item = null; this.emit('comet', k);
    }
  }

  spinOut(k, cause) {
    if (k.shield > 0) { k.shield = 0; this.emit('shieldPop', k); return; }
    if (k.spin > 0) return;
    k.spin = 1.15; k.boost = 0; k.driftCharge = 0;
    this.emit('spin', k);
    if (k.isPlayer) this.say(cause === 'slick' ? 'SLICKED!' : 'COMET HIT!');
  }

  stepKart(k, input, dt) {
    const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
    let fwd = k.vx * fx + k.vy * fy;
    let lat = -k.vx * fy + k.vy * fx;
    const near = nearest(k.x, k.y, k.sample);
    k.sample = near.index;
    const shortcut = onShortcut(k.x, k.y);
    k.offroad = near.dist > TRACK_WIDTH / 2 && !shortcut;
    // Bloom lane: a planted blossom ribbon is a fast lane for whoever is on it.
    k.onBloom = false; k.bloomOwner = -1;
    let bloomDist = 56;
    for (let i = this.bloom.length - 1; i >= 0; i--) {
      const b = this.bloom[i];
      if (b.life < 13.4 && Math.abs(b.x - k.x) < 56 && Math.abs(b.y - k.y) < 56) {
        const d = Math.hypot(b.x - k.x, b.y - k.y);
        if (d < bloomDist) { bloomDist = d; k.onBloom = true; k.bloomOwner = b.owner; }
      }
    }
    // Bloom surface: +14% base, each chain step another +7% (x4 = +35%).
    const surface = k.onBloom ? 1.14 + 0.07 * (k.chain - 1) : k.offroad ? 0.52 : shortcut ? 0.82 : 1;

    if (k.spin > 0) {
      k.spin -= dt;
      k.angle += dt * 9 * Math.min(1, k.spin);
      fwd *= Math.pow(0.12, dt); lat *= Math.pow(0.12, dt);
    } else {
      const steerAuthority = Math.min(1, Math.abs(fwd) / 130) * (fwd < 0 ? -1 : 1);
      const drifting = input.drift && Math.abs(input.steer) > 0.25 && fwd > 240;
      if (drifting) {
        if (k.drift === 0) k.drift = Math.sign(input.steer);
        k.driftCharge = Math.min(2, k.driftCharge + dt);
        // BLOOM CHAIN: sliding on a RIVAL's ribbon climbs the multiplier.
        if (k.onBloom && k.bloomOwner >= 0 && k.bloomOwner !== k.id) {
          k.chainT += dt;
          if (k.chainT > 0.75 && k.chain < 4) {
            k.chain++; k.chainT = 0; k.bestChain = Math.max(k.bestChain, k.chain);
            for (let i = 0; i < 30; i++) {
              const a = (i / 30) * Math.PI * 2;
              this.particles.push({ x: k.x, y: k.y, vx: Math.cos(a) * (120 + this.rnd() * 160),
                vy: Math.sin(a) * (120 + this.rnd() * 160), life: 0.8, kind: 'petal' });
            }
            this.emit('chain', k);
            if (k.isPlayer) this.say(`BLOOM CHAIN ×${k.chain}!`);
          }
        } else if (!k.onBloom && k.chain > 1) {
          k.chainT -= dt * 1.6;
          if (k.chainT < -1.4) { k.chain = 1; k.chainT = 0; }
        }
        // DRIFT TO BLOOM: the slide plants the blossom lane behind the kart.
        if (Math.hypot(k.x - k.lastBloomX, k.y - k.lastBloomY) > 30) {
          const moved = Math.hypot(k.x - k.lastBloomX, k.y - k.lastBloomY);
          if (moved < 400) k.bloomMeters += moved / 10;
          this.bloom.push({ x: k.x, y: k.y, life: 14, owner: k.id, chain: k.chain });
          if (this.bloom.length > 1100) this.bloom.splice(0, this.bloom.length - 1100);
          k.lastBloomX = k.x; k.lastBloomY = k.y;
        }
      } else if (k.drift !== 0) {
        // Release: a charged drift pays out as boost, tiered by charge time.
        if (k.driftCharge > 0.55) { k.boost = Math.max(k.boost, k.driftCharge > 1.3 ? 1.5 : 0.85); this.emit('driftBoost', k); }
        k.drift = 0; k.driftCharge = 0;
      }
      const turnRate = (k.drift !== 0 ? 2.55 : 2.05) * steerAuthority;
      k.angle += input.steer * turnRate * dt * (k.drift !== 0 && Math.sign(input.steer) !== k.drift ? 0.45 : 1);

      const rubber = k.isPlayer ? 1 : Math.max(0.94, Math.min(1.07, 1 + (this.player.progress - k.progress) / 26000));
      const top = (k.boost > 0 ? 640 : 472) * surface * (k.isPlayer ? 1 : k.skill * rubber);
      if (input.throttle > 0) fwd += (k.boost > 0 ? 560 : 350) * input.throttle * dt * (fwd < top ? 1 : 0);
      if (input.brake) fwd -= (fwd > 30 ? 520 : 190) * dt;
      fwd -= fwd * (k.offroad && !k.onBloom ? 0.85 : 0.16) * dt;
      if (fwd > top) fwd = Math.max(top, fwd - 420 * dt);
      fwd = Math.max(-150, fwd);
      // Grip: lateral velocity bleeds off fast on tarmac, slowly mid-drift.
      lat *= Math.exp(-(k.drift !== 0 ? 2.1 : k.onBloom ? 12 : 8.5) * dt);
    }
    if (k.boost > 0) k.boost -= dt;
    if (k.shield > 0) k.shield -= dt;
    if (k.itemRoll > 0) k.itemRoll -= dt;
    if (k.padCooldown > 0) k.padCooldown -= dt;

    const nfx = Math.cos(k.angle), nfy = Math.sin(k.angle);
    k.vx = nfx * fwd - nfy * lat;
    k.vy = nfy * fwd + nfx * lat;
    k.x += k.vx * dt; k.y += k.vy * dt;
    k.speed = fwd;

    // Progress unwrap: nearest-sample arc distance, folded against last frame.
    const after = nearest(k.x, k.y, k.sample);
    k.sample = after.index;
    let delta = after.along - (((k.progress % LENGTH) + LENGTH) % LENGTH);
    if (delta > LENGTH / 2) delta -= LENGTH;
    if (delta < -LENGTH / 2) delta += LENGTH;
    // On the shortcut the centreline jumps; clamp so it cannot farm progress.
    k.progress += Math.max(-30, Math.min(30, delta));
    const lapNow = Math.floor(k.progress / LENGTH) + 1;
    if (lapNow > k.lap && k.progress > 0) {
      const lapTime = this.time - k.lapStart;
      if (k.lap >= 1 && this.time > 5) k.bestLap = k.bestLap === null ? lapTime : Math.min(k.bestLap, lapTime);
      k.lapStart = this.time;
      k.lap = lapNow;
      if (k.isPlayer && lapNow === TOTAL_LAPS) this.say('FINAL LAP!');
      if (k.isPlayer && lapNow === 2) this.say('LAP 2');
    }
    if (!k.finished && k.progress >= TOTAL_LAPS * LENGTH) {
      k.finished = true; k.finishTime = this.time;
      if (k.isPlayer) {
        this.phase = 'finished'; this.say('FINISH!'); this.emit('finish', k);
        if (this.mode === 'cup' && !this.cupAwarded) {
          this.cupAwarded = true;
          this.updatePlaces();
          const pts = [15, 12, 10, 8, 6, 4, 2, 1];
          this.standings.forEach((s, i) => { this.cupPoints[s.id] += pts[i]; });
        }
      }
    }

    // Pickups and hazards.
    for (const box of this.boxes) {
      if (box.active && !k.item && Math.hypot(k.x - box.x, k.y - box.y) < 42) {
        box.active = false; box.respawn = 6; this.giveItem(k);
      }
    }
    for (const petal of this.petals) {
      if (petal.active && Math.hypot(k.x - petal.x, k.y - petal.y) < 34) {
        petal.active = false; petal.respawn = 14; k.petalCount++;
        if (k.petalCount % 5 === 0) k.boost = Math.max(k.boost, 0.7);
        if (k.isPlayer) this.emit('petal', k);
      }
    }
    for (const pad of this.pads) {
      if (Math.abs(wrapAngle(Math.atan2(k.y - pad.y, k.x - pad.x) - pad.angle)) < 1.2 &&
          Math.hypot(k.x - pad.x, k.y - pad.y) < 62 && k.boost < 0.9 && k.padCooldown <= 0) {
        k.boost = 1.05; k.padCooldown = 3; this.emit('pad', k);
      }
    }
    for (const slick of this.slicks) {
      // The dropper is immune only while escaping their own puddle.
      if (slick.age > 0.6 && (slick.owner !== k.id || slick.age > 2.5) && Math.hypot(k.x - slick.x, k.y - slick.y) < 34) {
        this.spinOut(k, 'slick'); slick.age = -999;
      }
    }
    // Exhaust, drift smoke and boost flames for the renderer.
    if ((k.drift !== 0 && Math.abs(fwd) > 200) || k.boost > 0) {
      this.particles.push({
        x: k.x - nfx * 26, y: k.y - nfy * 26,
        vx: -k.vx * 0.25 + (this.rnd() - 0.5) * 40, vy: -k.vy * 0.25 + (this.rnd() - 0.5) * 40,
        life: 0.55, kind: k.boost > 0 ? 'flame' : k.drift !== 0 ? 'petal' : 'smoke',
      });
    }
  }

  step(dt, playerInput) {
    this.events.length = 0;
    if (this.messageT > 0) this.messageT -= dt;
    if (this.phase === 'countdown') {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      if (Math.ceil(this.countdown) !== before && this.countdown > 0) this.emit('beep', null);
      if (this.countdown <= 0) { this.phase = 'racing'; this.say('GO!'); this.emit('go', null); for (const k of this.karts) k.lapStart = 0; }
      return;
    }
    this.time += dt;
    for (const b of this.bloom) b.life -= dt;
    this.bloom = this.bloom.filter((b) => b.life > 0);
    if (this.mode === 'elimination' && this.phase === 'racing') {
      const alive = this.karts.filter((k) => !k.eliminated && !k.finished);
      if (alive.length > 1) {
        this.elimTimer -= dt;
        if (this.elimTimer <= 0) {
          const out = alive.sort((a, b) => a.progress - b.progress)[0];
          out.eliminated = true; out.elimOrder = ++this.elimCount; out.spin = 1.4; out.boost = 0;
          this.elimTimer = 20;
          this.emit('eliminated', out);
          if (out.isPlayer) { this.phase = 'finished'; this.say('ELIMINATED!'); }
          else this.say(`${out.name} IS OUT!`);
          if (alive.length - 1 === 1 && !this.player.eliminated) {
            this.phase = 'finished'; this.player.finished = true;
            this.player.finishTime = this.time; this.say('LAST KART STANDING!');
          }
        }
      }
    }
    for (const k of this.karts) {
      let input;
      if (k.isPlayer) input = playerInput;
      else {
        input = this.aiInput(k, dt);
        k.itemTimer -= dt;
        if (k.item && k.itemTimer <= 0) { this.useItem(k); k.itemTimer = 3 + this.rnd() * 5; }
      }
      if (k.finished || k.eliminated) input = { steer: input.steer, throttle: k.eliminated ? 0 : 0.55, brake: k.eliminated, drift: false };
      this.stepKart(k, input, dt);
    }
    // Kart-to-kart bumps: soft separation, the faster kart keeps its line.
    for (let i = 0; i < this.karts.length; i++) for (let j = i + 1; j < this.karts.length; j++) {
      const a = this.karts[i], b = this.karts[j];
      if (this.mode === 'timetrial' && (a.isPlayer || b.isPlayer)) continue; // ghost rivals
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 52) {
        const push = (52 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) { a.vx += ux * rel * 0.4; a.vy += uy * rel * 0.4; b.vx -= ux * rel * 0.4; b.vy -= uy * rel * 0.4; }
      }
    }
    for (const slick of this.slicks) slick.age += dt;
    this.slicks = this.slicks.filter((s) => s.age >= 0 && s.age < 26);
    for (const comet of this.comets) {
      comet.life -= dt;
      const target = this.karts[comet.target];
      if (target && !target.finished) {
        const want = Math.atan2(target.y - comet.y, target.x - comet.x);
        const cur = Math.atan2(comet.vy, comet.vx);
        const turn = Math.max(-2.6 * dt, Math.min(2.6 * dt, wrapAngle(want - cur)));
        const speed = Math.min(760, Math.hypot(comet.vx, comet.vy) + 320 * dt);
        comet.vx = Math.cos(cur + turn) * speed; comet.vy = Math.sin(cur + turn) * speed;
        if (Math.hypot(target.x - comet.x, target.y - comet.y) < 40) {
          this.spinOut(target, 'comet'); comet.life = 0;
        }
      }
      comet.x += comet.vx * dt; comet.y += comet.vy * dt;
      this.particles.push({ x: comet.x, y: comet.y, vx: 0, vy: 0, life: 0.4, kind: 'cometTrail' });
    }
    this.comets = this.comets.filter((c) => c.life > 0);
    for (const box of this.boxes) { box.spin += dt * 2.4; if (!box.active && (box.respawn -= dt) <= 0) box.active = true; }
    for (const petal of this.petals) if (!petal.active && (petal.respawn -= dt) <= 0) petal.active = true;
    for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.updatePlaces();
  }
}
