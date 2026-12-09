"use client";
/**
 * Vlastní zvuky Pěnky – syntetizované ve Web Audio, žádné soubory ke stažení.
 *  bublinka – přidání položky
 *  cvak     – volba parametru
 *  splouch  – odeslaná poptávka
 *  pena     – drhnutí ve hře (krátký šum)
 *  cink     – vyčištěno / bonus
 *  uh       – chyba ve formuláři
 */
export type SoundName = "bublinka" | "cvak" | "splouch" | "pena" | "cink" | "uh";

const KEY = "penka:zvuky";
let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

export function soundsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) !== "vypnuto";
}
export function setSoundsEnabled(on: boolean) {
  localStorage.setItem(KEY, on ? "zapnuto" : "vypnuto");
  window.dispatchEvent(new Event("penka:zvuky"));
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(c: AudioContext, { f0, f1, dur, type = "sine", vol = 0.12, delay = 0 }: { f0: number; f1: number; dur: number; type?: OscillatorType; vol?: number; delay?: number }) {
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(c: AudioContext, dur: number, vol: number, freq: number) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = 0.8;
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + dur);
}

let lastPena = 0;
export function play(name: SoundName) {
  if (!soundsEnabled()) return;
  const c = ac();
  if (!c) return;
  switch (name) {
    case "bublinka":
      tone(c, { f0: 380, f1: 920, dur: 0.14, vol: 0.1 });
      tone(c, { f0: 620, f1: 1320, dur: 0.1, vol: 0.06, delay: 0.07 });
      break;
    case "cvak":
      tone(c, { f0: 1800, f1: 1200, dur: 0.035, type: "triangle", vol: 0.05 });
      break;
    case "splouch":
      noise(c, 0.35, 0.08, 900);
      tone(c, { f0: 520, f1: 260, dur: 0.3, vol: 0.06 });
      tone(c, { f0: 660, f1: 990, dur: 0.18, vol: 0.06, delay: 0.22 });
      break;
    case "pena": {
      const now = performance.now();
      if (now - lastPena < 90) return;
      lastPena = now;
      noise(c, 0.12, 0.035, 2400 + Math.random() * 1600);
      break;
    }
    case "cink":
      tone(c, { f0: 1046, f1: 1046, dur: 0.5, vol: 0.08 });
      tone(c, { f0: 1568, f1: 1568, dur: 0.6, vol: 0.05, delay: 0.08 });
      break;
    case "uh":
      tone(c, { f0: 240, f1: 170, dur: 0.18, type: "triangle", vol: 0.07 });
      break;
  }
}
