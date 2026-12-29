// Stage 2.6 components: reading card with prediction (2.6.1), main-reason MCQ
// (2.6.2), accessible reason sort (2.6.3) and the A/B audio comparison (2.6.4).
// The passage text comes from READING in the content file (a replaceable field);
// while READING.approved is false an unobtrusive draft notice is shown.
import { h, esc, shuffled, markWords } from '../engine/dom.js';
import { sceneMarkup } from '../engine/motion.js';
import { scene as sceneSpec, cardFile } from '../content/scenes.js';
import { READING } from '../content/segment2.js';
import { ICON } from '../art/icons.js';

// ---- shared reading card -----------------------------------------------------------
function passagePanel(ctx) {
  let reading = false;
  const label = h('span', { text: 'Read aloud' }), ico = h('span', { class: 'btn-ico', html: ICON.sound });
  const readBtn = h('button', { class: 'btn ghost', type: 'button', 'aria-pressed': 'false' }, ico, label);
  const setReading = on => { reading = on; label.textContent = on ? 'Stop reading' : 'Read aloud'; ico.innerHTML = on ? ICON.stop : ICON.sound; readBtn.setAttribute('aria-pressed', String(on)); };
  readBtn.addEventListener('click', async () => {
    if (reading) { ctx.stopVoice(); return; }
    setReading(true);
    await ctx.say(ctx.screen.audio.readAloud || 's261_passage');
    setReading(false);
  });
  const passage = h('div', { class: 'passage fit-in', tabindex: '0', role: 'region', 'aria-label': 'Reading passage' }, READING.text.map(t => h('p', { text: t })));
  const panel = h('section', { class: 'box passage-box' },
    h('div', { class: 'read-top' }, h('h2', { text: READING.title }), readBtn),
    passage,
    READING.approved ? null : h('p', { class: 'draft-tag', text: ctx.ui.draftNotice }));
  return { panel, passage, readBtn };
}

// Reading stays available during the questions: open beside them on wide screens,
// behind a "Read again" toggle on narrow screens.
function readAgain(ctx) {
  const { panel } = passagePanel(ctx);
  const d = h('details', { class: 'read-again' }, h('summary', { html: `${ICON.book}<span>Read again</span>` }), panel);
  d.open = !(window.matchMedia && window.matchMedia('(max-width: 900px)').matches);
  return d;
}

// ---- 2.6.1 predict and read ------------------------------------------------------------
export function reading(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  const { panel, passage, readBtn } = passagePanel(ctx);
  const hold = h('p', { class: 'note passage-hold', text: 'Think about the question first. Then read.' });
  const area = h('textarea', { id: 'predictText', rows: '3', maxlength: '300', placeholder: 'Write a few words, or just think about it.' });
  area.value = resp.prediction || '';
  let saveT = null;
  area.addEventListener('input', () => { clearTimeout(saveT); saveT = setTimeout(() => store.saveResponse(screen.id, { prediction: area.value.trim() }), 400); });
  ctx.onCleanup(() => { clearTimeout(saveT); if (area.value.trim() !== (resp.prediction || '')) store.saveResponse(screen.id, { prediction: area.value.trim() }); });
  const go = h('button', { class: 'btn primary', type: 'button', text: 'Read the passage' });
  const step = h('p', { class: 'act-hint', text: 'Before you read' });
  const info = h('p', { class: 'note', text: 'There is no right or wrong answer here. This is not scored.' });
  // The picture sits with the question, so the passage card holds only the text (as in the reference reading card).
  const ship = h('div', { class: 'ship', html: sceneMarkup(sceneSpec('art_ship_radio'), { title: 'A sailor on a boat in a storm calls “Mayday, Mayday, Mayday” on the radio.' }) });
  const shipSvg = ship.querySelector('svg'); if (shipSvg) shipSvg.setAttribute('preserveAspectRatio', 'xMidYMin slice');   // a shallower frame crops the bottom of the picture; it never leaves bars
  const side = h('section', { class: 'box col predict fit-in' }, ship, step, h('label', { class: 'predict-q', for: 'predictText', text: READING.prediction }), area, info, h('div', { class: 'row' }, go));
  ctx.el.append(h('div', { class: 'lay lay-read fill' }, panel, side));

  function reveal(focus) {
    passage.hidden = false; readBtn.hidden = false; hold.remove();
    step.textContent = 'Now read';
    info.textContent = 'Read the passage. You can also listen to it.';
    go.textContent = 'I have finished reading';
    go.onclick = () => { store.saveResponse(screen.id, { prediction: area.value.trim(), predictionGiven: !!area.value.trim(), read: true }); go.disabled = true; ctx.complete({ predictionGiven: !!area.value.trim() }, { title: 'Good reading', text: 'The passage stays with you for the next questions.' }); };
    if (focus) passage.focus({ preventScroll: true });
  }
  if (ctx.review || resp.read || resp.revealed) reveal(false);
  else {
    passage.hidden = true; readBtn.hidden = true; passage.before(hold);
    go.onclick = () => { store.saveResponse(screen.id, { prediction: area.value.trim(), revealed: true }); reveal(true); };
  }
  if (ctx.review) { go.disabled = true; ctx.complete({}, { silent: true }); }
  else ctx.say(screen.audio.intro);
}

// ---- 2.6.2 main reason -------------------------------------------------------------------
export function mcq(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  const tried = new Set(resp.wrongIds || []);
  let state = 'intro', busy = false;
  const opts = {};
  const row = h('div', { class: 'opts', role: 'group', 'aria-label': screen.instruction }, screen.choices.map(c => (opts[c.id] = h('button', { class: 'opt', type: 'button', disabled: true, 'data-choice': c.id, onclick: () => choose(c.id) },
    h('span', { class: 'badge', text: c.id }), h('span', { text: c.label }), h('span', { class: 'mark' })))));
  ctx.el.append(h('div', { class: 'lay fill-cq fit-in' }, readAgain(ctx), h('section', { class: 'box col' }, h('p', { class: 'act-hint', text: 'Choose one answer.' }), row)));
  const setOpts = on => { for (const [id, b] of Object.entries(opts)) b.disabled = !on || tried.has(id); };
  const showRight = () => { opts[screen.correctId].classList.add('good'); opts[screen.correctId].querySelector('.mark').innerHTML = ICON.check; for (const [k, b] of Object.entries(opts)) if (k !== screen.correctId) b.classList.add('dim'); };

  async function choose(id) {
    if (state !== 'awaiting' || busy || tried.has(id)) return;
    const correct = id === screen.correctId;
    busy = true; setOpts(false); ctx.stopVoice();
    if (!correct) tried.add(id);
    store.recordAttempt(screen.id, null, id, correct, { wrongIds: [...tried] });
    if (correct) {
      state = 'resolved'; showRight();
      ctx.audio.tone('ok');
      ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text });
      await ctx.say(screen.feedback.correct);
      ctx.complete({ firstAttemptCorrect: resp.firstAttemptCorrect, attempts: resp.attempts });
    } else {
      opts[id].classList.add('bad'); opts[id].querySelector('.mark').innerHTML = ICON.retry;
      ctx.audio.tone('no');
      ctx.feedback({ kind: 'fix', title: ctx.ui.notQuite, text: ctx.line(screen.feedback.incorrect).text });
      await ctx.say(screen.feedback.incorrect);
      opts[id].classList.remove('bad'); opts[id].classList.add('dim');
      busy = false; setOpts(true);
    }
  }
  if (ctx.review) { state = 'resolved'; showRight(); ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text }); ctx.complete({}, { noFocus: true }); return; }
  (async () => { await ctx.say(screen.audio.intro); state = 'awaiting'; setOpts(true); })();
}

// ---- 2.6.3 reason sort ---------------------------------------------------------------------
export function reasonSort(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  if (!resp.order) store.saveResponse(screen.id, { order: shuffled(screen.choices.map(c => c.id)) });
  const SLOTS = screen.correctIds.length;
  const byId = Object.fromEntries(screen.choices.map(c => [c.id, c]));
  let placed = ctx.review ? screen.correctIds.slice() : (resp.placed || []).filter(id => byId[id]).slice(0, SLOTS);
  let locked = !!ctx.review, busy = false, dragId = null;

  const slotsEl = h('div', { class: 'slots' });
  const bankEl = h('div', { class: 'bank', role: 'group', 'aria-label': 'Reason cards' });
  const check = h('button', { class: 'btn primary', type: 'button', text: 'Check', disabled: true, onclick: () => doCheck() });
  const count = h('span', { class: 'note', 'aria-live': 'polite' });
  const box = h('div', { class: 'sort-box', role: 'group', 'aria-label': `${screen.boxLabel} Answer box, ${SLOTS} places.` }, h('h3', { text: screen.boxLabel }), slotsEl);
  ctx.el.append(h('div', { class: 'lay fill-cq fit-in' }, readAgain(ctx),
    h('section', { class: 'box col' }, h('p', { class: 'act-hint', text: 'Drag a card into the box, or tap it. Tap a card in the box to take it out.' }), box, bankEl, h('div', { class: 'row act-row' }, count, check))));

  function chip(id, where) {
    const c = byId[id], inSlot = where === 'slot';
    const b = h('button', { class: 'chip' + (inSlot ? ' placed' : ''), type: 'button', 'data-chip': id, 'data-where': where, draggable: locked ? null : 'true',
      'aria-label': inSlot ? `${c.label} In the answer box. Press to take it out.` : `${c.label} Press to put it in the answer box.` },
      c.pic ? h('span', { class: 'ic art' }, h('img', { src: cardFile(c.pic), alt: '', width: 640, height: 640, decoding: 'async' })) : h('span', { class: 'ic' }), h('span', { text: c.label }), inSlot ? h('span', { class: 'x', 'aria-hidden': 'true', html: locked ? ICON.check : ICON.close }) : null);
    if (locked) { if (inSlot) b.classList.add('good'); b.disabled = !inSlot; b.setAttribute('aria-disabled', 'true'); b.tabIndex = inSlot ? 0 : -1; return b; }
    b.addEventListener('click', () => (inSlot ? remove(id) : place(id)));
    b.addEventListener('dragstart', e => { dragId = id; try { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; } catch { /* ignore */ } });
    b.addEventListener('dragend', () => { dragId = null; box.classList.remove('over'); slotsEl.querySelectorAll('.slot.over').forEach(s => s.classList.remove('over')); });
    return b;
  }
  function render(focusId) {
    slotsEl.innerHTML = ''; bankEl.innerHTML = '';
    for (let i = 0; i < SLOTS; i++) {
      const slot = h('div', { class: 'slot', 'data-slot': String(i) }, placed[i] ? chip(placed[i], 'slot') : h('span', { class: 'slot-empty', 'aria-hidden': 'true', text: `Reason ${i + 1}` }));
      slotsEl.append(slot);
    }
    for (const id of resp.order) {
      if (placed.includes(id)) { bankEl.append(h('div', { class: 'chip ghosted', 'aria-hidden': 'true' }, h('span', { text: byId[id].label }))); continue; }
      const b = chip(id, 'bank');
      if (!locked && placed.length >= SLOTS) { b.disabled = true; b.title = 'The box is full. Take a card out first.'; }
      bankEl.append(b);
    }
    check.disabled = locked || busy || placed.length !== SLOTS;
    check.hidden = locked;
    count.textContent = locked ? '' : `${placed.length} of ${SLOTS} chosen`;
    ctx.setSub(`${placed.length}/${SLOTS}`);
    if (focusId) { const el = ctx.el.querySelector(`button[data-chip="${focusId}"]`) || (placed.length === SLOTS ? check : bankEl.querySelector('button:not(:disabled)')); if (el) el.focus({ preventScroll: true }); }
  }
  function persist() { store.saveResponse(screen.id, { placed: placed.slice() }); }
  function place(id) {
    if (locked || busy || placed.includes(id) || placed.length >= SLOTS) return;   // no duplicates, three places at most
    placed.push(id); persist(); ctx.clearFeedback();
    ctx.announce(`${byId[id].label} Placed. ${placed.length} of ${SLOTS} chosen.`);
    render(placed.length === SLOTS ? '__check' : null);
    if (placed.length === SLOTS) check.focus({ preventScroll: true }); else { const n = bankEl.querySelector('button:not(:disabled)'); if (n) n.focus({ preventScroll: true }); }
  }
  function remove(id) {
    if (locked || busy || !placed.includes(id)) return;
    placed = placed.filter(x => x !== id); persist(); ctx.clearFeedback();
    ctx.announce(`${byId[id].label} Taken out. ${placed.length} of ${SLOTS} chosen.`);
    render(id);
  }
  // drag and drop (pointer users); tap / Enter / Space do the same job
  box.addEventListener('dragover', e => { if (!dragId || locked) return; if (placed.includes(dragId) || placed.length < SLOTS) { e.preventDefault(); box.classList.add('over'); } });
  box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) box.classList.remove('over'); });
  box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('over'); const id = dragId; dragId = null; if (id && !placed.includes(id)) place(id); });
  bankEl.addEventListener('dragover', e => { if (dragId && placed.includes(dragId) && !locked) e.preventDefault(); });
  bankEl.addEventListener('drop', e => { e.preventDefault(); const id = dragId; dragId = null; if (id && placed.includes(id)) remove(id); });

  async function doCheck() {
    if (locked || busy || placed.length !== SLOTS) return;
    const correct = screen.correctIds.every(id => placed.includes(id));
    busy = true; check.disabled = true; ctx.stopVoice();
    store.recordAttempt(screen.id, null, placed.slice().sort().join('+'), correct);
    if (correct) {
      locked = true; render();
      ctx.audio.tone('ok');
      ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text });
      await ctx.say(screen.feedback.correct);
      busy = false;
      ctx.complete({ firstAttemptCorrect: resp.firstAttemptCorrect, attempts: resp.attempts });
    } else {
      ctx.audio.tone('no');
      ctx.feedback({ kind: 'fix', title: ctx.ui.notQuite, text: ctx.line(screen.feedback.incorrect).text });
      await ctx.say(screen.feedback.incorrect);
      busy = false; render();
    }
  }
  render();
  if (ctx.review) { ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text }); ctx.complete({}, { noFocus: true }); }
  else ctx.say(screen.audio.intro);
}

// ---- 2.6.4 A / B comparison ----------------------------------------------------------------
export function compare(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  const support = () => !!ctx.settings.transcriptSupport;
  const heard = new Set();
  const tried = new Set(resp.wrongIds || []);
  let state = 'intro', busy = false, failed = false, shown = false;

  const sceneEl = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const sc = ctx.makeScene(sceneEl.firstChild, screen.visual, { title: 'A colleague pushes a trolley along a corridor.' });
  const cards = {};
  for (const c of screen.choices) {
    const sp = h('button', { class: 'speaker-btn', type: 'button', 'aria-label': `Play warning ${c.id}`, disabled: true, onclick: () => play(c.id), html: ICON.sound });
    const status = h('span', { class: 'heard', 'aria-live': 'polite' });
    const tr = h('div', {});
    const pick = h('button', { class: 'btn primary', type: 'button', disabled: true, 'data-choice': c.id, text: `Choose ${c.id}`, onclick: () => choose(c.id) });
    cards[c.id] = { el: h('div', { class: 'ab' }, h('span', { class: 'letter', text: c.id }), sp, status, tr, pick), sp, status, tr, pick };
  }
  const hint = h('p', { class: 'act-hint', 'aria-live': 'polite', text: 'Listen to A and B first.' });
  const wordsBtn = h('button', { class: 'link-btn', type: 'button', hidden: true, text: 'Show the words (supported practice)', onclick: () => { store.saveResponse(screen.id, { supported: true }); showTranscripts(); refresh(); } });
  ctx.el.append(h('div', { class: 'lay lay-cmp fill-cq' }, h('div', { class: 'col' }, sceneEl),
    h('section', { class: 'col cmp-side fit-in' }, hint, h('div', { class: 'ab-row' }, cards.A.el, cards.B.el), wordsBtn)));

  const canAnswer = () => state === 'awaiting' && !busy && (heard.size === screen.choices.length || !!resp.supported && shown);
  function refresh() {
    for (const [id, c] of Object.entries(cards)) {
      c.sp.disabled = busy || state === 'intro';
      c.pick.disabled = !canAnswer() || tried.has(id);
      c.pick.hidden = state === 'resolved';
      c.status.textContent = heard.has(id) ? 'Heard' : '';
    }
    const ready = heard.size === screen.choices.length || (!!resp.supported && shown);
    if (state === 'awaiting') hint.textContent = ready ? 'Which one helps you act sooner?' : failed && !busy ? 'The sound did not play. Tap a speaker to try again.' : 'Listen to A and B first.';
    else if (state === 'resolved') hint.textContent = 'Tap a speaker to hear it again.';
    wordsBtn.hidden = !(state === 'awaiting' && !shown && !(resp.attempts) && (support() || failed));
  }
  function showTranscripts() {
    shown = true;
    for (const c of screen.choices) cards[c.id].tr.innerHTML = `<div class="transcript">“${markWords(ctx.line(screen.audio[c.id.toLowerCase()]).text, [screen.highlight])}”</div>`;
    if (resp.supported && !sceneEl.parentNode.querySelector('.sup-note')) wordsBtn.after(h('p', { class: 'note sup-note', text: ctx.ui.supportedNote }));
  }
  async function play(id) {
    if (busy || state === 'intro') return false;
    busy = true; refresh();
    cards[id].sp.classList.add('playing'); sc.talk('c', true);
    ctx.announce(`Warning ${id} is playing.`);
    const r = await ctx.say(screen.audio[id.toLowerCase()], { caption: false });
    cards[id].sp.classList.remove('playing'); sc.talk('c', false);
    busy = false;
    if (r.ok && !r.cancelled) heard.add(id);               // counts only when the clip finished
    else if (!r.cancelled) failed = true;
    refresh();
    return r.ok && !r.cancelled;
  }
  async function choose(id) {
    if (!canAnswer() || tried.has(id)) return;
    const correct = id === screen.correctId;
    busy = true; ctx.stopVoice();
    if (!correct) tried.add(id);
    store.recordAttempt(screen.id, null, id, correct, { wrongIds: [...tried], unaided: !resp.supported });
    showTranscripts();
    const text = ctx.line(screen.feedback.correct).text;
    if (correct) {
      state = 'resolved'; cards[id].el.classList.add('good'); refresh();
      ctx.audio.tone('ok');
      ctx.feedback({ kind: 'good', text });
      await ctx.say(screen.feedback.correct);
      busy = false; refresh();
      ctx.complete({ firstAttemptCorrect: resp.firstAttemptCorrect, attempts: resp.attempts, supported: !!resp.supported });
    } else {
      cards[id].el.classList.add('bad'); refresh();
      ctx.audio.tone('no');
      ctx.feedback({ kind: 'fix', title: ctx.ui.notQuite, text });
      await ctx.say(screen.feedback.incorrect);
      busy = false; refresh();
    }
  }
  ctx.setListen(async () => { if (state === 'intro' || busy) return; if (await play('A')) { await ctx.wait(350); await play('B'); } });

  if (ctx.review) {
    state = 'resolved'; heard.add('A'); heard.add('B');
    showTranscripts(); cards[screen.correctId].el.classList.add('good'); refresh();
    ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text });
    ctx.complete({}, { noFocus: true });
    return;
  }
  (async () => {
    refresh();
    await ctx.say(screen.audio.intro);
    state = 'awaiting'; refresh();
    if ((resp.attempts || 0) > 0) showTranscripts();
    await ctx.wait(400);
    if (await play('A')) { await ctx.wait(450); await play('B'); }
    refresh();
  })();
}
