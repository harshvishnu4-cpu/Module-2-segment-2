// App controller: router, screen lifecycle, shell chrome (roadmap, header, the bottom dock with the
// narrator panel, feedback sheet, captions and screen arrows, menu, sound gate) and the context
// object handed to components.
import { SEGMENT, STAGES, SCREENS, SCREEN_BY_ID, screensOfStage, LINES, WORDS, CLUES, UI, NARRATION } from './content/segment2.js';
import { scene as sceneSpec } from './content/scenes.js';
import { Store } from './engine/state.js';
import { AudioManager } from './engine/audio.js';
import { lms } from './engine/lms.js';
import { Scene, ensureArtDefs } from './engine/motion.js';
import { h, $, esc } from './engine/dom.js';
import { ICON, PICTO } from './art/icons.js';
import { COMPONENTS } from './components/index.js';
import { createNarrator } from './narrator.js';
import { stageOpener } from './narrator-board.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const store = new Store();
const audio = new AudioManager(store, LINES);
const SPEAKER_NAMES = { narrator: 'Narrator', pic: 'Person in charge', trolley: 'Colleague', pantry: 'Colleague', friend: 'Friend', model: 'Example', announcer: 'Announcement' };

const ui = {
  home: $('#homeView'), stage: $('#stageView'), steps: $('#rmSteps'), overview: $('#overview'), segProg: $('#segProg'),
  back: $('#backBtn'), dots: $('#stDots'), name: $('#stName'), where: $('#stWhere'), listen: $('#listenBtn'), cc: $('#ccBtn'), chip: $('#stChip'), nWords: $('#nWordsBtn'), nAgain: $('#nAgainBtn'), nPause: $('#nPauseBtn'), nSound: $('#nSoundBtn'),
  instr: $('#instr'), instrText: $('#instrText'), instrSub: $('#instrSub'), body: $('#stBody'),
  fb: $('#fb'), fbIco: $('#fbIco'), fbMsg: $('#fbMsg'), fbNext: $('#fbNext'), fbClose: $('#fbClose'),
  gate: $('#soundGate'), gateBtn: $('#soundGateBtn'),
  modal: $('#modal'), modalCard: $('#modal .modal-card'), modalTitle: $('#modalTitle'), modalBody: $('#modalBody'), modalBtns: $('#modalBtns'), modalClose: $('#modalClose'),
  menu: $('#menuBtn'), prev: $('#prevPart'), next: $('#nextPart'), cap: $('#cap'), live: $('#live')
};

// ---------------------------------------------------------------------------
// Fit: one screen, one window (desktop), the way the course's other segments do it.
// The stage fills the window. Its content is drawn at the window's zoom (1 on a laptop, larger on a
// big monitor) and is made smaller, step by step, only while it would run past the stage. Phones and
// narrow or very short windows keep the normal page flow and scroll.
// ---------------------------------------------------------------------------
const Fit = {
  mq: window.matchMedia('(min-width: 901px) and (min-height: 560px)'),
  raf: 0, MIN: 0.7, INNER: 0.84,
  uz() { const z = Math.min(innerWidth / 1280, innerHeight / 720); return z < 1.08 ? 1 : Math.min(1.6, Math.round(z * 100) / 100); },
  run() {
    const host = ui.body, on = this.mq.matches && !ui.stage.hidden;
    const b = document.body.classList;
    if (b.contains('fit') !== on) b.toggle('fit', on);
    const kids = [...host.children];
    const set = z => { host.style.setProperty('--fz', Math.min(1, z)); host.style.setProperty('--tz', z); for (const k of kids) { const v = z === 1 || k.classList.contains('nboard') ? '' : String(z); if (k.style.zoom !== v) k.style.zoom = v; } };   // --fz keeps buttons at a 40 px touch height when the content is drawn smaller
    if (!on) { set(1); if (b.contains('fit-scroll')) b.remove('fit-scroll'); return; }
    let z = this.uz();
    document.documentElement.style.setProperty('--uz', z);
    if (b.contains('fit-scroll')) b.remove('fit-scroll');
    set(z);
    const clipped = () => host.scrollHeight > host.clientHeight + 2;
    // boxes that hold their own height (.fit-in: the passage, the say card) count as clipped too, down to INNER
    const inner = () => [...host.querySelectorAll('.fit-in')].some(e => e.offsetParent && e.scrollHeight > e.clientHeight + 2);
    while (z > this.MIN && (clipped() || (z > this.INNER && inner()))) { z = Math.max(this.MIN, Math.round((z - 0.04) * 100) / 100); set(z); }
    if (clipped()) b.add('fit-scroll');           // still too tall at the smallest size: the stage scrolls
  },
  later() { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.run()); },
  watch() {
    addEventListener('resize', () => this.later());
    document.addEventListener('fullscreenchange', () => this.later());
    new ResizeObserver(() => this.later()).observe(ui.body);
    new MutationObserver(() => this.later()).observe(ui.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'data-state'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.later());
  }
};

let current = null;          // { screen, scope, cleanup[] }
let narrator = null;         // the narrator panel in the dock (src/narrator.js)
let onStage = null;          // the narrator's own screen, while it is up: { texts, restart, done }
let selectedStage = null;
let modalReturnFocus = null;

// ---------------------------------------------------------------------------
// Progress helpers
// ---------------------------------------------------------------------------
const isDone = id => store.isComplete(id);
const stageDone = st => screensOfStage(st.id).every(s => isDone(s.id));
const firstIncomplete = () => SCREENS.find(s => !isDone(s.id)) || null;
function canOpen(id) {
  if (DEBUG) return true;
  const s = SCREEN_BY_ID[id]; if (!s) return false;
  if (isDone(id)) return true;
  if (s.type === 'vocabCard') return canOpen(s.hub);   // cards are unlocked through the hub
  if (s.type === 'vocabHub') return SCREENS.slice(0, s.index).every(p => isDone(p.id));
  return SCREENS.slice(0, s.index).every(p => isDone(p.id));
}
function prevOf(s) {
  if (s.type === 'vocabCard') return s.hub;
  if (s.id === '2.2.8') return '2.2.1';
  const p = SCREENS[s.index - 1];
  return p ? p.id : null;
}
function resumeTarget() {
  const cur = SCREEN_BY_ID[store.state.currentScreenId];
  if (cur && !isDone(cur.id) && canOpen(cur.id)) return cur.type === 'vocabCard' ? SCREEN_BY_ID[cur.hub] : cur;
  return firstIncomplete();
}

// ---------------------------------------------------------------------------
// Settings / chrome
// ---------------------------------------------------------------------------
function reducedMotion() { return store.state.settings.reducedMotion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
function applySettings() {
  const s = store.state.settings;
  document.body.classList.toggle('reduced', reducedMotion());
  ui.cc.setAttribute('aria-pressed', String(s.captions));
  ui.cc.title = s.captions ? 'Captions on' : 'Captions off';
  document.body.classList.toggle('cc-on', !!s.captions);   // the dock keeps a line free for captions, so the stage does not jump when one appears
  audio.applyVolume();
  if (!s.captions) ui.cap.hidden = true;
  syncNarratorTools();
}
// The header buttons: sound (every screen) and pause (the narrator's own screen).
function syncNarratorTools() {
  const held = audio.held, muted = store.state.settings.muted;
  const set = (b, icon, label) => { b.innerHTML = icon; b.title = label; b.setAttribute('aria-label', label); };
  set(ui.nPause, held ? ICON.play : ICON.pause, held ? 'Go on' : 'Pause');
  ui.nPause.disabled = !onStage || !!onStage.done;
  set(ui.nSound, muted ? ICON.soundOff : ICON.sound, muted ? 'Turn the sound on' : 'Turn the sound off');
}
function announce(text) { ui.live.textContent = ''; setTimeout(() => { ui.live.textContent = text; }, 30); }

function toggleFullscreen() {
  try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch { /* unsupported */ }
}
function syncFs() { for (const b of document.querySelectorAll('.fs-btn')) b.innerHTML = document.fullscreenElement ? ICON.fsOut : ICON.fsIn; }

// ---------------------------------------------------------------------------
// Home (roadmap + overview)
// ---------------------------------------------------------------------------
function renderHome() {
  const target = resumeTarget();
  const nextStageId = target ? target.stage : null;
  if (!selectedStage) selectedStage = nextStageId || STAGES[STAGES.length - 1].id;
  ui.steps.innerHTML = '';
  STAGES.forEach((st, i) => {
    const done = stageDone(st);
    const open = DEBUG || done || st.id === nextStageId || canOpen(screensOfStage(st.id)[0].id);
    const cls = ['rm-step', done ? 'done' : '', st.id === nextStageId ? 'next' : '', !open ? 'locked' : '', st.id === selectedStage ? 'sel' : ''].join(' ');
    const status = done ? 'Done' : st.id === nextStageId ? (screensOfStage(st.id).some(s => isDone(s.id)) ? 'In progress' : 'Up next') : '';
    const li = h('li', { class: cls },
      h('button', { type: 'button', 'aria-pressed': String(st.id === selectedStage), onclick: () => { selectedStage = st.id; renderHome(); } },
        h('span', { class: 'rm-num', text: String(i + 1) }),
        h('span', { class: 'rm-dot', html: done ? ICON.check : !open ? ICON.lock : '' }),
        h('span', { class: 'rm-txt' }, h('b', { text: st.title }),
          h('small', { html: `${esc(st.kind)} · ${esc(st.minutes)}${status ? ` · <span class="rm-here">${status}</span>` : ''}${!open ? ' · Locked' : ''}` }))));
    ui.steps.append(li);
  });
  const doneCount = STAGES.filter(stageDone).length;
  ui.segProg.innerHTML = `<span class="track"><i style="width:${(doneCount / STAGES.length) * 100}%"></i></span><em style="font-style:normal">${doneCount} of ${STAGES.length} done</em>`;

  const st = STAGES.find(s => s.id === selectedStage);
  const list = screensOfStage(st.id);
  const done = stageDone(st);
  const open = DEBUG || done || canOpen(list[0].id);
  const started = list.some(s => isDone(s.id));
  const isNext = st.id === nextStageId;
  const label = !open ? 'Locked' : done ? 'Review' : started ? 'Continue' : 'Start';
  const go = h('button', { class: 'btn primary big ov-go', type: 'button', disabled: !open, onclick: () => {
    audio.unlock();
    const dest = done ? list[0] : (isNext && target ? target : list.find(s => !isDone(s.id)) || list[0]);
    openScreen(dest.id);
  } }, h('span', { class: 'go-ico', html: open ? ICON.play : ICON.lock }), label);
  ui.overview.innerHTML = '';
  ui.overview.append(h('div', { class: 'ov-in' },
    h('h2', { class: 'ov-title', text: st.title }),
    h('p', { class: 'ov-short', text: st.blurb }),
    h('div', { class: 'ov-main' },
      h('div', { class: 'ov-stats' }, h('div', {}, h('b', { text: String(list.length) }), h('span', { text: 'screens' })), h('div', {}, h('b', { text: st.minutes }), h('span', { text: 'about' }))),
      go,
      h('p', { class: 'ov-note', text: !open ? 'Finish the stage before this one to unlock it.' : store.state.segmentCompleted && done ? UI.endState : 'Sound starts when you press the button.' })),
    h('div', { class: 'ov-art', 'aria-hidden': 'true', html: PICTO[st.icon] || '' })));
}

function showHome() {
  teardown();
  audio.stopAll();
  document.body.classList.remove('in-stage');
  hideFb();
  narrator.close();
  ui.stage.hidden = true; ui.home.hidden = false;
  Fit.run();
  document.title = `${SEGMENT.segmentLabel} · ${SEGMENT.title}`;
  selectedStage = null;
  renderHome();
}

// ---------------------------------------------------------------------------
// Feedback sheet
// ---------------------------------------------------------------------------
function showFb({ kind = 'good', title = '', text = '', html = '' }) {
  ui.fb.className = 'fb ' + (kind === 'good' ? '' : kind);
  ui.fbIco.innerHTML = kind === 'good' ? ICON.check : kind === 'fix' ? ICON.retry : ICON.info;
  ui.fbMsg.innerHTML = `${title ? `<span class="fb-title">${esc(title)}</span>` : ''}<span class="fb-text">${html || esc(text)}</span>`;
  ui.fb.hidden = false;
  document.body.classList.add('fb-on');      // the sheet takes the narrator's place in the dock; nothing moves over the stage
  Fit.later();
  announce([title, text].filter(Boolean).join('. '));
}
function hideFb() { ui.fb.hidden = true; ui.fbNext.hidden = true; document.body.classList.remove('fb-on'); Fit.later(); }

// ---------------------------------------------------------------------------
// Screen lifecycle
// ---------------------------------------------------------------------------
function teardown() {
  if (!current) return;
  current.scope.alive = false;
  for (const fn of current.cleanup.splice(0)) { try { fn(); } catch (e) { console.error(e); } }
  current = null;
  audio.stopVoice();
  ui.cap.hidden = true;
}

function openScreen(id, { opener = true } = {}) {
  const screen = SCREEN_BY_ID[id];
  if (!screen || !canOpen(id)) return showHome();
  const cameFrom = current ? current.screen.stage : null;   // the stage the learner was in (null: from the home page or a reload)
  teardown();
  hideFb();
  const stage = STAGES.find(s => s.id === screen.stage);
  const list = screensOfStage(stage.id);
  const scope = { alive: true };
  const cleanup = [];
  current = { screen, scope, cleanup };
  store.setCurrent(id);
  document.body.classList.add('in-stage');
  ui.home.hidden = true; ui.stage.hidden = false;
  document.title = `${stage.title} · ${SEGMENT.title}`;   // no screen IDs or author labels in learner-visible chrome
  ui.name.textContent = stage.title;
  ui.chip.textContent = NARRATION.stageKicker(STAGES.indexOf(stage) + 1, STAGES.length);
  ui.where.textContent = `Stage ${STAGES.indexOf(stage) + 1} of ${STAGES.length}, screen ${list.indexOf(screen) + 1} of ${list.length}: ${screen.title}`;
  ui.dots.innerHTML = list.map(s => `<i class="${s.id === id ? 'cur' : isDone(s.id) ? 'done' : ''}"></i>`).join('');
  ui.instrText.textContent = screen.instruction || '';
  ui.instrSub.textContent = '';
  ui.instr.classList.remove('speaking');
  ui.instr.hidden = false;
  narrator.open(screen);
  ui.body.innerHTML = '';
  ui.body.className = 'stage-body t-' + screen.type;
  const review = isDone(id);
  ui.prev.disabled = !prevOf(screen);
  setNext(review);
  if (screen.ambience) audio.ambience(screen.ambience.id, screen.ambience.level); else audio.stopAmbience();

  let listenFn = null;
  let justSaid = null, justSaidUntil = 0;
  const guard = p => new Promise((res, rej) => Promise.resolve(p).then(v => { if (scope.alive) res(v); }, e => { if (scope.alive) rej(e); }));
  const ctx = {
    screen, stage, store, audio, lms, review, debug: DEBUG, el: ui.body, ui: UI,
    get settings() { return store.state.settings; },
    reduced: reducedMotion(),
    alive: () => scope.alive,
    guard,
    wait: ms => guard(new Promise(r => { const t = setTimeout(r, ms); cleanup.push(() => clearTimeout(t)); })),
    // (the line the narrator has just said on her own screen is not said again when the screen itself starts)
    say: (lineId, opts = {}) => { if (lineId === justSaid && performance.now() < justSaidUntil) { justSaid = null; return Promise.resolve({ ok: true, method: 'opener' }); } return guard(audio.say(lineId, opts)); },
    async sayAll(ids, opts) { let last; for (const i of ids) last = await ctx.say(i, opts); return last; },
    stopVoice: () => audio.stopVoice(),
    line: lineId => LINES[lineId],
    setInstruction(text, sub = '') { ui.instrText.textContent = text; ui.instrSub.textContent = sub; },
    setSub(sub) { ui.instrSub.textContent = sub || ''; },
    // The narrator's own screen fills the panel: the instruction bar, her panel in the dock and the screen arrows step
    // aside, and the header shows the stage number and her controls. t: { texts, restart }.
    narratorOnStage(on, t = null) {
      ui.instr.hidden = !!on; narrator.setOnStage(on);
      document.body.classList.toggle('nar-stage', !!on);
      onStage = on ? t : null;
      ui.cc.disabled = !!on; ui.cc.title = on ? 'Her words are always shown on this screen' : store.state.settings.captions ? 'Captions on' : 'Captions off';
      if (on) ui.cap.hidden = true;
      syncNarratorTools();
      Fit.later();
      return { sync(done) { if (onStage === t) { t.done = done; syncNarratorTools(); } } };
    },
    narratorToStart() { narrator.toStart(); },
    setListen(fn) { listenFn = fn; ui.listen.disabled = !fn; },
    feedback: showFb,
    clearFeedback() { if (!ui.fbNext.hidden) return; hideFb(); },
    announce,
    onCleanup: fn => cleanup.push(fn),
    makeScene(host, sceneId, opts = {}) {
      const sc = new Scene(host, sceneSpec(sceneId), { reduced: reducedMotion(), title: opts.title || '' });
      cleanup.push(() => sc.destroy());
      return sc;
    },
    // Marks the screen complete (idempotent) and reveals Continue.
    complete(result = {}, opts = {}) {
      if (!scope.alive) return;
      const first = store.markComplete(id, stage.id, list.map(s => s.id));
      if (first) lms.onScreenComplete(id, { ...result, review: false });
      ui.dots.innerHTML = list.map(s => `<i class="${s.id === id ? 'cur' : isDone(s.id) ? 'done' : ''}"></i>`).join('');
      setNext(true);
      if (opts.silent) return;
      // the last screen of a stage says which stage comes next
      const upNext = !screen.final && list[list.length - 1].id === id ? STAGES[STAGES.indexOf(stage) + 1] : null;
      if (ui.fb.hidden) showFb({ kind: 'info', title: opts.title || (upNext ? NARRATION.stageDone : 'Ready'), text: opts.text ?? (upNext ? '' : 'Continue when you are ready.') });
      if (upNext && !ui.fbMsg.querySelector('.fb-next')) ui.fbMsg.append(h('span', { class: 'fb-next', text: `${NARRATION.nextStage} ${upNext.title}.` }));
      ui.fbNext.textContent = screen.final ? `Continue to ${SEGMENT.nextSegment}` : opts.label || 'Continue';
      ui.fbNext.hidden = false;
      Fit.later();
      if (!opts.noFocus) setTimeout(() => { if (scope.alive && !ui.fbNext.hidden && ui.modal.hidden) ui.fbNext.focus({ preventScroll: true }); }, 60);
    },
    goNext, goTo: openScreen, goHome: showHome
  };
  current.ctx = ctx;
  ctx.setListen(typeof screen.audio?.intro === 'string' ? () => ctx.say(screen.audio.intro) : null);
  current.listen = () => listenFn && listenFn();
  const comp = COMPONENTS[screen.type];
  if (!comp) { ui.body.textContent = 'This screen type is not available.'; return; }
  const mount = () => {
    try {
      const off = comp(ctx);
      if (typeof off === 'function') cleanup.push(off);
    } catch (e) { console.error(e); ui.body.append(h('p', { class: 'note warn', text: 'Something went wrong on this screen. Use the arrows to move on.' })); setNext(true); }
  };
  // Stage opening: on entering a stage (from the home page or from the stage before, not from a screen of the same
  // stage), the narrator first has her own screen and says the line the script gives this first screen. Continue
  // then brings the screen itself, which does not say that line again. (The first stage opens with the goals: story.js.)
  const line = opener && !screen.opening && list[0].id === id && cameFrom !== stage.id && typeof screen.audio?.intro === 'string' && LINES[screen.audio.intro]?.speaker === 'narrator' ? screen.audio.intro : null;
  if (line) {
    ui.body.className = 'stage-body t-opener';
    stageOpener(ctx, { heading: stage.title, line }).then(() => {
      if (!scope.alive) return;
      justSaid = line; justSaidUntil = performance.now() + 1500;
      ui.body.innerHTML = '';
      ui.body.className = 'stage-body t-' + screen.type;
      mount();
      ui.name.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      Fit.run();
    });
  } else mount();
  ui.name.tabIndex = -1; ui.name.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  Fit.run();
}

function setNext(on) { ui.next.disabled = !on; ui.next.classList.toggle('ready', !!on); }

function goNext() {
  if (!current) return;
  const s = current.screen;
  if (!isDone(s.id) && !DEBUG) return;
  if (s.final) return finishSegment();
  if (s.next) openScreen(s.next); else showHome();
}

// Final completion is idempotent: the callback fires exactly once.
function finishSegment() {
  const st = store.state;
  if (!st.segmentCompleted) {
    st.segmentCompleted = true; st.completedAt = new Date().toISOString(); store.save();
    lms.onSegmentComplete({
      segmentId: SEGMENT.id, completedAt: st.completedAt, screens: st.completedScreenIds.length,
      trolleyOutcome: st.trolleyOutcome, vocabulary: Object.keys(st.vocabulary), notes: Object.keys(st.notes),
      firstAttemptCorrect: Object.entries(st.responses).filter(([, r]) => r.firstAttemptCorrect === true).map(([k]) => k)
    });
  }
  openModal({
    title: 'Segment 2 complete', body: h('div', {}, h('p', { text: UI.endState }), h('p', { style: 'margin-top:8px', text: SEGMENT.nextSegmentAvailable ? '' : UI.segment3Missing })),
    buttons: [{ label: 'Back to the stages', primary: true, onclick: () => { closeModal(); showHome(); } }]
  });
}

// ---------------------------------------------------------------------------
// Modal, menu, My Words, My Notes
// ---------------------------------------------------------------------------
function openModal({ title, body, buttons = [], wide = false }) {
  modalReturnFocus = document.activeElement;
  ui.modalTitle.textContent = title;
  ui.modalBody.innerHTML = ''; ui.modalBody.append(body);
  ui.modalBtns.innerHTML = '';
  for (const b of buttons) ui.modalBtns.append(h('button', { class: 'btn ' + (b.primary ? 'primary' : b.danger ? 'ghost' : 'ghost'), type: 'button', onclick: b.onclick, text: b.label }));
  ui.modalCard.classList.toggle('wide', wide);
  ui.modal.hidden = false;
  ui.modalClose.focus();
}
function closeModal() {
  if (ui.modal.hidden) return;
  ui.modal.hidden = true;
  if (modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus({ preventScroll: true });
}

function openMenu() {
  const st = store.state, s = st.settings;
  const toggle = (key, label, sub) => { const inp = h('input', { type: 'checkbox', checked: s[key], 'aria-label': label, onchange: e => { store.setSetting(key, e.target.checked); applySettings(); } }); inp.checked = !!s[key]; return h('div', { class: 'set-row' }, h('div', {}, label, h('small', { text: sub })), h('label', { class: 'switch' }, inp)); };
  const vol = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(s.volume), 'aria-label': 'Volume', oninput: e => { store.setSetting('volume', +e.target.value); applySettings(); } });
  const body = h('div', { class: 'menu-list' },
    h('button', { class: 'menu-item', type: 'button', onclick: openWords, html: `${ICON.words}<span>My Words<small>${Object.keys(st.vocabulary).length} saved</small></span>` }),
    h('button', { class: 'menu-item', type: 'button', onclick: openNotes, html: `${ICON.notes}<span>My Notes<small>${Object.keys(st.notes).length ? 'Three clues saved' : 'Nothing saved yet'}</small></span>` }),
    h('div', {},
      (() => { const inp = h('input', { type: 'checkbox', 'aria-label': 'Sound', onchange: e => { store.setSetting('muted', !e.target.checked); applySettings(); } }); inp.checked = !s.muted; return h('div', { class: 'set-row' }, h('div', {}, 'Sound', h('small', { text: 'Voices, warnings and background sound.' })), h('label', { class: 'switch' }, inp)); })(),
      (() => { const inp = h('input', { type: 'checkbox', 'aria-label': 'Narrator panel', onchange: e => { store.setSetting('narratorHidden', !e.target.checked); narrator.render(); } }); inp.checked = !s.narratorHidden; return h('div', { class: 'set-row' }, h('div', {}, 'Narrator panel', h('small', { text: 'Show the narrator’s words at the bottom of each screen.' })), h('label', { class: 'switch' }, inp)); })(),
      toggle('captions', 'Captions', 'Show the words for story and example audio.'),
      toggle('transcriptSupport', 'Transcript support for listening tasks', 'Lets you show the words before you answer. Saved as supported practice.'),
      toggle('reducedMotion', 'Reduce motion', 'Show scenes with little or no animation.'),
      h('div', { class: 'set-row' }, h('div', {}, 'Volume'), vol)),
    h('button', { class: 'menu-item danger', type: 'button', onclick: confirmReset, html: `${ICON.reset}<span>Start again<small>Clear all progress in this segment</small></span>` }),
    DEBUG ? h('div', { class: 'dbg' }, 'Developer preview: jump to any screen',
      (() => { const sel = h('select', { 'aria-label': 'Jump to screen', onchange: e => { if (e.target.value) { closeModal(); audio.unlock(); openScreen(e.target.value); } } }, h('option', { value: '', text: 'Jump to…' })); for (const sc of SCREENS) sel.append(h('option', { value: sc.id, text: `${sc.id} · ${sc.title}` })); return sel; })()) : null);
  openModal({ title: 'Menu', body });
}

function openWords() {
  const entries = Object.values(store.state.vocabulary);
  const body = h('div', { class: 'word-list' });
  if (!entries.length) body.append(h('p', { class: 'empty', text: 'Your warning words will be saved here after the Warning Word Game.' }));
  for (const e of entries) {
    const w = WORDS.find(x => x.id === e.id); if (!w) continue;
    const row = h('div', { class: 'word-row' });
    row.innerHTML = PICTO[w.pictogram];
    row.append(h('div', {}, h('b', { text: w.word }), h('span', { text: w.meaning.split(' – ')[1] || w.meaning })),
      h('button', { class: 'btn ghost', type: 'button', 'aria-label': `Play ${w.say}`, html: `${ICON.sound}Listen`, onclick: async () => { audio.unlock(); for (const a of e.audioIds) { const r = await audio.say(a); if (r.cancelled) break; } } }));
    body.append(row);
  }
  openModal({ title: 'My Words', body, wide: true, buttons: [{ label: 'Close', primary: true, onclick: closeModal }] });
}

function openNotes() {
  const note = store.state.notes.urgencyClues;
  const body = h('div', { class: 'word-list' });
  if (!note) body.append(h('p', { class: 'empty', text: 'Your notes will be saved here after you learn the three clues.' }));
  else for (const id of note.clueIds) {
    const c = CLUES.find(x => x.id === id); if (!c) continue;
    const row = h('div', { class: 'word-row' });
    row.innerHTML = `<span style="width:56px;height:56px;border-radius:16px;background:#fff;display:grid;place-items:center;color:var(--accent)">${ICON[c.icon].replace('<svg', '<svg style="width:32px;height:32px"')}</span>`;
    row.append(h('div', {}, h('b', { text: c.title }), h('span', { text: `${c.detail} ${c.exampleText}` })),
      h('button', { class: 'btn ghost', type: 'button', 'aria-label': `Play example for ${c.title}`, html: `${ICON.sound}Listen`, onclick: () => { audio.unlock(); audio.say(c.example); } }));
    body.append(row);
  }
  openModal({ title: 'My Notes', body, wide: true, buttons: [{ label: 'Close', primary: true, onclick: closeModal }] });
}

function confirmReset() {
  openModal({
    title: 'Start again?', body: h('p', { text: 'This clears your progress, saved words and notes for this segment on this device. It cannot be undone.' }),
    buttons: [{ label: 'Keep my progress', onclick: closeModal }, { label: 'Yes, start again', primary: true, onclick: () => { closeModal(); teardown(); audio.stopAll(); store.reset(); applySettings(); showHome(); } }]
  });
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------
function init() {
  ensureArtDefs();
  ui.back.innerHTML = ICON.back; ui.listen.innerHTML = ICON.redo; ui.cc.innerHTML = ICON.cc;
  ui.menu.innerHTML = ICON.menu; ui.prev.innerHTML = ICON.back; ui.next.innerHTML = ICON.next;
  ui.modalClose.innerHTML = ICON.close; $('#soundGateIco').innerHTML = ICON.sound;
  $('#crumb').textContent = `${SEGMENT.module} · ${SEGMENT.segmentLabel}`;
  narrator = createNarrator({ store, audio, say: id => (current && current.ctx ? current.ctx.say(id) : audio.say(id)) });
  syncFs(); applySettings(); Fit.watch();
  new ResizeObserver(() => Fit.later()).observe($('#dock'));

  ui.back.addEventListener('click', showHome);
  ui.prev.addEventListener('click', () => { if (current) { const p = prevOf(current.screen); if (p) openScreen(p); } });
  ui.next.addEventListener('click', goNext);
  ui.fbNext.addEventListener('click', goNext);
  // a hint or note (no Continue yet) can be closed, which gives the narrator panel its place back
  ui.fbClose.innerHTML = ICON.close;
  ui.fbClose.addEventListener('click', () => {
    if (!ui.fbNext.hidden) return;
    hideFb();
    const to = [$('#narHide'), $('#narShow')].find(b => b && !b.hidden && b.offsetParent);   // the closed button is gone: keep the keyboard somewhere sensible
    if (to) to.focus({ preventScroll: true });
  });
  ui.nWords.innerHTML = ICON.notes; ui.nAgain.innerHTML = ICON.redo;
  ui.nWords.addEventListener('click', () => { if (onStage) openModal({ title: 'What the narrator says', body: h('div', { class: 'nar-words' }, onStage.texts.map(t => h('p', { text: t }))), buttons: [{ label: 'Close', primary: true, onclick: closeModal }] }); });
  ui.nAgain.addEventListener('click', () => { audio.unlock(); if (onStage) onStage.restart(); });
  ui.nPause.addEventListener('click', () => { if (audio.held) audio.resumeVoice(); else audio.pauseVoice(); });
  ui.nSound.addEventListener('click', () => { store.setSetting('muted', !store.state.settings.muted); applySettings(); syncNarratorTools(); });
  ui.listen.addEventListener('click', () => { audio.unlock(); current && current.listen && current.listen(); });
  ui.cc.addEventListener('click', () => { store.setSetting('captions', !store.state.settings.captions); applySettings(); });
  ui.menu.addEventListener('click', openMenu);
  ui.modalClose.addEventListener('click', closeModal);
  ui.modal.addEventListener('click', e => { if (e.target === ui.modal) closeModal(); });
  ui.gateBtn.addEventListener('click', () => { audio.unlock(); ui.gate.hidden = true; });
  for (const b of document.querySelectorAll('[data-act="fullscreen"]')) b.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !ui.modal.hidden) { e.preventDefault(); closeModal(); }
    if (e.key === 'Tab' && !ui.modal.hidden) { // keep focus inside the dialog
      const f = [...ui.modalCard.querySelectorAll('button, [href], input, select, textarea')].filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  audio.on(ev => {
    if (ev.type === 'blocked') { ui.gate.hidden = false; ui.gateBtn.focus(); }
    if (ev.type === 'unlocked') ui.gate.hidden = true;
    if (ev.type === 'held') syncNarratorTools();
    if (ev.type === 'voice') {
      const speakingNarr = ev.state === 'playing' && ev.speaker === 'narrator';
      ui.instr.classList.toggle('speaking', !!speakingNarr);
      // The narrator's words are in the narrator panel. The captions line carries the other voices, and the
      // narrator's too while the panel is hidden or the feedback sheet has its place.
      const inPanel = ev.speaker === 'narrator' && !narrator.hidden && ui.fb.hidden && ev.log !== false && !(LINES[ev.id] && LINES[ev.id].fromPassage);
      const show = ev.state === 'playing' && ev.caption && ev.text && !inPanel && !onStage && (store.state.settings.captions || ev.method === 'text');
      if (show) { ui.cap.innerHTML = `<b>${esc(SPEAKER_NAMES[ev.speaker] || 'Voice')}:</b>${esc(ev.text)}`; ui.cap.hidden = false; }
      else if (ev.state !== 'loading') ui.cap.hidden = true;
    }
  });

  // Pause sound while the page is in the background.
  let resumeEl = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resumeEl = !audio.el.paused; try { audio.el.pause(); } catch { /* ignore */ } if (audio.ctx && audio.ctx.state === 'running') audio.ctx.suspend().catch(() => {}); }
    else { if (audio.ctx && audio.ctx.state === 'suspended' && audio.unlocked) audio.ctx.resume().catch(() => {}); if (resumeEl) audio.el.play().catch(() => {}); resumeEl = false; }
  });

  window.__watchOut = { store, audio, lms, narrator, openScreen, showHome, SCREENS, debug: DEBUG };
  audio.loadManifest().finally(() => {
    const direct = DEBUG && params.get('screen');
    if (direct && SCREEN_BY_ID[direct]) openScreen(direct); else showHome();
  });
}

init();
