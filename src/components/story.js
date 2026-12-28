// Component 1: story animation (layered scene + audio, optional captions).
// Used by 2.1.1, 2.1.5 and 2.6.5. Completes when the animation/audio finishes;
// "Skip animation" jumps safely to the end state.
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';
import { cardFile } from '../content/scenes.js';
import { NARRATION } from '../content/segment2.js';
import { narratorBoard } from '../narrator-board.js';

const SCRIPTS = {
  // 2.1.1 — the segment opening (the narrator on her own screen: welcome, the goals, Continue), the scene line,
  // then the PIC points at the box and speaks; then you are carrying it down the corridor.
  async receptionBox({ sc, say, wait, opening }) {
    await wait(500);
    if (opening) await opening();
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
  const fit = h('div', { class: 'scene-fit' }, host);
  const wrap = h('div', { class: 'story' }, fit);
  // Segment opening: the narrator has her own screen, as at the opening of Module 1 / Segment 1. She stands on the
  // left and speaks; the goals come up one by one on the board beside her as she says them; Continue (on the board)
  // goes on to the story picture. The goals are on the board, so they are not repeated in her panel (log: false).
  let nb = null, board = null, boardGo = null;
  if (screen.opening) {
    const o = NARRATION.opening;
    nb = narratorBoard({ audio: ctx.audio, reduced: ctx.reduced, heading: o.listTitle, points: o.goals.map(id => ctx.line(id).text) });
    board = nb.el; boardGo = nb.go;
    board.hidden = true;
    fit.append(board);
    ctx.onCleanup(() => nb.destroy());
  }
  // the board takes the picture's place; the instruction bar, the narrator's panel and Skip step aside meanwhile
  const showBoard = on => {
    if (!board) return;
    board.hidden = !on;
    host.style.visibility = on ? 'hidden' : '';
    wrap.classList.toggle('board-on', on);
    ctx.narratorOnStage(on);
    if (on) nb.start();
  };
  let seenOpening = ctx.review;      // Continue waits for her to finish the first time only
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
    showBoard(false);
    const api = {
      sc, host, icons, skipped: () => skip,
      say: (id, opts) => (skip || !live() ? Promise.resolve({ skipped: true }) : ctx.say(id, opts)),
      wait: ms => (skip || !live() ? Promise.resolve() : Promise.race([ctx.wait(ms), new Promise(r => { const t = setInterval(() => { if (skip) { clearInterval(t); r(); } }, 60); ctx.onCleanup(() => clearInterval(t)); })]))
    };
    if (board) api.opening = async () => {
      const o = NARRATION.opening;
      let pressed = false;
      nb.reset();
      boardGo.disabled = !seenOpening;
      boardGo.onclick = () => { pressed = true; ctx.stopVoice(); };
      const on = () => !pressed && !skip && live();
      showBoard(true);
      await api.wait(450);
      if (on()) await api.say(o.hi);
      for (let i = 0; i < o.goals.length && on(); i++) {
        nb.point(i);
        await api.say(o.goals[i], { log: false });
        if (on()) await api.wait(150);
      }
      if (!live()) return;
      nb.all();
      seenOpening = true;
      if (on()) {
        nb.offer();
        while (on()) await ctx.wait(80);          // her screen stays until Continue (or Skip)
      }
      if (!live()) return;
      showBoard(false);
      await api.wait(350);
      await api.say(o.scene);
      await api.wait(250);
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
