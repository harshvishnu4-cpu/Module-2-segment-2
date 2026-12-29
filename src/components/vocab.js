// Component 4 (+5, 6): vocabulary hub, card detail, listen-and-say, and
// audio-first matching for the Warning Word Game (2.2.1 – 2.2.9).
import { h, esc, shuffled } from '../engine/dom.js';
import { sceneMarkup } from '../engine/motion.js';
import { scene as sceneSpec } from '../content/scenes.js';
import { WORDS, SCREEN_BY_ID } from '../content/segment2.js';
import { PICTO, ICON } from '../art/icons.js';
import { createRecorder } from './recorder.js';

const wordOf = id => WORDS.find(w => w.id === id);
const tick = () => h('span', { class: 'tick', html: ICON.check });
const speakerBtn = (label, onclick) => h('button', { class: 'speaker-btn', type: 'button', 'aria-label': label, onclick, html: ICON.sound });

// "Watch out / Look out" may only break after the slash, so it never takes more than two lines
const noOrphanSlash = t => (t.includes(' / ') ? t.split(' / ').map(x => x.replace(/ /g, '\u00A0')).join('\u00A0/ ') : t);
// a Listen button with the words on it, so the whole pill can be tapped
const listenPill = (ctx, id, label) => { const b = h('button', { class: 'say-listen', type: 'button', 'aria-label': label, onclick: () => playAll(ctx, [id], b), html: ICON.sound }, h('span', { text: ctx.line(id).text })); return b; };

async function playAll(ctx, ids, btn) {
  if (btn) btn.classList.add('playing');
  let last = { ok: true };
  for (const id of ids) { last = await ctx.say(id); if (last.cancelled) break; }
  if (btn) btn.classList.remove('playing');
  return last;
}

// ---- 2.2.1 hub -----------------------------------------------------------------
export function vocabHub(ctx) {
  const { screen, store } = ctx;
  const seen = w => store.isComplete(w.screenId);
  const count = () => WORDS.filter(seen).length;
  const grid = h('div', { class: 'hub-grid' });
  for (const w of WORDS) {
    grid.append(h('button', { class: 'vcard' + (seen(w) ? ' seen' : ''), type: 'button', 'aria-label': `${w.say}${seen(w) ? ', explored' : ''}`, onclick: () => ctx.goTo(w.screenId) },
      tick(), h('span', { html: PICTO[w.pictogram] }), h('b', { text: w.word })));
  }
  const nextCard = WORDS.find(w => !seen(w));
  const foot = h('div', { class: 'hub-foot row center' }, h('span', { text: `${count()} of 6 cards explored` }),
    nextCard ? h('button', { class: 'btn ghost', type: 'button', text: 'Open the next card', onclick: () => ctx.goTo(nextCard.screenId) }) : null);
  ctx.el.append(h('div', { class: 'hub' }, h('div', { class: 'hub-bg', html: sceneMarkup(sceneSpec(screen.visual)).replace('xMidYMid meet', 'none') }), grid, foot));
  ctx.setSub(`${count()}/6`);
  if (count() === WORDS.length) ctx.complete({ explored: 6 }, { title: 'All six cards explored', text: 'Next, say the warning words.' });
  else if (!store.response(screen.id).introHeard) ctx.say(screen.audio.intro).then(r => { if (r.ok) store.saveResponse(screen.id, { introHeard: true }); });
}

// ---- 2.2.2 – 2.2.7 card detail -----------------------------------------------------
export function vocabCard(ctx) {
  const { screen, store } = ctx;
  const w = wordOf(screen.wordId);
  const panes = h('div', { class: 'panes' + (w.back.length > 1 ? ' two' : '') }, w.back.map(b => h('div', { class: 'pane', html: sceneMarkup(sceneSpec(b)) })));
  const flip = h('button', { class: 'flip' + (w.back.length > 1 ? ' two' : ''), type: 'button', 'aria-label': `${w.say} card. Shows the picture side after you listen.`, disabled: true },
    h('span', { class: 'flip-in' },
      h('span', { class: 'flip-face flip-front' }, h('span', { html: PICTO[w.pictogram] }), h('b', { text: w.word })),
      h('span', { class: 'flip-face flip-back' }, panes)));
  // one Listen button per recording, as on the say card (2.2.8); each lights up while its own words play
  const listenBtns = w.audio.map(a => listenPill(ctx, a, `Listen: ${ctx.line(a).text}`));
  const meaning = h('p', { class: 'meaning wait', 'aria-live': 'polite', text: 'Listen to the warning…' });
  const nextW = WORDS.find(x => x.id !== w.id && !store.isComplete(x.screenId));
  // the way forward is the dark button: the next card while there is one, then back to the cards
  const backBtn = h('button', { class: 'btn ' + (nextW ? 'ghost' : 'primary'), type: 'button', text: 'Back to cards', onclick: () => ctx.goTo(screen.hub), hidden: true });
  const nextBtn = h('button', { class: 'btn primary', type: 'button', text: 'Next card', hidden: true, onclick: () => ctx.goTo((WORDS.find(x => x.id !== w.id && !store.isComplete(x.screenId)) || {}).screenId || screen.hub) });
  ctx.el.append(h('div', { class: 'lay lay-word fill-cq' + (w.back.length > 1 ? ' two' : '') }, h('div', { class: 'col' }, flip),
    h('section', { class: 'box col word-box' },
      h('div', { class: 'word-main' }, h('b', { class: 'word-name', text: noOrphanSlash(w.word) }), meaning, h('div', { class: 'say-spk' }, listenBtns)),
      h('div', { class: 'row' }, backBtn, nextBtn))));

  function reveal() {
    flip.classList.add('flipped'); flip.disabled = false;
    meaning.textContent = w.meaning.split(' – ')[1];   // the word itself is the heading above it
    meaning.classList.remove('wait');
    backBtn.hidden = false; nextBtn.hidden = !nextW;
    store.addUnique('exposedWordIds', w.id);
    ctx.complete({ wordId: w.id }, { silent: true });
  }
  async function play() {
    let r = { ok: true };
    for (const [i, a] of w.audio.entries()) { r = await playAll(ctx, [a], listenBtns[i]); if (r.cancelled) break; }
    // audio first, then the back of the card (text fallback still reveals the meaning)
    if (!flip.classList.contains('flipped') && !r.cancelled) reveal();
  }
  flip.addEventListener('click', () => { if (flip.classList.contains('revealed-once') || flip.classList.contains('flipped')) { flip.classList.add('revealed-once'); flip.classList.toggle('flipped'); } });
  ctx.setListen(play);
  ctx.setSub(w.say);
  if (ctx.review) { reveal(); } else ctx.wait(350).then(play);
}

// ---- 2.2.8 listen and say (six subrounds) -------------------------------------------
export function vocabSay(ctx) {
  const { screen, store } = ctx;
  const rounds = screen.subrounds;
  const done = r => !!store.round(screen.id, r.id).completed;
  let cur = Math.max(0, rounds.findIndex(r => !done(r)));
  if (rounds.every(done)) cur = 0;
  const strip = h('div', { class: 'said-list' });
  const host = h('div', { class: 'say-host' });
  ctx.el.append(h('div', { class: 'col say-wrap fill' }, strip, host));
  let introDone = !!store.response(screen.id).introHeard;

  function renderStrip() {
    strip.innerHTML = '';
    rounds.forEach((r, i) => {
      const w = wordOf(r.wordId);
      strip.append(h('button', { class: 'vcard small' + (done(r) ? ' seen' : '') + (i === cur ? ' cur' : ''), type: 'button', 'aria-label': `${w.say}${done(r) ? ', said' : ''}`, 'aria-current': i === cur ? 'true' : null, onclick: () => { cur = i; renderRound(); } },
        tick(), h('span', { html: PICTO[w.pictogram] }), h('b', { text: noOrphanSlash(w.say) })));
    });
    const n = rounds.filter(done).length;
    ctx.setSub(`${n}/6`);
  }

  function renderRound() {
    ctx.stopVoice();
    ctx.narratorToStart();   // a new word: the narrator shows “Listen to the word…” again, not the line about the last recording
    renderStrip();
    const r = rounds[cur], w = wordOf(r.wordId);
    host.innerHTML = '';
    const btns = w.audio.map(a => listenPill(ctx, a, `Listen to the example: ${ctx.line(a).text}`));
    const card = [h('span', { class: 'say-pic', html: PICTO[w.pictogram] }), h('b', { class: 'say-word', text: noOrphanSlash(w.word) }), h('div', { class: 'say-spk' }, btns)];
    const nextBtn = h('button', { class: 'btn primary say-next', type: 'button', hidden: true });
    const rec = createRecorder(ctx, {
      maxSeconds: screen.recorder.maxSeconds, prompt: `Say: ${w.say}`,
      onSubmit: async res => {
        const first = !done(r);
        store.saveResponse(screen.id, { mode: res.mode, attempts: res.attempts, completed: true, selfCompared: true }, r.id);
        store.addUnique('spokenWordIds', w.id);
        renderStrip();
        const fb = ctx.line(screen.audio.feedback).text;
        ctx.feedback({ kind: 'info', title: w.say, text: fb });
        if (first && rounds.filter(done).length === 1) await ctx.say(screen.audio.feedback);
        // the example's words are already on the card, beside its speaker, so no second copy under the card
        rec.setCompare({ label: 'Example', lines: w.audio, onReplay: n => store.saveResponse(screen.id, { modelReplays: n }, r.id) });
        const remaining = rounds.findIndex(x => !done(x));
        if (remaining === -1) { nextBtn.hidden = true; ctx.complete({ rounds: 6 }); }
        else { nextBtn.hidden = false; nextBtn.textContent = 'Next word'; nextBtn.onclick = () => { cur = remaining; ctx.clearFeedback(); renderRound(); }; }
      }
    });
    rec.frame.classList.add('card', 'fit-in');
    rec.frame.prepend(...card);
    // On this card the answer bar comes first and its row of buttons follows it (in the page order too, so Tab matches what is seen).
    // "Next word" joins that row, at its right end, instead of sitting in a row of its own under the card.
    rec.stack.append(rec.tip);
    rec.tip.append(nextBtn);
    host.append(rec.el);
    (async () => {
      rec.lock(true);
      if (!introDone) { const res = await ctx.say(screen.audio.intro); introDone = true; if (res.ok) store.saveResponse(screen.id, { introHeard: true }); }
      await playAll(ctx, w.audio, null);
      rec.lock(false);
    })();
  }
  ctx.setListen(() => playAll(ctx, wordOf(rounds[cur].wordId).audio, null));
  renderRound();
  if (rounds.every(done)) ctx.complete({ rounds: 6 }, { silent: true });
}

// ---- 2.2.9 match the warning with the action (six subrounds) -------------------------
export function vocabMatch(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  // random round order without repeats + card positions, fixed once and kept on reload
  if (!resp.order) store.saveResponse(screen.id, { order: shuffled(screen.subrounds.map(r => r.id)), positions: shuffled(screen.choices.map(c => c.id)) });
  const order = resp.order.map(id => screen.subrounds.find(r => r.id === id));
  const done = r => !!store.round(screen.id, r.id).completed;
  let cur = order.findIndex(r => !done(r));
  const speaker = speakerBtn('Play the warning', () => play());
  const spTxt = h('div', { class: 'speaker-txt' }, h('b', { text: 'Listen' }), h('span', { text: 'Tap to hear the warning again.' }));
  const grid = h('div', { class: 'pic-grid six', role: 'group', 'aria-label': 'Action pictures' });
  const transcript = h('div', {});
  const nextBtn = h('button', { class: 'btn primary', type: 'button', hidden: true, text: 'Next warning' });
  ctx.el.append(h('div', { class: 'lay lay-match fill-cq' },
    h('section', { class: 'box col' }, h('div', { class: 'speaker' }, speaker, spTxt), transcript, h('div', { class: 'row' }, nextBtn)),
    h('section', { class: 'box match-pics' }, h('p', { class: 'act-hint', text: 'Tap the picture that shows what to do.' }), grid)));
  const cards = {};
  resp.positions.forEach((id, i) => {
    const c = screen.choices.find(x => x.id === id);
    const b = h('button', { class: 'pic-opt', type: 'button', 'aria-label': `Picture ${i + 1}`, 'data-choice': id, html: sceneMarkup(sceneSpec(c.art)) + `<span class="num">${i + 1}</span><span class="mark"></span>`, onclick: () => choose(id) });
    cards[id] = b; grid.append(b);
  });
  let busy = false, introDone = !!resp.introHeard;

  const setCards = (enabled) => { for (const b of Object.values(cards)) b.disabled = !enabled; };
  async function play() { speaker.classList.add('playing'); const r = await ctx.say(order[cur].audio, { caption: false }); speaker.classList.remove('playing'); return r; }

  function summary() {
    ctx.setSub('6/6');
    transcript.innerHTML = ''; nextBtn.hidden = true; speaker.disabled = true;
    spTxt.firstChild.textContent = 'All six matched'; spTxt.lastChild.textContent = 'Each picture shows its warning word.';
    for (const [id, b] of Object.entries(cards)) {
      const w = wordOf(id);
      b.disabled = true; b.className = 'pic-opt good'; b.querySelector('.mark').innerHTML = ICON.check;
      b.querySelector('.num').textContent = w.say; b.setAttribute('aria-label', `${w.say}: matched`);
    }
  }

  async function round() {
    if (cur === -1) { summary(); ctx.complete({ rounds: 6 }); return; }
    const r = order[cur];
    ctx.setSub(`${order.filter(done).length + 1}/6`);
    transcript.innerHTML = ''; nextBtn.hidden = true;
    for (const b of Object.values(cards)) { b.className = 'pic-opt'; b.querySelector('.mark').innerHTML = ''; }
    setCards(false);
    if (!introDone) { const res = await ctx.say(screen.audio.intro); introDone = true; if (res.ok) store.saveResponse(screen.id, { introHeard: true }); }
    await ctx.wait(250);
    const res = await play();
    if (!res.ok && !res.cancelled) transcript.append(h('p', { class: 'note warn', text: 'The sound did not play. Tap the speaker to try again.' }));
    setCards(true);
    void r;
  }

  async function choose(id) {
    if (busy || cur === -1) return;
    const r = order[cur], w = wordOf(r.wordId);
    const correct = id === r.correctId;
    busy = true; setCards(false);
    store.recordAttempt(screen.id, r.id, id, correct);
    if (correct) {
      cards[id].classList.add('good'); cards[id].querySelector('.mark').innerHTML = ICON.check;
      for (const [k, b] of Object.entries(cards)) if (k !== id) b.classList.add('dim');
      transcript.innerHTML = `<div class="transcript"><small>The warning</small>${esc(`“${ctx.line(r.audio).text}”`)}</div>`;
      ctx.audio.tone('ok');
      ctx.feedback({ kind: 'good', text: ctx.line(r.feedback).text });
      await ctx.say(r.feedback);
      cur = order.findIndex(x => !done(x));
      nextBtn.hidden = false; nextBtn.textContent = cur === -1 ? 'See all six' : 'Next warning';
      nextBtn.onclick = () => { ctx.clearFeedback(); busy = false; round(); };
      nextBtn.focus({ preventScroll: true });
      void w;
    } else {
      cards[id].classList.add('bad'); cards[id].querySelector('.mark').innerHTML = ICON.retry;
      ctx.audio.tone('no');
      ctx.feedback({ kind: 'fix', title: ctx.ui.notQuite, text: ctx.line(screen.feedback.incorrect).text });
      await ctx.say(screen.feedback.incorrect);
      await play();
      cards[id].classList.remove('bad'); cards[id].classList.add('dim');
      busy = false; setCards(true);
    }
  }
  ctx.setListen(() => { if (cur !== -1 && !busy) play(); });
  round();
}
