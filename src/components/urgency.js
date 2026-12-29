// Component 8: urgency question (Stage 2.4) + the activity intro (2.4.1) and the
// three-clue cards (2.4.8).
// Pair scenes share one scene spec, so both screens of a pair start visually
// identical: the hazard layer is hidden and nothing is colour-coded. Urgency is
// carried by the audio only. After the first response the hazard and transcript
// are revealed; the safe response animation plays only for the correct level.
import { h, esc } from '../engine/dom.js';
import { CLUES, URGENCY_LEVELS } from '../content/segment2.js';
import { ICON } from '../art/icons.js';
import { cardFile } from '../content/scenes.js';

// speaker: who gives the warning (a voice marker shows there while it plays; null = the
// wall loudspeaker). reveal(): show the relevant danger. resolve(): the safe response for
// the correct level. Both come from the supplied feedback frames.
const FULL = [0, 0, 1920, 1080];
const SCRIPTS = {
  pantryCalm: {
    speaker: 'colleague',
    async reveal({ sc }) { await sc.show('calm', 600); },
    async resolve({ sc }) { await sc.tweenView([150, 84, 1770, 996], 1600); }
  },
  pantryUrgent: {
    speaker: 'colleague',
    async reveal({ sc }) { await sc.show('urgent', 250); },
    async resolve({ sc }) { await sc.tweenView([0, 84, 1770, 996], 900); }
  },
  doorCalm: {
    speaker: 'colleague',
    async reveal() { /* the step is already in view; nothing else to reveal */ },
    async resolve({ sc }) { await sc.show('step', 700); await sc.tweenView([150, 84, 1770, 996], 1400); }
  },
  doorUrgent: {
    speaker: 'colleague',
    async reveal({ sc }) { await sc.show('beam', 250); },
    async resolve({ sc }) { await sc.tweenView([150, 30, 1770, 996], 900); }
  },
  drillCalm: {
    speaker: null,
    async reveal() { /* no immediate danger to reveal */ },
    async resolve({ sc }) { await sc.tweenView([150, 84, 1770, 996], 1800); }      // the avatar carries on along the corridor
  },
  fireUrgent: {
    speaker: 'colleague',
    async reveal({ sc }) { await sc.show('fire', 300); },
    async resolve({ sc }) { await sc.tweenView([360, 60, 1560, 878], 1000); }     // towards the exit door
  },
  cableCalm: {
    speaker: 'colleague',
    async reveal({ sc }) { await sc.tweenView(FULL, 1100); },                      // the camera pulls back: the cable comes into view
    async resolve({ sc }) { await sc.tweenView([0, 130, 1600, 900], 1500); }
  },
  shelfUrgent: {
    speaker: 'colleague',
    async reveal({ sc }) { await sc.show('fall', 250); },
    async resolve({ sc }) { await sc.tweenView([0, 60, 1760, 990], 900); }
  }
};

const levelButton = (lv, attrs = {}) => h('button', { class: 'opt', type: 'button', 'data-choice': lv.id, ...attrs },
  h('span', { class: 'badge', text: lv.id }), h('span', { class: 'opt-ico art' }, h('img', { src: cardFile(lv.pic), alt: '', width: 640, height: 640, decoding: 'async' })), h('span', { text: lv.label }), h('span', { class: 'mark' }));

// ---- 2.4.1 activity introduction -------------------------------------------------
export function urgencyIntro(ctx) {
  const { screen } = ctx;
  const sceneEl = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const sc = ctx.makeScene(sceneEl.firstChild, 'urgency_intro', { title: 'The narrator' });
  const rows = URGENCY_LEVELS.map(lv => levelButton(lv, { disabled: true, tabindex: '-1' }));
  rows.forEach(r => r.classList.add('demo'));
  ctx.el.append(h('div', { class: 'lay lay-ask fill-cq' }, h('div', { class: 'col ask-left' }, sceneEl,
    h('section', { class: 'box ask-box fit-in' }, h('div', { class: 'speaker' }, h('span', { class: 'speaker-btn demo', 'aria-hidden': 'true', html: ICON.sound }), h('div', { class: 'speaker-txt' }, h('b', { text: 'Listen to each voice' }), h('span', { text: 'Then choose one of these three answers.' }))))),
    h('section', { class: 'box col ask-answers fit-in' }, h('p', { class: 'act-hint', text: 'You will use these three answers each time.' }), h('div', { class: 'opts', role: 'list' }, rows))));
  const run = async () => {
    rows.forEach(r => r.classList.remove('on'));
    sc.talk('narrator', true);
    const p = ctx.say(screen.audio.intro);
    for (const r of rows) { await Promise.race([p, ctx.wait(2100)]); r.classList.add('on'); }
    await p;
    sc.talk('narrator', false);
    rows.forEach(r => r.classList.add('on'));
    ctx.complete({}, { title: 'Ready?', text: 'Listen carefully to each voice.', label: 'Start' });
  };
  ctx.setListen(run);
  run();
}

// ---- urgency question ----------------------------------------------------------------
export function urgency(ctx) {
  const { screen, store } = ctx;
  const resp = store.response(screen.id);
  const script = SCRIPTS[screen.script];
  const warn = ctx.line(screen.audio.warning);
  const support = () => !!ctx.settings.transcriptSupport;
  let state = 'intro';          // intro → playing → awaiting → reviewing → resolved
  let busy = false, audioFailed = false, revealed = false;
  const tried = new Set(resp.wrongIds || []);

  const sceneEl = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const sc = ctx.makeScene(sceneEl.firstChild, screen.visual, { title: 'A workplace scene' });
  const api = { sc, wait: ctx.wait };
  const speaker = h('button', { class: 'speaker-btn', type: 'button', 'aria-label': 'Play the warning', disabled: true, onclick: () => replay(), html: ICON.sound });
  const spTitle = h('b', {}), spHint = h('span', {});
  const transcript = h('div', { class: 'ask-words', 'aria-live': 'polite' });
  const wordsBtn = h('button', { class: 'link-btn', type: 'button', hidden: true, text: 'Show the words (supported practice)', onclick: () => { if (!resp.supported) store.saveResponse(screen.id, { supported: true }); revealTranscript(); wordsBtn.hidden = true; } });
  const opts = {};
  const optRow = h('div', { class: 'opts', role: 'group', 'aria-label': 'How quickly should you act?' }, screen.choices.map(lv => (opts[lv.id] = levelButton(lv, { disabled: true, onclick: () => choose(lv.id) }))));
  ctx.el.append(h('div', { class: 'lay lay-ask fill-cq' }, h('div', { class: 'col ask-left' }, sceneEl,
    // the voice sits under the picture; once the learner has answered, its words appear beside the speaker
    h('section', { class: 'box ask-box fit-in' }, h('div', { class: 'speaker' }, speaker, h('div', { class: 'speaker-txt' }, spTitle, spHint)), transcript, wordsBtn)),
    h('section', { class: 'box col ask-answers fit-in' }, h('p', { class: 'act-hint', text: 'Choose one answer.' }), optRow)));

  const setOpts = on => { for (const [id, b] of Object.entries(opts)) b.disabled = !on || tried.has(id); };
  function revealTranscript() {
    transcript.innerHTML = `<div class="transcript"><small>The warning</small>“${esc(warn.text)}”</div>${resp.supported ? `<p class="note" style="margin-top:8px">${esc(ctx.ui.supportedNote)}</p>` : ''}`;
  }
  function refresh() {
    const attempts = resp.attempts || 0;
    let can = false, title = 'Listen…', hint = 'The warning is playing.';
    if (state === 'intro') { title = 'Get ready'; hint = 'Listen to the voice.'; }
    else if (state === 'awaiting' || state === 'resolved') {
      can = true;
      title = audioFailed ? 'Play the warning' : 'Listen again';   // the question itself is in the bar at the top
      hint = audioFailed ? 'The sound did not play. Tap to try again.' : 'Tap to hear the voice.';
    } else if (state === 'reviewing') { hint = ''; }
    speaker.disabled = !can || busy;
    spTitle.textContent = title; spHint.textContent = hint;
    wordsBtn.hidden = !(state === 'awaiting' && attempts === 0 && (support() || audioFailed) && !transcript.firstChild);
  }

  async function playWarning() {
    speaker.classList.add('playing');
    if (script.speaker) sc.talk(script.speaker, true); else sc.spin('speaker', true);
    ctx.announce('The warning is playing.');
    const r = await ctx.say(screen.audio.warning, { caption: false });
    if (script.speaker) sc.talk(script.speaker, false); else sc.spin('speaker', false);
    speaker.classList.remove('playing');
    audioFailed = !r.ok && !r.cancelled;
    return r;
  }
  async function replay() {
    if (busy || (state !== 'awaiting' && state !== 'resolved')) return;
    if (state === 'awaiting') store.saveResponse(screen.id, { replaysUsed: (resp.replaysUsed || 0) + 1 });
    busy = true; setOpts(false); refresh();
    await playWarning();
    busy = false; if (state === 'awaiting') setOpts(true); refresh();
  }
  async function reveal() { if (revealed) return; revealed = true; revealTranscript(); wordsBtn.hidden = true; await script.reveal(api); }

  async function choose(id) {
    if (state !== 'awaiting' || busy || tried.has(id)) return;
    const correct = id === screen.correctId;
    const first = !(resp.attempts);
    state = correct ? 'resolved' : 'reviewing'; busy = true;
    setOpts(false); ctx.stopVoice(); refresh();
    if (!correct) tried.add(id);
    store.recordAttempt(screen.id, null, id, correct, { wrongIds: [...tried], unaided: !resp.supported });
    const fbText = ctx.line(screen.feedback.correct).text;
    if (correct) {
      opts[id].classList.add('good'); opts[id].querySelector('.mark').innerHTML = ICON.check;
      for (const [k, b] of Object.entries(opts)) if (k !== id) b.classList.add('dim');
      ctx.audio.tone('ok');
      ctx.feedback({ kind: 'good', text: fbText });
      await reveal();
      if (first) await ctx.say(screen.feedback.correct);     // already heard as coaching after a wrong first try
      await script.resolve(api);
      busy = false; refresh();
      ctx.complete({ firstAttemptCorrect: resp.firstAttemptCorrect, attempts: resp.attempts, supported: !!resp.supported });
    } else {
      // coaching only: the chosen (unsafe) response is never animated
      opts[id].classList.add('bad'); opts[id].querySelector('.mark').innerHTML = ICON.retry;
      ctx.audio.tone('no');
      ctx.feedback({ kind: 'fix', title: ctx.ui.urgencyCoach, text: fbText });
      await reveal();
      await ctx.say(screen.feedback.incorrect);
      opts[id].classList.remove('bad'); opts[id].classList.add('dim');
      state = 'awaiting'; busy = false; setOpts(true); refresh();
    }
  }

  ctx.setListen(() => replay());

  if (ctx.review) {
    state = 'resolved'; revealed = true;
    revealTranscript();
    opts[screen.correctId].classList.add('good'); opts[screen.correctId].querySelector('.mark').innerHTML = ICON.check;
    for (const [k, b] of Object.entries(opts)) if (k !== screen.correctId) b.classList.add('dim');
    sc.reduced = true;
    script.reveal(api).then(() => script.resolve(api));
    refresh();
    ctx.feedback({ kind: 'good', text: ctx.line(screen.feedback.correct).text });
    ctx.complete({}, { noFocus: true });
    return;
  }
  (async () => {
    refresh();
    if ((resp.attempts || 0) > 0) { revealed = true; revealTranscript(); sc.reduced = true; await script.reveal(api); sc.reduced = ctx.reduced; }
    await ctx.wait(900);
    state = 'playing'; refresh();
    await playWarning();
    state = 'awaiting'; setOpts(true); refresh();
    ctx.announce(audioFailed ? 'The sound did not play. Use the speaker button to try again.' : 'How quickly should you act? Choose A, B or C.');
  })();
}

// ---- 2.4.8 three clues -----------------------------------------------------------------
export function clues(ctx) {
  const { screen, store, lms } = ctx;
  const list = screen.clues.map(id => CLUES.find(c => c.id === id));
  const heard = new Set(ctx.review ? list.map(c => c.id) : (store.response(screen.id).heard || []));
  let unlocked = ctx.review ? list.length : 0, busy = false;
  const pill = h('p', { class: 'pill-note', hidden: true, html: `${ICON.notes}<span>Saved to My Notes</span>` });
  const cards = list.map((c, i) => h('button', { class: 'clue locked', type: 'button', disabled: true, 'aria-label': `${c.title}. ${c.detail}. Play the example.`, onclick: () => play(i) },
    h('span', { class: 'ico art' }, h('img', { src: cardFile(c.pic), alt: '', width: 640, height: 640, decoding: 'async' })), h('b', { text: c.title }), h('span', { text: c.detail }), h('em', { text: c.exampleText }),
    h('span', { class: 'clue-play', html: `${ICON.sound}<span>Listen</span>` })));
  ctx.el.append(h('div', { class: 'col fill clue-fill' }, h('div', { class: 'clue-grid' }, cards), h('div', { class: 'row center' }, pill)));

  function refresh() {
    cards.forEach((b, i) => {
      const open = i < unlocked;
      b.disabled = !open || busy; b.classList.toggle('locked', !open); b.classList.toggle('heard', heard.has(list[i].id));
    });
    ctx.setSub(`${heard.size}/3`);
  }
  function saveNote() {
    const fresh = !store.state.notes.urgencyClues;
    if (fresh) { store.state.notes.urgencyClues = { id: 'urgencyClues', clueIds: list.map(c => c.id), savedAt: new Date().toISOString() }; store.save(); lms.onNotesSave(store.state.notes.urgencyClues); }
    pill.hidden = false;
    return fresh;
  }
  async function play(i) {
    if (busy || i >= unlocked) return;
    busy = true; refresh();
    cards[i].classList.add('playing');
    const r = await ctx.say(list[i].example);
    cards[i].classList.remove('playing');
    busy = false;
    if (!r.cancelled) {
      heard.add(list[i].id);
      store.saveResponse(screen.id, { heard: [...heard] });
      if (i + 1 === unlocked && unlocked < list.length) unlocked++;
    }
    refresh();
    if (heard.size === list.length) { saveNote(); ctx.complete({ clueIds: list.map(c => c.id) }, { title: 'Tone. Repetition. Strong words.', text: 'Your three clues are saved in My Notes.' }); }
    else if (!r.cancelled) cards[Math.min(i + 1, list.length - 1)].focus({ preventScroll: true });
  }
  const intro = async () => { busy = true; refresh(); await ctx.say(screen.audio.intro); busy = false; unlocked = Math.max(unlocked, Math.min(list.length, heard.size + 1)); refresh(); };
  ctx.setListen(intro);
  refresh();
  if (ctx.review) { saveNote(); ctx.complete({}, { silent: true }); refresh(); }
  else intro();
}
