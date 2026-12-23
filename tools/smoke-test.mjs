// Browser smoke tests:  node tools/smoke-test.mjs [--only=linear,walk,mic,gate,layout,access] [--shots=<dir>]
// Needs Google Chrome / Chromium and the dev dependency puppeteer-core (npm install).
// Starts its own static server, then:
//   linear  plays all 49 screens in order as a learner (no debug mode, no seeded state)
//   walk    trolley timing, pause, near miss, blur, pointer cancel, tap toggle, reload
//   mic     microphone denied, unsupported, 15-second limit
//   gate    autoplay blocked → Enable sound control
//   layout  every screen at four viewport sizes: no horizontal overflow
//   access  keyboard-only path, reduced motion, transcript-support mode, reset
// Audio plays in real time (muted), so the full run takes roughly 15 minutes.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = name => (process.argv.find(a => a.startsWith(`--${name}=`)) || '').split('=')[1];
const only = (arg('only') || 'linear,walk,mic,gate,layout,access').split(',');
const shotsDir = arg('shots');
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

let puppeteer;
try { puppeteer = (await import('puppeteer-core')).default; }
catch { console.log('puppeteer-core is not installed. Run "npm install" first. Browser smoke tests were NOT run.'); process.exit(2); }
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => p && existsSync(p));
if (!CHROME) { console.log('Chrome was not found. Set CHROME_PATH. Browser smoke tests were NOT run.'); process.exit(2); }

const PORT = 8700 + Math.floor(Math.random() * 200);
const BASE = `http://localhost:${PORT}/index.html`;
const server = spawn(process.execPath, [join(root, 'tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });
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
    st: () => page.evaluate(() => JSON.parse(JSON.stringify(window.__watchOut.store.state))),
    cur: () => page.evaluate(() => (document.body.classList.contains('in-stage') ? window.__watchOut.store.state.currentScreenId : 'home')),
    wait: (fn, timeout = 60000, ...a) => page.waitForFunction(fn, { timeout }, ...a),
    // Continue is "visible" once the feedback sheet has finished sliding in (it starts below the viewport).
    nextVisible: (timeout = 90000) => page.waitForFunction(() => { const b = document.querySelector('#fbNext'); if (b.hidden) return false; const r = b.getBoundingClientRect(); return r.height > 0 && r.bottom <= innerHeight && document.querySelector('#fb').getAnimations().every(a => a.playState !== 'running'); }, { timeout }),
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
  if (useMic) {
    await t.page.click('.rec-mic');
    await t.wait(() => document.querySelector('.rec').dataset.state === 'recording', 15000);
    await sleep(1100);
    await t.page.click('.rec-mic');
    await t.wait(() => document.querySelector('.rec').dataset.state === 'review', 15000);
    await t.page.click('[data-act="submit"]');
  } else {
    await t.page.click('.rec [data-act="aloud-link"]');
    await t.page.click('[data-act="said"]');
  }
}
const screenInfo = t => t.page.evaluate(() => { const w = window.__watchOut; const s = w.SCREENS.find(x => x.id === w.store.state.currentScreenId); return { id: s.id, type: s.type, correctId: s.correctId, correctIds: s.correctIds, tone: s.tone ? s.tone.correctId : null, final: !!s.final }; });
const preAnswerLeak = t => t.page.evaluate(() => ({ transcript: !!document.querySelector('#stBody .transcript'), caption: !document.querySelector('#cap').hidden && /warning|stop|careful|fire|mind|help|look|watch/i.test(document.querySelector('#cap').innerText) && !/Narrator/.test(document.querySelector('#cap').innerText) }));

// One handler per screen type: does what a learner must do to finish the screen.
const HANDLERS = {
  story: async t => { await t.nextVisible(); },
  example: async t => { await t.nextVisible(); },
  summary: async t => { await t.nextVisible(); },
  listenIntro: async t => { await t.nextVisible(); },
  urgencyIntro: async t => { await t.nextVisible(); },
  walk: async (t, info, log) => {
    await t.wait(() => { const b = document.querySelector('.hold-btn'); return b && !b.disabled; });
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
    await t.nextVisible();
  },
  replayRecord: async t => { await speakOnce(t, true); await t.nextVisible(); },
  speak: async (t, info, log) => {
    if (info.tone) {
      log.toneGate = log.toneGate ?? await t.page.evaluate(() => document.querySelector('.rec-mic').disabled);
      await sleep(6000);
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
    for (const i of order) {
      await t.wait(() => document.querySelectorAll('.hub-grid .vcard').length === 6);
      await t.page.evaluate(i => document.querySelectorAll('.hub-grid .vcard')[i].click(), i);
      await t.wait(() => document.querySelector('.flip'));
      log.visited.push(await t.cur());
      log.cardFlippedEarly = log.cardFlippedEarly || await t.page.evaluate(() => document.querySelector('.flip').classList.contains('flipped'));
      await t.wait(() => document.querySelector('.flip').classList.contains('flipped'), 20000);
      await sleep(250);
      await t.clickText('Back to cards');
    }
    await t.nextVisible();
  },
  vocabSay: async t => {
    for (let i = 0; i < 6; i++) {
      await speakOnce(t, i % 2 === 0);
      await t.wait(() => document.querySelector('.rec').dataset.state === 'compare', 30000);
      if (i < 5) await t.clickText('Next word');
    }
    await t.nextVisible();
  },
  vocabMatch: async (t, info, log) => {
    for (let i = 0; i < 6; i++) {
      await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
      if (i === 0) log.matchLeak = await preAnswerLeak(t);
      const correct = await t.page.evaluate(() => { const r = window.__watchOut.store.state.responses['2.2.9']; return r.order.find(id => !(r.rounds && r.rounds[id] && r.rounds[id].completed)).replace('match_', ''); });
      await t.page.click(`.pic-opt[data-choice="${correct}"]`);
      await t.wait(() => { const b = [...document.querySelectorAll('#stBody .btn')].find(x => /Next warning|See all six/.test(x.textContent)); return b && !b.hidden; }, 40000);
      await t.page.evaluate(() => [...document.querySelectorAll('#stBody .btn')].find(x => /Next warning|See all six/.test(x.textContent)).click());
    }
    await t.nextVisible();
  },
  listen: async (t, info, log) => {
    await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
    const leak = await preAnswerLeak(t);
    const replayOffered = await t.page.evaluate(() => !document.querySelector('.speaker-btn').disabled);
    log.listenLeaks += leak.transcript || leak.caption || replayOffered ? 1 : 0;
    log.listenOrders.push(await t.page.evaluate(() => [...document.querySelectorAll('.pic-opt')].map(b => b.dataset.choice).join(',')));
    await t.page.click(`.pic-opt[data-choice="${info.correctId}"]`);
    await t.nextVisible();
  },
  urgency: async (t, info, log) => {
    await t.wait(() => [...document.querySelectorAll('.opt[data-choice]')].some(b => !b.disabled), 40000);
    const leak = await preAnswerLeak(t);
    // what the picture shows before the first answer: which supplied frame is visible, and the camera view
    const hazard = await t.page.evaluate(() => { const svg = document.querySelector('.scene svg.scene-svg'); if (!svg) return ''; const on = [...svg.querySelectorAll('image[data-frame]')].filter(i => +i.getAttribute('opacity') > 0); return on.map(i => i.dataset.frame + '@' + i.getAttribute('href')).join(',') + '|' + svg.getAttribute('viewBox'); });
    log.urgencyLeaks += leak.transcript || leak.caption ? 1 : 0;
    log.urgencyStart[info.id] = hazard + '|' + await t.page.evaluate(() => [...document.querySelectorAll('.opt[data-choice]')].map(b => b.dataset.choice).join(''));
    await t.page.click(`.opt[data-choice="${info.correctId}"]`);
    await t.nextVisible();
  },
  clues: async t => {
    for (let i = 0; i < 3; i++) { await t.wait(i => { const c = document.querySelectorAll('.clue')[i]; return c && !c.disabled; }, 40000, i); await t.page.evaluate(i => document.querySelectorAll('.clue')[i].click(), i); await sleep(200); }
    await t.nextVisible();
  },
  reading: async t => { await sleep(1500); await t.clickText('Read the passage'); await sleep(300); await t.clickText('I have finished reading'); await t.nextVisible(); },
  mcq: async (t, info) => { await t.wait(() => document.querySelectorAll('.opt[data-choice]:not(:disabled)').length === 3, 40000); await t.page.click(`.opt[data-choice="${info.correctId}"]`); await t.nextVisible(); },
  reasonSort: async (t, info) => { for (const id of info.correctIds) { await t.page.click(`.bank button[data-chip="${id}"]`); await sleep(120); } await t.clickText('Check'); await t.nextVisible(); },
  compare: async (t, info, log) => {
    await sleep(1500);
    log.compareEarly = await t.page.evaluate(() => [...document.querySelectorAll('.ab [data-choice]')].some(b => !b.disabled));
    await t.wait(() => [...document.querySelectorAll('.ab [data-choice]')].every(b => !b.disabled), 60000);
    log.compareLeak = await preAnswerLeak(t);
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
    check(G, 'matching game: no transcript or caption before the answer', !log.matchLeak.transcript && !log.matchLeak.caption);
    check(G, 'Stage 2.3: no transcript, caption or replay before the first answer (8 rounds)', log.listenLeaks === 0 && log.listenOrders.length === 8);
    check(G, 'Stage 2.3: answer positions are shuffled, not always correct-first', log.listenOrders.some((o, i) => o.split(',')[0] !== ['stand_still', 'step_aside', 'hand_away', 'leave_exit', 'bend_under', 'offer_help', 'look_step', 'move_away'][i]), log.listenOrders.map(o => o.split(',')[0]).join(' '));
    check(G, 'Stage 2.4: no transcript or caption before the first answer (8 questions)', log.urgencyLeaks === 0 && Object.keys(log.urgencyStart).length === 8);
    { const sameStart = log.urgencyStart['2.4.2'] === log.urgencyStart['2.4.3'] && log.urgencyStart['2.4.4'] === log.urgencyStart['2.4.5'] && log.urgencyStart['2.4.6'] === log.urgencyStart['2.4.7'] && ['2.4.2', '2.4.4', '2.4.6', '2.4.10'].every(id => /^start@[^,|]+\|/.test(log.urgencyStart[id] || '')); check(G, 'Stage 2.4: each pair opens on the same neutral start picture (no outcome frame before the answer)', sameStart, sameStart ? '' : JSON.stringify(log.urgencyStart)); }
    check(G, 'My Notes holds the three clues', s.notes.urgencyClues && s.notes.urgencyClues.clueIds.length === 3);
    check(G, 'tone screens keep the microphone locked until a tone is chosen', log.toneGate === true);
    check(G, 'recorded and practise-aloud modes are logged honestly', s.responses['2.5.2'].mode === 'recorded' && s.responses['2.5.3'].mode === 'aloud' && s.responses['2.1.4'].mode === 'recorded');
    check(G, 'no raw audio in saved state', !/blob:|data:audio|base64/i.test(JSON.stringify(s)) && JSON.stringify(s).length < 20000, `${JSON.stringify(s).length} bytes`);
    check(G, '2.6.4: answers locked until both clips were heard; no transcript first', log.compareEarly === false && !log.compareLeak.transcript && !log.compareLeak.caption);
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
      const bad = [];
      const home = await t.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (home) bad.push('home');
      await t.shot(`${name}_home`);
      for (const id of ids) {
        await t.page.evaluate(id => window.__watchOut.openScreen(id), id);
        await sleep(id === '2.1.3' ? 500 : 260);
        const of = await t.overflow();
        const clipped = await t.page.evaluate(() => [...document.querySelectorAll('#stBody button, #stBody .transcript, #instrText')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible').map(e => e.tagName + '.' + e.className).slice(0, 2));
        const small = await t.page.evaluate(() => [...document.querySelectorAll('#stBody button:not([hidden])')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width > 0 && (r.height < 40 || r.width < 40) && !e.closest('.said-list'); }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 2));
        const squashed = await t.page.evaluate(() => [...document.querySelectorAll('#stBody .lay > *')].filter(e => e.offsetParent && e.getBoundingClientRect().width < Math.min(280, window.innerWidth * 0.6)).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'px').slice(0, 2));
        const cut = await t.page.evaluate(() => [...document.querySelectorAll('#stBody .speaker-txt, #stBody .opt, #stBody .chip, #stBody .meaning, #stBody .ans-text, #stBody .row-note, #stBody .tip-text')].filter(e => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(), pr = e.parentElement.closest('.box, .lay, #stBody').getBoundingClientRect(); return r.right > pr.right + 2 || r.left < pr.left - 2; }).map(e => e.className).slice(0, 2));
        if (of.scroll || of.wide.length || clipped.length || small.length || squashed.length || cut.length) bad.push(`${id} ${JSON.stringify({ ...of, clipped, small, squashed, cut })}`);
        if (shotsDir && ['2.1.2', '2.1.4', '2.2.1', '2.2.7', '2.2.8', '2.2.9', '2.3.2', '2.3.10', '2.4.3', '2.4.8', '2.5.4', '2.5.6', '2.6.1', '2.6.3', '2.6.4', '2.6.5'].includes(id)) await t.shot(`${name}_${id}`);
      }
      check(G, `${name} (${w}×${h}): 49 screens + home without horizontal overflow, squashed columns, clipped text or undersized buttons`, bad.length === 0, bad.slice(0, 4).join(' ; '));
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
    await t.wait(() => !document.querySelector('#cap').hidden, 10000);
    const narr = await t.page.$eval('#cap', e => e.innerText);
    await t.page.evaluate(() => window.__watchOut.openScreen('2.3.4'));
    await t.wait(() => document.querySelector('.speaker-btn.playing'), 20000);
    await sleep(500);
    const during = await t.page.evaluate(() => (document.querySelector('#cap').hidden ? '' : document.querySelector('#cap').innerText));
    await t.wait(() => [...document.querySelectorAll('.pic-opt')].some(b => !b.disabled), 40000);
    check(G, 'captions show narrator lines but never the assessed warning', /You will hear eight warnings/.test(narr) && during === '', `during warning: "${during}"`);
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

const SUITES = { linear, walk, mic, gate, layout, access };
try { for (const name of only) if (SUITES[name]) { console.log(`\n=== ${name} ===`); await SUITES[name](); } }
finally { server.kill(); }

const uniq = [...new Set(problems)];
console.log('\n=== console / network ===');
check('runtime', 'no uncaught errors, failed requests or external network requests', uniq.length === 0, uniq.slice(0, 5).join(' ; '));
const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed (suites: ${only.join(', ')})`);
process.exit(failed.length ? 1 : 0);
