// The narrator as a figure on the stage (her own screen at the segment opening, see components/story.js).
//
// The pictures were made from the narrator drawing supplied on 28 December 2026 (orange safety vest, cream kurta):
// her mouth shapes and blinks were drawn with ChatGPT and laid on that drawing. The player follows js/narrator.js of the
// Module 1 / Segment 1 build:
//   narrator-vest-talk.webm   750 × 900, transparent, no sound. The clip is baked forward and then backward, so it loops
//                        with no jump: a frame sits at position p and again at N - p, the second time moving the other way.
//   narrator-vest-talk.webp   the same clip as an animated picture, for browsers that cannot show a transparent WebM (Safari)
//   narrator-vest-idle.webp   one still frame, mouth shut
// While the narrator's voice is heard the clip plays, so her lips move. When her voice stops the clip does not cut
// back to the start: it plays on (a little faster) to the nearest frame where her mouth is shut and stops there.
// With reduced motion only the still picture is shown.
const DIR = 'assets/art/narrator/';
export const NARRATOR_ART = { clip: DIR + 'narrator-vest-talk.webm', anim: DIR + 'narrator-vest-talk.webp', still: DIR + 'narrator-vest-idle.webp', width: 750, height: 900, stillWidth: 750, stillHeight: 900 };

// 24 fps; 172 frames forward, then back. `shut`: frames where her mouth is shut, eyes open, facing front.
const CLIP = { fps: 24, span: 172, shut: [[0, 4], [32, 37], [62, 63], [74, 75], [82, 87], [127, 128], [150, 165], [167, 171]] };

const alphaOK = (() => {
  try {
    const ua = navigator.userAgent;
    const safari = /Safari\//.test(ua) && !/(Chrome|Chromium|Edg|OPR|Brave)\//.test(ua);
    return !safari && document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '';
  } catch { return false; }
})();

const img = (src, cls = '') => { const im = document.createElement('img'); im.src = src; im.alt = ''; im.draggable = false; im.decoding = 'async'; if (cls) im.className = cls; return im; };

// host: an empty element sized by CSS (.nfig). audio: the AudioManager (its voice events say when she speaks).
export function narratorFigure(host, { audio, reduced = false } = {}) {
  let alive = true, speaking = false, raf = 0;
  const off = audio.on(ev => { if (ev.type === 'voice') speaking = ev.state === 'playing' && ev.speaker === 'narrator'; });
  const mark = () => host.classList.toggle('is-speaking', speaking);
  const stop = [() => { alive = false; cancelAnimationFrame(raf); off(); }];
  const api = { destroy() { for (const fn of stop.splice(0)) fn(); }, kind: 'still' };

  host.textContent = '';
  const still = img(NARRATOR_ART.still, 'nfig-still');
  host.append(still);
  if (reduced) return api;                                   // a still picture only

  // Safari (or a clip that will not load): the still picture, with the animated one faded in while she speaks
  const useAnim = () => {
    api.kind = 'anim';
    const anim = img(NARRATOR_ART.anim, 'nfig-anim');
    anim.style.opacity = 0;
    host.append(anim);
    let was = false;
    const tick = () => { if (!alive) return; if (speaking !== was) { anim.style.opacity = speaking ? 1 : 0; was = speaking; } mark(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  };
  if (!alphaOK) { useAnim(); return api; }

  api.kind = 'video';
  const M = CLIP.span, N = 2 * CLIP.span - 2, fps = CLIP.fps;
  const shutC = new Array(M).fill(false);
  for (const [a, b] of CLIP.shut) for (let c = a; c <= b; c++) shutC[c] = true;
  const clipOf = p => (p < M ? p : N - p);
  const shut = p => shutC[clipOf(p)];
  const pos = t => ((Math.floor(t * fps + 1e-3) % N) + N) % N;
  const dist = (p, test) => { for (let k = 0; k < N; k++) if (test((p + k) % N)) return k; return N; };   // frames from p (playing on) until the test is true
  const mirror = p => (N - p) % N;                                                                        // the same picture, moving the other way

  const v = document.createElement('video');
  Object.assign(v, { src: NARRATOR_ART.clip, muted: true, loop: true, playsInline: true, preload: 'auto' });
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.className = 'nfig-clip';
  v.style.opacity = 0;                                        // the still picture shows until the clip has a frame
  const seek = p => { try { v.currentTime = (p + .5) / fps; } catch { /* not ready */ } };
  let mode = 'rest';                                          // rest (paused, mouth shut) · talk · settle (on to the next shut frame)
  const rest = p => { v.pause(); v.playbackRate = 1; mode = 'rest'; if (!shut(pos(v.currentTime))) seek(p); };   // pausing can land a frame late
  const talk = () => {
    mode = 'talk'; v.playbackRate = 1;
    if (v.paused) {
      // start towards the nearer open mouth, so her lips move as soon as she speaks
      const p = pos(v.currentTime), q = mirror(p), open = x => !shut(x);
      if (q !== p && dist(q, open) < dist(p, open)) seek(q);
      v.play().catch(() => {});
    }
  };
  const settle = () => {
    if (v.paused) { mode = 'rest'; return; }
    const p = pos(v.currentTime);
    if (shut(p)) { rest(p); return; }
    const q = mirror(p), df = dist(p, shut), db = dist(q, shut);
    if (db + 2 < df) seek(q);
    v.playbackRate = Math.min(2.5, Math.max(1.25, Math.min(df, db + 2) / 12));   // at most about half a second
    mode = 'settle';
  };
  const frame = p => { if (mode === 'settle' && !v.seeking && shut(p)) rest(p); };
  const rvfc = typeof v.requestVideoFrameCallback === 'function';
  if (rvfc) { const on = (now, meta) => { if (!alive) return; frame(pos(meta.mediaTime)); v.requestVideoFrameCallback(on); }; v.requestVideoFrameCallback(on); }
  const tick = () => {
    if (!alive) return;
    if (speaking && mode !== 'talk') talk();
    else if (!speaking && mode === 'talk') settle();
    if (!rvfc && mode === 'settle') frame(pos(v.currentTime));
    mark();
    raf = requestAnimationFrame(tick);
  };
  let failed = false;
  v.addEventListener('loadeddata', () => { if (!alive || failed) return; if (v.paused) seek(0); v.style.opacity = 1; still.style.opacity = 0; }, { once: true });
  v.addEventListener('error', () => { if (!alive || failed) return; failed = true; cancelAnimationFrame(raf); v.remove(); still.style.opacity = 1; useAnim(); }, { once: true });
  host.append(v);
  stop.push(() => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* ignore */ } });
  raf = requestAnimationFrame(tick);
  return api;
}
