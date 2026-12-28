// Narrator panel (bottom dock). Shows what the narrator says on the current screen, one line at a time:
// the line is on screen as soon as the screen opens, and the panel follows the voice as each new line is spoken.
// Back / Next step through the lines said so far, the speaker button plays the shown line again, and Hide folds
// the panel away (the choice is remembered). The panel is part of the dock, so it never covers the stage.
// At the segment opening the narrator has her own screen (components/story.js); the panel stays away meanwhile.
//
// Audio hook: a step with a `line` ID is spoken from assets/audio/<dir>/<line ID>.mp3 through the audio manager
// (device voice if the file is missing), exactly like every other line. A step with only `text` has no voice.
// Only lines whose speaker is the narrator ever come here, so an assessed warning can never be shown.
import { LINES, NARRATION, narratorSeed } from './content/segment2.js';
import { NARRATOR_ART } from './narrator-figure.js';
import { ICON } from './art/icons.js';
import { $ } from './engine/dom.js';

// The narrator's face: a crop of her still picture (the same figure that stands on her own screen at the opening).
const FACE = `<svg viewBox="199 22 350 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${NARRATOR_ART.still}" x="0" y="0" width="${NARRATOR_ART.stillWidth}" height="${NARRATOR_ART.stillHeight}"/></svg>`;

export function createNarrator({ store, audio, say }) {
  const ui = { root: $('#nar'), name: $('#narName'), text: $('#narText'), count: $('#narCount'), back: $('#narBack'), next: $('#narNext'), replay: $('#narReplay'), hide: $('#narHide'), show: $('#narShow') };
  for (const p of ui.root.querySelectorAll('.nar-pic')) p.innerHTML = FACE;
  ui.name.textContent = NARRATION.name;
  ui.back.innerHTML = ICON.back; ui.next.innerHTML = ICON.next; ui.replay.innerHTML = ICON.sound; ui.hide.innerHTML = ICON.down;
  let steps = [], at = 0, speaking = null, busy = false, unread = false;
  let onStage = false;         // she is on her own screen (the opening): the panel stays out of the way
  const hidden = () => store.state.settings.narratorHidden === true;

  function render() {
    const min = hidden(), step = steps[at];
    ui.root.hidden = !steps.length || onStage;
    ui.root.classList.toggle('min', min);
    ui.root.classList.toggle('speaking', !!speaking);
    ui.text.textContent = step ? step.text : '';
    ui.count.textContent = steps.length ? `${at + 1} / ${steps.length}` : '';
    ui.count.setAttribute('aria-label', steps.length ? `Line ${at + 1} of ${steps.length}` : '');
    ui.back.disabled = at <= 0;
    ui.next.disabled = at >= steps.length - 1;
    // "Hear this again" only for a line that has a voice, and never over another voice
    ui.replay.disabled = !step || !step.line || busy;
    for (const b of [ui.replay, ui.hide]) b.hidden = min;
    for (const b of [ui.back, ui.count, ui.next]) b.hidden = min || steps.length < 2;   // nothing to step through with one line
    ui.show.hidden = !min;
    ui.show.classList.toggle('unread', min && unread);
    ui.show.setAttribute('aria-label', unread ? 'Show the narrator (new line)' : 'Show the narrator');
    ui.show.title = 'Show the narrator';
  }
  function push(step) {
    const i = steps.findIndex(s => (step.line ? s.line === step.line : s.text === step.text));
    if (i >= 0) at = i; else { steps.push(step); at = steps.length - 1; }
  }

  ui.back.addEventListener('click', () => { if (at > 0) { at--; render(); } });
  ui.next.addEventListener('click', () => { if (at < steps.length - 1) { at++; render(); } });
  ui.replay.addEventListener('click', () => {
    const step = steps[at];
    if (!step || !step.line || busy || document.querySelector('.rec[data-state="recording"], .rec[data-state="permission"]')) return;
    audio.unlock(); say(step.line);
  });
  const setHidden = v => { store.setSetting('narratorHidden', v); unread = false; render(); (v ? ui.show : ui.hide).focus({ preventScroll: true }); };
  ui.hide.addEventListener('click', () => setHidden(true));
  ui.show.addEventListener('click', () => setHidden(false));

  audio.on(ev => {
    if (ev.type !== 'voice') return;
    busy = ev.state === 'playing' || ev.state === 'loading';
    const line = ev.id && LINES[ev.id];
    const mine = line && line.speaker === 'narrator' && !line.assess && !line.fromPassage && ev.log !== false;
    if (mine && ev.state === 'playing') { push({ line: ev.id, text: line.text }); speaking = ev.id; if (hidden()) unread = true; }
    else if (ev.state !== 'loading') speaking = null;
    render();
  });

  return {
    // A new screen: start again with that screen's first line (or its text-only reminder).
    open(screen) {
      steps = []; at = 0; speaking = null; unread = false; onStage = false;
      const seed = narratorSeed(screen);
      if (seed) steps.push(seed.line ? { line: seed.line, text: LINES[seed.line].text } : { text: seed.text });
      render();
    },
    close() { steps = []; at = 0; speaking = null; onStage = false; render(); },
    // true while the panel is not showing her words (folded away, or she is on her own screen)
    get hidden() { return hidden() || onStage; },
    setOnStage(v) { onStage = !!v; render(); },
    // back to the screen's first line: a new round begins, so the line about the last round should not stay on show
    toStart() { if (steps.length && at !== 0) { at = 0; render(); } },
    render
  };
}
