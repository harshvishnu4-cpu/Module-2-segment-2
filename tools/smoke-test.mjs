// Browser smoke tests:  node tools/smoke-test.mjs [--only=linear,walk,mic,gate,layout,access,narrator] [--port=<n>] [--shots=<dir>]
// Layout audit:         node tools/smoke-test.mjs --only=audit [--size=1280x720] [--fast] [--report=<file.json>] [--shots=<dir>]
// Needs Google Chrome / Chromium and the dev dependency puppeteer-core (npm install).
// Starts its own static server, then:
//   linear  plays all 49 screens in order as a learner (no debug mode, no seeded state)
//   walk    trolley timing, pause, near miss, blur, pointer cancel, tap toggle, reload
//   mic     microphone denied, unsupported, 15-second limit
//   gate    autoplay blocked → Enable sound control
//   layout  every screen at four viewport sizes: no horizontal overflow
//   access  keyboard-only path, reduced motion, transcript-support mode, reset
//   narrator the narrator panel: opening, following the voice, back / next, hear again, hide / show, feedback in its place
//   audit   (only when asked for) plays all 49 screens at 1440×900, 1280×720, 768×1024 and 375×667 and, in every
//           state on the way, looks for overlapping pieces, covered controls, clipped text and unwanted scrolling
//           (tools/lib/layout-audit.mjs). --fast plays the voice files three times faster.
// Audio plays in real time (muted), so the full run takes roughly 15 minutes.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layoutAudit } from './lib/layout-audit.mjs';

const arg = name => (process.argv.find(a => a.startsWith(`--${name}=`)) || '').split('=')[1];
const root = arg('root') ? resolve(arg('root')) : join(dirname(fileURLToPath(import.meta.url)), '..');   // --root: audit another copy of the app
const FAST = process.argv.includes('--fast');
const only = (arg('only') || 'linear,walk,mic,gate,layout,access,narrator').split(',');
const shotsDir = arg('shots');
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

let puppeteer;
try { puppeteer = (await import('puppeteer-core')).default; }
catch { console.log('puppeteer-core is not installed. Run "npm install" first. Browser smoke tests were NOT run.'); process.exit(2); }
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => p && existsSync(p));
if (!CHROME) { console.log('Chrome was not found. Set CHROME_PATH. Browser smoke tests were NOT run.'); process.exit(2); }

const PORT = +arg('port') || 8700 + Math.floor(Math.random() * 200);   // --port: give each process its own when several suites run at once
const BASE = `http://localhost:${PORT}/index.html`;
const server = spawn(process.execPath, [join(root, 'tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });   // the copy of the app under test serves itself
const sleep = ms => new Promise(r => setTimeout(r, ms));
await sleep(700);

const results = [];
const check = (group, name, pass, detail = '') => { results.push({ group, name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  [${group}] ${name}${detail ? ' — ' + detail : ''}`); };
const problems = [];           // console errors, page errors, failed or external requests

async function open({ autoplay = true, fakeMic = true, viewport = [1440, 900], init = null } = {}) {
  const args = ['--mute-audio'];
  args.push(autoplay ? '--autoplay-policy=no-user-gesture-required' : '--autoplay-policy=document-user-activation-required');
  if (fakeMic) args.push('--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream');
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args });
  const page = await browser.newPage();
  await page.setViewport({ width: viewport[0], height: viewport[1] });
  if (init) await page.evaluateOnNewDocument(init);
  page.on('console', m => { if (m.type() === 'error') problems.push('console error: ' + m.text()); });
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  page.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) problems.push('request failed: ' + r.url()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(`http://localhost:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:')) problems.push('external request: ' + u); });
  const api = {
    browser, page,
    mark: async () => {},                                    // the audit suite looks at the layout at each named state
    auditing: false,
    st: () => page.evaluate(() => JSON.parse(JSON.stringify(window.__watchOut.store.state))),
    cur: () => page.evaluate(() => (document.body.classList.contains('in-stage') ? window.__watchOut.store.state.currentScreenId : 'home')),
    wait: (fn, timeout = 60000, ...a) => page.waitForFunction(fn, { timeout }, ...a),
    // Continue is "visible" once the feedback sheet has finished sliding in (it starts below the viewport).
    nextVisible: (timeout = 90000) => page.waitForFunction(() => { const go = document.querySelector('.nboard[data-state="done"] .nboard-go'); if (go) go.click();   // the narrator's own screen (2.1.1): press its Continue once it is offered
      const b = document.querySelector('#fbNext'); if (b.hidden) return false; const r = b.getBoundingClientRect(); return r.height > 0 && r.bottom <= innerHeight && document.querySelector('#fb').getAnimations().every(a => a.playState !== 'running'); }, { timeout }),
    clickText: text => page.evaluate(t => { const b = [...document.querySelectorAll('#stBody button')].find(x => x.textContent.trim() === t && !x.disabled && !x.hidden); if (!b) throw new Error('button not found: ' + t); b.click(); }, text),
    lms: () => page.evaluate(() => window.__watchOut.lms.log.reduce((a, e) => (a[e.name] = (a[e.name] || 0) + 1, a), {})),
    overflow: () => page.evaluate(() => { const w = window.innerWidth; const wide = [...document.querySelectorAll('#stBody *, .st-head *, #instr, #fb')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !e.closest('svg') && !e.closest('.scene') && !e.closest('.pic-opt') && !e.closest('.thumb') && !e.closest('.hub-bg') && !e.closest('.flip') && !e.closest('.ship'); }); return { scroll: document.documentElement.scrollWidth > w + 1, wide: wide.slice(0, 3).map(e => e.tagName + '.' + e.className) }; }),
    shot: name => (shotsDir ? page.screenshot({ path: join(shotsDir, name + '.png') }) : null),
    fresh: async (url = BASE) => { await page.goto(url, { waitUntil: 'networkidle0' }); await page.evaluate(() => localStorage.clear()); await page.goto(url, { waitUntil: 'networkidle0' }); },
    seed: async (stages, extra = '', ids = []) => { await page.goto(BASE, { waitUntil: 'networkidle0' }); await page.evaluate((stages, extra, ids) => { localStorage.clear(); const w = window.__watchOut; w.store.reset(); w.store.state.completedScreenIds = w.SCREENS.filter(x => stages.includes(x.stage) || ids.includes(x.id)).map(x => x.id); w.store.state.trolleyOutcome = 'safe'; if (extra) Object.assign(w.store.state.settings, JSON.parse(extra)); w.store.save(); }, stages, extra, ids); await page.goto(BASE, { waitUntil: 'networkidle0' }); }
  };
  return api;
}

// Record with the (fake) microphone, or use the honest "practise aloud" path.
async function speakOnce(t, useMic) {
  await t.wait(() => { const m = document.querySelector('.rec-mic'); return m && !m.disabled; });
  await t.mark('ready');
  if (useMic) {
    await t.page.click('.rec-mic');
    await t.wait(() => document.querySelector('.rec').dataset.state === 'recording', 15000);
    await sleep(1100);
    await t.mark('recording');
    await t.page.click('.rec-mic');
    await t.wait(() => document.querySelector('.rec').dataset.state === 'review', 15000);
    await t.mark('review');
    await t.page.click('[data-act="submit"]');
  } else {
    await t.page.click('.rec [data-act="aloud-link"]');
    await t.mark('aloud');
    await t.page.click('[data-act="said"]');
  }
}
// A stage opening: the narrator's own screen comes before the first screen of Stages 2.2 – 2.6. Wait for her to finish, then Continue.
async function passOpener(t, log) {
  if (!await t.page.evaluate(() => !!document.querySelector('#stBody > .opener'))) return false;
  await t.wait(() => document.querySelector('.opener')?.dataset.state === 'done', 90000);
  if (log) (log.openers ||= []).push(await t.page.evaluate(() => ({ stage: document.querySelector('#stName').textContent, kicker: document.querySelector('#stChip').textContent, said: document.querySelector('.nboard').dataset.said, words: document.querySelector('.nboard-cap').textContent, go: document.querySelector('.nboard-go').textContent, panel: !!document.querySelector('.nar-card').offsetParent, instr: !document.querySelector('#instr').hidden })));
  await t.mark('stage opening');
  await t.page.click('.opener .nboard-go'); await sleep(400);
  return true;
}
const screenInfo = t => t.page.evaluate(() => { const w = window.__watchOut; const s = w.SCREENS.find(x => x.id === w.store.state.currentScreenId); return { id: s.id, type: s.type, correctId: s.correctId, correctIds: s.correctIds, tone: s.tone ? s.tone.correctId : null, final: !!s.final }; });
const preAnswerLeak = t => t.page.evaluate(() => ({ panel: Object.values(window.__watchOut.audio.lines).some(l => l.assess && document.querySelector('#narText').textContent.includes(l.text)), transcript: !!document.querySelector('#stBody .transcript'), caption: !document.querySelector('#cap').hidden && /warning|stop|careful|fire|mind|help|look|watch/i.test(document.querySelector('#cap').innerText) && !/Narrator/.test(document.querySelector('#cap').innerText) }));

// Audit only: give a wrong answer first, look at the "try again" state, then wait until the answers are open again.
async function wrongFirst(t, sel, correctId) {
  const wrong = await t.page.evaluate((sel, correctId) => { const b = [...document.querySelectorAll(sel)].find(x => !x.disabled && x.dataset.choice !== correctId); if (b) b.click(); return !!b; }, sel, correctId);
  if (!wrong) return;
  await t.wait(() => !document.querySelector('#fb').hidden, 20000).catch(() => {});
  await sleep(400);
  await t.mark('wrong');
  await t.wait((sel, correctId) => { const b = document.querySelector(`${sel}[data-choice="${correctId}"]`); return b && !b.disabled; }, 40000, sel, correctId);
}

// One handler per screen type: does what a learner must do to finish the screen.
const HANDLERS = {
  story: async t => {
    // 2.1.1 opens on the narrator's own screen: wait for her to finish, then Continue to the story picture
    if (await t.page.evaluate(() => !!document.querySelector('.nboard'))) {
      await t.wait(() => document.querySelector('.nboard')?.dataset.state === 'done', 90000);
      await t.mark('narrator screen');
      await t.page.click('.nboard-go'); await sleep(900);
      await t.mark('story picture');
    }
    await t.nextVisible();
  },
  example: async t => { await t.nextVisible(); },
  summary: async t => { await t.nextVisible(); },
  listenIntro: async t => { await t.nextVisible(); },
  urgencyIntro: async t => { await t.nextVisible(); },
  walk: async (t, info, log) => {
    await t.wait(() => { const b = document.querySelector('.hold-btn'); return b && !b.disabled; });
    await t.mark('ready');
    await sleep(2000);
    log.walkIdleState = await t.page.evaluate(() => document.querySelector('#stBody').dataset.walkState);
    const t0 = Date.now();
    await t.page.keyboard.down('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'WARNING', 15000);
    log.walkHeldSeconds = (Date.now() - t0) / 1000;
    await sleep(450);
    await t.page.keyboard.up('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'RESOLVED', 20000);
    log.walkOutcome = await t.page.evaluate(() => document.querySelector('#stBody').dataset.walkOutcome);
    log.walkGap = +(await t.page.evaluate(() => document.querySelector('#stBody').dataset.walkGap));
    await t.mark('resolved');
    await t.nextVisible();
  },
  replayRecord: async t => { await speakOnce(t, true); await t.nextVisible(); },
  speak: async (t, info, log) => {
    if (info.tone) {
      log.toneGate = log.toneGate ?? await t.page.evaluate(() => document.querySelector('.rec-mic').disabled);
      await sleep(6000);
      await t.mark('tone');
      await t.page.click(`.tone-btn[data-tone="${info.tone}"]`);
    }
    await speakOnce(t, info.id !== '2.5.3' && info.id !== '2.5.8');
    await t.nextVisible();
  },
  vocabHub: async (t, info, log) => {
    const order = [4, 1, 5, 0, 3, 2];                        // learner-chosen (non-linear) order
    await t.wait(() => document.querySelectorAll('.hub-grid .vcard').length === 6);
    log.wordIcons = await t.page.evaluate(() => Promise.all([...document.querySelectorAll('.hub-grid .vcard')].map(card => new Promise(done => {
      const href = card.querySelector('svg image')?.getAttribute('href');
      if (!href) return done({ href: null, w: 0 });
      const im = new Image(); im.onload = () => done({ href, w: im.naturalWidth }); im.onerror = () => done({ href, w: 0 }); im.src = href;
    }))));
    await t.mark('ready');
    for (const i of order) {
      await t.wait(() => document.querySelectorAll('.hub-grid .vcard').length === 6);
      await t.page.evaluate(i => document.querySelectorAll('.hub-grid .vcard')[i].click(), i);
      await t.wait(() => document.querySelector('.flip'));
      log.visited.push(await t.cur());
      if (t.auditing) { t.auditScreen(await t.cur()); await t.mark('card-front'); }
      log.cardFlippedEarly = log.cardFlippedEarly || await t.page.evaluate(() => document.querySelector('.flip').classList.contains('flipped'));
      await t.wait(() => document.querySelector('.flip').classList.contains('flipped'), 20000);
      await sleep(250);
      await t.mark('card-back');
      await t.clickText('Back to cards');
      if (t.auditing) t.auditScreen('2.2.1');
    }
    await t.nextVisible();
  },
  vocabSay: async t => {
    for (let i = 0; i < 6; i++) {
      await speakOnce(t, i % 2 === 0);
      await t.wait(() => document.querySelector('.rec').dataset.state === 'compare', 30000);
      if (i < 2) await t.mark('compare');
      if (i < 5) await t.clickText('Next word');
    }
    await t.nextVisible();
  },
  vocabMatch: async (t, info, log) => {
    for (let i = 0; i < 6; i++) {
      await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
      if (i === 0) { log.matchLeak = await preAnswerLeak(t); await t.mark('ready'); }
      const correct = await t.page.evaluate(() => { const r = window.__watchOut.store.state.responses['2.2.9']; return r.order.find(id => !(r.rounds && r.rounds[id] && r.rounds[id].completed)).replace('match_', ''); });
      await t.page.click(`.pic-opt[data-choice="${correct}"]`);
      await t.wait(() => { const b = [...document.querySelectorAll('#stBody .btn')].find(x => /Next warning|See all six/.test(x.textContent)); return b && !b.hidden; }, 40000);
      if (i === 0) await t.mark('round-done');
      await t.page.evaluate(() => [...document.querySelectorAll('#stBody .btn')].find(x => /Next warning|See all six/.test(x.textContent)).click());
    }
    await t.nextVisible();
  },
  listen: async (t, info, log) => {
    await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
    const leak = await preAnswerLeak(t);
    const replayOffered = await t.page.evaluate(() => !document.querySelector('.speaker-btn').disabled);
    log.listenLeaks += leak.transcript || leak.caption || leak.panel || replayOffered ? 1 : 0;
    log.listenOrders.push(await t.page.evaluate(() => [...document.querySelectorAll('.pic-opt')].map(b => b.dataset.choice).join(',')));
    await t.mark('ready');
    if (t.auditing && info.id === '2.3.2') await wrongFirst(t, '.pic-opt', info.correctId);
    await t.page.click(`.pic-opt[data-choice="${info.correctId}"]`);
    await t.nextVisible();
  },
  urgency: async (t, info, log) => {
    await t.wait(() => [...document.querySelectorAll('.opt[data-choice]')].some(b => !b.disabled), 40000);
    const leak = await preAnswerLeak(t);
    // what the picture shows before the first answer: which supplied frame is visible, and the camera view
    const hazard = await t.page.evaluate(() => { const svg = document.querySelector('.scene svg.scene-svg'); if (!svg) return ''; const on = [...svg.querySelectorAll('image[data-frame]')].filter(i => +i.getAttribute('opacity') > 0); return on.map(i => i.dataset.frame + '@' + i.getAttribute('href')).join(',') + '|' + svg.getAttribute('viewBox'); });
    log.urgencyLeaks += leak.transcript || leak.caption || leak.panel ? 1 : 0;
    log.urgencyStart[info.id] = hazard + '|' + await t.page.evaluate(() => [...document.querySelectorAll('.opt[data-choice]')].map(b => b.dataset.choice).join(''));
    await t.mark('ready');
    if (t.auditing && info.id === '2.4.2') await wrongFirst(t, '.opt[data-choice]', info.correctId);
    await t.page.click(`.opt[data-choice="${info.correctId}"]`);
    await t.nextVisible();
  },
  clues: async t => {
    for (let i = 0; i < 3; i++) { await t.wait(i => { const c = document.querySelectorAll('.clue')[i]; return c && !c.disabled; }, 40000, i); if (i === 0) await t.mark('ready'); await t.page.evaluate(i => document.querySelectorAll('.clue')[i].click(), i); await sleep(200); }
    await t.nextVisible();
  },
  reading: async t => { await sleep(1500); await t.mark('ready'); await t.clickText('Read the passage'); await sleep(300); await t.mark('passage'); await t.clickText('I have finished reading'); await t.nextVisible(); },
  mcq: async (t, info) => { await t.wait(() => document.querySelectorAll('.opt[data-choice]:not(:disabled)').length === 3, 40000); await t.mark('ready'); if (t.auditing) await wrongFirst(t, '.opt[data-choice]', info.correctId); await t.page.click(`.opt[data-choice="${info.correctId}"]`); await t.nextVisible(); },
  reasonSort: async (t, info) => { for (const id of info.correctIds) { await t.page.click(`.bank button[data-chip="${id}"]`); await sleep(120); } await t.mark('placed'); await t.clickText('Check'); await t.nextVisible(); },
  compare: async (t, info, log) => {
    await sleep(1500);
    log.compareEarly = await t.page.evaluate(() => [...document.querySelectorAll('.ab [data-choice]')].some(b => !b.disabled));
    await t.wait(() => [...document.querySelectorAll('.ab [data-choice]')].every(b => !b.disabled), 60000);
    log.compareLeak = await preAnswerLeak(t);
    await t.mark('ready');
    await t.page.click(`.ab [data-choice="${info.correctId}"]`);
    await t.nextVisible();
  }
};

// ---- A. full linear run -------------------------------------------------------------------
async function linear() {
  const G = 'linear';
  const t = await open();
  const log = { visited: [], listenLeaks: 0, listenOrders: [], urgencyLeaks: 0, urgencyStart: {}, overflow: [] };
  try {
    await t.fresh();
    const expected = await t.page.evaluate(() => window.__watchOut.SCREENS.map(s => s.id));
    check(G, 'home shows Stage 1 as the only open stage', await t.page.evaluate(() => document.querySelectorAll('.rm-step.locked').length === 5 && document.querySelector('.ov-go').textContent.trim() === 'Start'));
    await t.page.click('.ov-go');
    for (let n = 0; n < 60; n++) {
      const info = await screenInfo(t);
      log.visited.push(info.id);
      const h = HANDLERS[info.type];
      if (!h) throw new Error('no handler for ' + info.type);
      await passOpener(t, log);
      await h(t, info, log);
      const of = await t.overflow(); if (of.scroll || of.wide.length) log.overflow.push(info.id + ' ' + JSON.stringify(of));
      if (shotsDir) await t.shot('linear_' + info.id);
      const before = await t.lms();
      await t.page.click('#fbNext');
      await sleep(450);
      if (info.final) {
        check(G, 'final screen shows a clear end state (no fabricated Segment 3)', await t.page.evaluate(() => !document.querySelector('#modal').hidden && /Segment 3 is not part of this package/.test(document.querySelector('#modal').innerText)));
        const after = await t.lms();
        check(G, 'onSegmentComplete emitted once at the end', !before.onSegmentComplete && after.onSegmentComplete === 1);
        await t.page.evaluate(() => document.querySelector('#modalClose').click()); await sleep(200);
        await t.page.evaluate(() => { document.querySelector('#fbNext').click(); }); await sleep(200);
        await t.page.evaluate(() => { const b = document.querySelector('#modalClose'); if (b) b.click(); document.querySelector('#nextPart').click(); }); await sleep(200);
        check(G, 'repeating Continue does not emit completion again', (await t.lms()).onSegmentComplete === 1);
        break;
      }
    }
    const s = await t.st();
    const ops = log.openers || [];
    check(G, 'the narrator’s own screen opens each of Stages 2.2 – 2.6 (stage number, her line said to the end, Continue, no panel or instruction bar meanwhile)', ops.length === 5 && ops.every((o, i) => o.kicker === `Stage ${i + 2} of 6` && o.said === '1' && o.words.length > 10 && o.go === 'Continue' && !o.panel && !o.instr), ops.map(o => `${o.kicker}: ${o.stage}`).join(' | '));
    const unique = [...new Set(log.visited)];
    check(G, 'all 49 unique screen IDs were visited', unique.length === 49 && expected.every(id => unique.includes(id)), `${unique.length} visited`);
    const cards = log.visited.filter(id => /^2\.2\.[2-7]$/.test(id));
    check(G, 'six vocabulary cards opened in a learner-chosen order', cards.length === 6 && cards.join() !== cards.slice().sort().join(), cards.join(' '));
    check(G, 'linear order matches the content file (cards aside)', log.visited.filter(id => !cards.includes(id)).join() === expected.filter(id => !cards.includes(id)).join());
    check(G, '49 screens saved as complete; six stages complete', s.completedScreenIds.length === 49 && Object.values(s.stageProgress).filter(p => p.completed).length === 6);
    check(G, 'trolley: no trigger while standing still', log.walkIdleState === 'READY');
    check(G, 'trolley: warning after 3–6 s of walking', log.walkHeldSeconds >= 2.9 && log.walkHeldSeconds <= 6.6, `${log.walkHeldSeconds.toFixed(2)} s`);
    check(G, 'trolley: prompt release gives the safe ending with a gap', log.walkOutcome === 'safe' && log.walkGap > 2.2 && s.trolleyOutcome === 'safe', `gap ${log.walkGap} m`);
    check(G, 'vocabulary card shows its back only after the audio', log.cardFlippedEarly === false);
    check(G, 'Vocabulary hub: all six cards show a supplied word picture, and each picture loads', (log.wordIcons || []).length === 6 && log.wordIcons.every(i => i.href && i.href.startsWith('assets/art/words/') && i.w >= 256) && new Set(log.wordIcons.map(i => i.href)).size === 6, JSON.stringify((log.wordIcons || []).map(i => `${i.href}:${i.w}`)));
    check(G, 'My Words holds exactly six entries', Object.keys(s.vocabulary).length === 6);
    check(G, 'six words exposed and six spoken', s.exposedWordIds.length === 6 && s.spokenWordIds.length === 6);
    check(G, 'matching game: no transcript or caption before the answer, and no warning words in the narrator panel', !log.matchLeak.transcript && !log.matchLeak.caption && !log.matchLeak.panel);
    check(G, 'Stage 2.3: no transcript, caption or replay before the first answer (8 rounds)', log.listenLeaks === 0 && log.listenOrders.length === 8);
    check(G, 'Stage 2.3: answer positions are shuffled, not always correct-first', log.listenOrders.some((o, i) => o.split(',')[0] !== ['stand_still', 'step_aside', 'hand_away', 'leave_exit', 'bend_under', 'offer_help', 'look_step', 'move_away'][i]), log.listenOrders.map(o => o.split(',')[0]).join(' '));
    check(G, 'Stage 2.4: no transcript or caption before the first answer (8 questions)', log.urgencyLeaks === 0 && Object.keys(log.urgencyStart).length === 8);
    { const sameStart = log.urgencyStart['2.4.2'] === log.urgencyStart['2.4.3'] && log.urgencyStart['2.4.4'] === log.urgencyStart['2.4.5'] && log.urgencyStart['2.4.6'] === log.urgencyStart['2.4.7'] && ['2.4.2', '2.4.4', '2.4.6', '2.4.10'].every(id => /^start@[^,|]+\|/.test(log.urgencyStart[id] || '')); check(G, 'Stage 2.4: each pair opens on the same neutral start picture (no outcome frame before the answer)', sameStart, sameStart ? '' : JSON.stringify(log.urgencyStart)); }
    check(G, 'My Notes holds the three clues', s.notes.urgencyClues && s.notes.urgencyClues.clueIds.length === 3);
    check(G, 'tone screens keep the microphone locked until a tone is chosen', log.toneGate === true);
    check(G, 'recorded and practise-aloud modes are logged honestly', s.responses['2.5.2'].mode === 'recorded' && s.responses['2.5.3'].mode === 'aloud' && s.responses['2.1.4'].mode === 'recorded');
    check(G, 'no raw audio in saved state', !/blob:|data:audio|base64/i.test(JSON.stringify(s)) && JSON.stringify(s).length < 20000, `${JSON.stringify(s).length} bytes`);
    check(G, '2.6.4: answers locked until both clips were heard; no transcript first', log.compareEarly === false && !log.compareLeak.transcript && !log.compareLeak.caption && !log.compareLeak.panel);
    const lms = await t.lms();
    check(G, 'LMS callbacks: 49 screen completions, 1 vocabulary save, 1 notes save, 1 segment completion', lms.onScreenComplete === 49 && lms.onVocabularySave === 1 && lms.onNotesSave === 1 && lms.onSegmentComplete === 1, JSON.stringify(lms));
    check(G, 'no horizontal overflow on any screen at 1440×900', log.overflow.length === 0, log.overflow.slice(0, 3).join(' ; '));
    // reload: completed state persists, review is possible, completion is not re-emitted
    await t.page.reload({ waitUntil: 'networkidle0' });
    check(G, 'after reload the home page shows 6 of 6 done and Review', await t.page.evaluate(() => /6 of 6/.test(document.querySelector('#segProg').innerText) && document.querySelector('.ov-go').textContent.trim() === 'Review'));
    await t.page.evaluate(() => window.__watchOut.openScreen('2.6.5')); await t.nextVisible(); await t.page.click('#fbNext'); await sleep(300);
    check(G, 'finishing again after reload does not emit completion', !(await t.lms()).onSegmentComplete && (await t.st()).segmentCompleted === true);
    await t.page.evaluate(() => { const b = document.querySelector('#modalClose'); if (b) b.click(); }); await sleep(200);
    await t.page.click('#menuBtn'); await sleep(250);
    await t.page.evaluate(() => [...document.querySelectorAll('.menu-item')].find(b => /My Words/.test(b.textContent)).click()); await sleep(250);
    check(G, 'My Words opens six entries with Listen buttons', await t.page.evaluate(() => document.querySelectorAll('.word-row').length === 6 && document.querySelectorAll('.word-row button').length === 6));
    const before = await t.cur();
    await t.page.evaluate(() => document.querySelector('#modalClose').click()); await sleep(200);
    check(G, 'closing My Words returns to the same screen', (await t.cur()) === before);
  } catch (e) { check(G, 'linear run finished without a driver error', false, `${e.message} at ${log.visited[log.visited.length - 1]}`); if (shotsDir) await t.shot('linear_error'); }
  await t.browser.close();
}

// ---- B. trolley behaviour --------------------------------------------------------------------
async function walk() {
  const G = 'walk';
  const t = await open();
  const ds = () => t.page.evaluate(() => ({ ...document.querySelector('#stBody').dataset }));
  try {
    await t.fresh(`${BASE}?debug=1&screen=2.1.2&trigger=3`);
    await t.wait(() => document.querySelector('.hold-btn'));
    await t.page.evaluate(() => document.activeElement && document.activeElement.blur());
    // the 3D view (three.js) must start and draw a real picture
    const got3d = await t.page.waitForFunction(() => document.querySelector('#stBody').dataset.walkRenderer === '3d', { timeout: 8000 }).then(() => true, () => false);
    const v3 = () => t.page.evaluate(() => { const v = window.__walk.view3d; return v ? v.state() : null; });
    const picture = await t.page.evaluate(() => { const v = window.__walk.view3d; if (!v) return 0; v.renderNow(); const c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'); g.drawImage(v.canvas, 0, 0, 160, 90); const d = g.getImageData(0, 0, 160, 90).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4); return seen.size; });
    check(G, '3D view starts and draws the corridor (WebGL canvas with a varied picture)', got3d && picture > 40, `renderer ${got3d ? '3d' : '2d'}, ${picture} colours`);
    const cam0 = await v3();
    await t.page.keyboard.down('Space'); await sleep(1500); await t.page.keyboard.up('Space');
    const cam1 = await v3();
    check(G, '3D view: the camera moves forward while walking and the trolley is hidden before the warning', !!cam0 && !!cam1 && cam0.cameraZ === 0 && cam1.cameraZ < -1.4 && cam1.cameraZ > -2.4 && !cam1.trolleyVisible, cam1 ? `camera z ${cam1.cameraZ.toFixed(2)} m` : 'no 3D view');
    const mid = await ds();
    await sleep(2600);                                         // paused: the countdown must not advance
    const paused = await ds();
    check(G, 'release before the warning pauses movement and the countdown', mid.walkMoving === 'false' && paused.walkState === 'WALKING', `state ${paused.walkState}`);
    const t0 = Date.now();
    await t.page.keyboard.down('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState !== 'WALKING', 10000);
    const more = (Date.now() - t0) / 1000;
    check(G, 'warning arrives at 3 s cumulative walking (1.5 s + ~1.5 s)', more > 1.2 && more < 2.2, `${more.toFixed(2)} s more`);
    await sleep(500); const roll1 = await v3(); await sleep(400); const roll2 = await v3();
    check(G, '3D view: the trolley rolls out of the side passage ahead of the camera', !!roll1 && !!roll2 && roll1.trolleyVisible && roll2.trolleyX < roll1.trolleyX && roll2.trolleyZ < roll2.cameraZ - 2.2, roll2 ? `x ${roll1.trolleyX.toFixed(2)} → ${roll2.trolleyX.toFixed(2)} m, ${(roll2.cameraZ - roll2.trolleyZ).toFixed(2)} m ahead` : 'no 3D view');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'RESOLVED', 20000);   // keep holding → near miss
    await t.page.keyboard.up('Space');
    const near = await ds();
    check(G, 'holding through the warning gives a near miss that stops short (no contact)', near.walkOutcome === 'nearMiss' && +near.walkGap > 2.2, `gap ${near.walkGap} m`);
    check(G, 'near miss is saved as the branch', (await t.st()).trolleyOutcome === 'nearMiss');
    await sleep(900);
    const endNear = await t.page.evaluate(() => { const v = window.__walk.view3d, o = id => +getComputedStyle(document.querySelector('#' + id)).opacity; return v ? { ...v.state(), flat: o('wkSafe') + o('wkNear'), canvas: !!document.querySelector('canvas.walk3d'), hands: v.hasHands && getComputedStyle(document.querySelector('#wkHands')).display === 'none' } : null; });
    check(G, '3D view: the near-miss ending stays in the scene (no flat ending picture; trolley still ahead, not touching)', !!endNear && endNear.ending === 'nearMiss' && endNear.flat === 0 && endNear.canvas && endNear.trolleyVisible && endNear.cameraZ - endNear.trolleyZ > 2.2, endNear ? `${(endNear.cameraZ - endNear.trolleyZ).toFixed(2)} m apart` : 'no 3D view');
    check(G, '3D view: the supplied hands-and-box picture is drawn inside the scene', !!endNear && endNear.hands);
    await t.nextVisible(); await t.shot('walk_nearmiss');
    // Try again → safe; first outcome is kept
    await t.clickText('Try again'); await sleep(300);
    const back = await v3();
    check(G, '3D view: Try again puts the camera back at the start and hides the trolley', !!back && back.cameraZ === 0 && !back.trolleyVisible);
    const box = await (await t.page.$('.hold-btn')).boundingBox();
    await t.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await t.page.mouse.down(); await sleep(600);
    const held = await ds();
    await t.page.evaluate(() => window.dispatchEvent(new Event('blur'))); await sleep(150);
    const blurred = await ds();
    check(G, 'pointer hold walks; window blur stops walking', held.walkMoving === 'true' && blurred.walkMoving === 'false');
    await t.page.mouse.up(); await sleep(100);
    await t.page.mouse.down(); await sleep(300);
    await t.page.evaluate(() => document.querySelector('.hold-btn').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1 }))); await sleep(120);
    check(G, 'pointer cancel stops walking', (await ds()).walkMoving === 'false');
    await t.page.mouse.up();
    await t.page.evaluate(() => { const i = document.querySelector('.walk-ctl .switch input'); i.click(); }); await sleep(150);
    await t.page.click('.hold-btn'); await sleep(300);
    const tapOn = await ds();
    await t.page.click('.hold-btn'); await sleep(200);
    check(G, 'tap-to-walk toggle starts and stops walking', tapOn.walkMoving === 'true' && (await ds()).walkMoving === 'false');
    await t.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await sleep(250);
    const touched = await ds();
    await t.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await sleep(200);
    check(G, 'touch tap works in tap mode', touched.walkMoving === 'true' && (await ds()).walkMoving === 'false');
    await t.page.click('.hold-btn');                           // walk on in tap mode until the warning, then stop
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'WARNING', 12000);
    await sleep(350); await t.page.click('.hold-btn');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'RESOLVED', 20000);
    const again = await ds(); const s = await t.st();
    check(G, 'replay can end safely; the first saved branch is not overwritten', again.walkOutcome === 'safe' && s.trolleyOutcome === 'nearMiss' && s.responses['2.1.2'].lastReplayOutcome === 'safe', JSON.stringify({ replays: s.responses['2.1.2'].replays }));
    await sleep(1100);
    const endSafe = await t.page.evaluate(() => { const v = window.__walk.view3d, o = id => +getComputedStyle(document.querySelector('#' + id)).opacity; return v ? { ...v.state(), flat: o('wkSafe') + o('wkNear') } : null; });
    check(G, '3D view: the safe ending stays in the scene and the colleague changes to the thumbs-up pose', !!endSafe && endSafe.ending === 'safe' && endSafe.flat === 0 && endSafe.pose === 1 && endSafe.cameraYaw < 0 && !endSafe.animating);
    await t.shot('walk_safe');
    // reload while walking → clean READY state, no stuck movement
    await t.clickText('Try again'); await sleep(200); await t.page.click('.hold-btn'); await sleep(700);
    await t.page.reload({ waitUntil: 'networkidle0' }); await t.wait(() => document.querySelector('.hold-btn')); await sleep(600);
    const re = await ds();
    check(G, 'reload mid-walk returns to a clean, stationary start', re.walkState === 'READY' && re.walkMoving === 'false' && (await t.st()).trolleyOutcome === 'nearMiss');
    // the replay map and the colleague line follow the saved branch
    await t.page.evaluate(() => window.__watchOut.store.setSetting('tapToWalk', false));
    await t.page.evaluate(() => window.__watchOut.openScreen('2.1.3')); await sleep(1500);
    check(G, 'top-down replay uses the saved near-miss branch', await t.page.evaluate(() => /braked close to you/.test(document.querySelector('#stBody .scene-chip').textContent)));
    await t.shot('replay_nearmiss');
    await t.page.evaluate(() => { const w = window.__watchOut; w.store.state.trolleyOutcome = 'safe'; w.store.save(); w.openScreen('2.1.3'); }); await sleep(6000);
    await t.shot('replay_safe');
    check(G, 'top-down replay uses the safe branch when that was saved', await t.page.evaluate(() => /safe distance/.test(document.querySelector('#stBody .scene-chip').textContent) && !!document.querySelector('#stBody svg')));
    // fallback: the same activity on the flat illustrated layers (used without WebGL or with reduced motion)
    await t.page.goto(`${BASE}?debug=1&screen=2.1.2&trigger=3&walk=2d`, { waitUntil: 'networkidle0' });
    await t.wait(() => document.querySelector('.hold-btn')); await sleep(1500);
    const flat = await t.page.evaluate(() => document.querySelector('#stBody').dataset.walkRenderer === '2d' && !document.querySelector('canvas.walk3d'));
    await t.page.evaluate(() => document.activeElement && document.activeElement.blur());
    await t.page.keyboard.down('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'WARNING', 12000);
    await sleep(300); await t.page.keyboard.up('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'RESOLVED', 20000);
    check(G, 'fallback (?walk=2d): the flat view runs the same activity to a safe ending', flat && (await ds()).walkOutcome === 'safe');
  } catch (e) { check(G, 'walk tests finished without a driver error', false, e.message); await t.shot('walk_error'); }
  await t.browser.close();
}

// ---- C. microphone ------------------------------------------------------------------------------
async function mic() {
  const G = 'mic';
  let t = await open({ fakeMic: false });                    // headless Chrome refuses the prompt → denied
  try {
    await t.fresh(`${BASE}?debug=1&screen=2.1.4`);
    await t.wait(() => { const m = document.querySelector('.rec-mic'); return m && !m.disabled; });
    const asked = await t.page.evaluate(() => navigator.permissions ? navigator.permissions.query({ name: 'microphone' }).then(p => p.state).catch(() => 'n/a') : 'n/a');
    await t.page.click('.rec-mic');
    await t.wait(() => document.querySelector('.rec').dataset.state === 'error', 15000);
    const msg = await t.page.$eval('.rec', e => e.innerText.replace(/\n/g, ' | '));
    check(G, 'microphone denied → clear message, retry and practise-aloud options', /Practise aloud without recording/.test(msg) && /microphone/i.test(msg), `permission before click: ${asked}; ${msg.slice(0, 90)}`);
    await t.shot('mic_denied');
    await t.page.click('[data-act="aloud"]'); await t.page.click('[data-act="said"]'); await t.nextVisible();
    check(G, 'practise-aloud fallback completes the screen and is logged as "aloud"', (await t.st()).responses['2.1.4'].mode === 'aloud');
  } catch (e) { check(G, 'denied-microphone test finished', false, e.message); }
  await t.browser.close();

  t = await open({ init: () => { delete window.MediaRecorder; } });
  try {
    await t.fresh(`${BASE}?debug=1&screen=2.5.2`);
    await t.wait(() => { const l = document.querySelector('.rec [data-act="aloud-link"]'); return l && !l.disabled; });
    check(G, 'MediaRecorder unsupported → microphone disabled with an explanation', await t.page.evaluate(() => document.querySelector('.rec-mic').disabled && /not available/i.test(document.querySelector('.rec').innerText)));
    await t.page.click('.rec [data-act="aloud-link"]'); await t.page.click('[data-act="said"]'); await t.nextVisible();
    check(G, 'unsupported browser can still finish with practise-aloud', (await t.st()).responses['2.5.2'].mode === 'aloud');
  } catch (e) { check(G, 'unsupported-recorder test finished', false, e.message); }
  await t.browser.close();

  t = await open();
  try {
    await t.fresh(`${BASE}?debug=1&screen=2.1.4`);
    const before = await t.page.evaluate(() => navigator.permissions.query({ name: 'microphone' }).then(() => window.__gumCalls || 0));
    await t.page.evaluate(() => { const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__gum = 0; window.__tracks = []; navigator.mediaDevices.getUserMedia = c => { window.__gum++; return orig(c).then(s => { window.__tracks.push(...s.getTracks()); return s; }); }; });
    await t.wait(() => { const m = document.querySelector('.rec-mic'); return m && !m.disabled; });
    check(G, 'getUserMedia is not called before the microphone button is pressed', (await t.page.evaluate(() => window.__gum)) === 0 && before === 0);
    await t.page.click('.rec-mic');
    await t.wait(() => document.querySelector('.rec').dataset.state === 'recording', 15000);
    const t0 = Date.now();
    await sleep(2000);
    const timer = await t.page.$eval('.rec-timer', e => e.innerText);
    await t.wait(() => document.querySelector('.rec').dataset.state === 'review', 25000);
    const secs = (Date.now() - t0) / 1000;
    check(G, '2.1.4 recording stops by itself at the 15-second limit', secs > 14 && secs < 17.5 && /0:15/.test(timer), `${secs.toFixed(1)} s; timer "${timer}"`);
    check(G, 'microphone tracks are stopped after recording', await t.page.evaluate(() => window.__tracks.length > 0 && window.__tracks.every(tr => tr.readyState === 'ended')));
    await t.page.click('[data-act="again"]'); await t.wait(() => document.querySelector('.rec').dataset.state === 'recording', 15000); await sleep(900);
    await t.page.click('.rec-mic'); await t.wait(() => document.querySelector('.rec').dataset.state === 'review', 15000);
    await t.page.click('[data-act="play-mine"]'); await sleep(600);
    await t.page.click('[data-act="submit"]'); await t.nextVisible();
    const r = (await t.st()).responses['2.1.4'];
    check(G, 'record again → listen → submit works', r.mode === 'recorded' && r.completed === true, JSON.stringify(r));
    // leaving the screen while recording releases the microphone
    await t.page.evaluate(() => window.__watchOut.openScreen('2.5.2'));
    await t.wait(() => { const m = document.querySelector('.rec-mic'); return m && !m.disabled; });
    await t.page.click('.rec-mic'); await t.wait(() => document.querySelector('.rec').dataset.state === 'recording', 15000);
    await t.page.click('#backBtn'); await sleep(500);
    check(G, 'navigating away during recording stops the microphone', await t.page.evaluate(() => window.__tracks.every(tr => tr.readyState === 'ended')));
  } catch (e) { check(G, 'recording-limit test finished', false, e.message); }
  await t.browser.close();
}

// ---- D. autoplay blocked ---------------------------------------------------------------------------
async function gate() {
  const G = 'gate';
  const t = await open({ autoplay: false, fakeMic: false });   // a granted capture permission would also allow autoplay
  try {
    // no script evaluation before load: puppeteer's evaluate counts as a user gesture
    await t.page.goto(`${BASE}?debug=1&screen=2.1.1`, { waitUntil: 'networkidle0' });
    await sleep(4000);                                         // the narration has tried to start by now
    await t.page.waitForSelector('#soundGate:not([hidden])', { timeout: 3000 });
    check(G, 'autoplay blocked → Enable sound control appears', true);
    await t.shot('sound_gate');
    await t.page.click('#soundGateBtn');
    await t.wait(() => document.querySelector('#soundGate').hidden && window.__watchOut.audio.voiceActive === true, 10000);
    check(G, 'after the click the queued narration plays', true);
    await t.nextVisible();
    check(G, 'the screen then completes normally', true);
  } catch (e) { check(G, 'sound gate test finished', false, e.message); await t.shot('gate_error'); }
  await t.browser.close();
}

// ---- E. layout at four sizes --------------------------------------------------------------------------
async function layout() {
  const G = 'layout';
  const sizes = [[1920, 1080, 'desktop-1920'], [1366, 768, 'desktop-1366'], [820, 1180, 'tablet-820'], [390, 844, 'mobile-390']];
  const t = await open();
  try {
    await t.seed(['2.1', '2.2', '2.3', '2.4', '2.5', '2.6']);     // review mode: every template renders its answered state
    const ids = await t.page.evaluate(() => window.__watchOut.SCREENS.map(s => s.id));
    for (const [w, h, name] of sizes) {
      await t.page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 900 });
      await t.page.goto(BASE, { waitUntil: 'networkidle0' });
      const bad = []; let openings = 0;
      const home = await t.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (home) bad.push('home');
      await t.shot(`${name}_home`);
      for (const id of ids) {
        await t.page.evaluate(id => window.__watchOut.openScreen(id), id);
        await sleep(id === '2.1.3' ? 500 : 260);
        // a stage opening comes first on 2.2.1 – 2.6.1: look at the narrator's screen, then go on to the screen itself
        if (await t.page.evaluate(() => !!document.querySelector('#stBody > .opener'))) {
          openings++;
          const o = await t.overflow();
          const board = await t.page.evaluate(() => { const R = q => document.querySelector(q).getBoundingClientRect(), b = R('.nboard'), g = R('.nboard-go'), f = R('.nfig'), m = R('#menuBtn'), hd = R('.stage-head'); const cap = document.querySelector('.nboard-cap'), c = cap.hidden ? null : cap.getBoundingClientRect(); const out = [], hit = (x, y) => x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom; if (g.height < 40 || g.bottom > b.bottom || g.right > b.right) out.push('Skip ' + Math.round(g.height) + 'px'); if (document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2) !== document.querySelector('.nboard-go')) out.push('Skip is covered'); if (c && (c.left < b.left || c.right > b.right || hit(c, g) || hit(c, m))) out.push('caption overlaps or runs out'); if (f.height < 150) out.push('figure ' + Math.round(f.height) + 'px'); if (f.top + f.height * .02 < hd.bottom) out.push('her head is under the header'); return out; });
          if (o.scroll || o.wide.length || board.length) bad.push(`${id} opening ${JSON.stringify({ ...o, board })}`);
          if (shotsDir) await t.shot(`${name}_${id}_opening`);
          await t.page.click('.opener .nboard-go'); await sleep(300);
        }
        const of = await t.overflow();
        const clipped = await t.page.evaluate(() => [...document.querySelectorAll('#stBody button, #stBody .transcript, #instrText')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible').map(e => e.tagName + '.' + e.className).slice(0, 2));
        const small = await t.page.evaluate(() => [...document.querySelectorAll('#stBody button:not([hidden])')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width > 0 && (r.height < 40 || r.width < 40) && !e.closest('.said-list'); }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 2));
        const squashed = await t.page.evaluate(() => [...document.querySelectorAll('#stBody .lay > *')].filter(e => e.offsetParent && e.getBoundingClientRect().width < Math.min(280, window.innerWidth * 0.6)).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'px').slice(0, 2));
        const cut = await t.page.evaluate(() => [...document.querySelectorAll('#stBody .speaker-txt, #stBody .opt, #stBody .chip, #stBody .meaning, #stBody .ans-text, #stBody .row-note, #stBody .tip-text')].filter(e => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(), pr = e.parentElement.closest('.box, .lay, #stBody').getBoundingClientRect(); return r.right > pr.right + 2 || r.left < pr.left - 2; }).map(e => e.className).slice(0, 2));
        if (of.scroll || of.wide.length || clipped.length || small.length || squashed.length || cut.length) bad.push(`${id} ${JSON.stringify({ ...of, clipped, small, squashed, cut })}`);
        if (shotsDir && ['2.1.2', '2.1.4', '2.2.1', '2.2.7', '2.2.8', '2.2.9', '2.3.2', '2.3.10', '2.4.3', '2.4.8', '2.5.4', '2.5.6', '2.6.1', '2.6.3', '2.6.4', '2.6.5'].includes(id)) await t.shot(`${name}_${id}`);
      }
      check(G, `${name} (${w}×${h}): 49 screens, ${openings} stage openings and home without horizontal overflow, squashed columns, clipped text or undersized buttons`, bad.length === 0 && openings === 5, bad.slice(0, 4).join(' ; '));
    }
  } catch (e) { check(G, 'layout scan finished', false, e.message); }
  await t.browser.close();
}

// ---- F. keyboard, reduced motion, transcript support, reset ----------------------------------------------
async function access() {
  const G = 'access';
  let t = await open();
  try {
    await t.fresh();
    // keyboard only: Tab to Start, Enter, then finish 2.1.1 and 2.1.2 with keys
    let reached = false;
    for (let i = 0; i < 25 && !reached; i++) { await t.page.keyboard.press('Tab'); reached = await t.page.evaluate(() => document.activeElement.classList.contains('ov-go')); }
    check(G, 'keyboard: Tab reaches the Start button', reached);
    const ring = await t.page.evaluate(() => { const cs = getComputedStyle(document.activeElement); return cs.outlineStyle !== 'none' || cs.boxShadow !== 'none'; });
    check(G, 'keyboard: focused control has a visible focus indicator', ring);
    await t.page.keyboard.press('Enter');
    await t.wait(() => document.querySelector('.nboard')?.dataset.state === 'done', 90000);
    await sleep(150);
    check(G, 'keyboard: Continue on the narrator’s screen receives focus when she has finished', await t.page.evaluate(() => document.activeElement.classList.contains('nboard-go')));
    await t.page.keyboard.press('Enter');
    await t.nextVisible(); await sleep(250);
    check(G, 'keyboard: Continue receives focus when a screen completes', await t.page.evaluate(() => document.activeElement.id === 'fbNext'));
    await t.page.keyboard.press('Enter'); await sleep(600);
    await t.wait(() => document.querySelector('.hold-btn'));
    await t.page.keyboard.down('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'WARNING', 15000);
    await sleep(300); await t.page.keyboard.up('Space');
    await t.nextVisible();
    check(G, 'keyboard: Space holds to walk and releases to stop (safe ending)', (await t.st()).trolleyOutcome === 'safe');
    // keyboard on a picture question and on the flip card
    await t.seed(['2.1', '2.2'], '', ['2.3.1']);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.3.2'));
    await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
    const correct = await t.page.evaluate(() => window.__watchOut.SCREENS.find(s => s.id === '2.3.2').correctId);
    await t.page.focus(`.pic-opt[data-choice="${correct}"]`); await t.page.keyboard.press('Enter');
    await t.nextVisible();
    check(G, 'keyboard: picture answer chosen with Enter', (await t.st()).responses['2.3.2'].firstAttemptCorrect === true);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.2.4'));
    await t.wait(() => document.querySelector('.flip') && !document.querySelector('.flip').disabled, 20000);
    await t.page.focus('.flip'); await t.page.keyboard.press('Enter'); await sleep(200);
    const front = await t.page.evaluate(() => !document.querySelector('.flip').classList.contains('flipped'));
    await t.page.keyboard.press('Space'); await sleep(200);
    check(G, 'keyboard: vocabulary card flips with Enter and Space', front && await t.page.evaluate(() => document.querySelector('.flip').classList.contains('flipped')));
    // Escape closes the menu and focus returns
    await t.page.focus('#menuBtn'); await t.page.keyboard.press('Enter'); await sleep(250);
    const openOk = await t.page.evaluate(() => !document.querySelector('#modal').hidden);
    await t.page.keyboard.press('Escape'); await sleep(250);
    check(G, 'keyboard: menu opens with Enter, closes with Escape, focus returns', openOk && await t.page.evaluate(() => document.querySelector('#modal').hidden && document.activeElement.id === 'menuBtn'));
    // transcript-support mode is explicit and logged
    await t.page.evaluate(() => { window.__watchOut.store.setSetting('transcriptSupport', true); window.__watchOut.openScreen('2.3.3'); });
    await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
    await t.page.evaluate(() => document.querySelector('#stBody .link-btn').click()); await sleep(150);
    const shown = await t.page.evaluate(() => !!document.querySelector('#stBody .transcript') && /supported practice/i.test(document.querySelector('#stBody').innerText));
    const c2 = await t.page.evaluate(() => window.__watchOut.SCREENS.find(s => s.id === '2.3.3').correctId);
    await t.page.click(`.pic-opt[data-choice="${c2}"]`); await t.nextVisible();
    const r = (await t.st()).responses['2.3.3'];
    check(G, 'transcript-support mode shows the words on request and is saved as supported, not unaided', shown && r.supported === true && r.unaided === false);
    await t.page.evaluate(() => window.__watchOut.store.setSetting('transcriptSupport', false));
    // captions: narrator lines captioned, assessment warnings never
    await t.page.evaluate(() => { window.__watchOut.store.setSetting('captions', true); window.__watchOut.openScreen('2.3.1'); });
    // the narrator's words are in her panel; with the panel hidden they go to the captions line; the assessed warning goes nowhere
    await t.wait(() => document.querySelector('#nar.speaking'), 10000);
    const narr = await t.page.$eval('#narText', e => e.innerText);
    const capFree = await t.page.evaluate(() => document.querySelector('#cap').hidden);
    await t.page.evaluate(() => { window.__watchOut.store.setSetting('narratorHidden', true); window.__watchOut.openScreen('2.3.1'); });
    await t.wait(() => !document.querySelector('#cap').hidden, 10000);
    const capNarr = await t.page.$eval('#cap', e => e.innerText);
    await t.page.evaluate(() => { window.__watchOut.store.setSetting('narratorHidden', false); window.__watchOut.openScreen('2.3.4'); });
    await t.wait(() => document.querySelector('.speaker-btn.playing'), 20000);
    await sleep(500);
    const during = await t.page.evaluate(() => (document.querySelector('#cap').hidden ? '' : document.querySelector('#cap').innerText) + '|' + (/careful|pan is hot/i.test(document.querySelector('#narText').innerText) ? document.querySelector('#narText').innerText : ''));
    await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
    check(G, 'captions: narrator lines show in her panel (in the captions line while the panel is hidden), never the assessed warning', /You will hear eight warnings/.test(narr) && capFree && /Narrator/.test(capNarr) && /You will hear eight warnings/.test(capNarr) && during === '|', `during warning: "${during}"`);
    // reset keeps settings, clears progress
    await t.page.click('#menuBtn'); await sleep(250);
    await t.page.evaluate(() => [...document.querySelectorAll('#modal button')].find(b => /Start again/.test(b.textContent)).click()); await sleep(250);
    const confirmShown = await t.page.evaluate(() => /cannot be undone/.test(document.querySelector('#modal').innerText));
    await t.page.evaluate(() => [...document.querySelectorAll('#modalBtns button')].find(b => /Start again|Yes|Clear/.test(b.textContent)).click()); await sleep(400);
    const s = await t.st();
    check(G, 'Start again asks first, then clears progress, words and notes but keeps settings', confirmShown && s.completedScreenIds.length === 0 && Object.keys(s.vocabulary).length === 0 && s.settings.captions === true);
  } catch (e) { check(G, 'keyboard / support tests finished', false, e.message); await t.shot('access_error'); }
  await t.browser.close();

  t = await open();
  try {
    await t.seed([], JSON.stringify({ reducedMotion: true }));
    await t.page.click('.ov-go');
    await t.nextVisible(); await t.page.click('#fbNext'); await sleep(400);
    await t.wait(() => document.querySelector('.hold-btn'));
    check(G, 'reduced motion: body flag set and 2.1.1 completes', await t.page.evaluate(() => document.body.classList.contains('reduced')));
    await t.page.keyboard.down('Space');
    await t.wait(() => document.querySelector('#stBody').dataset.walkState === 'WARNING', 15000);
    await sleep(300); await t.page.keyboard.up('Space');
    await t.nextVisible();
    check(G, 'reduced motion: trolley activity still works and ends safely, on the still (2D) view', (await t.st()).trolleyOutcome === 'safe' && await t.page.evaluate(() => document.querySelector('#stBody').dataset.walkRenderer === '2d' && !document.querySelector('canvas.walk3d')));
    await t.seed(['2.1', '2.2', '2.3'], JSON.stringify({ reducedMotion: true }), ['2.4.1', '2.4.2']);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.4.3'));
    await t.wait(() => [...document.querySelectorAll('.opt[data-choice]')].some(b => !b.disabled), 40000);
    await t.page.click('.opt[data-choice="C"]'); await t.nextVisible();
    check(G, 'reduced motion: urgency question resolves to its safe end state', true);
  } catch (e) { check(G, 'reduced-motion tests finished', false, e.message); }
  await t.browser.close();
}

// ---- G. layout audit: every screen and state, at four window sizes ---------------------------------------
// Plays the segment from the first screen as a learner. At every state on the way (screen opened, narrator
// hidden, narrator stepped back, ready to answer, recording, wrong answer, answered ...) the page is checked by
// tools/lib/layout-audit.mjs. Nothing is seeded and debug mode is off.
const speedUp = () => {
  const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate'), play = HTMLMediaElement.prototype.play;
  Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', { configurable: true, get() { return d.get.call(this); }, set() { d.set.call(this, 3); } });
  HTMLMediaElement.prototype.play = function () { d.set.call(this, 3); return play.call(this); };
};
async function audit() {
  const G = 'audit';
  const sizes = (arg('size') ? [arg('size')] : ['1440x900', '1280x720', '768x1024', '375x667']).map(s => s.split('x').map(Number));
  const report = {};
  for (const [w, h] of sizes) {
    const name = `${w}x${h}`;
    const t = await open({ viewport: [w, h], init: FAST ? speedUp : null });
    await t.page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 900 });
    const found = [], states = []; let screenId = 'home';
    const log = { visited: [], listenLeaks: 0, listenOrders: [], urgencyLeaks: 0, urgencyStart: {}, overflow: [] };
    const look = async state => {
      const res = await t.page.evaluate(layoutAudit);
      states.push({ screen: screenId, state, ...res.info });
      for (const i of res.issues) found.push({ screen: screenId, state, ...i });
      if (shotsDir) await t.shot(`${name}_${screenId}_${state}`);
      return res;
    };
    const press = id => t.page.evaluate(id => { const e = document.querySelector(id); if (!e || e.disabled || e.hidden || !e.offsetParent) return false; e.click(); return true; }, id);
    // Put the narrator panel back after the audit hid it. Not by pressing Show: if the screen finished meanwhile, the feedback
    // sheet is in the panel's place and there is no Show button to press (the button itself is tested in the narrator suite).
    const showNarrator = () => t.page.evaluate(() => { const w = window.__watchOut; if (w.store.state.settings.narratorHidden) { w.store.setSetting('narratorHidden', false); w.narrator.render(); } });
    const folded = new Set();   // screens already measured with the narrator folded away
    t.auditing = true;
    // On a page that scrolls, a learner scrolls to what they want to press; do the same before every click
    // (the dock stays at the foot of the window, so a control low on the page can be behind it until scrolled).
    const rawClick = t.page.click.bind(t.page);
    t.page.click = async (sel, o) => { await t.page.evaluate(sel => { const e = document.querySelector(sel); if (e && !document.body.classList.contains('fit')) e.scrollIntoView({ block: 'center' }); }, sel); return rawClick(sel, o); };
    t.auditScreen = id => { screenId = id; };
    t.mark = async state => {
      await sleep(150);
      await look(state);
      if (!folded.has(screenId) && await press('#narHide')) { folded.add(screenId); await sleep(150); await look(`${state}, narrator hidden`); await showNarrator(); await sleep(120); }
      if ((state === 'ready' || state === 'answered') && await press('#narBack')) { await sleep(150); await look(`${state}, narrator one step back`); await press('#narNext'); await sleep(120); }
      await t.page.evaluate(() => { const a = document.activeElement; if (a && a.closest && a.closest('#nar')) a.blur(); });   // the audit's own presses must not leave the keyboard on a narrator button
    };
    try {
      await t.fresh();
      await look('home');
      await t.page.click('#menuBtn'); await sleep(300); await look('menu'); await t.page.evaluate(() => document.querySelector('#modalClose').click()); await sleep(200);
      await t.page.click('.ov-go');
      for (let n = 0; n < 60; n++) {
        const info = await screenInfo(t);
        screenId = info.id; log.visited.push(info.id);
        await sleep(700);
        await passOpener(t, log);
        await t.mark('start');
        await HANDLERS[info.type](t, info, log);
        screenId = info.id;
        await sleep(350);
        await t.mark('answered');
        await t.page.click('#fbNext');
        await sleep(450);
        if (info.final) { await look('end'); break; }
      }
      // back on the roadmap with every stage done, and the two saved lists
      await t.page.evaluate(() => { const c = document.querySelector('#modalClose'); if (c) c.click(); window.__watchOut.showHome(); }); await sleep(300);
      screenId = 'home'; await look('home, all done');
      for (const what of ['My Words', 'My Notes']) {
        await t.page.click('#menuBtn'); await sleep(250);
        await t.page.evaluate(what => [...document.querySelectorAll('.menu-item')].find(x => x.textContent.includes(what)).click(), what); await sleep(250);
        await look(what);
        await t.page.evaluate(() => document.querySelector('#modalClose').click()); await sleep(200);
      }
    } catch (e) { check(G, `${name}: audit walk finished without a driver error`, false, `${e.message} at ${screenId}`); if (shotsDir) await t.shot(`${name}_error`); }
    await t.browser.close();
    const screens = new Set(states.map(s => s.screen).filter(s => s !== 'home'));
    const kinds = found.reduce((a, i) => (a[i.kind] = (a[i.kind] || 0) + 1, a), {});
    report[name] = { screens: screens.size, states: states.length, stateList: states, issues: found, kinds, scrolling: [...new Set(states.filter(s => !s.fit && s.pageScroll > 0).map(s => s.screen))], smaller: [...new Set(states.filter(s => s.fit && s.zoom < (states.find(x => x.fit)?.zoom ?? 1)).map(s => `${s.screen}@${s.zoom}`))] };
    for (const i of found) console.log(`  ${name} ${i.screen} [${i.state}] ${i.kind}: ${i.a}${i.b ? '  ×  ' + i.b : ''}${i.detail ? '  (' + i.detail + ')' : ''}`);
    check(G, `${name}: ${states.length} states on ${screens.size} screens without overlap, covered controls, clipped text or unwanted scrolling`, found.length === 0 && screens.size === 49, found.length ? JSON.stringify(kinds) : '');
    const withNar = v => new Set(states.filter(s => s.narrator === v && s.screen !== 'home').map(s => s.screen)).size;
    const leftHidden = states.filter(s => s.state === 'start' && s.narrator === 'hidden').map(s => s.screen);
    // a screen that only presents the line the narrator has just said on her stage opening (2.3.1, 2.4.1) is complete as soon
    // as it appears, so its feedback is up from the start and her panel is never shown there
    const early = [...new Set(states.filter(s => s.state === 'start' && s.narrator === 'feedback in its place').map(s => s.screen))];
    const openings = new Set(states.filter(s => s.state === 'stage opening').map(s => s.screen)).size;
    check(G, `${name}: narrator on her own screen at ${openings} stage openings and the segment opening; her panel open on ${withNar('shown')} screens, folded away on ${withNar('hidden')}, replaced by feedback on ${withNar('feedback in its place')}; ${early.length} screens complete as soon as their opening ends (${early.join(', ')})`, leftHidden.length === 0 && openings === 5 && withNar('on her own screen') === 6 && early.length <= 2 && withNar('shown') === 49 - early.length && withNar('hidden') === 49 - early.length, leftHidden.join(' '));
  }
  if (arg('report')) writeFileSync(arg('report'), JSON.stringify(report, null, 1));
}

// ---- H. narrator panel -----------------------------------------------------------------------------------
async function narratorSuite() {
  const G = 'narrator';
  const t = await open({ viewport: [1280, 720] });
  const nar = () => t.page.evaluate(() => { const n = document.querySelector('#nar'), q = s => document.querySelector(s); return { text: q('#narText').textContent, count: q('#narCount').textContent, min: n.classList.contains('min'), speaking: n.classList.contains('speaking'), shown: !!q('.nar-card').offsetParent, steps: !q('#narBack').hidden, back: q('#narBack').disabled, next: q('#narNext').disabled, replay: q('#narReplay').disabled }; });
  try {
    await t.fresh();
    await t.page.click('.ov-go');
    // opening: the narrator has her own screen (she stands in the middle, her words in a caption, Skip / Continue), then the story picture
    await sleep(900);
    const own = await t.page.evaluate(() => { const b = document.querySelector('.nboard'), f = b && b.querySelector('.nfig > canvas'), r = f ? f.getBoundingClientRect() : { width: 0, height: 0, left: 0 }, p = document.querySelector('#panel').getBoundingClientRect(); return { figure: r.width > 100 && r.height > 150, middle: Math.abs(r.left + r.width / 2 - p.left - p.width / 2) < 3, go: b ? b.querySelector('.nboard-go').textContent : '', goOn: b ? !b.querySelector('.nboard-go').disabled : false, instr: !document.querySelector('#instr').hidden, panel: !!document.querySelector('.nar-card').offsetParent, chip: document.querySelector('#stChip').textContent, tools: [...document.querySelectorAll('.nar-tool')].filter(e => e.offsetParent).length }; });
    check(G, 'first screen opens on the narrator’s own screen: she stands in the middle, Skip is offered, stage number and her controls in the header; instruction bar and dock panel step aside', own.figure && own.middle && own.go === 'Skip' && own.goOn && !own.instr && !own.panel && own.chip === 'Stage 1 of 6' && own.tools === 3, JSON.stringify(own));
    await t.wait(() => window.__watchOut.audio.voiceActive === true, 15000);
    const clip = await t.page.evaluate(() => new Promise(res => { const v = document.querySelector('.nfig > video'); if (!v) return res({ kind: 'no video' }); const t0 = v.currentTime; setTimeout(() => res({ kind: 'video', moved: v.currentTime !== t0, paused: v.paused, w: v.videoWidth, h: v.videoHeight }), 700); }));
    check(G, 'her clip (1122 × 1402) runs while her voice is heard', clip.kind === 'video' && clip.moved && clip.w === 1122 && clip.h === 1402, JSON.stringify(clip));
    const lips = await t.page.evaluate(async () => {
      const { mouthAt } = await import('/src/narrator-figure.js'), a = window.__watchOut.audio, fig = document.querySelector('.nfig');
      let id = null, n = 0, wrong = 0; const shapes = new Set(), off = a.on(e => { if (e.type === 'voice') id = e.state === 'playing' ? e.id : null; });
      const until = performance.now() + 9000;
      while (performance.now() < until) {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        if (!id) continue;                                      // starts with the next line she says
        const ms = a.el.currentTime * 1000, on = fig.dataset.mouth; n++; shapes.add(on);
        if (![-50, -35, -17, 0, 5].some(d => mouthAt(id, ms + d) === on)) wrong++;      // the picture may be a frame or two behind the sound
      }
      off(); return { frames: n, wrong, shapes: [...shapes].join('') };
    });
    check(G, 'lip sync: the mouth on screen is the shape for the sound at the recording’s playing position', lips.frames > 60 && lips.wrong <= lips.frames * .02 && lips.shapes.length >= 5, JSON.stringify(lips));
    const words = await t.page.evaluate(async () => {        // the highlighted word against the recording's playing position
      const { LIPSYNC } = await import('/src/content/lipsync.js'), w = window.__watchOut, a = w.audio, cap = document.querySelector('.nboard-cap');
      let id = null, n = 0, wrong = 0; const seen = new Set(), off = a.on(e => { if (e.type === 'voice') id = e.state === 'playing' ? e.id : null; });
      const until = performance.now() + 5000;
      while (performance.now() < until) {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        if (!id) continue;
        const list = a.lines[id].text.split(/\s+/), at = LIPSYNC[id].words.split(' ').map(Number), ms = a.el.currentTime * 1000, on = cap.querySelector('.now')?.textContent;
        const word = t => { let i = 0; while (i + 1 < at.length && at[i + 1] <= t) i++; return list[i]; };
        n++; seen.add(on); if (![-50, -35, -17, 0, 5].some(d => word(ms + d) === on)) wrong++;
      }
      off(); return { frames: n, wrong, words: seen.size };
    });
    check(G, 'the caption highlights the word she is saying, read at the recording’s playing position', words.frames > 60 && words.wrong <= words.frames * .02 && words.words >= 5, JSON.stringify(words));
    await t.wait(() => document.querySelector('.nboard').dataset.state === 'done', 60000);
    const done = await t.page.evaluate(() => ({ said: document.querySelector('.nboard').dataset.said, go: document.querySelector('.nboard-go').textContent, focus: document.activeElement.className, speaking: window.__watchOut.audio.voiceActive, mouth: document.querySelector('.nfig').dataset.mouth, lit: document.querySelectorAll('.nboard-cap .now').length }));
    check(G, 'her mouth is shut when she has finished', done.mouth === 'x', done.mouth);
    check(G, 'she says the welcome and the four goals; Skip then becomes Continue and takes the keyboard', done.said === '5' && done.go === 'Continue' && /nboard-go/.test(done.focus) && !done.speaking && done.lit === 0, JSON.stringify(done));
    await t.page.click('.nboard-go');
    const talking = t.page.evaluate(async () => {        // measured while the next check looks at the panel
      const { mouthAt } = await import('/src/narrator-figure.js'), a = window.__watchOut.audio, pic = document.querySelector('.nar-card .nar-pic');
      let id = null, n = 0, wrong = 0; const shapes = new Set(), off = a.on(e => { if (e.type === 'voice') id = e.state === 'playing' && e.speaker === 'narrator' ? e.id : null; });
      const until = performance.now() + 12000;
      while (performance.now() < until && (id || !n)) {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        if (!id) continue;
        const ms = a.el.currentTime * 1000, on = pic.dataset.mouth; n++; shapes.add(on);
        if (![-50, -35, -17, 0, 5].some(d => mouthAt(id, ms + d) === on)) wrong++;
      }
      off(); await new Promise(r => setTimeout(r, 120));
      return { frames: n, wrong, shapes: [...shapes].join(''), after: pic.dataset.mouth };
    });
    await t.wait(() => /2 \/ 2/.test(document.querySelector('#narCount').textContent), 30000);
    const second = await nar();
    check(G, 'Continue brings the story picture, the instruction bar and her panel back; the panel follows her next line (2 / 2)', /Monday morning/.test(second.text) && second.speaking && second.steps && second.shown && await t.page.evaluate(() => !document.querySelector('.nboard') && !document.body.classList.contains('nar-stage') && !document.querySelector('#instr').hidden && getComputedStyle(document.querySelector('#stBody .scene')).visibility === 'visible'));
    const face = await talking;
    check(G, 'the portrait in the dock talks too: its mouth follows her line on the story picture and is shut afterwards', face.frames > 60 && face.wrong <= face.frames * .02 && face.shapes.length >= 5 && face.after === 'x', JSON.stringify(face));
    await t.nextVisible();
    const place = await t.page.evaluate(() => ({ nar: !!document.querySelector('.nar-card').offsetParent, fb: !document.querySelector('#fb').hidden, same: document.querySelector('#fb').parentElement === document.querySelector('#nar').parentElement }));
    check(G, 'when the screen is done the feedback sheet takes the narrator’s place (same slot, nothing added over the stage)', !place.nar && place.fb && place.same);
    // dock is in the page flow: nothing fixed, stage ends where the dock starts, Continue inside the window
    const flow = await t.page.evaluate(() => { const fixed = [...document.querySelectorAll('#dock, #dock *')].filter(e => ['fixed', 'absolute'].includes(getComputedStyle(e).position)).length; const d = document.querySelector('#dock').getBoundingClientRect(), b = document.querySelector('#stBody').getBoundingClientRect(); return { fixed, gap: d.top - b.bottom, bottom: d.bottom, vh: innerHeight }; });
    check(G, 'dock is laid out in the page flow (no fixed or absolute parts) and starts where the stage ends', flow.fixed === 0 && flow.gap >= 0 && flow.bottom <= flow.vh, JSON.stringify(flow));
    // step back and forward, hear again, hide and show (remembered). From here the screens are opened directly
    // (debug address), because a learner cannot jump to a screen that is still locked.
    await t.page.goto(`${BASE}?debug=1&screen=2.1.3`, { waitUntil: 'networkidle0' });
    await t.wait(() => document.querySelector('#nar.speaking'), 20000);
    await t.wait(() => !document.querySelector('#nar.speaking') && !window.__watchOut.audio.voiceActive, 30000);
    const idle = await nar();
    await t.page.click('#narReplay');
    await t.wait(() => document.querySelector('#nar.speaking'), 8000);
    check(G, 'Hear again plays the shown line once the voice is free', !idle.replay && /Think about the warning you heard/.test(idle.text));
    await t.wait(() => !window.__watchOut.audio.voiceActive, 30000);
    await speakOnce(t, false);
    await t.nextVisible();
    await t.page.evaluate(() => window.__watchOut.openScreen('2.6.2'));
    await t.wait(() => document.querySelectorAll('.opt[data-choice]:not(:disabled)').length === 3, 40000);
    await t.page.click('.opt[data-choice="B"]');
    await t.wait(() => !document.querySelector('#fb').hidden, 10000);
    const wrong = await t.page.evaluate(() => ({ fb: document.querySelector('#fbMsg').textContent, nar: !!document.querySelector('.nar-card').offsetParent }));
    await t.wait(() => document.querySelectorAll('.opt[data-choice]:not(:disabled)').length >= 2 && !window.__watchOut.audio.voiceActive, 40000);
    await t.page.click('#fbClose'); await sleep(150);
    const closed = await t.page.evaluate(() => ({ fb: document.querySelector('#fb').hidden, nar: !!document.querySelector('.nar-card').offsetParent }));
    check(G, 'closing the hint gives the narrator panel its place back and moves the keyboard to it', closed.fb && closed.nar && await t.page.evaluate(() => document.activeElement.id === 'narHide'));
    await t.page.click('#narBack'); const back = await nar();
    await t.page.click('#narNext'); const fwd = await nar();
    check(G, 'a wrong answer puts the hint in the feedback sheet; Back / Next step through the narrator’s lines of the screen', /Think about how little time/.test(wrong.fb) && !wrong.nar, wrong.fb);
    check(G, 'Back and Next move between the task line and the hint, with the step count', /Why is a short warning useful/.test(back.text) && back.count === '1 / 2' && back.back && !back.next && /Think about how little time/.test(fwd.text) && fwd.count === '2 / 2' && fwd.next, `${back.count} → ${fwd.count}`);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.5.2'));
    await sleep(500);
    await t.page.click('#narHide'); await sleep(150);
    const hid = await nar();
    const focus1 = await t.page.evaluate(() => document.activeElement.id);
    await t.page.reload({ waitUntil: 'networkidle0' }); await sleep(600);
    const kept = await nar();
    await t.page.click('#narShow'); await sleep(150);
    const back2 = await nar();
    check(G, 'Hide folds the panel to a small button, the choice survives a reload, Show brings it back', hid.min && !hid.shown && focus1 === 'narShow' && kept.min && !back2.min && back2.shown && (await t.st()).settings.narratorHidden === false);
    // screens without a narrator line: a text reminder, no voice; last screen of a stage names the next stage
    await t.page.evaluate(() => window.__watchOut.openScreen('2.3.2'));
    await sleep(600);
    const remind = await nar();
    check(G, 'a screen without a narrator line shows a text reminder with no voice button', /Listen for the important word\. Choose the picture/.test(remind.text) && remind.replay && !remind.speaking);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.1.5'));
    await t.nextVisible();
    const link = await t.page.$eval('#fbMsg', e => e.innerText.replace(/\n/g, ' '));
    check(G, 'the last screen of a stage names the stage that comes next', /Next: Warning Word Game\./.test(link), link);
    // stage opening: Continue from the last screen of Stage 2.1 brings the narrator's own screen before the card hub
    await t.page.click('#fbNext');
    await t.wait(() => document.querySelector('#stBody > .opener'), 5000);
    await sleep(700);
    const so = await t.page.evaluate(() => ({ chip: document.querySelector('#stChip').textContent, head: document.querySelector('#stName').textContent, cap: document.querySelector('.nboard-cap').textContent, go: document.querySelector('.nboard-go').textContent, hub: !!document.querySelector('.hub'), instr: !document.querySelector('#instr').hidden, panel: !!document.querySelector('.nar-card').offsetParent, fig: !!document.querySelector('.nfig > canvas') }));
    check(G, 'a stage opens on the narrator’s own screen: stage number and name, her words in the caption, Skip, the activity not yet shown', so.chip === 'Stage 2 of 6' && so.head === 'Warning Word Game' && so.cap === 'Tap each card.' && so.go === 'Skip' && !so.hub && !so.instr && !so.panel && so.fig, JSON.stringify(so));
    const pos = () => t.page.evaluate(() => window.__watchOut.audio.el.currentTime);
    await t.page.click('#nPauseBtn'); await sleep(150);
    const p1 = await pos(); await sleep(700); const p2 = await pos();
    await t.page.click('#nPauseBtn'); await sleep(500); const p3 = await pos();
    check(G, 'Pause holds her voice where it is and Go on carries on from there', p1 > 0 && p1 === p2 && p3 > p2, `${p1} ${p2} ${p3}`);
    await t.page.click('#nAgainBtn'); await sleep(250);
    const p4 = await t.page.evaluate(() => ({ state: document.querySelector('.nboard').dataset.state, said: document.querySelector('.nboard').dataset.said, voice: window.__watchOut.audio.voiceActive }));
    await t.wait(() => window.__watchOut.audio.voiceActive && window.__watchOut.audio.el.currentTime > 0, 5000); const p5 = await pos();
    check(G, 'Start again says her line from the beginning', p4.state === 'speaking' && p4.said === '0' && !p4.voice && p5 < p3, `${JSON.stringify(p4)} ${p5}`);
    await t.page.click('#nPauseBtn'); await t.page.click('#nAgainBtn'); await t.page.click('#nPauseBtn'); await sleep(900);
    const heldStart = await t.page.evaluate(() => ({ held: window.__watchOut.audio.held, t: window.__watchOut.audio.el.currentTime, paused: window.__watchOut.audio.el.paused }));
    await t.page.click('#nPauseBtn'); await sleep(500);
    check(G, 'paused before her line begins, she waits, and starts when told to go on', heldStart.held && heldStart.paused && await t.page.evaluate(() => !window.__watchOut.audio.held && !window.__watchOut.audio.el.paused), JSON.stringify(heldStart));
    await t.page.click('#nWordsBtn'); await sleep(150);
    const read = await t.page.evaluate(() => document.querySelector('#modalBody').textContent);
    await t.page.click('#modalClose');
    check(G, 'her words can be read in full', read === 'Tap each card. Listen to the warning and find out what it means.', read);
    await t.wait(() => document.querySelector('.nboard').dataset.state === 'done', 30000);
    const said = await t.page.evaluate(() => document.querySelector('.nboard').dataset.said);
    await t.page.click('.opener .nboard-go'); await sleep(900);
    const after = await t.page.evaluate(() => ({ hub: !!document.querySelector('.hub'), opener: !!document.querySelector('.opener'), voice: window.__watchOut.audio.voiceActive, heard: window.__watchOut.store.response('2.2.1').introHeard === true, panel: document.querySelector('#narText').textContent, instr: !document.querySelector('#instr').hidden }));
    check(G, 'Continue brings the activity; the line she has just said is not said again, and her panel keeps it', said === '1' && after.hub && !after.opener && !after.voice && after.heard && /^Tap each card\./.test(after.panel) && after.instr, JSON.stringify(after));
    await t.page.evaluate(() => window.__watchOut.openScreen('2.2.2')); await sleep(300);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.2.1')); await sleep(400);
    check(G, 'coming back to the first screen from inside the stage (a word card) does not show the opening again', await t.page.evaluate(() => !document.querySelector('.opener') && !!document.querySelector('.hub')));
    // Skip while she is speaking, and leaving her screen while she is paused
    await t.page.evaluate(() => { window.__watchOut.showHome(); window.__watchOut.openScreen('2.2.1'); }); await sleep(1100);
    await t.page.click('.nboard-go'); await sleep(700);
    const skip = await t.page.evaluate(() => ({ hub: !!document.querySelector('.hub'), voice: window.__watchOut.audio.voiceActive, mode: document.body.classList.contains('nar-stage') }));
    await t.page.evaluate(() => { window.__watchOut.showHome(); window.__watchOut.openScreen('2.2.1'); }); await sleep(1000);
    await t.page.click('#nPauseBtn'); await t.page.click('#backBtn'); await sleep(300);
    const left = await t.page.evaluate(() => ({ held: window.__watchOut.audio.held, voice: window.__watchOut.audio.voiceActive, mode: document.body.classList.contains('nar-stage'), home: !document.querySelector('#homeView').hidden }));
    check(G, 'Skip goes straight to the activity and stops her voice; leaving while she is paused leaves nothing paused', skip.hub && !skip.voice && !skip.mode && !left.held && !left.voice && !left.mode && left.home, JSON.stringify({ skip, left }));
  } catch (e) { check(G, 'narrator tests finished without a driver error', false, e.message); await t.shot('narrator_error'); }
  await t.browser.close();
}

const SUITES = { linear, walk, mic, gate, layout, access, narrator: narratorSuite, audit };
try { for (const name of only) if (SUITES[name]) { console.log(`\n=== ${name} ===`); await SUITES[name](); } }
finally { server.kill(); }

const uniq = [...new Set(problems)];
console.log('\n=== console / network ===');
check('runtime', 'no uncaught errors, failed requests or external network requests', uniq.length === 0, uniq.slice(0, 5).join(' ; '));
const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed (suites: ${only.join(', ')})`);
process.exit(failed.length ? 1 : 0);
