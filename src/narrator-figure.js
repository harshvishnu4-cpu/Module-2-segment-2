// The narrator as a figure on the stage (her own screen at the segment opening and at every stage opening) and as the
// portrait in the dock (narratorPortrait).
//
// The pictures were made from the narrator drawing supplied on 28 December 2026 (orange safety vest, cream kurta);
// her mouth shapes and blinks were drawn with ChatGPT and laid on that drawing.
//   narrator-vest-body.webm   750 × 900, transparent, no sound, mouth shut: she breathes, blinks, moves her head and hands.
//                        Baked forward and then backward, so it loops with no jump.
//   narrator-vest-face.webp   her mouth shapes (and eyelids) cut out, side by side
//   narrator-vest-idle.webp   one still frame, mouth shut
// Lip sync: every frame is drawn on a canvas: the body, then the mouth shape for the sound being spoken. The shapes and
// their times come from src/content/lipsync.js (made from the recordings by tools/lipsync.mjs) and are read at the
// recording's own playing position, so they cannot drift. When the voice stops, the mouth is shut at once.
// Browsers that cannot show a transparent WebM (Safari) get the still picture as the body, with the same lip sync and blinks.
// With reduced motion only the still picture is shown.
import { LIPSYNC } from './content/lipsync.js';

const DIR = 'assets/art/narrator/';
export const NARRATOR_ART = { clip: DIR + 'narrator-vest-body.webm', face: DIR + 'narrator-vest-face.webp', still: DIR + 'narrator-vest-idle.webp', width: 750, height: 900, stillWidth: 750, stillHeight: 900 };

// 24 fps; 172 frames forward, then back. `blink`: frames where her eyes are not fully open (she does not stop there).
const CLIP = { fps: 24, span: 172, blink: [[38, 42], [101, 105], [143, 147]] };
// The drawing the parts were cut from is 1202 × 1442; the clip shows it at 750 × 900.
const ART_W = 1202, ART_H = 1442, NECK = [628, 610];
const MOUTH = { x: 539, y: 413, w: 172, h: 113, order: 'saoefg' };            // place on the drawing; order on the sheet
const EYES = { x: 477, y: 282, w: 249, h: 90, sheetY: 113 };                  // second row: half shut, shut
// How the head is turned in clip frame i (the same curves the clip was made with).
const headAt = i => {
  const c = k => Math.cos(Math.PI * k * i / (CLIP.span - 1));
  return { tilt: (.75 * (1 - c(4)) / 2 + .55 * (c(6) - c(2)) / 2 - .3) * Math.PI / 180, nod: 1.1 * (1 - c(10)) + .8 * (1 - c(6)) };
};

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

// Mouth (and eyelids) turned with the head in clip frame i; g is already scaled to the drawing's own size.
const drawFace = (g, face, i, mouth, lid) => {
  const { tilt, nod } = headAt(i), k = MOUTH.order.indexOf(mouth);
  g.translate(NECK[0], NECK[1]); g.rotate(tilt); g.translate(-NECK[0], nod - NECK[1]);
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
  const CROP = { x: 218, y: 36, s: 312 }, SIZE = 176;         // in the still picture; canvas pixels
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
      g.scale(NARRATOR_ART.width / ART_W, NARRATOR_ART.height / ART_H);
      drawFace(g, face, 0, mouth, lid);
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
  const M = CLIP.span, N = 2 * M - 2, fps = CLIP.fps;
  const clipOf = t => { const p = ((Math.floor(t * fps + 1e-3) % N) + N) % N; return p < M ? p : N - p; };
  const blinking = i => CLIP.blink.some(([a, b]) => i >= a && i <= b);
  let v = null, shown = 0, fresh = false;                     // shown: the clip frame on screen; fresh: it has not been drawn yet
  if (alphaOK) {
    v = document.createElement('video');
    Object.assign(v, { src: NARRATOR_ART.clip, muted: true, loop: true, playsInline: true, preload: 'auto' });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.className = 'nfig-clip';
    v.style.opacity = 0;                                      // only the canvas is seen
    if (typeof v.requestVideoFrameCallback === 'function') { const on = (now, meta) => { if (!alive || !v) return; shown = clipOf(meta.mediaTime); fresh = true; v.requestVideoFrameCallback(on); }; v.requestVideoFrameCallback(on); v.timed = true; }
    v.addEventListener('error', () => { v = null; shown = 0; fresh = true; api.kind = 'still-lips'; }, { once: true });
    host.append(v);
    stop.push(() => { if (v) try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* ignore */ } });
  }
  api.kind = v ? 'video' : 'still-lips';
  host.append(canvas);

  // ---- one picture: body, then mouth (and, on the still body, eyelids) turned with the head
  const draw = (mouth, lid) => {
    const body = v || still;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(body, 0, 0, canvas.width, canvas.height);
    g.scale(canvas.width / ART_W, canvas.height / ART_H);
    drawFace(g, face, shown, mouth, lid);
  };

  let last = '', begun = false;
  const tick = now => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    host.classList.toggle('is-speaking', !!voice);
    if (v) {
      if (voice && v.paused) v.play().catch(() => {});
      else if (!voice && !v.paused && !blinking(shown)) v.pause();        // she rests with her eyes open
      if (!v.timed) { const i = clipOf(v.currentTime); if (i !== shown) { shown = i; fresh = true; } }
    }
    if (!face.complete || !face.naturalWidth || (v ? v.readyState < 2 : !still.complete || !still.naturalWidth)) return;
    const mouth = mouthFor(voice, audio, now), lid = v ? 0 : lidAt(now);
    if (!fresh && begun && last === mouth + lid) return;
    draw(mouth, lid);
    fresh = false; last = mouth + lid; host.dataset.mouth = mouth;
    if (!begun) { begun = true; still.style.opacity = 0; }
  };
  raf = requestAnimationFrame(tick);
  return api;
}
