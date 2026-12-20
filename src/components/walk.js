// Component 2: first-person hold-to-walk interaction (2.1.2).
// State machine: READY → WALKING → WARNING → SAFE | NEAR_MISS → RESOLVED.
// The trolley always stops with visible space between it and the learner.
import { h } from '../engine/dom.js';
import { figure, resolvePose, walkPose } from '../art/figure.js';
import { prop } from '../art/props.js';
import { ICON } from '../art/icons.js';

const F = 900, VPX = 960, VPY = 500, EYE = 1.5, HW = 1.6, CH = 2.9, ZN = 0.9, ZF = 46, OW = 2.6;
const P = (x, y, z) => [VPX + (F * x) / z, VPY + (F * (EYE - y)) / z];
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="${fill}" ${extra}/>`;
const MIN_GAP = 2.2; // metres – hard safety net: the learner is always stopped before this

// Renders the corridor for the current simulation state.
function renderCorridor(sim) {
  const c = sim.dist, zo0 = sim.dOpen - c, zo1 = zo0 + OW;
  let s = '';
  // ceiling, floor, end wall
  s += poly([P(-HW, CH, ZN), P(HW, CH, ZN), P(HW, CH, ZF), P(-HW, CH, ZF)], '#F7F9FA');
  s += poly([P(-HW, 0, ZN), P(HW, 0, ZN), P(HW, 0, ZF), P(-HW, 0, ZF)], 'url(#wkFloor)');
  s += poly([P(-HW, 0, ZF), P(HW, 0, ZF), P(HW, CH, ZF), P(-HW, CH, ZF)], '#DDE6EA');
  // left wall
  s += poly([P(-HW, 0, ZN), P(-HW, 0, ZF), P(-HW, CH, ZF), P(-HW, CH, ZN)], 'url(#wkWallL)');
  // side corridor seen through the opening (drawn before the near right wall)
  const zA = Math.max(ZN, zo0), zB = Math.max(ZN + 0.01, zo1);
  if (zo1 > ZN) {
    s += poly([P(HW, 0, zA), P(HW + 9, 0, zA), P(HW + 9, 0, zB), P(HW, 0, zB)], '#B9C5CD');
    s += poly([P(HW, CH, zA), P(HW + 9, CH, zA), P(HW + 9, CH, zB), P(HW, CH, zB)], '#EEF2F4');
    s += poly([P(HW, 0, zB), P(HW + 9, 0, zB), P(HW + 9, CH, zB), P(HW, CH, zB)], '#CCD8DE');
    s += poly([P(HW, 0.95, zB), P(HW + 9, 0.95, zB), P(HW + 9, 1.08, zB), P(HW, 1.08, zB)], '#1F8F86', 'opacity=".45"');
  }
  // far right wall (beyond the opening)
  if (zo1 < ZF) s += poly([P(HW, 0, Math.max(ZN, zo1)), P(HW, 0, ZF), P(HW, CH, ZF), P(HW, CH, Math.max(ZN, zo1))], 'url(#wkWallR)');
  // floor tile lines + ceiling lights (world-anchored → they move as you walk)
  for (let k = Math.ceil((c + ZN) / 1.5); k * 1.5 < c + ZF; k++) {
    const z = k * 1.5 - c, a = P(-HW, 0, z), b = P(HW, 0, z);
    s += `<path d="M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}" stroke="#000" stroke-opacity="${Math.max(0.02, 0.1 - z * 0.004).toFixed(3)}" stroke-width="${Math.max(1, 9 / z).toFixed(1)}"/>`;
  }
  for (let k = Math.ceil((c + ZN) / 4); k * 4 < c + ZF; k++) {
    const z = k * 4 - c + 0.6;
    if (z > ZN + 0.4) s += poly([P(-0.5, CH, z), P(0.5, CH, z), P(0.5, CH, z + 1.1), P(-0.5, CH, z + 1.1)], '#FFFFFF', 'stroke="#DCE3E8" stroke-width="2"');
  }
  // wall bands and doors
  const band = (x, z0, z1) => poly([P(x, 0.95, z0), P(x, 0.95, z1), P(x, 1.08, z1), P(x, 1.08, z0)], '#1F8F86', 'opacity=".45"');
  s += band(-HW, ZN, ZF);
  if (zo1 < ZF) s += band(HW, Math.max(ZN, zo1), ZF);
  const doorAt = (x, d, col) => { const z0 = d - c, z1 = z0 + 1.05; if (z0 < ZN + 0.2 || z0 > ZF - 2) return ''; return poly([P(x, 0, z0 - 0.08), P(x, 0, z1 + 0.08), P(x, 2.2, z1 + 0.08), P(x, 2.2, z0 - 0.08)], '#fff') + poly([P(x, 0, z0), P(x, 0, z1), P(x, 2.1, z1), P(x, 2.1, z0)], col); };
  for (let d = 5; d < c + ZF; d += 6.5) if (d > c) s += doorAt(-HW, d, '#C9A27A');
  for (let d = sim.dOpen + OW + 3; d < c + ZF; d += 6.5) s += doorAt(HW, d, '#8FA4B8');
  // depth haze
  s += `<rect x="${VPX - 420}" y="${VPY - 300}" width="840" height="600" fill="url(#wkHaze)"/>`;
  // trolley and colleague (appear only after the trigger)
  if (sim.xt != null) {
    const zt = zo0 + OW / 2;
    if (zt > ZN) {
      const g = P(sim.xt, 0, zt), sT = F / (zt * 236), sF = F / (zt * 232);
      const gc = P(sim.xt + 1.28, 0, zt);
      s += `<g transform="translate(${gc[0].toFixed(1)},${gc[1].toFixed(1)}) scale(${(-sF).toFixed(4)},${sF.toFixed(4)})">${figure('trolley', sim.colPose)}</g>`;
      s += `<g class="${sim.trolleyMoving ? 'spinning' : ''}" transform="translate(${g[0].toFixed(1)},${g[1].toFixed(1)}) scale(${sT.toFixed(4)})">${prop('trolley')}</g>`;
    }
  }
  // near right wall (occludes the side corridor until the trolley emerges)
  if (zo0 > ZN) {
    s += poly([P(HW, 0, ZN), P(HW, 0, zo0), P(HW, CH, zo0), P(HW, CH, ZN)], 'url(#wkWallR)');
    s += band(HW, ZN, zo0);
    const e0 = P(HW, 0, zo0), e1 = P(HW, CH, zo0);
    s += `<path d="M${e0[0].toFixed(1)},${e0[1].toFixed(1)}L${e1[0].toFixed(1)},${e1[1].toFixed(1)}" stroke="#fff" stroke-width="${Math.max(2, 26 / zo0).toFixed(1)}"/>`;
  }
  return s;
}

const DEFS = `<defs>
  <linearGradient id="wkFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3DAE0"/><stop offset="1" stop-color="#B5C0C9"/></linearGradient>
  <linearGradient id="wkWallL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D5DFE4"/><stop offset="1" stop-color="#EAF0F2"/></linearGradient>
  <linearGradient id="wkWallR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#CDD8DE"/><stop offset="1" stop-color="#E6EDF0"/></linearGradient>
  <radialGradient id="wkHaze"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;

export function walk(ctx) {
  const { screen, store, debug } = ctx;
  const cfg = { ...screen.walk, ...(debug && window.__watchOut && window.__watchOut.walkCfg || {}) };
  const urlTrigger = debug ? parseFloat(new URLSearchParams(location.search).get('trigger')) : NaN;

  const svgHost = h('div', { class: 'scene', html: `<svg class="scene-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" role="img" aria-label="First-person view of an office corridor. You are carrying a box."><g id="wkWorld"></g><g id="wkBox" transform="translate(960,1130)">${prop('fpBox')}</g></svg>` });
  svgHost.querySelector('svg').insertAdjacentHTML('afterbegin', DEFS);
  const world = svgHost.querySelector('#wkWorld'), boxG = svgHost.querySelector('#wkBox');
  const holdBtn = h('button', { class: 'btn primary hold-btn', type: 'button', text: 'Hold to Walk' });
  const tapToggle = h('input', { type: 'checkbox', 'aria-label': 'Tap to walk, tap to stop' });
  tapToggle.checked = !!ctx.settings.tapToWalk;
  const status = h('p', { class: 'walk-status', role: 'status' });
  const againBtn = h('button', { class: 'btn ghost', type: 'button', html: `${ICON.redo}<span>Try again</span>`, hidden: true });
  ctx.el.append(h('div', { class: 'story' }, svgHost,
    h('div', { class: 'walk-ctl' }, holdBtn, h('label', { class: 'switch' }, tapToggle, h('span', { text: 'Tap to walk / tap to stop' })), againBtn),
    status, h('p', { class: 'note center', html: 'Keyboard: hold <span class="kbd">Space</span> to walk, release to stop.' })));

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
    sim = { state: 'READY', moving: false, walked: 0, dist: 0, triggerAt, dOpen: triggerAt * cfg.speed + cfg.hazardDistance, warnT: 0, xt: null, colPose: resolvePose('push'), trolleyMoving: false, bob: 0, releaseMs: null, attemptNo };
    holdBtn.disabled = false; againBtn.hidden = true; ctx.el.dataset.walkOutcome = '';
    label(); draw();
  }

  function draw() {
    world.innerHTML = renderCorridor(sim);
    const bob = ctx.reduced ? 0 : Math.sin(sim.bob * 7.4) * 9;
    const sway = ctx.reduced ? 0 : Math.sin(sim.bob * 3.7) * 6;
    boxG.setAttribute('transform', `translate(${960 + sway},${1130 + bob})`);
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
      const k = Math.min(1, sim.warnT / 1.5), e = 1 - Math.pow(1 - k, 2);
      sim.xt = HW + 3.6 + (0.5 - (HW + 3.6)) * e; sim.trolleyMoving = k < 1;
      sim.colPose = resolvePose(k < 0.25 ? walkPose(sim.warnT * 9, { lean: 9 }) : 'palmSide');
      const gap = sim.dOpen + OW / 2 - sim.dist;
      if (!sim.moving) finish('safe');
      else if (sim.warnT >= cfg.responseWindow || gap <= MIN_GAP) finish('nearMiss');
    } else if (sim.settle) {
      // trolley decelerates to its predefined terminal position (never reaches the learner)
      sim.settleT += dt; dirty = true;
      const k = Math.min(1, sim.settleT / sim.settle.ms), e = 1 - Math.pow(1 - k, 3);
      sim.xt = sim.settle.from + (sim.settle.to - sim.settle.from) * e; sim.trolleyMoving = k < 1;
      if (k >= 1) sim.settle = null;
    }
    if (dirty) draw();
  }

  function startWarning() {
    sim.state = 'WARNING'; sim.warnT = 0; sim.xt = HW + 3.6; sim.trolleyMoving = true;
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
    const gap = sim.dOpen + OW / 2 - sim.dist;
    // terminal positions leave clear space in both branches
    sim.settle = { from: sim.xt, to: outcome === 'safe' ? 0.35 : Math.max(sim.xt - 0.5, 0.9), ms: outcome === 'safe' ? 1100 : 450 };
    sim.settleT = 0;
    sim.colPose = resolvePose(outcome === 'safe' ? 'palmSide' : 'pushStop');
    ctx.el.dataset.walkGap = gap.toFixed(2);
    await sim.warnPromise;
    await ctx.wait(350);
    if (my !== sim) return;
    sim.colPose = resolvePose({ view: 'front', armN: outcome === 'safe' ? [30, 130] : [8, 6], armF: [8, 6], palm: outcome === 'safe', mouth: 'open', brows: outcome === 'safe' ? 'neutral' : 'worried' });
    draw();
    await ctx.say(outcome === 'safe' ? screen.audio.safe : screen.audio.nearMiss);
    if (my !== sim) return;
    sim.colPose = resolvePose({ view: 'front', armN: [8, 6], armF: [8, 6], mouth: outcome === 'safe' ? 'smile' : 'neutral' });
    draw();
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
    cancelAnimationFrame(raf); sim = null;
    window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', halt); document.removeEventListener('visibilitychange', onVis);
  });

  reset();
  last = performance.now();
  raf = requestAnimationFrame(frame);
  // expose for automated tests (debug only)
  if (debug) window.__walk = { get sim() { return sim; }, setMoving, reset };
}
