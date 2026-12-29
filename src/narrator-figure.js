// The narrator as a figure on the stage (her own screen at the segment opening and at every stage opening) and as the
// portrait in the dock (narratorPortrait).
//
// The movement is the supplied talking animation (assets/characters/narrator/talking, 96 frames at 24 a second): her
// hands move, her head keeps still, and the last frame leads back into the first.
//   narrator-talk-body.webm   those frames, 1122 × 1402, transparent, no sound, with her mouth shut
//   narrator-talk-idle.webp   the first of them as a still picture
//   narrator-vest-face.webp   her mouth shapes (and eyelids) cut out, side by side (drawn with ChatGPT on the same drawing)
// Lip sync: every frame is drawn on a canvas: the body, then the mouth shape for the sound being spoken. The shapes and
// their times come from src/content/lipsync.js (made from the recordings by tools/lipsync.mjs) and are read at the
// recording's own playing position, so they cannot drift. When the voice stops, the mouth is shut at once.
// Browsers that cannot show a transparent WebM (Safari) get the still picture as the body, with the same lip sync and blinks.
// With reduced motion only the still picture is shown.
import { LIPSYNC } from './content/lipsync.js';

const DIR = 'assets/art/narrator/';
export const NARRATOR_ART = { clip: DIR + 'narrator-talk-body.webm', face: DIR + 'narrator-vest-face.webp', still: DIR + 'narrator-talk-idle.webp', width: 1122, height: 1402 };

const MOUTH = { x: 499, y: 373, w: 172, h: 113, order: 'saoefg' };            // place on the picture; order on the sheet
const EYES = { x: 437, y: 242, w: 249, h: 90, sheetY: 113 };                  // second row: half shut, shut

const tracks = new Map();
const trackOf = id => {
  if (!tracks.has(id)) tracks.set(id, LIPSYNC[id] ? LIPSYNC[id].track.split(' ').map(s => [parseInt(s, 10), s.slice(-1)]) : null);
  return tracks.get(id);
};
// The mouth shape at a time (ms) in a line.
export const mouthAt = (id, ms) => { const t = trackOf(id); if (!t) return null; let m = 'x'; for (const [at, shape] of t) { if (at > ms) break; m = shape; } return m; };
const GENERAL = 'sasxesosxgsfaesx';                                           // no timed recording (device voice, or text only): a general talking pattern

const alphaOK = (() => {
  try {
    const ua = navigator.userAgent;
    const safari = /Safari\//.test(ua) && !/(Chrome|Chromium|Edg|OPR|Brave)\//.test(ua);
    return !safari && document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '';
  } catch { return false; }
})();

const img = (src, cls = '') => { const im = document.createElement('img'); im.src = src; im.alt = ''; im.draggable = false; im.decoding = 'async'; if (cls) im.className = cls; return im; };

// Mouth and eyelids; g is scaled to the picture's own size.
const drawFace = (g, face, mouth, lid) => {
  const k = MOUTH.order.indexOf(mouth);
  if (k >= 0) g.drawImage(face, k * MOUTH.w, 0, MOUTH.w, MOUTH.h, MOUTH.x, MOUTH.y, MOUTH.w, MOUTH.h);
  if (lid) g.drawImage(face, (lid - 1) * EYES.w, EYES.sheetY, EYES.w, EYES.h, EYES.x, EYES.y, EYES.w, EYES.h);
};
const lidAt = now => { const b = now % 4300; return b > 200 ? 0 : b < 40 || b > 160 ? 1 : 2; };
// voice: { id, file: is a recording playing, t0: when it started }
const mouthFor = (voice, audio, now) => {
  if (!voice) return 'x';
  const timed = voice.file ? mouthAt(voice.id, audio.el.currentTime * 1000) : null;
  return timed || GENERAL[Math.floor((now - voice.t0) / 110) % GENERAL.length];
};

// Her face in the dock: a crop of the still picture whose mouth follows her voice, and who blinks while she speaks.
// hosts: the round frames. speak(ev) starts it with the audio manager's voice event; speak(null) shuts her mouth.
export function narratorPortrait(hosts, { audio, reduced = () => false }) {
  const CROP = { x: 309, y: 18, s: 500 }, SIZE = 176;         // in the still picture; canvas pixels
  const still = img(NARRATOR_ART.still), face = img(NARRATOR_ART.face);
  const views = [...hosts].map(host => {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE; c.setAttribute('aria-hidden', 'true');
    host.replaceChildren(c);
    return { host, g: c.getContext('2d') };
  });
  let voice = null, raf = 0, last = '';
  const draw = (mouth, lid) => {
    if (last === mouth + lid || !still.complete || !still.naturalWidth) return;
    if (face.complete && face.naturalWidth) last = mouth + lid; else mouth = 'x', lid = 0;
    for (const { host, g } of views) {
      const k = SIZE / CROP.s;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SIZE, SIZE);
      g.setTransform(k, 0, 0, k, -CROP.x * k, -CROP.y * k);
      g.imageSmoothingQuality = 'high';
      g.drawImage(still, 0, 0, NARRATOR_ART.width, NARRATOR_ART.height);
      drawFace(g, face, mouth, lid);
      host.dataset.mouth = mouth;
    }
  };
  const tick = now => {
    if (!voice || reduced()) { raf = 0; draw('x', 0); return; }
    draw(mouthFor(voice, audio, now), lidAt(now));
    raf = requestAnimationFrame(tick);
  };
  still.addEventListener('load', () => { last = ''; draw('x', 0); });
  draw('x', 0);
  return { speak(ev) { voice = ev ? { id: ev.id, file: ev.method === 'file', t0: performance.now() } : null; if (!raf) raf = requestAnimationFrame(tick); } };
}

// host: an empty element sized by CSS (.nfig). audio: the AudioManager (its voice events say when she speaks).
export function narratorFigure(host, { audio, reduced = false } = {}) {
  let alive = true, voice = null, raf = 0;
  const off = audio.on(ev => { if (ev.type === 'voice') voice = ev.state === 'playing' && ev.speaker === 'narrator' ? { id: ev.id, file: ev.method === 'file', t0: performance.now() } : null; });
  const stop = [() => { alive = false; cancelAnimationFrame(raf); off(); }];
  const api = { destroy() { for (const fn of stop.splice(0)) fn(); }, kind: 'still' };

  host.textContent = '';
  const still = img(NARRATOR_ART.still, 'nfig-still');
  host.append(still);
  if (reduced) return api;                                   // a still picture only

  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: NARRATOR_ART.width, height: NARRATOR_ART.height, className: 'nfig-canvas' });
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d'), face = img(NARRATOR_ART.face);
  if (!g) return api;

  // ---- the body: the clip, or the still picture where the clip cannot be shown
  let v = null, fresh = false, at = -1;                       // fresh: the clip has a frame that has not been drawn yet
  if (alphaOK) {
    v = document.createElement('video');
    Object.assign(v, { src: NARRATOR_ART.clip, muted: true, loop: true, playsInline: true, preload: 'auto' });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.className = 'nfig-clip';
    v.style.opacity = 0;                                      // only the canvas is seen
    if (typeof v.requestVideoFrameCallback === 'function') { const on = () => { if (!alive || !v) return; fresh = true; v.requestVideoFrameCallback(on); }; v.requestVideoFrameCallback(on); v.timed = true; }
    v.addEventListener('error', () => { v = null; fresh = true; api.kind = 'still-lips'; }, { once: true });
    host.append(v);
    stop.push(() => { if (v) try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* ignore */ } });
  }
  api.kind = v ? 'video' : 'still-lips';
  host.append(canvas);

  // ---- one picture: body, then mouth and eyelids
  const draw = (mouth, lid) => {
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(v || still, 0, 0, canvas.width, canvas.height);
    drawFace(g, face, mouth, lid);
  };

  let last = '', begun = false, was = performance.now();
  const tick = now => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    host.classList.toggle('is-speaking', !!voice);
    if (audio.held && begun) { if (v && !v.paused) v.pause(); if (voice) voice.t0 += now - was; was = now; return; }   // the learner has paused her
    was = now;
    if (v) {
      if (voice && v.paused) v.play().catch(() => {});
      else if (!voice && !v.paused) v.pause();
      if (!v.timed && v.currentTime !== at) { at = v.currentTime; fresh = true; }
    }
    if (!face.complete || !face.naturalWidth || (v ? v.readyState < 2 : !still.complete || !still.naturalWidth)) return;
    const mouth = mouthFor(voice, audio, now), lid = lidAt(now);
    if (!fresh && begun && last === mouth + lid) return;
    draw(mouth, lid);
    fresh = false; last = mouth + lid; host.dataset.mouth = mouth;
    if (!begun) { begun = true; still.style.opacity = 0; }
  };
  raf = requestAnimationFrame(tick);
  return api;
}
