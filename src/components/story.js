// Component 1: story animation (layered scene + audio, optional captions).
// Used by 2.1.1, 2.1.5 and 2.6.5. Completes when the animation/audio finishes;
// "Skip animation" jumps safely to the end state.
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';

const SCRIPTS = {
  // 2.1.1 — PIC points at the box, speaks, then first-person hands lift the box.
  async receptionBox({ sc, say, wait, host }) {
    await wait(500);
    await sc.tween('pic', { pose: 'pointFront' }, 500);
    sc.talk('pic', true);
    await say('s211_pic');
    sc.talk('pic', false);
    await sc.tween('pic', { pose: { view: 'front', armN: [8, 6], armF: [8, 6], mouth: 'smile' } }, 400);
    await wait(250);
    host.classList.add('muted');
    sc.set('fp', { o: 1 });
    await Promise.all([sc.tween('box', { o: 0 }, 350), sc.tween('fp', { y: 1130 }, 950, 'out')]);
    await wait(500);
  },
  // 2.1.5 — the learner reaches the desk and puts the box down; narrator speaks.
  async deskArrive({ sc, say, wait }) {
    await wait(400);
    await Promise.all([sc.tween('fp', { y: 1720 }, 900), (async () => { await wait(450); await sc.tween('box', { o: 1 }, 350); })()]);
    await sc.tween('narrator', { pose: 'talkFront' }, 350);
    sc.talk('narrator', true);
    await say('s215_nar');
    sc.talk('narrator', false);
    await sc.tween('narrator', { pose: { view: 'front', armN: [8, 6], armF: [8, 6], mouth: 'smile' } }, 350);
  },
  // 2.6.5 — three summary icons in sequence, then the PIC bridges to the next task.
  async wrap({ sc, say, wait, icons, skipped }) {
    await wait(400);
    const lit = i => icons[i] && icons[i].classList.add('on');
    const p = say('s265_nar');
    lit(0);
    await Promise.race([p, wait(1700)]); lit(1);
    await Promise.race([p, wait(1500)]); lit(2);
    await p;
    icons.forEach((_, i) => lit(i));
    if (!skipped()) await wait(350);
    await sc.tween('pic', { pose: 'talkFront' }, 350);
    sc.talk('pic', true);
    await say('s265_pic');
    sc.talk('pic', false);
    await sc.tween('pic', { pose: { view: 'front', armN: [8, 6], armF: [8, 6], mouth: 'smile' } }, 350);
  }
};

export function story(ctx) {
  const { screen } = ctx;
  const host = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const wrap = h('div', { class: 'story' }, host);
  let icons = [];
  if (screen.script === 'wrap') {
    const defs = [['ear', 'Listen'], ['bubble', 'Understand'], ['walk', 'Act']];
    const row = h('div', { class: 'sum-icons' }, defs.map(([ic, label]) => h('div', { class: 'sum-ico' }, h('span', { html: ICON[ic] }), label)));
    icons = [...row.children];
    wrap.append(row); wrap.classList.add('has-icons');
  }
  const skipBtn = h('button', { class: 'btn ghost', type: 'button', text: 'Skip animation' });
  const again = h('button', { class: 'btn ghost', type: 'button', html: `${ICON.redo}<span>Watch again</span>`, hidden: true });
  wrap.append(h('div', { class: 'story-row' }, skipBtn, again));
  ctx.el.append(wrap);

  let runId = 0, active = null;
  async function run() {
    const my = ++runId;
    if (active) active.destroy();
    let skip = false;
    host.classList.remove('muted');
    icons.forEach(i => i.classList.remove('on'));
    const sc = (active = ctx.makeScene(host.firstChild, screen.visual, { title: screen.title }));
    skipBtn.hidden = false; again.hidden = true;
    skipBtn.onclick = () => { skip = true; sc.reduced = true; ctx.stopVoice(); };
    const live = () => my === runId;
    const api = {
      sc, host, icons, skipped: () => skip,
      say: id => (skip || !live() ? Promise.resolve({ skipped: true }) : ctx.say(id)),
      wait: ms => (skip || !live() ? Promise.resolve() : Promise.race([ctx.wait(ms), new Promise(r => { const t = setInterval(() => { if (skip) { clearInterval(t); r(); } }, 60); ctx.onCleanup(() => clearInterval(t)); })]))
    };
    await SCRIPTS[screen.script](api);
    if (!live()) return;
    skipBtn.hidden = true; again.hidden = false;
    ctx.complete({ watched: !skip });
  }
  again.onclick = () => run();
  ctx.setListen(() => run());
  run();
}
