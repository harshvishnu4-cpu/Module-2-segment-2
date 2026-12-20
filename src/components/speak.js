// Components 5 & 8: speaking scenario with optional tone selector, plus the guided
// example (2.5.1). The scene pauses before any hazard contact while the learner
// records; after speaking, the model plays and the scene resolves safely.
import { h, esc } from '../engine/dom.js';
import { createRecorder } from './recorder.js';
import { ICON } from '../art/icons.js';
import { UI } from '../content/segment2.js';

const phoneBase = { hold: 'phone', holdPose: 'phone', head: 26 };
const cupBase = { hold: 'cup', holdPose: 'cup' };
const front = (extra = {}) => ({ view: 'front', armN: [8, 6], armF: [8, 6], legN: [3, 0], legF: [3, 0], ...extra });

// intro(): animate up to the frozen "before contact" frame. resolve(): safe ending.
const SCRIPTS = {
  colleagueReply: {
    async resolve({ sc }) { await sc.tween('colleague', { pose: 'handOnChest' }, 400); }
  },
  shopGlass: {
    async intro({ sc }) { await sc.walk('target', { x: 620 }, 2000, { endPose: 'walkA' }); },
    async resolve({ sc, wait }) { await sc.tween('target', { pose: 'stopShort' }, 300); await wait(500); await sc.tween('target', { pose: { view: 'side', head: 24, armN: [4, 8], armF: [-4, 8] } }, 450); }
  },
  hotPan: {
    async intro({ sc }) { await sc.tween('target', { x: 900, pose: { view: 'side', lean: 5, armN: [58, 12], armF: [-6, 12], legN: [8, 2], legF: [-8, 4] } }, 1300); },
    async resolve({ sc }) { await sc.tween('target', { x: 860, pose: 'pullBack' }, 420, 'out'); }
  },
  openDrain: {
    async intro({ sc }) { await sc.walk('target', { x: 720 }, 2200, { endPose: 'phoneWalk', base: phoneBase }); },
    async resolve({ sc, wait }) {
      await sc.tween('target', { pose: { view: 'side', armN: [10, 60], armF: [-4, 10], brows: 'up', hold: 'phone' } }, 300);
      await wait(450);
      await sc.walk('target', { x: 940, y: 1000 }, 900, { endPose: 'walkA' });
      await sc.walk('target', { x: 1560, y: 1000 }, 1900, { endPose: 'stand' });
    }
  },
  wetFloor: {
    async intro({ sc }) { await sc.walk('colleague', { x: 1300 }, 1700, { endPose: 'cupWalk', base: cupBase }); },
    async react({ sc, tone, wait }) {
      if (tone === 'urgent') { await sc.tween('colleague', { pose: { ...front(), view: 'side', lean: -8, armN: [20, 100], armF: [-20, 30], legN: [20, 0], legF: [-8, 8], brows: 'up', hold: 'cup' } }, 220, 'out'); await wait(500); }
      else await sc.tween('colleague', { pose: 'cup' }, 350);
    },
    async resolve({ sc }) { await sc.walk('colleague', { x: 1100, y: 1010 }, 1300, { endPose: 'cupWalk', base: { ...cupBase, head: 16 }, stride: 5 }); await sc.walk('colleague', { x: 560, y: 1010 }, 2600, { endPose: 'cup', base: { ...cupBase, head: 16 }, stride: 5 }); }
  },
  fallingBox: {
    async intro({ sc }) { await sc.tween('fall', { x: 1335, r: 9 }, 1200); },
    async react({ sc, tone, wait }) {
      await sc.tween('target', { pose: 'lookUp' }, tone === 'urgent' ? 160 : 500);
      if (tone !== 'urgent') await wait(350);
      await sc.walk('target', { x: 760 }, tone === 'urgent' ? 850 : 1250, { endPose: 'stand', stride: tone === 'urgent' ? 13 : 9 });
    },
    async resolve({ sc }) {
      // The colleague is already clear; the box lands on empty floor.
      await sc.tween('fall', { x: 1440, y: 965, r: 96 }, 620, 'linear');
      await sc.tween('target', { flip: false, pose: front({ brows: 'up' }) }, 300);
    }
  },
  relay: {
    async afterPre({ sc }) { await sc.tween('colleague', { pose: 'stand' }, 300); await sc.tweenView([700, 330, 1160, 652], 1100); },
    async resolve({ sc, wait }) {
      await Promise.all([sc.tween('w1', { pose: front({ mouth: 'smile' }) }, 350), sc.tween('w2', { flip: false, pose: front({ mouth: 'smile' }) }, 350)]);
      await Promise.all([sc.tween('w1', { pose: 'wave' }, 350), sc.tween('w2', { pose: 'handOnChest' }, 350)]);
      await wait(900);
    }
  },
  scooter: {
    async intro({ sc }) { sc.spin('scooter', true); await sc.tween('scooter', { x: 300 }, 1500, 'out'); sc.spin('scooter', false); },
    async resolve({ sc, wait }) {
      await sc.tween('target', { pose: { view: 'side', armN: [10, 60], armF: [-4, 10], brows: 'up', hold: 'phone' } }, 220);
      await sc.walk('target', { x: 1000, y: 870, flip: false }, 650, { endPose: 'stand', stride: 12 });
      sc.spin('scooter', true); await sc.tween('scooter', { x: 2400 }, 1500, 'inOut'); sc.spin('scooter', false);
      await wait(200);
    }
  },
  explain: {
    async resolve({ sc }) { await sc.tween('friend', { pose: 'handOnChest' }, 400); }
  }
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
  ctx.el.append(h('div', { class: 'story' }, sceneEl, h('div', { class: 'story-row' }, again)));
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
    await script.intro(api);
    bubble(sceneEl, screen.bubble, 'you right', 'right:5%;bottom:9%');
    await ctx.say(screen.audio.model);
    if (my !== runId) return;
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
  const right = h('section', { class: 'box col' });
  ctx.el.append(h('div', { class: 'lay' }, h('div', { class: 'col' }, sceneEl), right));
  const sc = ctx.makeScene(sceneEl.firstChild, screen.visual, { title: screen.title });
  const api = { sc, wait: ctx.wait, tone: null };
  let tone = null;

  // optional neutral tone selector (no colour or icon cue before the choice)
  let toneRow = null;
  if (screen.tone) {
    const mk = (id, label) => h('button', { class: 'opt tone-btn', type: 'button', 'data-tone': id, 'aria-pressed': 'false', text: label, onclick: () => pickTone(id) });
    toneRow = h('div', { class: 'tone-row', role: 'group', 'aria-label': 'Choose your tone' }, mk('calm', 'Calm'), mk('urgent', 'Urgent'));
    right.append(h('p', { class: 'act-hint', text: 'First choose how you will say it.' }), toneRow);
  } else right.append(h('p', { class: 'act-hint', text: 'Record your answer.' }));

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
    prompt: 'Tap the microphone and speak.',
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
        const b = bubble(sceneEl, modelText, 'you right', 'right:5%;bottom:9%');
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
      rec.setCompare({ label: 'Example', lines: [screen.audio.model], html: esc(`“${modelText}”`) + relayCheck(), onReplay: n => store.saveResponse(screen.id, { modelReplays: n }) });
      queueMicrotask(wireRelay);
    }
  });
  right.append(rec.el);

  // 2.5.6: reflective self-check for the two parts of a relayed warning (no speech recognition).
  const relayCheck = () => screen.relay ? `<div class="col" style="margin-top:10px;font-size:.95rem;font-weight:500"><label class="switch"><input type="checkbox" data-relay="danger"><span>I said what the danger is (wet floor).</span></label><label class="switch"><input type="checkbox" data-relay="location"><span>I said where it is (near the store room).</span></label></div>` : '';
  const wireRelay = () => { for (const inp of rec.el.querySelectorAll('[data-relay]')) { const r = store.response(screen.id); inp.checked = !!(r.selfCheck && r.selfCheck[inp.dataset.relay]); inp.onchange = () => { const cur = store.response(screen.id).selfCheck || {}; store.saveResponse(screen.id, { selfCheck: { ...cur, [inp.dataset.relay]: inp.checked } }); }; } };
  const mo = new MutationObserver(wireRelay); mo.observe(rec.el, { childList: true, subtree: true }); ctx.onCleanup(() => mo.disconnect());

  async function intro() {
    rec.lock(true);
    if (script.intro) await script.intro(api);          // hazard approaches, then freezes before contact
    for (const item of screen.audio.pre || []) {
      const text = ctx.line(item.line).text;
      const b = bubble(sceneEl, text, '', 'left:6%;top:8%');
      await sayAs(ctx, sc, item);
      b.remove();
    }
    if (script.afterPre) await script.afterPre(api);
    await ctx.say(screen.audio.intro);
    if (!screen.tone) rec.lock(false);
  }
  ctx.setListen(async () => { for (const item of screen.audio.pre || []) await sayAs(ctx, sc, item); await ctx.say(screen.audio.intro); });
  intro();
}
