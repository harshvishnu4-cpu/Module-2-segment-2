// Component 1: story animation (layered scene + audio, optional captions).
// Used by 2.1.1, 2.1.5 and 2.6.5. Completes when the animation/audio finishes;
// "Skip animation" jumps safely to the end state.
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';
import { cardFile } from '../content/scenes.js';

const SCRIPTS = {
  // 2.1.1 — the PIC points at the box and speaks; then you are carrying it down the corridor.
  async receptionBox({ sc, say, wait }) {
    await wait(500);
    sc.talk('pic', true);
    await say('s211_pic');
    sc.talk('pic', false);
    await wait(250);
    await sc.show('carry', 700);
    await sc.tweenView([58, 22, 1804, 1015], 1300);      // a step forward with the box
    await wait(300);
  },
  // 2.1.5 — you reach the desk with the box; the narrator speaks.
  async deskArrive({ sc, say, wait }) {
    await wait(300);
    await sc.tweenView([58, 22, 1804, 1015], 900);
    await sc.show('desk', 700);
    sc.setView([0, 0, 1920, 1080]);
    await wait(200);
    sc.talk('narrator', true);
    await say('s215_nar');
    sc.talk('narrator', false);
  },
  // 2.6.5 — three summary pictures in sequence, then the PIC bridges to the next task.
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
    sc.talk('pic', true);
    await say('s265_pic');
    sc.talk('pic', false);
  }
};

export function story(ctx) {
  const { screen } = ctx;
  const host = h('div', { class: 'scene' }, h('div', { class: 'scene-host' }));
  const wrap = h('div', { class: 'story' }, h('div', { class: 'scene-fit' }, host));
  let icons = [];
  if (screen.script === 'wrap') {
    const defs = [['sum_listen', 'Listen'], ['sum_understand', 'Understand'], ['sum_act', 'Act']];
    const row = h('div', { class: 'sum-icons' }, defs.map(([art, label]) => h('div', { class: 'sum-ico' }, h('span', { class: 'art' }, h('img', { src: cardFile(art), alt: '', width: 640, height: 640, decoding: 'async' })), label)));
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
