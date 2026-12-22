// Component 2: first-person hold-to-walk interaction (2.1.2).
// State machine: READY → WALKING → WARNING → SAFE | NEAR_MISS → RESOLVED.
// The trolley always stops with visible space between it and the learner.
//
// View: a 3D corridor drawn with three.js (walk3d.js). The learner's camera really walks
// down it and a 3D trolley rolls out of the side passage; the hands holding the box and the
// colleague are supplied illustrations placed in the scene, and both endings play out in the
// same scene (thumbs up after a safe stop, a hard brake after a near miss).
//
// Fallback: with reduced motion on, without WebGL, or with ?walk=2d, the same activity runs
// on the flat illustrated layers built by tools/import-art.mjs (clean corridor, hands, trolley).
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';
import { WALK_ART } from '../content/art-layers.js';
import { scene as sceneSpec } from '../content/scenes.js';
import { createWalk3D } from './walk3d.js';

const MIN_GAP = 2.2;      // metres – hard safety net: the learner is always stopped before this
const HALF_OPENING = 1.3; // metres from the corner to the middle of the side corridor
const [AW, AH] = WALK_ART.size, [VX, VY] = WALK_ART.vanish;
const SLIDE = 500;        // px the trolley travels from behind the wall to its drawn position
const ZOOM0 = 1.03, ZOOM_PER_M = 0.026, ZOOM_MAX = 0.25;

function stageMarkup(frames) {
  const { hands, handsBox, trolley, plate, wallEdge } = WALK_ART;
  const hb = handsBox ? [AW / 2 - 536, AH - 404, 1072, Math.round(1072 / handsBox.aspect)] : null;   // the supplied hands picture, bottom centre
  const img = (id, href, [x, y, w, hh], extra = '') => `<image id="${id}" href="${href}" x="${x}" y="${y}" width="${w}" height="${hh}" ${extra}/>`;
  const full = [0, 0, AW, AH];
  return `<svg class="scene-svg" viewBox="0 0 ${AW} ${AH}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="First-person view of a workplace corridor with a corner on the right. You are carrying a box.">
    <defs><clipPath id="wkOpening"><rect x="0" y="0" width="${wallEdge}" height="${AH}"/></clipPath></defs>
    <g id="wkWorld">
      ${img('wkPlate', plate, full)}
      <g clip-path="url(#wkOpening)">${img('wkTrolley', trolley.file, trolley.box, 'opacity="0"')}</g>
      ${img('wkSafe', frames.safe, full, 'opacity="0"')}
      ${img('wkNear', frames.nearMiss, full, 'opacity="0"')}
    </g>
    ${hb ? img('wkHands', handsBox.file, hb) : img('wkHands', hands.file, hands.box)}
  </svg>`;
}

export function walk(ctx) {
  const { screen, store, debug } = ctx;
  const cfg = { ...screen.walk, ...(debug && window.__watchOut && window.__watchOut.walkCfg || {}) };
  const urlTrigger = debug ? parseFloat(new URLSearchParams(location.search).get('trigger')) : NaN;

  const svgHost = h('div', { class: 'scene', html: stageMarkup(sceneSpec(screen.visual).frames) });
  const q = id => svgHost.querySelector('#' + id);
  const world = q('wkWorld'), handsEl = q('wkHands'), trolleyEl = q('wkTrolley'), endEl = { safe: q('wkSafe'), nearMiss: q('wkNear') };
  let view3d = null, gone = false;           // the three.js view, once it has loaded
  ctx.el.dataset.walkRenderer = '2d';
  // opacity changes cross-fade unless reduced motion is on
  const fade = (el, o, ms = 350) => { el.style.transition = ctx.reduced || !ms ? 'none' : `opacity ${ms}ms ease`; el.style.opacity = o; el.setAttribute('opacity', o); };
  const holdBtn = h('button', { class: 'btn primary hold-btn', type: 'button', text: 'Hold to Walk' });
  const tapToggle = h('input', { type: 'checkbox', 'aria-label': 'Tap to walk, tap to stop' });
  tapToggle.checked = !!ctx.settings.tapToWalk;
  const status = h('p', { class: 'walk-status', role: 'status' });
  const againBtn = h('button', { class: 'btn ghost', type: 'button', html: `${ICON.redo}<span>Try again</span>`, hidden: true });
  // The status line sits on the picture (top centre, clear of the hands); one row of controls goes under it.
  svgHost.append(status);
  ctx.el.append(h('div', { class: 'story' }, h('div', { class: 'scene-fit' }, svgHost),
    h('div', { class: 'walk-ctl' }, holdBtn, h('label', { class: 'switch' }, tapToggle, h('span', { text: 'Tap to walk / tap to stop' })), againBtn,
      h('p', { class: 'note walk-keys', html: 'Keyboard: hold <span class="kbd">Space</span> to walk, release to stop.' }))));

  let sim, raf = 0, last = 0, keyDown = false, attemptNo = 0;
  const tapMode = () => tapToggle.checked;
  const canMove = () => sim && (sim.state === 'READY' || sim.state === 'WALKING' || sim.state === 'WARNING');

  function label() {
    if (!sim) return;
    const moving = sim.moving;
    holdBtn.classList.toggle('walking', moving);
    holdBtn.textContent = tapMode() ? (moving ? 'Tap to Stop' : 'Tap to Walk') : (moving ? 'Walking…' : 'Hold to Walk');
    holdBtn.setAttribute('aria-pressed', String(moving));
    if (sim.state === 'READY') status.textContent = tapMode() ? 'Tap the button to start walking.' : 'Hold the button to walk.';
    else if (sim.state === 'WALKING') status.textContent = moving ? 'Walking…' : 'You stopped. Walk again when you are ready.';
    ctx.el.dataset.walkState = sim.state; ctx.el.dataset.walkMoving = String(moving);
  }
  function setMoving(v) {
    if (!sim) return;
    if (v && !canMove()) return;
    if (sim.moving === v) return;
    sim.moving = v;
    if (v && sim.state === 'READY') sim.state = 'WALKING';
    label();
  }

  function reset() {
    attemptNo++;
    const span = cfg.triggerMax - cfg.triggerMin;
    const triggerAt = !isNaN(urlTrigger) ? Math.min(cfg.triggerMax, Math.max(cfg.triggerMin, urlTrigger)) : cfg.triggerMin + Math.random() * span;
    sim = { state: 'READY', moving: false, walked: 0, dist: 0, triggerAt, dOpen: triggerAt * cfg.speed + cfg.hazardDistance, warnT: 0, slide: null, bob: 0, releaseMs: null, attemptNo };
    holdBtn.disabled = false; againBtn.hidden = true; ctx.el.dataset.walkOutcome = '';
    fade(trolleyEl, 0, 0); fade(endEl.safe, 0, 0); fade(endEl.nearMiss, 0, 0); fade(handsEl, 1, 0);
    if (view3d) view3d.setLayout(sim.dOpen);
    label(); draw();
  }

  // Walking moves the corridor layer towards you (scaled about the vanishing point) with a
  // small step bob; the hands and box stay anchored in the foreground.
  function draw() {
    if (view3d) {
      // 3D: the camera walks; the hands and box ride in front of it with a small step bob
      view3d.update(sim);            // the camera walks; the hands and box ride in front of it inside the scene
      return;
    }
    const z = ctx.reduced ? 1 : ZOOM0 + Math.min(ZOOM_MAX, sim.dist * ZOOM_PER_M);
    const bob = ctx.reduced ? 0 : Math.sin(sim.bob * 7.4) * 5, sway = ctx.reduced ? 0 : Math.sin(sim.bob * 3.7) * 3;
    world.setAttribute('transform', `translate(${(VX + sway).toFixed(2)},${(VY + bob).toFixed(2)}) scale(${z.toFixed(4)}) translate(${-VX},${-VY})`);
    handsEl.setAttribute('transform', `translate(${(-sway * 0.6).toFixed(2)},${(ctx.reduced ? 0 : Math.sin(sim.bob * 7.4 + 0.9) * -4 + 4).toFixed(2)})`);
    if (sim.slide != null) trolleyEl.setAttribute('transform', `translate(${((1 - sim.slide) * SLIDE).toFixed(1)},0)`);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!sim) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let dirty = false;
    if (sim.state === 'WALKING' && sim.moving) {
      // cumulative walking time only advances while actually walking
      sim.walked += dt; sim.dist += cfg.speed * dt; sim.bob += dt; dirty = true;
      if (sim.walked >= sim.triggerAt) startWarning();
    } else if (sim.state === 'WARNING') {
      sim.warnT += dt; dirty = true;
      if (sim.moving) { sim.dist += cfg.speed * dt; sim.bob += dt; }
      const k = Math.min(1, sim.warnT / 1.3);
      sim.slide = ctx.reduced ? 1 : 1 - Math.pow(1 - k, 2);
      const gap = sim.dOpen + HALF_OPENING - sim.dist;
      if (!sim.moving) finish('safe');
      else if (sim.warnT >= cfg.responseWindow || gap <= MIN_GAP) finish('nearMiss');
    } else if (sim.settle) {
      // the trolley rolls on to its drawn stopping place (never reaches the learner)
      sim.settleT += dt; dirty = true;
      const k = Math.min(1, sim.settleT * 1000 / sim.settle.ms), e = 1 - Math.pow(1 - k, 3);
      sim.slide = sim.settle.from + (1 - sim.settle.from) * e;
      if (k >= 1) sim.settle = null;
    }
    if (dirty) draw();
  }

  function startWarning() {
    sim.state = 'WARNING'; sim.warnT = 0; sim.slide = ctx.reduced ? 1 : 0;
    if (!view3d) fade(trolleyEl, 1, 120);
    status.textContent = '';
    label();
    // The warning plays once, exactly at the trigger.
    sim.warnPromise = ctx.say(screen.audio.warning, { duck: true });
  }

  async function finish(outcome) {
    const my = sim;
    sim.state = outcome === 'safe' ? 'SAFE' : 'NEAR_MISS';
    sim.releaseMs = Math.round(sim.warnT * 1000);
    sim.moving = false; holdBtn.disabled = true;
    holdBtn.classList.remove('walking'); holdBtn.textContent = 'Stopped';
    ctx.el.dataset.walkState = sim.state; ctx.el.dataset.walkMoving = 'false';
    const gap = sim.dOpen + HALF_OPENING - sim.dist;
    ctx.el.dataset.walkGap = gap.toFixed(2);
    if (outcome === 'safe') {
      // the trolley finishes rolling out and stops well short of you
      sim.settle = { from: sim.slide ?? 1, ms: 900 }; sim.settleT = 0;
    } else if (view3d) {
      // near miss, in the scene: the trolley brakes hard just ahead and rocks; the learner flinches back
      sim.settle = { from: sim.slide ?? 1, ms: 320 }; sim.settleT = 0;
      view3d.end('nearMiss');
    } else {
      // near miss on the flat view: the supplied ending frame — the trolley has braked just in front of you
      fade(endEl.nearMiss, 1, 200); fade(handsEl, 0, 200);
    }
    await sim.warnPromise;
    await ctx.wait(350);
    if (my !== sim) return;
    if (outcome === 'safe' && view3d) view3d.end('safe');     // in the scene: thumbs up, and you look across at him
    else if (outcome === 'safe') { fade(endEl.safe, 1, 400); fade(handsEl, 0, 400); await ctx.wait(ctx.reduced ? 0 : 420); if (my !== sim) return; fade(trolleyEl, 0, 0); }
    await ctx.say(outcome === 'safe' ? screen.audio.safe : screen.audio.nearMiss);
    if (my !== sim) return;
    sim.state = 'RESOLVED';
    ctx.el.dataset.walkState = 'RESOLVED'; ctx.el.dataset.walkOutcome = outcome;
    // Store the outcome once; replays never overwrite the first attempt.
    const firstTime = store.state.trolleyOutcome == null;
    if (firstTime) { store.state.trolleyOutcome = outcome; store.saveResponse(screen.id, { outcome, firstOutcome: outcome, releaseMs: sim.releaseMs, triggerAt: +sim.triggerAt.toFixed(2), gapMetres: +gap.toFixed(2), completed: true, attempts: 1 }); }
    else { const r = store.response(screen.id); store.saveResponse(screen.id, { replays: (r.replays || 0) + 1, lastReplayOutcome: outcome }); }
    const said = ctx.line(outcome === 'safe' ? screen.audio.safe : screen.audio.nearMiss).text;
    ctx.feedback({ kind: outcome === 'safe' ? 'good' : 'fix', title: `“${said}”`, text: `The warning was: “${ctx.line(screen.audio.warning).text}”` });
    status.textContent = outcome === 'safe' ? 'You stopped. The trolley stopped at a safe distance.' : 'The trolley braked before reaching you.';
    againBtn.hidden = false;
    const done = () => ctx.complete({ outcome, releaseMs: sim.releaseMs }, { noFocus: keyDown });
    done();
  }

  // ---- input: pointer, touch, keyboard, toggle; always stop on blur/background ----
  const down = e => { if (e.button != null && e.button !== 0) return; if (tapMode()) return; e.preventDefault(); try { holdBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ } setMoving(true); };
  const up = () => { if (!tapMode()) setMoving(false); };
  holdBtn.addEventListener('pointerdown', down);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) holdBtn.addEventListener(ev, up);
  holdBtn.addEventListener('contextmenu', e => e.preventDefault());
  holdBtn.addEventListener('click', () => { if (tapMode() && sim) setMoving(!sim.moving); });
  const isSpace = e => e.code === 'Space' || e.key === ' ';
  // Space walks from anywhere on the screen (including the focused stage heading),
  // but never steals Space from another control or from an open dialog.
  const keyTargetOk = e => {
    const t = e.target;
    if (t === holdBtn) return true;
    const modal = document.getElementById('modal');
    if (modal && !modal.hidden) return false;
    return !(t && t.closest && t.closest('button, input, select, textarea, a[href], summary, [contenteditable="true"]'));
  };
  const onKeyDown = e => {
    if (!isSpace(e) || !keyTargetOk(e)) return;
    if (tapMode() && e.target === holdBtn) return;   // the button's own click toggles
    e.preventDefault();
    if (e.repeat || keyDown) return;
    keyDown = true;
    if (tapMode()) setMoving(!sim.moving); else setMoving(true);
  };
  const onKeyUp = e => {
    if (!isSpace(e)) return;
    const was = keyDown; keyDown = false;
    if (was && keyTargetOk(e)) e.preventDefault();
    if (!tapMode()) setMoving(false);
  };
  const halt = () => { keyDown = false; setMoving(false); };
  const onVis = () => { if (document.hidden) halt(); };
  window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', halt); document.addEventListener('visibilitychange', onVis);
  tapToggle.addEventListener('change', () => { store.setSetting('tapToWalk', tapToggle.checked); setMoving(false); label(); });
  againBtn.addEventListener('click', () => { ctx.stopVoice(); reset(); holdBtn.focus({ preventScroll: true }); });
  ctx.setListen(null);
  ctx.onCleanup(() => {
    gone = true; if (view3d) { view3d.dispose(); view3d = null; }
    cancelAnimationFrame(raf); sim = null;
    window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', halt); document.removeEventListener('visibilitychange', onVis);
  });

  reset();
  // Load the 3D view. Until it is ready (and if it cannot start) the flat layers are shown.
  const want3d = !ctx.reduced && new URLSearchParams(location.search).get('walk') !== '2d';
  if (want3d) createWalk3D(svgHost, WALK_ART).then(v => {
    if (!v) return;
    if (gone || !sim) { v.dispose(); return; }
    view3d = v;
    q('wkPlate').setAttribute('opacity', 0); trolleyEl.style.display = 'none';
    if (view3d.hasHands) handsEl.style.display = 'none';       // the hands are drawn inside the 3D scene
    world.removeAttribute('transform');
    svgHost.classList.add('is-3d'); ctx.el.dataset.walkRenderer = '3d';
    view3d.setLayout(sim.dOpen); draw();
  }).catch(() => { /* stay on the flat layers */ });
  last = performance.now();
  raf = requestAnimationFrame(frame);
  // expose for automated tests (debug only)
  if (debug) window.__walk = { get sim() { return sim; }, get view3d() { return view3d; }, setMoving, reset };
}
