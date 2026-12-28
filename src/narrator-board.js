// The narrator's own screen: she stands on the left of a cream box and speaks; a board beside her shows a heading
// and her points, which come up one by one as she says them; Continue (on the board) goes on.
// After the opening of Module 1 / Segment 1 (its board() in js/seg1.js). Used for
//   - the segment opening on the first screen (components/story.js): the four goals, one spoken line each
//   - every later stage opening (stageOpener below, called from app.js): the narrator line the script already
//     gives that stage's first screen, one sentence per point. No new words are spoken.
import { h } from './engine/dom.js';
import { narratorFigure } from './narrator-figure.js';

export function narratorBoard({ audio, reduced = false, kicker = '', heading, points, label = 'Continue' }) {
  const go = h('button', { class: 'btn primary nboard-go', type: 'button', text: label });
  go.disabled = true;
  const items = points.map(text => h('li', {}, h('i', { class: 'nboard-dot' }), h('span', { text })));
  const figHost = h('div', { class: 'nfig' });
  const el = h('div', { class: 'nboard fit-in' },
    h('div', { class: 'nboard-fig', role: 'img', 'aria-label': 'The narrator' }, figHost),
    h('div', { class: 'nboard-card' },
      kicker ? h('p', { class: 'nboard-kicker', text: kicker }) : null,
      h('h2', { text: heading }),
      h('ul', { class: 'nboard-list' }, items),
      h('div', { class: 'nboard-row' }, go)));
  let figure = null;
  return {
    el, go, items,
    start() { if (!figure) figure = narratorFigure(figHost, { audio, reduced }); },      // her pictures load when her screen is first shown
    reset() { items.forEach(li => li.classList.remove('in', 'now')); },
    point(i) { items.forEach(li => li.classList.remove('now')); for (let k = 0; k <= i && k < items.length; k++) items[k].classList.add('in'); if (items[i]) items[i].classList.add('now'); },
    all() { items.forEach(li => { li.classList.add('in'); li.classList.remove('now'); }); },
    // Continue is offered: it takes the keyboard, and on a page that scrolls (phones) it is brought into view
    offer() {
      go.disabled = false;
      if (!document.querySelector('.modal:not([hidden]), .sound-gate:not([hidden])')) go.focus({ preventScroll: true });
      if (!document.body.classList.contains('fit')) go.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    },
    destroy() { if (figure) figure.destroy(); figure = null; }
  };
}

// The sentences of one narrator line, for the board.
export const sentencesOf = text => (String(text).match(/[^.!?]+[.!?]+[’'”"]?/g) || [String(text)]).map(s => s.trim()).filter(Boolean);

// A stage opening. Resolves when the learner presses Continue. `seen`: this is a later visit, so Continue is there at once.
// The line is one voice clip, so each sentence comes up when the clip has reached its share of the words
// (by the clock when the line is spoken by the device voice or shown as text).
export async function stageOpener(ctx, { kicker, heading, line, seen = false }) {
  const text = ctx.line(line).text, parts = sentencesOf(text);
  const board = narratorBoard({ audio: ctx.audio, reduced: ctx.reduced, kicker, heading, points: parts });
  ctx.el.append(h('div', { class: 'fill opener' }, board.el));
  ctx.onCleanup(() => board.destroy());
  ctx.narratorOnStage(true);
  board.start();
  let pressed = false;
  board.go.disabled = !seen;
  board.go.onclick = () => { pressed = true; ctx.stopVoice(); };
  await ctx.wait(450);
  if (!pressed) {
    const total = parts.reduce((n, p) => n + p.length, 0) || 1;
    const starts = []; parts.reduce((n, p) => { starts.push(n / total); return n + p.length; }, 0);
    let done = false, shown = -1;
    const saying = ctx.say(line).then(r => { done = true; return r; });
    const t0 = performance.now(), guess = Math.max(1800, text.length * 62);
    while (!done && !pressed && ctx.alive()) {
      const el = ctx.audio.el;
      const at = el && !el.paused && el.duration > 0 ? el.currentTime / el.duration : Math.min(.999, (performance.now() - t0) / guess);
      let i = 0; while (i + 1 < starts.length && starts[i + 1] <= at) i++;
      if (i > shown) { shown = i; board.point(i); }
      await ctx.wait(80);
    }
    await saying;
  }
  board.all();
  if (!pressed) { board.offer(); while (!pressed) await ctx.wait(80); }
  ctx.narratorOnStage(false);
  board.destroy();
}
