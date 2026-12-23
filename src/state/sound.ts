import type { ActionOutcome } from '../engine/action';

// Sons da forja feitos na hora pelo navegador; as batidas dos dados são gravações (public/dice/sounds).

/** Os dois dados se chocam neste instante da animação da duplicata (impact.css). */
const CLASH_S = 0.36;
/** O resultado espera a primeira batida dos dados. */
const AFTER_DICE_S = 0.14;
const HITS = 8;

interface Desk { ctx: BaseAudioContext; dry: AudioNode; room: AudioNode; noise: AudioBuffer }

function noiseBuffer(ctx: BaseAudioContext, seconds: number, shape: (t: number) => number, channels = 1) {
  const buffer = ctx.createBuffer(channels, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  }
  return buffer;
}

function makeDesk(ctx: BaseAudioContext): Desk {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  const master = ctx.createGain();
  master.gain.value = 0.48;
  limiter.connect(master).connect(ctx.destination);
  // Eco de salão de pedra
  const room = ctx.createConvolver();
  room.buffer = noiseBuffer(ctx, 1.8, (t) => (1 - t) ** 3.5, 2);
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  room.connect(wet).connect(limiter);
  return { ctx, dry: limiter, room, noise: noiseBuffer(ctx, 2, () => 1) };
}

/** Volume que sobe em `attack` e some em `decay`. */
function envelope({ ctx, dry, room }: Desk, at: number, peak: number, attack: number, decay: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  gain.connect(dry);
  gain.connect(room);
  return gain;
}

function tone(desk: Desk, at: number, from: number, to: number, peak: number, attack: number, decay: number, type: OscillatorType = 'sine') {
  const osc = desk.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + attack + decay * 0.5);
  osc.connect(envelope(desk, at, peak, attack, decay));
  osc.start(at);
  osc.stop(at + attack + decay + 0.05);
}

function hiss(desk: Desk, at: number, filter: BiquadFilterType, from: number, to: number, peak: number, attack: number, decay: number) {
  const source = desk.ctx.createBufferSource();
  source.buffer = desk.noise;
  source.loop = true;
  const band = desk.ctx.createBiquadFilter();
  band.type = filter;
  band.Q.value = 0.8;
  band.frequency.setValueAtTime(from, at);
  band.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
  source.connect(band).connect(envelope(desk, at, peak, attack, decay));
  source.start(at);
  source.stop(at + attack + decay + 0.05);
}

/** Martelo na bigorna: parciais desafinados entre si, os agudos somem antes. */
function anvil(desk: Desk, at: number, pitch: number, peak: number, ring: number) {
  [1, 2.76, 5.4, 8.93].forEach((ratio, i) => tone(desk, at, pitch * ratio, pitch * ratio, peak / (1 + i * 0.9), 0.002, ring / (1 + i * 0.8)));
  hiss(desk, at, 'bandpass', 3200, 1800, peak * 0.9, 0.001, 0.05);
}

const thud = (desk: Desk, at: number, peak: number, decay: number) => tone(desk, at, 130, 42, peak, 0.004, decay);

/** Agenda o som de um resultado. Separado do aparelho de som para poder ser conferido sem tocar. */
export function score(ctx: BaseAudioContext, outcome: ActionOutcome, match: boolean, desk = makeDesk(ctx), wait = 0.02) {
  let at = ctx.currentTime + wait;
  if (match) {
    // Os dados vêm girando dos dois lados
    hiss(desk, at, 'bandpass', 300, 1500, 0.22, CLASH_S * 0.9, 0.08);
    at += CLASH_S;
    thud(desk, at, 0.9, 0.7);
  }
  if (outcome === 'strong_hit') {
    anvil(desk, at, 523, 0.6, 1.5);
    thud(desk, at, 0.7, 0.25);
    // Labareda e acorde aberto por cima
    hiss(desk, at + 0.03, 'lowpass', 300, 1400, 0.28, 0.22, 0.8);
    [146.8, 220, 293.7, 370].forEach((f, i) => tone(desk, at + 0.06 + i * 0.05, f, f, 0.2, 0.12, match ? 1.9 : 1.2, 'triangle'));
    if (match) {
      anvil(desk, at + 0.2, 659, 0.26, 1.3);
      anvil(desk, at + 0.4, 784, 0.26, 1.7);
    }
  } else if (outcome === 'weak_hit') {
    // Um golpe só, abafado, e a chama que não firma
    anvil(desk, at, 330, 0.5, 0.4);
    thud(desk, at, 0.75, 0.22);
    hiss(desk, at + 0.04, 'lowpass', 900, 260, 0.32, 0.1, 0.5);
    tone(desk, at + 0.05, 220, 196, 0.24, 0.06, 0.6, 'triangle');
  } else {
    // Ferro quente na água: baque e chiado que morre
    thud(desk, at, 0.85, 0.5);
    hiss(desk, at + 0.05, 'highpass', 2200, 5200, 0.2, 0.05, match ? 1.7 : 1.1);
    tone(desk, at + 0.04, 110, 73, 0.2, 0.05, match ? 1.8 : 0.9, 'triangle');
    if (match) tone(desk, at + 0.04, 116.5, 77.8, 0.2, 0.05, 1.8, 'triangle');
  }
}

let files: Promise<ArrayBuffer[]> | null = null;
/** Baixa as batidas antes do primeiro toque: decodificar só depois, com o som já ligado. */
export function loadDiceSounds() {
  files ??= Promise.all(Array.from({ length: HITS }, (_, i) => fetch(`${import.meta.env.BASE_URL}dice/sounds/hit${i + 1}.mp3`).then((r) => {
    if (!r.ok) throw new Error('dice sound missing');
    return r.arrayBuffer();
  }))).catch(() => {
    files = null;
    return [];
  });
  return files;
}

/** Batidas de cada dado: caem fortes e espaçadas, terminam fracas e juntas. */
export function clatter(ctx: BaseAudioContext, desk: Desk, hits: AudioBuffer[], count: number, rolling: boolean) {
  if (!hits.length) return;
  const dice = Math.min(count, 5);
  for (let d = 0; d < dice; d++) {
    // No 3D o dado leva um instante até tocar a mesa; sem 3D, é só o gesto de largar.
    let at = ctx.currentTime + (rolling ? 0.22 : 0.01) + d * 0.045 + Math.random() * 0.04;
    let gap = rolling ? 0.24 : 0.09;
    // As gravações são baixas: sobem até o nível dos outros sons.
    let power = 5;
    for (let i = 0; i < (rolling ? 6 : 3); i++) {
      const source = ctx.createBufferSource();
      source.buffer = hits[Math.floor(Math.random() * hits.length)];
      source.playbackRate.value = 0.85 + Math.random() * 0.3;
      const gain = ctx.createGain();
      gain.gain.value = power * (0.7 + Math.random() * 0.3);
      source.connect(gain).connect(desk.dry);
      source.start(at);
      at += gap * (0.75 + Math.random() * 0.5);
      gap *= 0.74;
      power *= 0.68;
    }
  }
}

let live: { ctx: AudioContext; desk: Desk; hits: AudioBuffer[] } | null = null;

/** No iPhone o som só liga dentro de um toque: chamar em pointerdown. */
export function wakeSound() {
  try {
    if (!live) {
      const ctx = new AudioContext();
      const made = { ctx, desk: makeDesk(ctx), hits: [] as AudioBuffer[] };
      live = made;
      void loadDiceSounds()
        // decodeAudioData esvazia o que recebe: decodifica uma cópia.
        .then((all) => Promise.all(all.map((f) => ctx.decodeAudioData(f.slice(0)))))
        .then((hits) => { made.hits = hits; }, () => undefined);
    }
    if (live.ctx.state !== 'running') void live.ctx.resume().catch(() => undefined);
  } catch {
    // Navegador sem áudio: o jogo segue mudo.
  }
}

export function playDice(count: number, rolling: boolean) {
  wakeSound();
  if (live) clatter(live.ctx, live.desk, live.hits, count, rolling);
}

export function playSound(outcome: ActionOutcome, match: boolean) {
  wakeSound();
  if (live) score(live.ctx, outcome, match, live.desk, AFTER_DICE_S);
}
