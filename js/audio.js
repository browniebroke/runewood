// Chip music and effects made with Web Audio. Two pulse voices, a triangle bass and noise.
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((NOTE[m[1]] + (m[2] - 4) * 12 - 9) / 12); };
// "E4.2" is E4 for 2 sixteenths, "-" is a rest. 64 steps to a loop section.
const SONGS = {
  title: { bpm: 84, lead: 'A4.6 B4.2 C5.4 E5.4 D5.6 C5.2 B4.8 G4.6 A4.2 B4.4 D5.4 C5.6 B4.2 A4.8', harm: 'E4.8 A4.8 F4.8 G4.8 D4.8 G4.8 E4.8 E4.8', bass: 'A2.8 A2.8 F2.8 G2.8 G2.8 G2.8 A2.8 E2.8', drum: '' },
  world: { bpm: 126,
    lead: 'G4.4 D5.6 C5.2 B4.2 A4.2 B4.4 G4.4 E4.2 G4.2 A4.4 B4.6 C5.2 B4.4 A4.4 D4.4 D4.2 E4.2 F#4.2 G4.2 D5.4 E5.6 D5.2 C5.2 B4.2 C5.4 A4.4 B4.2 A4.2 G4.4 F#4.4 A4.4 G4.8 -.4 D4.2 F#4.2 ',
    harm: 'D4.4 G4.4 E4.4 G4.4 D4.4 G4.4 C4.4 E4.4 D4.4 G4.4 E4.4 D4.4 A3.4 D4.4 A3.4 D4.4 C4.4 G4.4 E4.4 G4.4 E4.4 A4.4 G4.4 D4.4 D4.4 F#4.4 D4.4 B3.4 G3.4 B3.4',
    bass: 'G2.6 G2.2 D3.4 G2.4 C3.6 C3.2 G2.4 C3.4 G2.6 G2.2 D3.4 B2.4 D3.6 D3.2 A2.4 D3.4 C3.6 C3.2 G2.4 C3.4 A2.6 A2.2 E3.4 A2.4 D3.6 D3.2 A2.4 D3.4 G2.6 G2.2 D3.4 D3.4', drum: 'x.h.s.h.x.x.s.hh' },
  desert: { bpm: 104, lead: 'E4.4 F4.2 G#4.2 A4.4 G#4.2 F4.2 E4.6 -.2 B4.4 C5.4 B4.2 A4.2 G#4.2 F4.2 G#4.4 E4.8 -.4 E5.4 D5.2 C5.2 B4.4 A4.2 G#4.2 A4.2 B4.2 C5.4 B4.8', harm: 'B3.2 -.2 E4.2 -.2 B3.2 -.2 F4.2 -.2', bass: 'E2.4 -.2 E2.2 B2.4 E2.4 F2.4 -.2 F2.2 E2.4 E2.4', drum: 'x..hs.h.x.xhs..h' },
  marsh: { bpm: 96, lead: 'D4.3 F4.3 A4.2 G4.4 E4.4 F4.3 D4.3 C4.2 D4.8 D4.3 F4.3 A4.2 C5.4 A4.4 G4.3 F4.3 E4.2 D4.6 -.2', harm: '-.2 A3.2 -.2 A3.2 -.2 G3.2 -.2 G3.2 -.2 A3.2 -.2 A3.2 -.2 F3.2 -.2 A3.2', bass: 'D2.4 A2.4 C3.4 G2.4 D2.4 A2.4 A#2.4 A2.4', drum: 'x..h..s...x.h.s.' },
  cave: { bpm: 92, lead: 'E4.2 -.2 G4.2 -.2 A#4.4 A4.4 E4.2 -.2 G4.2 -.2 D#4.8 E4.2 -.2 B4.2 -.2 A#4.4 G4.4 F#4.4 D#4.4 E4.8', harm: 'B3.8 -.8 B3.8 -.8 E4.8 -.8 B3.8 -.8', bass: 'E2.4 -.4 E2.4 -.4 E2.4 -.4 F2.4 -.4 E2.4 -.4 E2.4 -.4 B2.4 -.4 E2.4 -.4', drum: 'x.......h.......' },
  boss: { bpm: 152, lead: 'A4.2 A4.2 C5.2 A4.2 D#5.4 D5.2 C5.2 A4.2 A4.2 C5.2 A4.2 E5.4 D#5.4 F5.2 E5.2 D5.2 C5.2 B4.4 G#4.4 A4.2 C5.2 B4.2 G#4.2 A4.4 E4.4', harm: 'E4.4 E4.4 F4.4 F4.4 E4.4 E4.4 G#4.4 G#4.4 A4.4 F4.4 E4.4 E4.4 E4.4 E4.4 C4.4 B3.4', bass: 'A2.2 A2.2 A2.2 A2.2 F2.2 F2.2 F2.2 F2.2 A2.2 A2.2 A2.2 A2.2 E2.2 E2.2 E2.2 E2.2 D2.2 D2.2 D2.2 D2.2 E2.2 E2.2 E2.2 E2.2 A2.2 A2.2 E2.2 E2.2 A2.2 A2.2 G2.2 G#2.2', drum: 'x.h.s.h.x.x.s.h.' },
};
const parse = s => s.trim().split(/\s+/).filter(Boolean).map(t => { const [n, d] = t.split('.'); return [n, +d]; });

export class Sound {
  constructor(muted) { this.muted = muted; this.want = 'title'; }
  // Browsers only allow sound after a tap or key press.
  unlock() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = this.ac = new AC();
      this.master = ac.createGain(); this.master.gain.value = this.muted ? 0 : .5; this.master.connect(ac.destination);
      const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = n;
      this.timer = setInterval(() => this.pump(), 40);
      this.play(this.want, true);
    }
    if (this.ac.state !== 'running') this.ac.resume();
  }
  pause() { this.ac?.suspend(); }
  resume() { this.ac?.resume(); }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : .5; }
  play(name, force) {
    if (name === this.want && !force) return;
    this.want = name;
    if (!this.ac) return;
    if (this.bus) { this.bus.gain.setTargetAtTime(0, this.ac.currentTime, .03); }
    this.song = SONGS[name]; if (!this.song) return;
    this.bus = this.ac.createGain(); this.bus.connect(this.master);
    const start = this.ac.currentTime + .12;
    this.step = 15 / this.song.bpm;
    this.voices = ['lead', 'harm', 'bass'].map(k => ({ k, notes: parse(this.song[k]), i: 0, at: start }));
    this.drum = { i: 0, at: start };
  }
  pump() {
    if (!this.song || this.ac.state !== 'running') return;
    const now = this.ac.currentTime, until = now + .2;
    for (const v of this.voices) while (v.at < until) {
      const [n, d] = v.notes[v.i++ % v.notes.length], len = d * this.step;
      if (n !== '-' && v.at >= now) this.tone(hz(n), v.at, len * .92, v.k === 'bass' ? 'triangle' : 'square', { lead: .1, harm: .045, bass: .22 }[v.k], this.bus);
      v.at += len;
    }
    const p = this.song.drum; if (p) while (this.drum.at < until) {
      const c = p[this.drum.i++ % p.length]; if (c !== '.' && this.drum.at >= now) this.hiss(this.drum.at, c === 'x' ? .07 : c === 's' ? .09 : .025, c === 'x' ? 300 : c === 's' ? 2200 : 7000, c === 'h' ? .035 : .06, this.bus);
      this.drum.at += this.step;
    }
  }
  tone(f, at, len, type, vol, out = this.master, to) {
    const o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + len * .5); g.gain.linearRampToValueAtTime(.0001, at + len);
    o.connect(g).connect(out); o.start(at); o.stop(at + len + .02);
  }
  hiss(at, len, freq, vol, out = this.master) {
    const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.buffer = this.noise; f.type = freq < 1000 ? 'lowpass' : 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol * 3, at); g.gain.linearRampToValueAtTime(.0001, at + len);
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * .5, len + .02);
  }
  sfx(k) {
    if (!this.ac || this.muted || this.ac.state !== 'running') return;
    const t = this.ac.currentTime, T = (f, d, l, to, v = .12, w = 'square') => this.tone(f, t + d, l, w, v, this.master, to), N = (d, l, f, v) => this.hiss(t + d, l, f, v);
    const run = (ns, gap, l) => ns.forEach((n, i) => T(hz(n), i * gap, l));
    ({
      blip: () => T(620, 0, .03, 0, .05), swing: () => N(0, .1, 2600, .09), cut: () => N(0, .08, 5000, .08), smash: () => { N(0, .18, 1500, .14); T(300, 0, .12, 80); },
      hit: () => { T(320, 0, .09, 110); N(0, .06, 1800, .08); }, kill: () => { T(500, 0, .22, 60); N(.02, .2, 900, .1); }, hurt: () => T(220, 0, .22, 70, .16, 'sawtooth'), clang: () => { T(1500, 0, .07, 1300, .08); T(2100, .02, .09, 1900, .06); },
      thud: () => { N(0, .16, 220, .2); T(90, 0, .15, 40, .2, 'triangle'); }, shoot: () => T(700, 0, .14, 260, .07), ember: () => { N(0, .25, 1200, .12); T(180, 0, .22, 520, .08); }, frost: () => { T(1800, 0, .2, 2600, .05); T(1300, .05, .2, 2000, .05); },
      storm: () => { N(0, .3, 1600, .2); T(1400, 0, .22, 90, .12, 'sawtooth'); }, gale: () => N(0, .3, 3200, .14), ice: () => T(2200, 0, .05, 2800, .04), burn: () => N(0, .4, 800, .16), coin: () => { T(988, 0, .06); T(1319, .06, .14); }, heart: () => run(['E5', 'A5'], .06, .1), heal: () => run(['C5', 'E5', 'G5', 'C6'], .09, .16),
      fall: () => T(700, 0, .4, 80, .1), splash: () => N(0, .35, 1000, .16), stairs: () => [0, 1, 2, 3].forEach(i => N(i * .08, .04, 1400, .12)), open: () => run(['G4', 'C5'], .08, .12), secret: () => run(['D5', 'F5', 'G#5', 'B5', 'D6'], .08, .12),
      fanfare: () => run(['C5', 'C5', 'C5', 'F5', 'A5', 'C6'], .1, .2), empty: () => T(140, 0, .1, 0, .08), die: () => run(['C5', 'B4', 'A#4', 'A4', 'E4', 'A3'], .16, .2),
    })[k]?.();
  }
}
