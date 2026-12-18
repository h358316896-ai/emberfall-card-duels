// audio.js — every sound in Emberfall Duels is synthesised live with
// WebAudio oscillators and noise buffers; the game ships no audio files.
// Sounds stay silent until the first pointer press (browser autoplay rule),
// which is also when the title screen's Start button is clicked.

let ctx = null;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, when = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, gainPeak, filterFreq, when = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const frames = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = gainPeak;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ensureContext(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
  draw() { tone(500, 900, 0.07, 'triangle', 0.05); },
  play() { tone(300, 620, 0.1, 'triangle', 0.09); noiseBurst(0.06, 0.05, 1800); },
  hit(big = false) {
    noiseBurst(big ? 0.22 : 0.12, big ? 0.22 : 0.12, big ? 300 : 500);
    tone(big ? 160 : 220, 60, big ? 0.25 : 0.15, 'sawtooth', big ? 0.16 : 0.09);
  },
  block() { tone(180, 140, 0.09, 'square', 0.06); tone(720, 720, 0.05, 'sine', 0.05, 0.02); },
  heal() { tone(520, 780, 0.16, 'sine', 0.07); tone(660, 990, 0.16, 'sine', 0.06, 0.08); },
  burn() { noiseBurst(0.3, 0.08, 900); tone(90, 50, 0.3, 'sawtooth', 0.05); },
  turn() { tone(440, 440, 0.07, 'triangle', 0.06); tone(587, 587, 0.09, 'triangle', 0.06, 0.08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.09, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.26, 'triangle', 0.08, i * 0.13)); },
  click() { tone(700, 700, 0.04, 'sine', 0.04); },
};
