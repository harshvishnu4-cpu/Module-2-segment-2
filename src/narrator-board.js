// The narrator's own screen: she stands in the middle of a plain light screen and speaks. Her words are in a caption at
// the foot of the screen, one sentence at a time, with the word she is saying highlighted. Skip (bottom right) goes on
// at any time and reads Continue once she has finished. The header carries, for this screen only,
// the words, pause and start again (app.js: narratorOnStage). Used for
//   - the segment opening on the first screen (components/story.js): the welcome and the four goals
//   - every later stage opening (stageOpener below, called from app.js): the narrator line the script already
//     gives that stage's first screen. No new words are spoken.
import { h } from './engine/dom.js';
import { narratorFigure } from './narrator-figure.js';
import { LIPSYNC } from './content/lipsync.js';

// The sentences of one narrator line.
export const sentencesOf = text => (String(text).match(/[^.!?]+[.!?]+[’'”"]?/g) || [String(text)]).map(s => s.trim()).filter(Boolean);

// Her words in `host`, following the voice (the recording's own playing position; by the clock for the device voice or text only).
// One sentence at a time on her own screen; the whole line at once in the instruction bar (whole: true).
export function followWords(host, audio, { whole = false } = {}) {
  let line = null, raf = 0, shown = -1;
  const open = ev => {
    const words = ev.text.split(/\s+/), chars = ev.text.length;
    let starts = ev.method === 'file' && LIPSYNC[ev.id]?.words ? LIPSYNC[ev.id].words.split(' ').map(Number) : null;
    if (!starts || starts.length !== words.length) {          // no word times: each word gets its share of the line
      const total = ev.method === 'file' && isFinite(audio.el.duration) ? audio.el.duration * 1000 : Math.max(1800, chars * 62);
      let n = 0; starts = words.map(w => { const at = n / chars * total; n += w.length + 1; return at; });
    }
    let n = 0;
    const sentences = (whole ? [ev.text] : sentencesOf(ev.text)).map(s => { const first = n; n += s.split(/\s+/).length; return { first, end: n }; });
    line = { words, starts, sentences, file: ev.method === 'file', ms: 0, last: performance.now() };
    shown = -1; cancelAnimationFrame(raf); tick(line.last);
  };
  const tick = now => {
    if (!line) return;
    if (!audio.held) line.ms += now - line.last;
    line.last = now;
    const ms = line.file ? audio.el.currentTime * 1000 : line.ms;
    let i = 0; while (i + 1 < line.starts.length && line.starts[i + 1] <= ms) i++;
    if (i !== shown) {
      const s = line.sentences.find(x => i < x.end) || { first: 0, end: line.words.length };
      if (shown < s.first || shown >= s.end) host.replaceChildren(...line.words.slice(s.first, s.end).flatMap((w, k) => [k ? ' ' : '', h('span', { text: w })]));
      [...host.children].forEach((e, k) => e.classList.toggle('now', k === i - s.first));
      host.hidden = false; shown = i;
    }
    raf = requestAnimationFrame(tick);
  };
  const close = () => { line = null; cancelAnimationFrame(raf); for (const e of host.children) e.classList.remove('now'); };   // the last sentence stays, with nothing highlighted
  return { open, close, clear() { close(); host.hidden = true; host.replaceChildren(); }, destroy: close };
}

// lines: [{ id, log }] in the order she says them (log: false: the line is for this screen only).
// run() resolves when the learner presses Skip or Continue, or when alive() turns false.
export function narratorScreen(ctx, { heading, lines }) {
  const { audio } = ctx;
  const texts = lines.map(l => ctx.line(l.id).text);
  const figHost = h('div', { class: 'nfig' }), words = h('p', { class: 'nboard-cap', hidden: true });
  const go = h('button', { class: 'btn white nboard-go', type: 'button', text: 'Skip' });
  const el = h('div', { class: 'nboard' },
    h('h2', { class: 'sr-only', text: heading }),
    h('div', { class: 'nboard-fig', role: 'img', 'aria-label': 'The narrator' }, figHost),
    words, go);
  let figure = null, cap = null, offVoice = null, over = false;
  const destroy = () => {
    if (over) return; over = true;
    if (figure) figure.destroy(); if (offVoice) offVoice(); if (cap) cap.destroy();
    audio.resumeVoice(); ctx.narratorOnStage(false); el.remove();
  };
  ctx.onCleanup(destroy);
  return {
    el, destroy,
    async run({ alive = ctx.alive } = {}) {
      let pressed = false, round = 0;
      const state = s => { el.dataset.state = s; const done = s === 'done'; go.textContent = done ? 'Continue' : 'Skip'; go.classList.toggle('primary', done); go.classList.toggle('white', !done); controls.sync(done); };
      const controls = ctx.narratorOnStage(true, {
        texts,
        restart() { round++; ctx.stopVoice(); audio.resumeVoice(); }
      });
      figure = narratorFigure(figHost, { audio, reduced: ctx.reduced });
      cap = followWords(words, audio);
      offVoice = audio.on(ev => { if (ev.type !== 'voice') return; if (ev.state === 'playing' && ev.speaker === 'narrator') cap.open(ev); else if (ev.state === 'idle') cap.close(); });
      go.onclick = () => { pressed = true; ctx.stopVoice(); audio.resumeVoice(); };
      while (alive() && !pressed) {
        const my = round, on = () => alive() && !pressed && my === round;
        cap.clear(); state('speaking'); el.dataset.said = 0;
        await ctx.wait(450);
        for (let i = 0; i < lines.length && on(); i++) {
          await ctx.say(lines[i].id, { log: lines[i].log !== false });
          if (on()) { el.dataset.said = i + 1; if (i < lines.length - 1) await ctx.wait(250); }
        }
        if (!on()) continue;
        state('done');
        if (!document.querySelector('.modal:not([hidden]), .sound-gate:not([hidden])')) go.focus({ preventScroll: true });
        while (on()) await ctx.wait(80);          // her screen stays until Continue
      }
      destroy();
    }
  };
}

// A stage opening. Resolves when the learner presses Skip or Continue.
export async function stageOpener(ctx, { heading, line }) {
  const screen = narratorScreen(ctx, { heading, lines: [{ id: line }] });
  screen.el.classList.add('opener');
  ctx.el.append(screen.el);
  await screen.run();
}
