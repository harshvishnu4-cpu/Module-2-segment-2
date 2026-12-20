// Component 3: top-down incident replay + voice recorder (2.1.3).
// The overhead map shows the learner's actual ending (safe / near miss).
import { h, markWords } from '../engine/dom.js';
import { createRecorder } from './recorder.js';
import { ICON } from '../art/icons.js';

function mapSVG(outcome) {
  const stopY = outcome === 'nearMiss' ? 655 : 780;
  const steps = [];
  for (let y = 1030, i = 0; y >= stopY; y -= 62, i++) steps.push([960 + (i % 2 ? 22 : -22), y]);
  const foot = ([x, y], i) => `<g class="fp" data-i="${i}" opacity="0"><ellipse cx="${x}" cy="${y}" rx="15" ry="24" fill="#1F8F86"/><ellipse cx="${x}" cy="${y - 30}" rx="11" ry="9" fill="#1F8F86"/></g>`;
  return `<svg class="scene-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Overhead map of the corridor showing your path and the trolley path.">
    <rect width="1920" height="1080" fill="#C9D3DA"/>
    <rect x="740" y="0" width="440" height="1080" fill="#EEF2F4"/><rect x="1180" y="300" width="740" height="280" fill="#EEF2F4"/>
    <g stroke="#7E8B97" stroke-width="16" fill="none" stroke-linecap="square"><path d="M740,0V1080"/><path d="M1180,0V300H1920"/><path d="M1920,580H1180V1080"/></g>
    <g stroke="#1F8F86" stroke-opacity=".25" stroke-width="6"><path d="M760,0V1080M1160,0V300M1160,580V1080"/></g>
    <g fill="#B9C5CD"><rect x="660" y="160" width="80" height="120"/><rect x="660" y="720" width="80" height="120"/><rect x="1180" y="820" width="80" height="120"/></g>
    <path id="trPath" d="M1840,440H1090" stroke="#D97706" stroke-width="8" stroke-dasharray="26 20" fill="none" opacity="0"/>
    <g id="fps">${steps.map(foot).join('')}</g>
    <g id="you" transform="translate(960,${stopY - 74})" opacity="0"><circle r="46" fill="#1F8F86"/><circle r="46" fill="none" stroke="#fff" stroke-width="6"/><rect x="-34" y="-74" width="68" height="46" rx="8" fill="#C99A63" stroke="#fff" stroke-width="4"/></g>
    <g id="trolley" transform="translate(1900,440)" opacity="0"><rect x="-120" y="-80" width="240" height="160" rx="14" fill="#56606F"/><rect x="-100" y="-62" width="96" height="124" rx="8" fill="#C99A63"/><rect x="6" y="-62" width="96" height="56" rx="8" fill="#D8AD78"/><rect x="6" y="6" width="96" height="56" rx="8" fill="#C99A63"/><path d="M120,-64H160V64H120" fill="none" stroke="#6B7686" stroke-width="12"/><circle cx="212" cy="0" r="42" fill="#3F78C9"/><circle cx="212" cy="0" r="42" fill="none" stroke="#fff" stroke-width="6"/></g>
    <g id="gap" opacity="0"><path d="M960,${stopY - 128}V540" stroke="#243746" stroke-width="5" stroke-dasharray="4 12" stroke-linecap="round"/><circle cx="960" cy="${stopY - 128}" r="9" fill="#243746"/><circle cx="960" cy="540" r="9" fill="#243746"/></g>
    <g id="waves" transform="translate(1160,440)" opacity="0" fill="none" stroke="#D97706" stroke-width="9" stroke-linecap="round"><path d="M-150,-60q-40,60 0,120"/><path d="M-200,-96q-64,96 0,192"/></g>
    <g font-family="Outfit, system-ui, sans-serif" font-weight="700" font-size="40" fill="#243746"><g id="lblYou" opacity="0"><rect x="1036" y="${stopY - 106}" width="118" height="60" rx="30" fill="#fff"/><text x="1095" y="${stopY - 63}" text-anchor="middle">You</text></g><g id="lblTr" opacity="0"><rect x="1250" y="250" width="190" height="60" rx="30" fill="#fff"/><text x="1345" y="293" text-anchor="middle">Trolley</text></g></g>
  </svg>`;
}

export function replayRecord(ctx) {
  const { screen, store } = ctx;
  const outcome = store.state.trolleyOutcome || 'safe';
  const sceneEl = h('div', { class: 'scene', html: mapSVG(outcome) });
  const chip = h('div', { class: 'scene-chip', text: outcome === 'nearMiss' ? 'Replay: the trolley braked close to you' : 'Replay: you stopped at a safe distance' });
  sceneEl.append(chip);
  const transcriptHost = h('div', {});
  const right = h('section', { class: 'box col' }, h('p', { class: 'act-hint', text: 'Record your answer.' }));
  const replayBtn = h('button', { class: 'btn ghost', type: 'button', html: `${ICON.redo}<span>Replay the scene</span>` });
  ctx.el.append(h('div', { class: 'lay' }, h('div', { class: 'col' }, sceneEl, h('div', { class: 'row center' }, replayBtn), transcriptHost), right));
  const svg = sceneEl.querySelector('svg');
  const q = s => svg.querySelector(s);
  const fade = (el, o, ms = 300) => { el.style.transition = ctx.reduced ? 'none' : `opacity ${ms}ms, transform ${ms}ms`; el.setAttribute('opacity', o); el.style.opacity = o; };

  async function animate() {
    const fps = [...svg.querySelectorAll('.fp')];
    for (const id of ['#you', '#trolley', '#gap', '#waves', '#lblYou', '#lblTr', '#trPath']) fade(q(id), 0, 0);
    fps.forEach(f => fade(f, 0, 0));
    const tr = q('#trolley'); tr.style.transition = 'none'; tr.style.transform = 'translate(1900px,440px)';
    await ctx.wait(350);
    const half = Math.ceil(fps.length * 0.6);
    for (let i = 0; i < half; i++) { fade(fps[i], 0.9, 160); await ctx.wait(ctx.reduced ? 0 : 200); }
    fade(q('#trPath'), 1); fade(tr, 1, 200);
    const endX = outcome === 'nearMiss' ? 1090 : 1130;
    if (!ctx.reduced) tr.style.transition = 'transform 1.3s cubic-bezier(.2,.7,.3,1), opacity .2s';
    tr.getBoundingClientRect(); tr.style.transform = `translate(${endX}px,440px)`;
    fade(q('#waves'), 1);
    for (let i = half; i < fps.length; i++) { fade(fps[i], 0.9, 160); await ctx.wait(ctx.reduced ? 0 : 170); }
    fade(q('#you'), 1); await ctx.wait(ctx.reduced ? 0 : 700);
    fade(q('#waves'), 0); fade(q('#gap'), 1); fade(q('#lblYou'), 1); fade(q('#lblTr'), 1);
  }

  const rec = createRecorder(ctx, {
    maxSeconds: screen.recorder.maxSeconds, prompt: 'Tap the microphone and answer.',
    onSubmit: async res => {
      if (!res.repeat) {
        // Replay the original warning, then reveal its words.
        fade(q('#waves'), 1);
        await ctx.say(screen.audio.replay);
        fade(q('#waves'), 0);
        transcriptHost.innerHTML = '';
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
  right.append(rec.el);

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
