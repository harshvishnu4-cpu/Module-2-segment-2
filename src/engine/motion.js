// Layered scene renderer + cancellable animation. A scene is an inline SVG whose
// background, characters and props are separate <g> layers that are translated,
// scaled and re-posed (never a bounced static frame).
import { figure, lerpPose, resolvePose, walkPose, FIGURE_DEFS } from '../art/figure.js';
import { prop } from '../art/props.js';
import { background } from '../art/backgrounds.js';

const NS = 'http://www.w3.org/2000/svg';
export const ease = {
  linear: t => t,
  inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: t => 1 - Math.pow(1 - t, 3)
};

export function ensureArtDefs() {
  if (document.getElementById('art-defs')) return;
  const holder = document.createElement('div');
  holder.innerHTML = `<svg id="art-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${FIGURE_DEFS}</defs></svg>`;
  document.body.prepend(holder.firstChild);
}

// Production art hooks: a layer may be a bitmap ({ img, w, h }, anchored bottom-centre like
// the code-drawn figures) and a scene may use a 1920×1080 bitmap background ({ bgImage }).
const imageLayer = l => `<image href="${l.img}" x="${-(l.w || 0) / 2}" y="${-(l.h || 0)}" width="${l.w || 0}" height="${l.h || 0}" preserveAspectRatio="xMidYMax meet"/>`;
const layerMarkup = l => (l.img ? imageLayer(l) : l.fig ? figure(l.fig, l.pose || 'stand') : l.prop ? prop(l.prop, ...(l.args || [])) : l.svg || '');
const bgMarkup = spec => (spec.bgImage ? `<image href="${spec.bgImage}" x="0" y="0" width="1920" height="1080" preserveAspectRatio="xMidYMid slice"/>` : spec.bg ? background(spec.bg) : '');
const layerTransform = l => `translate(${l.x || 0},${l.y || 0}) rotate(${l.r || 0}) scale(${(l.s ?? 1) * (l.flip ? -1 : 1)},${l.s ?? 1})`;

// ---- Illustrated scenes ---------------------------------------------------------
// A spec with `frames` ({ name: url }) is supplied artwork: full 16:9 frames (or a
// square card when `square` is set) that are cross-faded between named states, with
// camera moves on the viewBox. `voice` marks where a speaker indicator may appear.
const VOICE_ICON = '<circle r="46" fill="#fff"/><circle r="46" fill="none" stroke="#0E1A40" stroke-opacity=".12" stroke-width="3"/><g fill="none" stroke="#0E1A40" stroke-width="7" stroke-linecap="round"><path d="M-17,-9v18"/><path class="w1" d="M-3,-18v36"/><path class="w2" d="M11,-11v22"/><path class="w3" d="M24,-5v10"/></g>';
function frameMarkup(spec, { title = '', only = null } = {}) {
  const names = Object.keys(spec.frames), first = spec.first || names[0];
  const sq = !!spec.square;
  const [bw, bh] = spec.size || (sq ? [1000, 1000] : [1920, 1080]);   // size: a picture that is not 16:9
  const [vx, vy, vw, vh] = spec.view || [0, 0, bw, bh];
  const box = `x="0" y="0" width="${bw}" height="${bh}"`;
  const shown = only ? [only] : names;
  const imgs = shown.map(n => `<image data-frame="${n}" href="${spec.frames[n]}" ${box} preserveAspectRatio="xMidYMid slice" opacity="${n === (only || first) ? 1 : 0}"/>`).join('');
  // A square card in a wider frame leaves a strip at each side. On generated cards the outermost pixels are stretched
  // over it, so a road or a counter runs on to the edge of the frame instead of stopping short.
  const edge = (transform, inset) => `<image href="${spec.frames[shown[0]]}" ${box} transform="${transform}" style="clip-path:inset(${inset})"/>`;
  const sides = spec.generated && sq ? edge('translate(-400,0) scale(100,1)', '0 99% 0 0') + edge('translate(-98600,0) scale(100,1)', '0 0 0 99%') : '';
  const voices = only ? '' : Object.entries(spec.voice || {}).map(([id, [x, y]]) => `<g class="voice" data-voice="${id}" transform="translate(${x},${y})" opacity="0">${VOICE_ICON}</g>`).join('');
  return `<svg class="scene-svg${sq ? ' sq' : ''}" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid ${sq ? 'meet' : 'slice'}"${sq && spec.bgc ? ` style="background:${spec.bgc}"` : ''} role="img" aria-label="${title.replace(/"/g, '&quot;')}"><g data-layer="bg">${sides}${imgs}</g>${voices}</svg>`;
}

// Static markup for a scene spec (used for cards and thumbnails).
export function sceneMarkup(spec, { title = '', frame = null } = {}) {
  if (spec.frames) return frameMarkup(spec, { title, only: frame || spec.first || Object.keys(spec.frames)[0] });
  const [vx, vy, vw, vh] = spec.view || [0, 0, 1920, 1080];
  const layers = (spec.layers || []).map(l => `<g data-layer="${l.id || ''}" transform="${layerTransform(l)}" opacity="${l.o ?? 1}">${layerMarkup(l)}</g>`).join('');
  return `<svg class="scene-svg" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${title.replace(/"/g, '&quot;')}"><g data-layer="bg">${bgMarkup(spec)}${spec.bgExtra || ''}</g>${layers}</svg>`;
}

export class Scene {
  constructor(host, spec, { reduced = false, title = '' } = {}) {
    this.host = host; this.reduced = reduced; this.dead = false;
    this.layers = new Map(); this.rafs = new Set(); this.timers = new Set();
    this.spec = spec;
    host.innerHTML = spec.frames ? frameMarkup(spec, { title }) : sceneMarkup(spec, { title });
    this.svg = host.querySelector('svg');
    this.frame = spec.frames ? (spec.first || Object.keys(spec.frames)[0]) : null;
    for (const l of spec.layers || []) {
      const g = this.svg.querySelector(`[data-layer="${l.id}"]`);
      this.layers.set(l.id, { ...l, s: l.s ?? 1, o: l.o ?? 1, x: l.x || 0, y: l.y || 0, r: l.r || 0, pose: l.fig ? resolvePose(l.pose || 'stand') : null, g });
    }
  }
  get(id) { return this.layers.get(id); }
  apply(l, redraw = false) {
    if (!l || !l.g) return;
    l.g.setAttribute('transform', layerTransform(l));
    l.g.setAttribute('opacity', l.o);
    if (redraw) l.g.innerHTML = layerMarkup(l);
  }
  set(id, props) {
    const l = this.get(id); if (!l) return;
    const redraw = 'pose' in props || 'fig' in props || 'args' in props;
    if ('pose' in props) props = { ...props, pose: resolvePose(props.pose) };
    Object.assign(l, props); this.apply(l, redraw);
  }
  setView(v) { this.view = v.slice(); this.svg.setAttribute('viewBox', v.join(' ')); }
  // Cross-fade an illustrated scene to another named frame (instant when reduced).
  show(name, ms = 500) {
    return new Promise(resolve => {
      if (this.dead) return;
      const imgs = [...this.svg.querySelectorAll('image[data-frame]')];
      const to = imgs.find(i => i.dataset.frame === name);
      if (!to || this.frame === name) { resolve(); return; }
      this.frame = name;
      const from = imgs.filter(i => i !== to);
      to.parentNode.appendChild(to);                     // the incoming frame fades in on top
      const done = () => { to.setAttribute('opacity', 1); for (const i of from) i.setAttribute('opacity', 0); resolve(); };
      if (this.reduced || ms <= 0) { done(); return; }
      const t0 = performance.now();
      const step = now => {
        this.rafs.delete(raf);
        if (this.dead) return;
        const t = Math.min(1, (now - t0) / ms);
        to.setAttribute('opacity', ease.inOut(t).toFixed(3));
        if (t < 1) { raf = requestAnimationFrame(step); this.rafs.add(raf); } else done();
      };
      let raf = requestAnimationFrame(step); this.rafs.add(raf);
    });
  }
  // Camera move: tween the viewBox (shift focus between characters).
  tweenView(to, ms = 900) {
    return new Promise(resolve => {
      if (this.dead) return;
      const from = (this.view || this.svg.getAttribute('viewBox').split(/\s+/).map(Number)).slice();
      if (this.reduced || ms <= 0) { this.setView(to); resolve(); return; }
      const t0 = performance.now();
      const step = now => {
        this.rafs.delete(raf);
        if (this.dead) return;
        const t = Math.min(1, (now - t0) / ms), e = ease.inOut(t);
        this.setView(from.map((v, i) => v + (to[i] - v) * e));
        if (t < 1) { raf = requestAnimationFrame(step); this.rafs.add(raf); } else resolve();
      };
      let raf = requestAnimationFrame(step); this.rafs.add(raf);
    });
  }
  // Tween numeric layer props and (optionally) the pose. Resolves when finished;
  // never resolves after destroy(), so stale flows cannot continue.
  tween(id, to, ms = 600, easing = 'inOut') {
    const l = this.get(id);
    return new Promise(resolve => {
      if (this.dead) return;
      if (!l) { resolve(); return; }
      const from = { x: l.x, y: l.y, s: l.s, o: l.o, r: l.r };
      const fromPose = l.pose, toPose = to.pose ? resolvePose(to.pose) : null;
      const finish = () => {
        for (const k of ['x', 'y', 's', 'o', 'r']) if (k in to) l[k] = to[k];
        if ('flip' in to) l.flip = to.flip;
        if (toPose) l.pose = toPose;
        this.apply(l, !!toPose); resolve();
      };
      if (this.reduced || ms <= 0) { finish(); return; }
      if ('flip' in to) l.flip = to.flip;
      const t0 = performance.now(); const fn = ease[easing] || ease.inOut;
      const step = now => {
        this.rafs.delete(raf);
        if (this.dead) return;
        const t = Math.min(1, (now - t0) / ms), e = fn(t);
        for (const k of ['x', 'y', 's', 'o', 'r']) if (k in to) l[k] = from[k] + (to[k] - from[k]) * e;
        if (toPose) l.pose = lerpPose(fromPose, toPose, e);
        this.apply(l, !!toPose);
        if (t < 1) { raf = requestAnimationFrame(step); this.rafs.add(raf); } else finish();
      };
      let raf = requestAnimationFrame(step); this.rafs.add(raf);
    });
  }
  // Translate a character while cycling its legs; ends in endPose.
  walk(id, to, ms = 1600, { endPose = 'stand', stride = 9, base = {} } = {}) {
    const l = this.get(id);
    return new Promise(resolve => {
      if (this.dead) return;
      if (!l) { resolve(); return; }
      const from = { x: l.x, y: l.y, s: l.s };
      const tx = to.x ?? l.x;
      if (tx !== l.x) l.flip = tx < l.x;
      if ('flip' in to) l.flip = to.flip;
      const finish = () => { l.x = tx; l.y = to.y ?? l.y; l.s = to.s ?? l.s; l.pose = resolvePose(endPose); this.apply(l, true); resolve(); };
      if (this.reduced || ms <= 0) { finish(); return; }
      const t0 = performance.now();
      const step = now => {
        this.rafs.delete(raf);
        if (this.dead) return;
        const t = Math.min(1, (now - t0) / ms);
        l.x = from.x + (tx - from.x) * t; l.y = from.y + ((to.y ?? from.y) - from.y) * t; l.s = from.s + ((to.s ?? from.s) - from.s) * t;
        l.pose = resolvePose(walkPose((now - t0) / 1000 * stride, { ...base, mouth: l.pose.mouth, brows: l.pose.brows, head: base.head ?? 0, lean: base.lean ?? 0 }));
        this.apply(l, true);
        if (t < 1) { raf = requestAnimationFrame(step); this.rafs.add(raf); } else finish();
      };
      let raf = requestAnimationFrame(step); this.rafs.add(raf);
    });
  }
  // Mouth movement while a character speaks.
  talk(id, on) {
    const v = this.svg.querySelector(`.voice[data-voice="${id}"]`);
    if (v) { v.setAttribute('opacity', on ? 1 : 0); v.classList.toggle('on', !!on && !this.reduced); return; }
    const l = this.get(id); if (!l || !l.pose) return;
    if (l.talkTimer) { clearInterval(l.talkTimer); this.timers.delete(l.talkTimer); l.talkTimer = null; }
    if (!on) { l.pose = { ...l.pose, mouth: l.restMouth || 'neutral' }; this.apply(l, true); return; }
    l.restMouth = l.pose.mouth === 'open' ? 'neutral' : l.pose.mouth;
    if (this.reduced) { l.pose = { ...l.pose, mouth: 'open' }; this.apply(l, true); return; }
    let open = false;
    l.talkTimer = setInterval(() => { if (this.dead) return; open = !open; l.pose = { ...l.pose, mouth: open ? 'open' : l.restMouth }; this.apply(l, true); }, 150);
    this.timers.add(l.talkTimer);
  }
  // Spin wheels of a prop layer while it moves.
  spin(id, on) { if (this.svg.querySelector(`.voice[data-voice="${id}"]`)) { this.talk(id, on); return; } const l = this.get(id); if (l && l.g) l.g.classList.toggle('spinning', !!on && !this.reduced); }
  destroy() {
    this.dead = true;
    for (const r of this.rafs) cancelAnimationFrame(r);
    for (const t of this.timers) clearInterval(t);
    this.rafs.clear(); this.timers.clear();
  }
}

export function svgEl(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
