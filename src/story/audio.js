import straight from "../assets/straight-up.mp3";
import { waterDepth } from "./water.js";

import victory from "../assets/victory-lap-five.mp3";
import city from "../assets/sao-paulo-web.mp3";
import lights from "../assets/blinding-lights.mp3";

export const playlist = [
  { title: "Victory Lap Five", artist: "Fred again..", url: victory },
  { title: "São Paulo", artist: "The Weeknd & Anitta", url: city },
  { title: "Blinding Lights", artist: "The Weeknd", url: lights },
  { title: "Straight Up", artist: "Karan Aujla", url: straight },
];
let context,
  master,
  dry,
  wet,
  filter,
  depth = 0,
  position = 0,
  pinned = 0;
const decks = [];
export function playback() {
  return {
    index: pinned ?? Math.round(sectionMix()),
    auto: pinned === null,
    depth,
    playing: audible,
  };
}
// Keep the opening song intact through both water crossings. Fade only between shots.
function sectionMix() {
  const smooth = (t) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
  };
  if (playlist.length === 1) return 0;
  const count = playlist.length - 1;
  const step = 1;
  let value = 0;
  for (let i = 0; i < count; i++)
    value += smooth((position - 2.15 - step * i) / Math.min(0.5, step));
  return value;
}
function balance() {
  const x = pinned ?? sectionMix();
  decks.forEach(({ gain }, i) => {
    const weight = Math.cos((Math.min(1, Math.abs(i - x)) * Math.PI) / 2);
    gain.gain.setTargetAtTime(weight, context.currentTime, 0.035);
  });
}
export function choose(index) {
  pinned =
    Number.isInteger(index) && index >= 0 && index < playlist.length
      ? index
      : null;
  balance();
}
export function deck() {
  return decks[playback().index]?.audio;
}
let analyser,
  bins,
  audible = false,
  submerged = false;
let average = 0,
  midAverage = 0,
  pulse = 0,
  volume = 0.45;
export const spectrum = new Uint8Array(48);
export function setVolume(value) {
  volume = Math.max(0, Math.min(1, value));
  if (audible)
    master.gain.setTargetAtTime(volume * 0.8, context.currentTime, 0.025);
}

// Read the unfiltered song. Ocean depth and the sound effects never drive the beat.
export function beat(dt) {
  if (!audible) return 0;
  analyser.getFloatFrequencyData(bins);
  const binHz = context.sampleRate / analyser.fftSize;
  // Logarithmic bands drive the compact player display.
  for (let i = 0; i < spectrum.length; i++) {
    const bin = Math.round((45 * 245 ** (i / spectrum.length)) / binHz);
    const level = Math.max(0, Math.min(255, (bins[bin] + 78) * 4));
    spectrum[i] = Math.round(Math.max(level, spectrum[i] * Math.exp(-dt * 7)));
  }
  let energy = 0,
    count = 0;
  for (let i = Math.ceil(35 / binHz); i * binHz <= 160; i++) {
    energy += 10 ** (bins[i] / 10);
    count++;
  }
  const bass = Math.sqrt(energy / Math.max(1, count));
  average += (bass - average) * (1 - Math.exp(-dt * 3));
  // Vocal intros can have little sub-bass. Detect transients against a moving
  // baseline so sustained notes don't keep the star inflated.
  let midEnergy = 0;
  for (let i = Math.ceil(180 / binHz); i * binHz <= 2400; i++) {
    midEnergy += 10 ** (bins[i] / 10);
  }
  const mid = Math.sqrt(midEnergy);
  midAverage += (mid - midAverage) * (1 - Math.exp(-dt * 4));
  const attack = Math.max(0, Math.min(1, (bass - average) * 9),
    Math.min(.65, (mid - midAverage) * 5));
  pulse = Math.max(attack, pulse * Math.exp(-dt * 6));
  return pulse;
}

export function cue(crossing = false) {
  if (!audible) return;
  const now = context.currentTime,
    gain = context.createGain();
  const duration = crossing ? 0.55 : 0.075;
  const voice = context.createOscillator();
  voice.frequency.setValueAtTime(crossing ? (submerged ? 380 : 120) : 730, now);
  voice.frequency.exponentialRampToValueAtTime(
    crossing ? (submerged ? 75 : 470) : 220,
    now + duration,
  );
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(crossing ? 0.075 : 0.046, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  voice.connect(gain).connect(master);
  voice.onended = () => {
    voice.disconnect();
    gain.disconnect();
  };
  voice.start(now);
  voice.stop(now + duration);
}

function mix() {
  // Scroll already moves smoothly with the camera. No separate audio ramp.
  dry.gain.value = 1 - depth;
  wet.gain.value = 0.72 * depth;
  filter.frequency.value = 4800 * Math.pow(410 / 4800, depth);
}

export function submerge(progress) {
  position = progress;
  if (pinned === null && context && audible) balance();
  const next = waterDepth(position);
  if (next === depth) return;
  depth = next;
  if (submerged ? depth < 0.45 : depth > 0.55) {
    submerged = !submerged;
    cue(true);
  }
  if (context) mix();
}

function setup() {
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  const source = context.createGain();
  // Start all decks on the same user gesture for mobile playback.
  for (const item of playlist) {
    const audio = new Audio(item.url);
    audio.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    context.createMediaElementSource(audio).connect(gain).connect(source);
    decks.push({ audio, gain });
  }
  balance();
  analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.24;
  bins = new Float32Array(analyser.frequencyBinCount);
  source.connect(analyser);
  dry = context.createGain();
  wet = context.createGain();
  filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = -0.8;
  // Compress peaks with a static curve so no attack or release continues after a scroll.
  const compressor = context.createWaveShaper();
  compressor.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const sample = i / 2048 - 1;
    return Math.tanh(2 * sample) / 2;
  });
  const delay = context.createDelay();
  const reflection = context.createGain();
  delay.delayTime.value = 0.085;
  reflection.gain.value = 0.19;
  source.connect(dry).connect(master);
  source.connect(filter).connect(compressor).connect(wet).connect(master);
  compressor.connect(delay).connect(reflection).connect(wet);
  mix();
}

export async function setAudio(enabled) {
  if (!enabled && !context) return false;
  if (!context) setup();
  if (enabled) {
    balance();
    try {
      await Promise.all([
        context.resume(),
        ...decks.map(({ audio }) => audio.play()),
      ]);
    } catch (error) {
      decks.forEach(({ audio }) => audio.pause());
      throw error;
    }
  } else decks.forEach(({ audio }) => audio.pause());
  master.gain.setTargetAtTime(
    enabled ? volume * 0.8 : 0,
    context.currentTime,
    enabled ? 0.23 : 0.015,
  );
  spectrum.fill(0);
  audible = enabled;
  pulse = average = midAverage = 0;
  return enabled;
}

export function disposeAudio() {
  decks.forEach(({ audio }) => audio.pause());
  context?.close();
}

// Effects follow visual phase, including rewind. Keep them out of the beat analyser.
let airBuffer;
export function effectMix({ mode, phase: t, seconds, reverse }) {
  const peak = (at, rate) => Math.exp(-Math.abs(t - at) * rate);
  let pitch = 94 - 47 * t, cutoff = 260 + t * 620;
  let tone = .046, air = .055, pan = .32 * Math.sin(t * 7);
  if (mode === 26) {
    // Wind rises from the launch side. At contact it gives way to a low thump.
    const age = Math.max(0, seconds - 2.35);
    const hit = seconds >= 2.35 ? Math.exp(-age * 6) : 0;
    const rush = t * Math.exp(-age * 11);
    pitch = seconds < 2.35 ? 110 + t * t * 240 : 43 + 95 * hit;
    cutoff = 440 + 2700 * rush + 1600 * hit;
    tone = .028 * rush + .24 * hit;
    air = .025 + .14 * rush + .15 * hit;
    pan = .8 * (1 - t);
  } else if (mode === 1 || mode === 7) {
    pitch = 128 * Math.pow(.28, t);
    pan = .66 * Math.sin(t * 14);
    cutoff = 260 + 1450 * Math.sin(t * Math.PI);
    tone = .08 + .045 * t;
    air = .09;
  } else if ([2, 4, 24].includes(mode)) {
    const hit = peak(.33, 17);
    pitch = 42 + 110 * hit;
    cutoff = 360 + 3200 * hit;
    tone = .045 + .23 * hit;
    air = .04 + .25 * hit + (mode === 4 ? .12 * peak(.26, 8) : 0);
  } else if (mode === 3 || mode === 6) {
    const rubble = peak(.36, 38) + peak(.48, 30) + peak(.61, 42);
    pitch = 49 + 60 * rubble;
    cutoff = (mode === 6 ? 3200 : 580) + 1700 * rubble;
    air = .05 + .18 * rubble;
    tone = .04 + .11 * rubble;
  } else if (mode === 5) {
    const thunder = peak(.37, 14) + peak(.71, 14);
    pitch = 41 + 32 * thunder;
    tone = .025 + .18 * thunder;
    cutoff = 1650 + thunder * 1800;
    air = .088 + .13 * thunder;
  } else if ([8, 14, 20, 25].includes(mode)) {
    pitch = 180 + 280 * t;
    cutoff = 1400 + 1900 * t;
    tone = .026;
  }
  if (reverse) {
    pitch *= 1.4;
    tone *= .55;
    air *= .7;
    pan *= -1;
  }
  return { pitch, cutoff, tone, air, pan };
}

export function soundscape() {
  if (!audible) return null;
  const voice = context.createOscillator(), wind = context.createBufferSource();
  const filterNode = context.createBiquadFilter(), pan = context.createStereoPanner();
  const toneGain = context.createGain(), airGain = context.createGain();
  if (!airBuffer) {
    airBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = airBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  wind.buffer = airBuffer;
  wind.loop = true;
  toneGain.gain.value = airGain.gain.value = 0;
  wind.connect(filterNode).connect(airGain).connect(pan);
  voice.connect(toneGain).connect(pan);
  pan.connect(master);
  voice.start();
  wind.start();
  return {
    update(fx) {
      const now = context.currentTime;
      const {pitch, cutoff, tone, air, pan: stereo} = effectMix(fx);
      voice.frequency.setTargetAtTime(pitch, now, .025);
      filterNode.frequency.setTargetAtTime(cutoff, now, .035);
      toneGain.gain.setTargetAtTime(tone * fx.power, now, .018);
      airGain.gain.setTargetAtTime(air * fx.power, now, .025);
      pan.pan.setTargetAtTime(stereo, now, .04);
    },
    stop() {
      const now = context.currentTime;
      toneGain.gain.setTargetAtTime(0, now, .015);
      airGain.gain.setTargetAtTime(0, now, .015);
      voice.onended = () => {
        for (const node of [voice, wind, filterNode, toneGain, airGain, pan]) node.disconnect();
      };
      wind.stop(now + .12);
      voice.stop(now + .12);
    },
  };
}
