// The narrator in the instruction bar. The bar under the header is the one place for words about the task:
//   - it shows the screen's instruction
//   - while the narrator speaks it shows her words instead, with the word she is saying highlighted and her small
//     talking portrait beside them; then the instruction comes back
//   - on screens whose task is in her line (`taskLine` in the content file: "Someone is about to touch a hot pan.
//     Warn them."), her line is the instruction and stays
// A line she says while the feedback bar is up is not shown here: its words are already in that bar.
//
// Audio hook: a line ID is spoken from assets/audio/<dir>/<line ID>.mp3 through the audio manager (device voice if the
// file is missing). Only lines whose speaker is the narrator ever come here, so an assessed warning can never be shown.
import { LINES } from './content/segment2.js';
import { narratorPortrait } from './narrator-figure.js';
import { followWords } from './narrator-board.js';
import { $ } from './engine/dom.js';

export function createNarrator({ audio }) {
  const bar = $('#instr'), text = $('#instrText'), pic = $('#narPic'), fb = $('#fb');
  // her face: the same person as on her own screen, talking along with each line
  const portrait = narratorPortrait(bar.querySelectorAll('.nar-pic'), { audio, reduced: () => document.body.classList.contains('reduced') });
  let task = '', own = false, speaking = null, onStage = false;
  const mine = ev => { const l = ev.id && LINES[ev.id]; return !!l && l.speaker === 'narrator' && !l.assess && !l.fromPassage && ev.log !== false; };

  function render() {
    if (!speaking) text.textContent = task;
    pic.hidden = !speaking && !own;
    bar.classList.toggle('speaking', !!speaking);
  }
  const words = followWords(text, audio, { whole: true });
  audio.on(ev => {
    if (ev.type !== 'voice') return;
    if (ev.state === 'playing' && mine(ev) && !onStage && fb.hidden) { speaking = ev.id; portrait.speak(ev); words.open(ev); render(); }
    else if (ev.state !== 'loading' && speaking) { speaking = null; portrait.speak(null); words.close(); render(); }
  });

  return {
    // a new screen: its instruction, or the narrator's line where that is the task
    open(screen) {
      const line = screen.taskLine && screen.audio && LINES[screen.audio.intro];
      own = !!line; task = line ? line.text : screen.instruction || ''; onStage = false;
      if (speaking) { speaking = null; portrait.speak(null); words.close(); }
      render();
    },
    close() { speaking = null; portrait.speak(null); words.close(); render(); },
    setTask(t) { if (!own) { task = t; render(); } },
    setOnStage(v) { onStage = !!v; },            // she is on her own screen: the bar is away
    get speaking() { return speaking; }
  };
}
