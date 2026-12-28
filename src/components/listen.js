// Component 7: audio-first situation question (Stage 2.3).
// The warning is heard before any response. No transcript, caption or replay is
// offered before the first attempt (unless the audio failed, or the learner has
// switched on the clearly labelled transcript-support mode, which is logged as
// supported practice). One replay is allowed after the first attempt.
import { h, esc, shuffled, markWords } from '../engine/dom.js';
import { sceneMarkup } from '../engine/motion.js';
import { scene as sceneSpec } from '../content/scenes.js';
import { ICON } from '../art/icons.js';

const speakerBtn = (label, onclick) => h('button', { class: 'speaker-btn', type: 'button', 'aria-label': label, onclick, html: ICON.sound });

// ---- 2.3.1 game instruction ------------------------------------------------------
export function listenIntro(ctx) {
  const { screen } = ctx;
  const steps = [['ear', 'You will hear eight warnings.'], ['wave', 'Listen for the important word.'], ['hand', 'Choose the picture that shows what to do.']]
    .map(([ic, text]) => h('li', { class: 'step' }, h('span', { html: ICON[ic] }), text));
  const demoSpeaker = h('div', { class: 'speaker' }, h('span', { class: 'speaker-btn demo', 'aria-hidden': 'true', html: ICON.sound }), h('div', { class: 'speaker-txt' }, h('b', { text: 'Listen' }), h('span', { text: 'The warning plays once.' })));
  const cards = h('div', { class: 'pic-grid', 'aria-hidden': 'true' }, [1, 2, 3, 4].map(n => h('div', { class: 'pic-opt blank' }, h('span', { class: 'num', text: String(n) }), h('span', { class: 'q', html: ICON.hand }))));
  ctx.el.append(h('div', { class: 'lay lay-intro' },
    h('section', { class: 'box col' }, demoSpeaker, h('ol', { class: 'steps' }, steps)),
    h('section', { class: 'box' }, h('p', { class: 'act-hint', text: 'Four pictures. One shows what to do.' }), cards)));
  ctx.setSub('0/8');
  const run = async () => {
    steps.forEach(s => s.classList.remove('on'));
    const p = ctx.say(screen.audio.intro);
    steps[0].classList.add('on');
    await Promise.race([p, ctx.wait(2300)]); steps[1].classList.add('on');
    await Promise.race([p, ctx.wait(2300)]); steps[2].classList.add('on');
    await p;
    steps.forEach(s => s.classList.add('on'));
    ctx.complete({}, { title: 'Ready to listen?', text: 'The first warning plays when you continue.', label: 'Start' });
  };
  ctx.setListen(run);
  run();
}

// ---- 2.3.2 – 2.3.9 listening rounds ------------------------------------------------
export function listen(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  // Positions are shuffled once and kept (stable choice IDs, stable layout on reload).
  if (!resp.order) store.saveResponse(screen.id, { order: shuffled(screen.choices.map(c => c.id)) });
  const warn = ctx.line(screen.audio.warning);
  const support = () => !!ctx.settings.transcriptSupport;
  let state = 'intro';            // intro → playing → awaiting → reviewing → resolved
  let busy = false, audioFailed = false;
  const tried = new Set(resp.wrongIds || []);

  const sceneEl = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const chip = h('div', { class: 'scene-chip', hidden: true });   // used for "Safe action" only: the round number is in the instruction bar
  sceneEl.append(chip);
  ctx.makeScene(sceneEl.firstChild, screen.visual, { title: screen.title });
  const speaker = speakerBtn('Play the warning', () => replay());
  const spTitle = h('b', {}), spHint = h('span', {});
  const transcript = h('div', { 'aria-live': 'polite' });
  const wordsBtn = h('button', { class: 'link-btn', type: 'button', hidden: true, text: 'Show the words (supported practice)', onclick: () => { markSupported(); revealTranscript(); wordsBtn.hidden = true; } });
  const grid = h('div', { class: 'pic-grid', role: 'group', 'aria-label': 'Action pictures' });
  const cards = {};
  resp.order.forEach((id, i) => {
    const c = screen.choices.find(x => x.id === id);
    const b = h('button', { class: 'pic-opt', type: 'button', disabled: true, 'aria-label': `Picture ${i + 1}: ${c.alt}`, 'data-choice': id, html: sceneMarkup(sceneSpec(c.art)) + `<span class="num">${i + 1}</span><span class="mark"></span>`, onclick: () => choose(id) });
    cards[id] = b; grid.append(b);
  });
  ctx.el.append(h('div', { class: 'lay lay-listen' },
    h('div', { class: 'col' }, sceneEl, h('section', { class: 'box col' }, h('div', { class: 'speaker' }, speaker, h('div', { class: 'speaker-txt' }, spTitle, spHint)), transcript, wordsBtn)),
    h('section', { class: 'box' }, grid)));
  ctx.setSub(`${screen.round}/${screen.of}`);

  const setCards = on => { for (const [id, b] of Object.entries(cards)) b.disabled = !on || tried.has(id); };
  const mark = (id, cls, icon) => { cards[id].classList.add(cls); cards[id].querySelector('.mark').innerHTML = icon; };
  function revealTranscript() {
    transcript.innerHTML = `<div class="transcript"><small>The warning</small>“${markWords(warn.text, screen.keywords || [])}”</div>${resp.supported ? `<p class="note" style="margin-top:8px">${esc(ctx.ui.supportedNote)}</p>` : ''}`;
  }
  function markSupported() { if (!resp.supported) store.saveResponse(screen.id, { supported: true }); }

  function refresh() {
    const attempts = resp.attempts || 0, used = resp.replaysUsed || 0;
    let can = false, title = 'Listen…', hint = 'The warning is playing.';
    if (state === 'intro') { title = 'Get ready'; hint = 'The warning will play once.'; }
    else if (state === 'resolved') { can = true; title = 'Listen again'; hint = 'Tap to hear the warning.'; }
    else if (state === 'awaiting' && attempts === 0) {
      can = audioFailed || support();
      title = audioFailed ? 'Play the warning' : 'Choose the action';
      hint = audioFailed ? 'The sound did not play. Tap to try again.' : can ? 'Replay is on in transcript support mode.' : 'Tap the picture that shows what to do.';
    } else if (state === 'awaiting') {
      can = used < 1 || support();
      title = can ? 'Listen again' : 'Replay used';
      hint = can ? 'You can replay the warning once.' : 'Choose the action.';
    } else if (state === 'reviewing') { title = 'Listen…'; hint = ''; }
    speaker.disabled = !can || busy;
    speaker.setAttribute('aria-label', can ? 'Play the warning again' : 'Warning speaker');
    spTitle.textContent = title; spHint.textContent = hint;
    wordsBtn.hidden = !(state === 'awaiting' && attempts === 0 && (support() || audioFailed) && !transcript.firstChild);
  }

  async function playWarning() {
    speaker.classList.add('playing');
    ctx.announce('The warning is playing.');
    const r = await ctx.say(screen.audio.warning, { caption: false });
    speaker.classList.remove('playing');
    audioFailed = !r.ok && !r.cancelled;
    return r;
  }

  async function replay() {
    if (busy || state === 'intro' || state === 'playing' || state === 'reviewing') return;
    const attempts = resp.attempts || 0;
    if (state === 'awaiting') {
      if (attempts === 0) { if (!(audioFailed || support())) return; if (!audioFailed) markSupported(); }
      else {
        if ((resp.replaysUsed || 0) >= 1 && !support()) return;
        if ((resp.replaysUsed || 0) >= 1) markSupported();
        store.saveResponse(screen.id, { replaysUsed: (resp.replaysUsed || 0) + 1 });
      }
    }
    busy = true; setCards(false); refresh();
    await playWarning();
    busy = false; if (state === 'awaiting') setCards(true); refresh();
  }

  // Safe-action animation: the safe picture replaces the scene and the figure moves
  // into the safe pose. The hazardous options are never animated.
  async function playSafe(instant) {
    const over = h('div', { class: 'scene-host safe-layer' });
    sceneEl.append(over);
    const sc2 = ctx.makeScene(over, screen.safeAnim, { title: 'The safe action' });
    // widen the 4:3 card framing to the 16:9 scene so the figure is not cropped
    const safeSpec = sceneSpec(screen.safeAnim);
    if (!safeSpec.frames) {
      const [vx, vy, vw, vh] = safeSpec.view || [0, 0, 1920, 1080];
      const w16 = Math.min(1920, Math.max(vw, vh * 16 / 9));
      sc2.setView([Math.max(0, Math.min(1920 - w16, vx - (w16 - vw) / 2)), vy, w16, vh]);
    }
    chip.textContent = 'Safe action'; chip.hidden = false;
    const p = sc2.get('p'), end = p && p.pose;
    const animate = !instant && !ctx.reduced && (p || safeSpec.frames);
    if (animate && p) sc2.set('p', { pose: 'stand' });
    if (!animate) { over.style.transition = 'none'; over.classList.add('on'); return; }
    requestAnimationFrame(() => over.classList.add('on'));
    await ctx.wait(650);
    if (p) await sc2.tween('p', { pose: end }, 850);
    await ctx.wait(450);
  }

  async function choose(id) {
    if (state !== 'awaiting' || busy || tried.has(id)) return;
    const correct = id === screen.correctId;
    state = correct ? 'resolved' : 'reviewing'; busy = true;
    setCards(false); ctx.stopVoice(); refresh();
    if (!correct) tried.add(id);
    store.recordAttempt(screen.id, null, id, correct, { wrongIds: [...tried], unaided: !resp.supported });
    revealTranscript(); wordsBtn.hidden = true;
    if (correct) {
      mark(id, 'good', ICON.check);
      for (const [k, b] of Object.entries(cards)) if (k !== id) b.classList.add('dim');
      ctx.audio.tone('ok');
      ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text });
      await ctx.say(screen.feedback.correct);
      await playSafe(false);
      busy = false; refresh();
      ctx.complete({ firstAttemptCorrect: resp.firstAttemptCorrect, attempts: resp.attempts, supported: !!resp.supported });
    } else {
      mark(id, 'bad', ICON.retry);
      ctx.audio.tone('no');
      ctx.feedback({ kind: 'fix', title: ctx.ui.notQuite, text: ctx.line(screen.feedback.incorrect).text });
      await ctx.say(screen.feedback.incorrect);
      cards[id].classList.remove('bad'); cards[id].classList.add('dim');
      state = 'awaiting'; busy = false; setCards(true); refresh();
    }
  }

  ctx.setListen(() => replay());

  if (ctx.review) {
    // Completed earlier: show the answered state for review; earlier attempt data is kept.
    state = 'resolved';
    revealTranscript();
    mark(screen.correctId, 'good', ICON.check);
    for (const [k, b] of Object.entries(cards)) if (k !== screen.correctId) b.classList.add('dim');
    playSafe(true);
    refresh();
    ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text });
    ctx.complete({}, { noFocus: true });
    return;
  }
  (async () => {
    refresh();
    if ((resp.attempts || 0) > 0) revealTranscript();     // resumed mid-round after a reload
    await ctx.wait(900);
    state = 'playing'; refresh();
    await playWarning();
    state = 'awaiting'; setCards(true); refresh();
    if (audioFailed) ctx.announce('The sound did not play. Use the speaker button to try again.');
    else ctx.announce('Choose the picture that shows what to do.');
  })();
}
