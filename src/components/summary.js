// Completion / summary screens: 2.2.10 (six words saved to My Words),
// 2.3.10 (eight warnings heard) and 2.5.9 (small risk vs immediate danger).
import { h } from '../engine/dom.js';
import { sceneMarkup } from '../engine/motion.js';
import { scene as sceneSpec, cardFile } from '../content/scenes.js';
import { WORDS, SCREENS } from '../content/segment2.js';
import { PICTO, ICON } from '../art/icons.js';

const thumb = art => h('div', { class: 'thumb', html: sceneMarkup(sceneSpec(art)) });
const tick = () => h('span', { class: 'tick', html: ICON.check });

const VIEWS = {
  // ---- 2.2.10 ------------------------------------------------------------------
  words(ctx) {
    const { store, lms } = ctx;
    const grid = h('div', { class: 'hub-grid' }, WORDS.map(w => h('div', { class: 'vcard seen', role: 'img', 'aria-label': `${w.say}: ${w.meaning.split(' – ')[1]}` }, tick(), h('span', { html: PICTO[w.pictogram] }), h('b', { text: w.word }))));
    const pill = h('p', { class: 'pill-note art' }, h('img', { src: cardFile('c2210_mywords'), alt: '', width: 640, height: 640, decoding: 'async' }), h('span', { text: 'Saved to My Words' }));
    const open = h('button', { class: 'btn ghost', type: 'button', text: 'Open My Words', onclick: () => document.getElementById('menuBtn').click() });
    // Save all six entries (idempotent: the callback fires only when something new is stored).
    const fresh = WORDS.filter(w => !store.state.vocabulary[w.id]);
    if (fresh.length) {
      const savedAt = new Date().toISOString();
      for (const w of WORDS) store.state.vocabulary[w.id] ||= { id: w.id, word: w.word, meaning: w.meaning, audioIds: w.audio, art: w.back, savedAt };
      store.save();
      lms.onVocabularySave(Object.values(store.state.vocabulary));
    }
    return { body: h('div', { class: 'col', style: 'align-items:center' }, h('div', { class: 'hub', style: 'width:100%' }, grid), h('div', { class: 'row center' }, pill, open)), result: { saved: WORDS.map(w => w.id) } };
  },
  // ---- 2.3.10 ------------------------------------------------------------------
  listening(ctx) {
    const rounds = SCREENS.filter(s => s.type === 'listen');
    const grid = h('div', { class: 'sum-grid eight' }, rounds.map(r => h('div', { class: 'sum-card' },
      h('span', { class: 'ear', html: ICON.ear }), tick(), thumb(r.visual),
      h('div', { class: 'cap2' }, r.title, h('small', { text: `“${ctx.line(r.audio.warning).text}”` })))));
    const first = rounds.filter(r => ctx.store.response(r.id).firstAttemptCorrect).length;
    return { body: h('div', { class: 'col' }, grid, h('p', { class: 'note', style: 'text-align:center', text: `Eight warnings heard. ${first} chosen correctly the first time.` })), result: { firstAttemptCorrect: first } };
  },
  // ---- 2.5.9 -------------------------------------------------------------------
  tones() {
    const card = (art, top, bottom) => h('div', { class: 'sum-card' }, thumb(art), h('div', { class: 'cap2', style: 'font-size:clamp(18px,1.7vw,24px)' }, top, h('small', { style: 'font-size:1rem;color:var(--accent);font-weight:600', text: bottom })));
    return { body: h('div', { class: 'sum-grid two', style: 'max-width:1000px;margin:0 auto;width:100%' }, card('tone_small', 'Small risk', 'Calm warning'), card('tone_danger', 'Immediate danger', 'Urgent warning')), result: {} };
  }
};

export function summary(ctx) {
  const { screen } = ctx;
  const { body, result } = VIEWS[screen.summary](ctx);
  ctx.el.append(body);
  const lines = screen.audio.lines;
  const play = async () => { for (const id of lines) { const r = await ctx.say(id); if (r.cancelled) return false; } return true; };
  ctx.setListen(play);
  (async () => {
    if (screen.chime && !ctx.review) { ctx.audio.tone('chime'); await ctx.wait(650); }
    await play();
    ctx.complete(result, { title: ctx.line(lines[0]).text.split('. ')[0] + '.', text: '' });
  })();
}
