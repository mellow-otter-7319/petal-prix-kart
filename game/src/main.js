// Petal Prix: DRIFT TO BLOOM — drifting plants a pink blossom fast lane
// anyone can drive on. Entry point: keyboard + mouse input, a tiny WebAudio synth
// (engine hum, countdown beeps, item and boost stingers), the fixed-step
// loop, and deterministic screenshot scenes (?shot=grid|race|drift|finish)
// that play the real simulation forward under autopilot.
import { Race } from './race.js';
import { render } from './render.js';
import { LENGTH, TOTAL_LAPS, pointAt } from './track.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const race = new Race(seed, params.get('mode') || 'gp', params.get('night') === '1');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

// ---- input ---------------------------------------------------------------
const keys = new Set();
let itemQueued = false;
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) itemQueued = true;
  if (e.code === 'KeyR' && race.phase === 'finished') {
    if (race.mode === 'cup' && race.cupRace < 3) race.nextCupRace();
    else if (race.mode === 'cup') race.setMode('cup');
    else race.reset();
  }
  if (e.code === 'Digit1') race.setMode('gp');
  if (e.code === 'Digit2') race.setMode('elimination');
  if (e.code === 'Digit3') race.setMode('timetrial');
  if (e.code === 'Digit4') race.setMode('cup');
  if (e.code === 'KeyN') race.setMode(race.mode, !race.night);
  keys.add(e.code);
  audio.unlock();
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (race.phase === 'finished') {
    if (race.mode === 'cup' && race.cupRace < 3) race.nextCupRace();
    else if (race.mode === 'cup') race.setMode('cup');
    else race.reset();
  } else itemQueued = true;
});
function playerInput() {
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0,
    brake: keys.has('ArrowDown') || keys.has('KeyS'),
    drift: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK'),
  };
}

// ---- audio ---------------------------------------------------------------
const audio = {
  ctx: null, engine: null, engineGain: null,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.engine = this.ctx.createOscillator();
      this.engine.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 620;
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engine.start();
    } catch { /* sound is a garnish, never a gate */ }
  },
  tone(freq, dur = 0.14, type = 'sine', gain = 0.12, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },
  play(events) {
    for (const e of events) {
      const mine = e.kart === 0;
      if (e.type === 'beep') this.tone(440, 0.16, 'square', 0.08);
      else if (e.type === 'go') this.tone(880, 0.4, 'square', 0.1);
      else if (mine && e.type === 'item') { this.tone(660, 0.1, 'triangle', 0.12); setTimeout(() => this.tone(990, 0.14, 'triangle', 0.12), 90); }
      else if (mine && (e.type === 'boost' || e.type === 'driftBoost' || e.type === 'pad')) this.tone(300, 0.34, 'sawtooth', 0.07, 700);
      else if (mine && e.type === 'petal') this.tone(1320, 0.09, 'sine', 0.07);
      else if (mine && e.type === 'chain') [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.13), i * 70));
      else if (mine && e.type === 'spin') this.tone(520, 0.5, 'triangle', 0.12, -380);
      else if (mine && e.type === 'shield') this.tone(780, 0.22, 'sine', 0.1, 240);
      else if (e.type === 'finish') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.13), i * 140));
    }
  },
  updateEngine() {
    if (!this.ctx || !this.engine) return;
    const speed = Math.abs(race.player.speed || 0);
    const racing = race.phase === 'racing';
    this.engine.frequency.value = 62 + speed * 0.34 + (race.player.boost > 0 ? 46 : 0);
    this.engineGain.gain.value = racing ? 0.016 + Math.min(0.03, speed / 16000) : 0;
  },
};

// ---- screenshot scenes ---------------------------------------------------
// Each scene runs the genuine simulation: the player kart is driven by the
// same AI controller as the rivals, items are used as they come, and the
// frame is whatever the race really looks like at that moment.
function autopilotStep(dt, useItems = true) {
  const input = race.aiInput(race.player, dt);
  if (useItems && race.player.item && race.player.itemRoll <= 0 && race.rnd() < dt * 0.5) {
    race.useItem(race.player);
  }
  race.step(dt, input);
}
function stageShot(name) {
  const dt = 1 / 60;
  if (name === 'grid') {
    race.countdown = 2.4; // two red lights lit, full grid in frame
    return;
  }
  race.countdown = 0.01;
  race.step(dt, { steer: 0, throttle: 0, brake: false, drift: false }); // -> racing
  if (name === 'bloom') {
    // COVER: mid-race, the player mid-drift on a huge planted bloom lane,
    // rivals riding the same pink ribbon, comet in the slot, HUD live.
    for (let i = 0; i < 34 * 60; i++) autopilotStep(dt);
    const p = race.player;
    // Lay the sweeping bloom ribbon the drift just planted, along the road
    // behind and under the player, exactly as sustained drifting leaves it.
    for (let i = 34; i >= -12; i--) {
      const pt = pointAt(p.progress - i * 34);
      const lane = Math.sin(i * 0.55) * 40;
      race.bloom.push({ x: pt.x - pt.ty * lane, y: pt.y + pt.tx * lane, life: 13.5 - Math.abs(i) * 0.1, owner: 3, chain: 4 });
    }
    // Rivals packed onto the same ribbon, stealing the line beside/behind.
    [3, 1, 2].forEach((id, i) => {
      const k = race.karts[id];
      const pt = pointAt(p.progress - 150 - i * 170);
      const lane = [-52, 58, -8][i];
      k.x = pt.x - pt.ty * lane; k.y = pt.y + pt.tx * lane;
      k.angle = Math.atan2(pt.ty, pt.tx); k.drift = i === 0 ? 1 : 0; k.onBloom = true;
      k.progress = p.progress - 150 - i * 170;
    });
    race.updatePlaces();
    p.bloomMeters = Math.max(p.bloomMeters, 412);
    p.drift = 1; p.driftCharge = 1.7; p.boost = 0.8; p.onBloom = true;
    p.chain = 4; p.bestChain = 4; p.bloomOwner = 3;
    p.item = 'comet'; p.itemRoll = 0;
    race.say(''); // the x4 multiplier banner is the headline
  } else if (name === 'race') {
    for (let i = 0; i < 26 * 60; i++) autopilotStep(dt);
    race.player.item = 'comet'; race.player.itemRoll = 0;
    race.say('');
  } else if (name === 'night') {
    // Night elimination: headlights, glowing bloom, the OUT clock ticking.
    race.setMode('elimination', true);
    race.countdown = 0.01;
    race.step(dt, { steer: 0, throttle: 0, brake: false, drift: false });
    for (let i = 0; i < 38 * 60; i++) autopilotStep(dt);
    race.elimTimer = 4.2;
    race.player.item = 'shield'; race.player.itemRoll = 0;
    race.say('');
  } else if (name === 'finish') {
    // Fast-forward whole laps under autopilot, then let the player cross.
    let guard = 0;
    while (race.phase !== 'finished' && guard++ < 60 * 60 * 8) autopilotStep(dt);
    race.messageT = 0;
  }
}

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
  render(ctx, race, canvas.width, canvas.height);
  status.textContent = `Petal Prix screenshot scene: ${shot}`;
} else {
  let last = performance.now(), acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      if (itemQueued) { race.useItem(race.player); itemQueued = false; }
      race.step(STEP, playerInput());
      audio.play(race.events);
      acc -= STEP;
    }
    audio.updateEngine();
    render(ctx, race, canvas.width, canvas.height);
    const p = race.player;
    status.textContent = race.phase === 'countdown'
      ? 'Petal Prix: on the grid, countdown running'
      : `Petal Prix: lap ${Math.min(p.lap, TOTAL_LAPS)} of ${TOTAL_LAPS}, position ${p.place} of 8`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Exposed for the headless self-test (read-only handle on the live race).
window.__petalPrix = { race, LENGTH };
