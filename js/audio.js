import { rand, store } from './utils.js';

export const audio = {
  ctx: null,
  muted: store.get('muted', false),
  musicOn: store.get('music', true),
  step: 0,
  next: 0,
  beatTime: 0,
  biome: 0,
  hot: false,
  start() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const x = (this.ctx = new AC());
    this.master = x.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = x.createDynamicsCompressor();
    this.master.connect(comp).connect(x.destination);
    this.fx = x.createGain();
    this.fx.gain.value = 0.75;
    this.fx.connect(this.master);
    this.music = x.createGain();
    this.music.gain.value = this.musicOn ? 0.42 : 0;
    this.music.connect(this.master);
    // cave reverb from a decaying noise impulse
    const len = (x.sampleRate * 2.4) | 0,
      ir = x.createBuffer(2, len, x.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    }
    const rev = x.createConvolver();
    rev.buffer = ir;
    this.wet = x.createGain();
    this.wet.gain.value = 0.32;
    this.wet.connect(rev).connect(this.master);
    const nb = (this.noiseBuf = x.createBuffer(1, x.sampleRate, x.sampleRate)),
      nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.next = x.currentTime + 0.1;
    setInterval(() => this.schedule(), 40);
  },
  tone(
    f,
    dur,
    { type = 'sine', vol = 0.2, to, at = 0, bus = this.fx, attack = 0.005, wet = true, cut } = {},
  ) {
    if (!this.ctx) return;
    const t = Math.max(this.ctx.currentTime, at || this.beatTime),
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let out = o;
    if (cut) {
      const l = this.ctx.createBiquadFilter();
      l.frequency.setValueAtTime(cut, t);
      l.frequency.exponentialRampToValueAtTime(cut * 0.3, t + dur);
      o.connect(l);
      out = l;
    }
    out.connect(g).connect(bus);
    if (wet) {
      const s = this.ctx.createGain();
      s.gain.value = bus === this.music ? (this.musicOn ? 0.5 : 0) : 0.8;
      g.connect(s).connect(this.wet);
    }
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  noise(dur, { vol = 0.2, cut = 1000, to, type = 'lowpass', at = 0, bus = this.fx } = {}) {
    if (!this.ctx) return;
    const t = Math.max(this.ctx.currentTime, at || 0),
      n = this.ctx.createBufferSource(),
      f = this.ctx.createBiquadFilter(),
      g = this.ctx.createGain();
    n.buffer = this.noiseBuf;
    n.loop = true;
    f.type = type;
    f.frequency.setValueAtTime(cut, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(f).connect(g).connect(bus);
    n.start(t, Math.random() * 0.5);
    n.stop(t + dur);
  },
  seq(notes, gap, opt) {
    if (this.ctx)
      notes.forEach((f, i) =>
        this.tone(f, opt.dur || 0.3, { ...opt, at: this.ctx.currentTime + i * gap }),
      );
  },
  sfx: {
    crystal(n) {
      const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24],
        f = 523 * 2 ** (s[Math.min(n, 10)] / 12);
      audio.tone(f, 0.5, { vol: 0.16 });
      audio.tone(f * 2.76, 0.22, { vol: 0.05 });
    },
    chain() {
      audio.seq([1047, 1319, 1568, 2093], 0.05, { vol: 0.1 });
    },
    dig() {
      audio.noise(0.09, { vol: 0.07, cut: rand(350, 700) });
    },
    wobble() {
      audio.noise(0.5, { vol: 0.13, cut: 160 });
      audio.tone(70, 0.4, { type: 'triangle', vol: 0.12, to: 55 });
    },
    drop() {
      audio.tone(500, 0.5, { vol: 0.07, to: 110, type: 'triangle' });
    },
    thud() {
      audio.tone(95, 0.3, { vol: 0.4, to: 38 });
      audio.noise(0.2, { vol: 0.2, cut: 500 });
    },
    crack() {
      audio.thudLike();
      audio.seq([1568, 1244, 1865, 2349, 2794], 0.035, { vol: 0.07, dur: 0.6 });
    },
    bolt() {
      audio.tone(1500, 0.28, { type: 'sawtooth', vol: 0.07, to: 240, cut: 4000 });
      audio.noise(0.15, { vol: 0.08, cut: 5000, type: 'highpass' });
    },
    fizz() {
      audio.noise(0.14, { vol: 0.07, cut: 3000, to: 500, type: 'bandpass' });
    },
    foe() {
      audio.tone(330, 0.35, { type: 'square', vol: 0.06, to: 60, cut: 1500 });
      audio.noise(0.25, { vol: 0.14, cut: 1800, to: 200 });
    },
    power() {
      audio.seq([392, 494, 587, 784, 988], 0.06, { type: 'triangle', vol: 0.14, dur: 0.4 });
    },
    spawn() {
      audio.tone(80, 0.7, { type: 'sawtooth', vol: 0.07, to: 190, cut: 700, attack: 0.3 });
    },
    die() {
      audio.seq([523, 466, 392, 311, 233, 156], 0.12, { type: 'triangle', vol: 0.16, dur: 0.45 });
      audio.noise(0.6, { vol: 0.1, cut: 1200, to: 100 });
    },
    clear() {
      audio.seq([392, 523, 659, 784, 1047, 1319, 1568], 0.09, {
        type: 'triangle',
        vol: 0.15,
        dur: 0.7,
      });
    },
    life() {
      audio.seq([659, 880, 1109, 1319], 0.08, { vol: 0.15, dur: 0.5 });
    },
    over() {
      audio.seq([330, 294, 247, 196], 0.28, { type: 'triangle', vol: 0.16, dur: 0.9 });
    },
  },
  thudLike() {
    this.tone(120, 0.35, { vol: 0.4, to: 40 });
    this.noise(0.4, { vol: 0.25, cut: 2500, to: 200 });
  },
  play(n, a) {
    if (this.ctx && !this.muted) this.sfx[n](a);
  },
  // Original tune: a four-chord lamplight groove with a bell melody every second pass
  schedule() {
    const x = this.ctx;
    if (!x || x.state !== 'running') return;
    if (this.next < x.currentTime - 0.5) this.next = x.currentTime + 0.05;
    const s16 = 60 / (this.hot ? 126 : 102) / 4;
    while (this.next < x.currentTime + 0.16) {
      this.beatTime = this.next;
      this.beat(this.step++, this.next, s16);
      this.beatTime = 0;
      this.next += s16 * (this.step % 2 ? 1.12 : 0.88);
    }
  },
  beat(n, t, s) {
    if (!this.musicOn || this.muted) return;
    const root = 146.83 * 2 ** ([0, 3, -2, 1][this.biome] / 12),
      hz = (k) => root * 2 ** (k / 12);
    const bar = (n >> 4) % 8,
      i = n % 16,
      ch = [
        [0, 3, 7, 10, 14],
        [-4, 0, 3, 7, 10],
        [5, 8, 12, 15, 19],
        [-2, 2, 5, 9, 12],
      ][bar % 4];
    const m = this.music,
      o = { bus: m };
    const bass = { 0: 0, 3: 0, 6: 12, 8: 0, 11: 7, 14: 10 }[i];
    if (bass !== undefined)
      this.tone(hz((ch[0] - 12 + bass * (bar % 4 === 3 ? 0.999 : 1)) | 0), s * 2.6, {
        ...o,
        type: 'triangle',
        vol: 0.34,
        cut: 900,
        wet: false,
      });
    const arp = [0, -1, 2, -1, 4, 1, -1, 3, -1, 2, 4, -1, 1, -1, 3, 2][i];
    if (arp >= 0)
      this.tone(hz(ch[arp] + 12), s * 3, {
        ...o,
        type: 'triangle',
        vol: 0.09 + (i % 4 ? 0 : 0.04),
      });
    if (i === 0)
      for (const k of [1, 2, 3]) this.tone(hz(ch[k]), s * 15, { ...o, vol: 0.06, attack: 0.4 });
    if (i % 8 === 0) this.tone(110, 0.16, { ...o, vol: 0.42, to: 42, wet: false });
    if (i % 8 === 4) this.noise(0.13, { bus: m, at: t, vol: 0.1, cut: 1800, type: 'bandpass' });
    if (i % 2)
      this.noise(0.035, {
        bus: m,
        at: t,
        vol: i % 4 === 3 ? 0.07 : 0.035,
        cut: 7000,
        type: 'highpass',
      });
    if ((n >> 7) % 2) {
      const mel = [
        [0, 14],
        [3, 12],
        [6, 10],
        [12, 7],
        [16, 7],
        [22, 10],
        [24, 12],
        [32, 15],
        [35, 14],
        [38, 12],
        [44, 8],
        [48, 9],
        [54, 12],
        [56, 14],
        [60, 17],
      ];
      const hit = mel.find((e) => e[0] === (bar % 4) * 16 + i);
      if (hit) this.tone(hz(hit[1] + 12), s * 7, { ...o, vol: 0.13 });
    }
  },
  setMuted(v) {
    this.muted = v;
    store.set('muted', v);
    if (this.ctx) this.master.gain.value = v ? 0 : 0.8;
  },
  setMusic(v) {
    this.musicOn = v;
    store.set('music', v);
    if (this.ctx) this.music.gain.value = v ? 0.42 : 0;
  },
};
