// Audio manager: one voice channel (never overlapping), looping ambience with
// fades/ducking, and soft synthesized UI tones. Voice lines play from local files
// listed in assets/manifest.json; if a file is missing or fails, the browser's
// speech synthesis is used as a clearly-reported fallback.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const TTS_STYLE = {
  neutral: { rate: 0.95, pitch: 1 }, warm: { rate: 0.95, pitch: 1.05 }, calm: { rate: 0.85, pitch: 0.92 },
  firm: { rate: 1.02, pitch: 1.08 }, concerned: { rate: 0.98, pitch: 1.05 }, urgent: { rate: 1.2, pitch: 1.3 },
  urgentRepeat: { rate: 1.22, pitch: 1.35 }, reading: { rate: 0.88, pitch: 1 }
};

export class AudioManager {
  constructor(store, lines) {
    this.store = store; this.lines = lines;
    this.files = {}; this.ambFiles = {};
    this.el = new Audio(); this.el.preload = 'auto';
    this.recEl = new Audio();
    this.token = 0; this.pending = null;
    this.ctx = null; this.master = null; this.amb = null; this.ambCache = new Map();
    this.unlocked = false; this.unlockWaiters = [];
    this.listeners = new Set();
    this.badFiles = new Set();
    this.voiceActive = false;
    this.held = false; this.onResume = null;       // the voice is paused by the learner; what to start when it goes on
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev) { for (const fn of this.listeners) { try { fn(ev); } catch (e) { console.error(e); } } }
  get volume() { const s = this.store.state.settings; return s.muted ? 0 : s.volume; }

  async loadManifest(url = 'assets/manifest.json') {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      const m = await res.json();
      for (const a of m.audio || []) if (a.file && a.status !== 'missing') this.files[a.id] = a.file;
      for (const a of m.ambience || []) if (a.file && a.status !== 'missing') this.ambFiles[a.id] = a.file;
      this.manifest = m;
    } catch (e) { console.warn('Asset manifest unavailable – using speech synthesis fallback.', e); this.manifest = null; }
  }

  // Must be called from a real user gesture (Start / Enable sound).
  unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !this.ctx) { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); this.master.gain.value = this.volume; }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { /* no Web Audio */ }
    try { this.el.src = SILENCE; const p = this.el.play(); if (p && p.catch) p.catch(() => {}); } catch { /* ignore */ }
    try { if (window.speechSynthesis) window.speechSynthesis.getVoices(); } catch { /* ignore */ }
    this.unlocked = true;
    for (const w of this.unlockWaiters.splice(0)) w();
    this.emit({ type: 'unlocked' });
  }
  whenUnlocked() { return this.unlocked ? Promise.resolve() : new Promise(r => this.unlockWaiters.push(r)); }

  applyVolume() {
    this.el.volume = this.volume; this.recEl.volume = this.volume;
    if (this.master) this.master.gain.value = this.volume;
  }

  // ---- voice -------------------------------------------------------------
  // A line always ends, even if the browser never says so: `fn` runs after `ms` unless the line ends first. Pausing stops this clock.
  arm(fn, ms) { clearTimeout(this.safety); this.safetyFn = fn; this.safetyEnd = performance.now() + ms; this.safety = setTimeout(fn, ms); }
  // Pause the voice where it is. A line asked for meanwhile waits for resumeVoice().
  pauseVoice() {
    if (this.held) return;
    this.held = true; this.safetyLeft = Math.max(0, this.safetyEnd - performance.now()); clearTimeout(this.safety);
    if (this.voiceActive) { try { this.el.pause(); } catch { /* ignore */ } try { if (window.speechSynthesis) window.speechSynthesis.pause(); } catch { /* ignore */ } }
    this.emit({ type: 'held', held: true });
  }
  resumeVoice() {
    if (!this.held) return;
    this.held = false;
    const start = this.onResume; this.onResume = null;
    try { if (window.speechSynthesis) window.speechSynthesis.resume(); } catch { /* ignore */ }
    if (start) start();
    else if (this.voiceActive && this.safetyFn) {
      this.arm(this.safetyFn, this.safetyLeft);
      if (this.method === 'file') this.el.play().catch(() => {});
    }
    this.emit({ type: 'held', held: false });
  }
  stopVoice() {
    this.token++;
    try { this.el.pause(); } catch { /* ignore */ }
    try { this.recEl.pause(); } catch { /* ignore */ }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch { /* ignore */ }
    clearTimeout(this.safety); this.safetyFn = null; this.onResume = null;
    if (this.pending) { const p = this.pending; this.pending = null; p({ ok: false, cancelled: true }); }
    if (this.voiceActive) { this.voiceActive = false; this.duck(false); this.emit({ type: 'voice', state: 'idle' }); }
  }

  // Plays one spoken line. Resolves {ok, method:'file'|'tts'|'text', cancelled}.
  say(id, opts = {}) {
    const line = this.lines[id];
    this.stopVoice();
    if (!line) return Promise.resolve({ ok: false, method: 'none' });
    const my = this.token;
    const meta = { id, text: line.text, speaker: line.speaker, caption: opts.caption !== false && !line.assess, log: opts.log !== false };   // log:false keeps a narrator line out of the narrator panel
    return new Promise(resolve => {
      const done = res => { if (my !== this.token) return; clearTimeout(this.safety); this.safetyFn = null; this.pending = null; this.voiceActive = false; this.duck(false); this.emit({ type: 'voice', state: 'idle', ...meta }); resolve(res); };
      this.pending = resolve;
      this.voiceActive = true;
      this.emit({ type: 'voice', state: 'loading', ...meta });
      const started = method => { if (my !== this.token) return; this.method = method; this.duck(opts.duck !== false); this.emit({ type: 'voice', state: 'playing', method, ...meta }); if (opts.onStart) opts.onStart(method); };
      const viaText = () => {
        // No audio route at all: timed text fallback (always visible unless assessment).
        if (my !== this.token) return;
        started('text');
        this.arm(() => done({ ok: false, method: 'text' }), Math.min(9000, 900 + line.text.length * 55));
      };
      const viaTts = () => {
        if (my !== this.token) return;
        const synth = window.speechSynthesis;
        if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') return viaText();
        try {
          const u = new SpeechSynthesisUtterance(line.text.replace(/[‘’]/g, ''));
          const st = TTS_STYLE[line.tone] || TTS_STYLE.neutral;
          u.rate = st.rate * (opts.rate || 1); u.pitch = st.pitch; u.volume = this.volume; u.lang = 'en-IN';
          const voices = synth.getVoices();
          const v = voices.find(x => /en[-_]IN/i.test(x.lang)) || voices.find(x => /^en/i.test(x.lang));
          if (v) u.voice = v;
          u.onstart = () => started('tts');
          u.onend = () => done({ ok: true, method: 'tts' });
          u.onerror = () => { if (my === this.token) viaText(); };
          synth.speak(u);
          this.arm(() => done({ ok: true, method: 'tts' }), 4000 + line.text.length * 110);
        } catch { viaText(); }
      };
      const file = this.files[id];
      if (!file || this.badFiles.has(id)) { if (this.held) this.onResume = viaTts; else viaTts(); return; }
      const el = this.el;
      el.onended = () => done({ ok: true, method: 'file' });
      el.onerror = () => { if (my !== this.token) return; this.badFiles.add(id); viaTts(); };
      el.src = file; el.volume = this.volume; el.playbackRate = 1;
      const attempt = () => {
        if (my !== this.token) return;
        const p = el.play();
        if (p && p.then) p.then(() => {
          started('file');
          const d = isFinite(el.duration) ? el.duration : 8;
          this.arm(() => done({ ok: true, method: 'file' }), (d + 2.5) * 1000);
        }).catch(err => {
          if (my !== this.token) return;
          if (err && err.name === 'NotAllowedError') {
            // Autoplay blocked: surface the persistent Enable sound control, then retry.
            this.unlocked = false; this.emit({ type: 'blocked' });
            this.whenUnlocked().then(() => { el.src = file; attempt(); });
          } else if (err && err.name === 'AbortError') { if (this.held) this.onResume = attempt; /* paused before it began; otherwise superseded */ }
          else { this.badFiles.add(id); viaTts(); }
        });
      };
      if (this.held) this.onResume = attempt; else attempt();
    });
  }

  // Plays a learner recording (object URL) on the voice channel.
  playUrl(url) {
    this.stopVoice();
    const my = this.token;
    return new Promise(resolve => {
      const done = res => { if (my !== this.token) return; this.pending = null; this.voiceActive = false; this.emit({ type: 'voice', state: 'idle' }); resolve(res); };
      this.pending = resolve; this.voiceActive = true;
      this.recEl.onended = () => done({ ok: true });
      this.recEl.onerror = () => done({ ok: false });
      this.recEl.src = url; this.recEl.volume = this.volume;
      const p = this.recEl.play();
      if (p && p.catch) p.catch(() => done({ ok: false }));
      this.emit({ type: 'voice', state: 'playing', method: 'recording' });
    });
  }

  // ---- ambience ------------------------------------------------------------
  async ambience(id, level = 0.2) {
    if (!this.ctx || !id) return;
    if (this.amb && this.amb.id === id) { this.amb.level = level; this.ramp(this.amb.gain, level, 0.8); return; }
    this.stopAmbience();
    const file = this.ambFiles[id];
    if (!file) return;
    const req = (this.ambReq = (this.ambReq || 0) + 1);
    try {
      let buf = this.ambCache.get(id);
      if (!buf) {
        const res = await fetch(file); const arr = await res.arrayBuffer();
        buf = await this.ctx.decodeAudioData(arr); this.ambCache.set(id, buf);
      }
      if (req !== this.ambReq) return;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      src.loopStart = 0.08; src.loopEnd = Math.max(0.2, buf.duration - 0.08);
      const gain = this.ctx.createGain(); gain.gain.value = 0;
      src.connect(gain); gain.connect(this.master); src.start(0, 0.08);
      this.amb = { id, src, gain, level };
      this.ramp(gain, level, 1.2);
    } catch (e) { console.warn('Ambience unavailable:', id, e); }
  }
  ramp(gain, to, secs) { try { const t = this.ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(to, t + secs); } catch { /* ignore */ } }
  duck(on) { if (this.amb && this.amb.duckable !== false) this.ramp(this.amb.gain, on ? this.amb.level * (this.amb.duckTo ?? 0.55) : this.amb.level, 0.3); }
  setDuck(to) { if (this.amb) this.amb.duckTo = to; }
  stopAmbience(fade = 0.6) {
    this.ambReq = (this.ambReq || 0) + 1;
    const a = this.amb; if (!a) return; this.amb = null;
    this.ramp(a.gain, 0, fade);
    setTimeout(() => { try { a.src.stop(); a.src.disconnect(); a.gain.disconnect(); } catch { /* ignore */ } }, fade * 1000 + 80);
  }

  // ---- soft UI tones ---------------------------------------------------------
  tone(kind) {
    if (!this.ctx || this.volume === 0) return;
    const seq = { ok: [[660, 0, 0.11], [880, 0.1, 0.16]], no: [[330, 0, 0.16], [277, 0.13, 0.2]], chime: [[523, 0, 0.18], [659, 0.14, 0.18], [784, 0.28, 0.34]], tap: [[520, 0, 0.05]] }[kind] || [];
    const t0 = this.ctx.currentTime + 0.01;
    for (const [fq, at, len] of seq) {
      try {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = fq;
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(0.07, t0 + at + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t0 + at + len);
        o.connect(g); g.connect(this.master); o.start(t0 + at); o.stop(t0 + at + len + 0.03);
      } catch { /* ignore */ }
    }
  }

  stopAll() { this.stopVoice(); this.stopAmbience(0.3); }
}
