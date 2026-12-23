// Component 3: top-down incident replay + voice recorder (2.1.3).
// The overhead map shows the learner's actual ending (safe / near miss).
import { h, markWords } from '../engine/dom.js';
import { createRecorder } from './recorder.js';
import { ICON } from '../art/icons.js';
import { scene as sceneSpec } from '../content/scenes.js';

// The supplied overhead illustration already shows your footprints and the trolley in the
// side corridor. The overlay walks a "You" marker along the footprints to where you
// stopped in your own run (the saved branch): at the end of the trail, or one step
// nearer for a near miss, then marks the trolley, its warning and the space between.
function mapSVG(outcome, art) {
  const you = outcome === 'nearMiss' ? [1176, 398] : [1122, 362];
  const trolley = [1232, 452];
  const lbl = (id, x, y, w, text) => `<g id="${id}" opacity="0"><rect x="${x}" y="${y}" width="${w}" height="70" rx="35" fill="#fff" stroke="#0E1A40" stroke-opacity=".14" stroke-width="2"/><text x="${x + w / 2}" y="${y + 49}" text-anchor="middle">${text}</text></g>`;
  return `<svg class="scene-svg" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Overhead map of the corridor showing your path and the trolley path.">
    <image href="${art}" x="0" y="0" width="1672" height="941"/>
    <path id="youPath" d="M40,340 L1085,342 Q1118,346 ${you[0]},${you[1]}" fill="none" stroke="none"/>
    <g id="waves" transform="translate(1186,402)" opacity="0" fill="none" stroke="#D97706" stroke-width="10" stroke-linecap="round"><path d="M-40,8q-16,-40 14,-68"/><path d="M-78,22q-30,-74 26,-126"/></g>
    <g id="gap" opacity="0"><path d="M${you[0]},${you[1]} L${trolley[0]},${trolley[1]}" stroke="#0E1A40" stroke-width="6" stroke-dasharray="3 13" stroke-linecap="round"/></g>
    <g id="you" transform="translate(40,340)" opacity="0"><circle r="40" fill="#0F7C8C" fill-opacity=".28"/><circle r="22" fill="#0F7C8C" stroke="#fff" stroke-width="6"/></g>
    <g font-family="Outfit, system-ui, sans-serif" font-weight="700" font-size="44" fill="#0E1A40">${lbl('lblYou', you[0] - 190, you[1] - 150, 150, 'You')}${lbl('lblTr', 1330, 545, 220, 'Trolley')}</g>
  </svg>`;
}

export function replayRecord(ctx) {
  const { screen, store } = ctx;
  const outcome = store.state.trolleyOutcome || 'safe';
  const sceneEl = h('div', { class: 'scene', html: mapSVG(outcome, sceneSpec(screen.visual).frames.main) });
  const chip = h('div', { class: 'scene-chip', text: outcome === 'nearMiss' ? 'Replay: the trolley braked close to you' : 'Replay: you stopped at a safe distance' });
  sceneEl.append(chip);
  const transcriptHost = h('div', {});
  // round replay button in the picture's top corner, like the course's other pictures
  const replayBtn = h('button', { class: 'pic-replay', type: 'button', title: 'Replay the scene', 'aria-label': 'Replay the scene', html: ICON.redo });
  sceneEl.append(replayBtn); sceneEl.classList.add('has-replay');
  const svg = sceneEl.querySelector('svg');
  const q = s => svg.querySelector(s);
  const fade = (el, o, ms = 300) => { el.style.transition = ctx.reduced ? 'none' : `opacity ${ms}ms, transform ${ms}ms`; el.setAttribute('opacity', o); el.style.opacity = o; };

  let playId = 0;
  async function animate() {
    const my = ++playId;
    for (const id of ['#waves', '#you', '#gap', '#lblYou', '#lblTr']) fade(q(id), 0, 0);
    const path = q('#youPath'), len = path.getTotalLength(), you = q('#you');
    const place = t => { const pt = path.getPointAtLength(len * t); you.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`); };
    await ctx.wait(350);
    if (my !== playId) return;
    // 1. you walk along the corridor
    place(ctx.reduced ? 1 : 0); fade(you, 1, 200);
    if (!ctx.reduced) await new Promise(res => {
      const t0 = performance.now();
      const step = now => { if (!ctx.alive() || my !== playId) return; const t = Math.min(1, (now - t0) / 1700); place(t); if (t < 1) requestAnimationFrame(step); else res(); };
      requestAnimationFrame(step);
    });
    if (my !== playId) return;
    fade(q('#lblYou'), 1);
    // 2. the trolley comes out of the side corridor and the warning is called
    fade(q('#lblTr'), 1); fade(q('#waves'), 1);
    await ctx.wait(ctx.reduced ? 0 : 900);
    if (my !== playId) return;
    // 3. the space between you and the trolley
    fade(q('#gap'), 1);
    await ctx.wait(ctx.reduced ? 0 : 500);
    if (my !== playId) return;
    fade(q('#waves'), 0);
  }

  const rec = createRecorder(ctx, {
    maxSeconds: screen.recorder.maxSeconds, prompt: 'Tap to answer',
    onSubmit: async res => {
      if (!res.repeat) {
        // Replay the original warning, then reveal its words.
        fade(q('#waves'), 1);
        await ctx.say(screen.audio.replay);
        fade(q('#waves'), 0);
        transcriptHost.innerHTML = '';
        if (!transcriptHost.isConnected) rec.extra.append(transcriptHost);
        transcriptHost.append(h('div', { class: 'transcript', html: `<small>The warning</small>${markWords(ctx.line(screen.audio.replay).text, ['Watch out', 'Stop'])}` }));
        const fbLine = ctx.line(screen.audio.feedback).text;
        ctx.feedback({ kind: 'good', text: fbLine });
        await ctx.say(screen.audio.feedback);
        store.saveResponse(screen.id, { mode: res.mode, attempts: res.attempts, completed: true, selfCompared: true });
        ctx.complete({ mode: res.mode });
      } else store.saveResponse(screen.id, { attempts: res.attempts, lastMode: res.mode });
      rec.setCompare({
        label: 'Example answers', lines: screen.audio.models,
        html: screen.audio.models.map(m => `<div>${markWords(ctx.line(m).text, ['Stop', 'Watch out'])}</div>`).join(''),
        onReplay: n => store.saveResponse(screen.id, { modelReplays: n })
      });
    }
  });
  rec.frame.prepend(sceneEl);
  ctx.el.append(rec.el);

  async function intro() {
    rec.lock(true);
    await animate();
    await ctx.say(screen.audio.intro);
    rec.lock(false);
  }
  replayBtn.addEventListener('click', () => animate());
  ctx.setListen(() => ctx.say(screen.audio.intro));
  intro();
}
