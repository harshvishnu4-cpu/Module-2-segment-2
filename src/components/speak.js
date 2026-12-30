// Components 5 & 8: speaking scenario with optional tone selector, plus the guided
// example (2.5.1). The scene pauses before any hazard contact while the learner
// records; after speaking, the model plays and the scene resolves safely.
import { h, esc } from '../engine/dom.js';
import { createRecorder } from './recorder.js';
import { ICON } from '../art/icons.js';
import { UI } from '../content/segment2.js';
import { scene as sceneSpec } from '../content/scenes.js';

// Each scene is supplied artwork, always shown whole (no camera moves). The frame is always before any contact.
// resolve(): the safe ending, where there is a supplied outcome frame; react(): the change while the learner's warning lands.
const SCRIPTS = {
  shopGlass: { async resolve({ sc, wait }) { await sc.show('stop', 450); await wait(500); } },
  fallingBox: { async react({ sc, tone }) { await sc.show('clear', tone === 'urgent' ? 220 : 600); } },
  scooter: { async resolve({ sc, wait }) { await sc.show('after', 350); await wait(400); } }
};

function bubble(sceneEl, text, cls, style) {
  const b = h('div', { class: 'bubble ' + cls, style, text });
  sceneEl.append(b);
  return b;
}

async function sayAs(ctx, sc, item) {
  if (item.actor && sc.get(item.actor)) sc.talk(item.actor, true);
  const r = await ctx.say(item.line);
  if (item.actor && sc.get(item.actor)) sc.talk(item.actor, false);
  return r;
}

// ---- 2.5.1 guided example -------------------------------------------------------
export function example(ctx) {
  const { screen } = ctx;
  const sceneEl = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const again = h('button', { class: 'btn ghost', type: 'button', html: `${ICON.redo}<span>Watch again</span>`, hidden: true });
  ctx.el.append(h('div', { class: 'story' }, h('div', { class: 'scene-fit' }, sceneEl), h('div', { class: 'story-row' }, again)));
  const script = SCRIPTS[screen.script];
  let active = null, runId = 0;
  async function run() {
    const my = ++runId;
    if (active) active.destroy();
    sceneEl.querySelectorAll('.bubble').forEach(b => b.remove());
    again.hidden = true;
    const sc = (active = ctx.makeScene(sceneEl.firstChild, screen.visual, { title: screen.title }));
    const api = { sc, wait: ctx.wait };
    await ctx.say(screen.audio.intro);
    if (my !== runId) return;
    // the artwork has an empty speech bubble: the example words are set inside it
    const at = sceneSpec(screen.visual).bubble;
    const said = at ? bubble(sceneEl, screen.bubble, 'drawn', `left:${at.left}%;top:${at.top}%;width:${at.width}%;height:${at.height}%`) : bubble(sceneEl, screen.bubble, 'you right', 'right:5%;bottom:9%');
    await ctx.say(screen.audio.model);
    if (my !== runId) return;
    if (at) said.remove();                              // the outcome frame has no bubble
    await script.resolve(api);
    again.hidden = false;
    ctx.complete({ watched: true });
  }
  again.addEventListener('click', run);
  ctx.setListen(run);
  run();
}

// ---- speaking scenario ------------------------------------------------------------
export function speak(ctx) {
  const { screen, store } = ctx;
  const script = SCRIPTS[screen.script] || {};
  const sceneEl = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const sc = ctx.makeScene(sceneEl.firstChild, screen.visual, { title: screen.title });
  const api = { sc, wait: ctx.wait, tone: null };
  let tone = null;

  // optional neutral tone selector (no colour or icon cue before the choice)
  let toneRow = null;
  if (screen.tone) {
    const mk = (id, label) => h('button', { class: 'opt tone-btn', type: 'button', 'data-tone': id, 'aria-pressed': 'false', text: label, onclick: () => pickTone(id) });
    toneRow = h('div', { class: 'tone-row', role: 'group', 'aria-label': 'Choose your tone' }, mk('calm', 'Calm'), mk('urgent', 'Urgent'));
  }

  function pickTone(id) {
    if (rec.attempts > 0) return;           // tone is fixed once the learner has spoken
    tone = id; api.tone = id;
    for (const b of toneRow.children) { const on = b.dataset.tone === id; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); }
    rec.lock(false);
    ctx.setInstruction(screen.instructionAfterTone || screen.instruction);
    ctx.announce(`${id === 'calm' ? 'Calm' : 'Urgent'} selected. Now record your warning.`);
  }

  const rec = createRecorder(ctx, {
    maxSeconds: screen.recorder.maxSeconds,
    prompt: 'Tap to speak',
    onSubmit: async res => {
      const modelText = ctx.line(screen.audio.model).text;
      if (!res.repeat) {
        if (toneRow) for (const b of toneRow.children) b.disabled = true;
        // 1) character response follows the selected tone (always safely)
        if (script.react) await script.react(api);
        if (screen.tone) {
          const fb = screen.tone.feedback[tone];
          const ok = tone === screen.tone.correctId;
          store.saveResponse(screen.id, { toneSelected: tone, toneFirstCorrect: ok });
          for (const b of toneRow.children) if (b.dataset.tone === screen.tone.correctId) b.classList.add('good'); else if (b.dataset.tone === tone) b.classList.add('bad');
          ctx.feedback({ kind: ok ? 'good' : 'fix', title: fb.actor ? '' : (ok ? '' : UI.notQuite), text: ctx.line(fb.line).text });
          let fbBubble = null;
          if (fb.actor) fbBubble = bubble(sceneEl, ctx.line(fb.line).text, '', 'left:6%;top:8%');
          await sayAs(ctx, sc, fb);
          if (fbBubble) fbBubble.remove();
        }
        // 2) model response, shown only after the attempt
        const b = bubble(sceneEl, modelText, 'you right', 'right:5%;bottom:26%');
        await ctx.say(screen.audio.model);
        // 3) safe resolution
        if (script.resolve) await script.resolve(api);
        b.remove();
        store.saveResponse(screen.id, { mode: res.mode, attempts: res.attempts, completed: true, selfCompared: true });
        if (!screen.tone) ctx.feedback({ kind: 'good', title: 'Example', text: `“${modelText}”` });
        ctx.complete({ mode: res.mode, tone });
      } else {
        store.saveResponse(screen.id, { attempts: res.attempts, lastMode: res.mode });
        await ctx.say(screen.audio.model);
      }
      // the feedback bar already shows the example's words, except on the tone screens, where it has the listener's reply
      rec.setCompare({ label: 'Example', lines: [screen.audio.model], bare: !screen.tone, html: (screen.tone ? esc(`“${modelText}”`) : '') + relayCheck(), onReplay: n => store.saveResponse(screen.id, { modelReplays: n }) });
      queueMicrotask(wireRelay);
    }
  });
  rec.frame.prepend(sceneEl);
  if (toneRow) rec.extra.append(toneRow);
  ctx.el.append(rec.el);

  // 2.5.6: reflective self-check for the two parts of a relayed warning (no speech recognition).
  const relayCheck = () => screen.relay ? `<div class="col" style="margin-top:10px;font-size:.95rem;font-weight:500"><label class="switch"><input type="checkbox" data-relay="danger"><span>I said what the danger is (wet floor).</span></label><label class="switch"><input type="checkbox" data-relay="location"><span>I said where it is (near the store room).</span></label></div>` : '';
  const wireRelay = () => { for (const inp of rec.el.querySelectorAll('[data-relay]')) { const r = store.response(screen.id); inp.checked = !!(r.selfCheck && r.selfCheck[inp.dataset.relay]); inp.onchange = () => { const cur = store.response(screen.id).selfCheck || {}; store.saveResponse(screen.id, { selfCheck: { ...cur, [inp.dataset.relay]: inp.checked } }); }; } };
  const mo = new MutationObserver(wireRelay); mo.observe(rec.el, { childList: true, subtree: true }); ctx.onCleanup(() => mo.disconnect());

  async function intro() {
    rec.lock(true);
    for (const item of screen.audio.pre || []) {
      const text = ctx.line(item.line).text;
      const b = bubble(sceneEl, text, '', item.at || 'left:6%;top:8%');   // at: where the words clear the speaker's face
      await sayAs(ctx, sc, item);
      b.remove();
    }
    await ctx.say(screen.audio.intro);
    if (!screen.tone) rec.lock(false); else if (!tone) rec.lock(true, 'Choose your tone first');
  }
  ctx.setListen(async () => { for (const item of screen.audio.pre || []) await sayAs(ctx, sc, item); await ctx.say(screen.audio.intro); });
  intro();
}
