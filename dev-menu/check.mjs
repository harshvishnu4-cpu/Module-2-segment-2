// DEV ONLY — checks the page-jump menu in headless Chrome.   node dev-menu/check.mjs [--shots=<folder>]
// Lives here, not in tools/, so it goes when the folder is deleted.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!CHROME) { console.log('Chrome was not found. Set CHROME_PATH. The dev-menu check was NOT run.'); process.exit(2); }
const SHOTS = (process.argv.find(a => a.startsWith('--shots=')) || '').slice(8);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const PORT = 8700 + Math.floor(Math.random() * 90);
const BASE = `http://localhost:${PORT}/index.html`;
const server = spawn(process.execPath, [join(ROOT, 'tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
await sleep(600);

let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(e.message));
page.on('requestfailed', r => errors.push('request failed: ' + r.url()));

const state = () => page.evaluate(() => {
  const q = s => document.querySelector(s);
  const btn = q('.devmenu-btn'); if (!btn) return null;
  const r = btn.getBoundingClientRect();
  const active = [...document.querySelectorAll('.devmenu-item.active')];
  const ar = active[0] && active[0].getBoundingClientRect(), pr = q('.devmenu-panel').getBoundingClientRect();
  return {
    x: r.left, y: r.top, w: r.width, h: r.height, label: q('.devmenu-cur').textContent,
    open: !q('.devmenu-panel').hidden, expanded: btn.getAttribute('aria-expanded'),
    items: document.querySelectorAll('.devmenu-item').length,
    active: active.map(a => a.dataset.go), current: active.map(a => a.getAttribute('aria-current')),
    activeInView: !!ar && ar.top >= pr.top && ar.bottom <= pr.bottom,
    focus: document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.go || document.activeElement.className : '',
    inStage: document.body.classList.contains('in-stage'), screen: window.__watchOut.store.state.currentScreenId,
    search: location.search,
  };
});
const openMenu = async () => { await page.click('.devmenu-btn'); await sleep(150); };
const pick = async id => { await page.evaluate(i => document.querySelector(`.devmenu-item[data-go="${i}"]`).scrollIntoView({ block: 'center' }), id); await page.click(`.devmenu-item[data-go="${id}"]`); };
const shot = async name => { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + '.png') }); };

try {
  // ---- absent from automated runs unless asked for; absent with ?devmenu=0
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  check('automated runs of the app do not get the menu', (await state()) === null);

  // ---- home page
  await page.goto(BASE + '?devmenu=1', { waitUntil: 'networkidle0' }); await sleep(700);
  let s = await state();
  check('the button is at the top edge and the menu starts closed', s && s.x > 0 && s.x + s.w < 1280 && s.y === 0 && !s.open && s.expanded === 'false', s && `${s.w.toFixed(0)} × ${s.h.toFixed(0)} px at ${s.x}, ${s.y}`);
  check('on the home page the button reads “Home”', s.label === 'Home');
  await openMenu(); s = await state();
  check('the menu opens with Home and all 49 pages', s.open && s.expanded === 'true' && s.items === 50, `${s.items} entries`);
  check('Home is the one active entry, marked aria-current, in view and focused', s.active.join() === 'home' && s.current.join() === 'page' && s.activeInView && s.focus === 'home');
  await shot('1280x720_home_open');

  // ---- a click outside closes it and presses nothing
  const start = await page.evaluate(() => { const b = [...document.querySelectorAll('#overview button')].find(x => x.offsetParent); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(start.x, start.y); await sleep(200); s = await state();
  check('a click outside closes the menu and does not press what is under it (Start)', !s.open && !s.inStage);
  await openMenu(); await page.keyboard.press('Escape'); await sleep(100); s = await state();
  check('Escape closes the menu and returns focus to the button', !s.open && s.focus === 'devmenu-btn');
  await openMenu(); await openMenu(); s = await state();
  check('pressing the button again closes the menu', !s.open);

  // ---- jump to a locked page: one reload into debug mode
  await openMenu();
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), pick('2.4.5')]);
  await sleep(1200); s = await state();
  check('choosing a locked page (2.4.5) opens it, with the menu closed', s.inStage && s.screen === '2.4.5' && !s.open, s.search);
  check('the button shows the page on show', s.label === '2.4.5');
  await openMenu(); s = await state();
  check('2.4.5 is the one active entry, scrolled into view', s.active.join() === '2.4.5' && s.activeInView);
  await shot('1280x720_2.4.5_open');

  // ---- jump again: in place, no reload
  await page.evaluate(() => { window.__noReload = true; });
  await pick('2.6.2'); await sleep(1200); s = await state();
  check('choosing another page (2.6.2) closes the menu and opens it without a reload', s.screen === '2.6.2' && !s.open && s.label === '2.6.2' && await page.evaluate(() => window.__noReload === true));
  check('the address follows the page, so a browser refresh comes back to it', /screen=2\.6\.2/.test(s.search), s.search);

  // ---- the active entry follows the app's own navigation
  await page.evaluate(() => window.__watchOut.openScreen('2.6.3')); await sleep(800); await openMenu(); s = await state();
  check('after the app itself moves on (2.6.3), the active entry and the button follow', s.active.join() === '2.6.3' && s.label === '2.6.3');
  await pick('home'); await sleep(500); s = await state();
  check('Home goes back to the stages page and closes the menu', !s.inStage && !s.open && s.label === 'Home' && !/screen=/.test(s.search));

  // ---- nothing on the page under the button, at five window sizes, on home and on a screen.
  // Desktop windows: a tab at the top edge, in the free part of the header. Narrower or short windows: a strip of its own above the page (the page scrolls under it).
  for (const [w, h] of [[1440, 900], [1280, 720], [920, 600], [768, 1024], [375, 667]]) {
    await page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 900 });
    const bad = [];
    const narrow = w <= 900 || h < 560;
    for (const where of ['', '&screen=2.1.3', '&screen=2.3.1']) {
      await page.goto(BASE + '?devmenu=1&debug=1' + where, { waitUntil: 'networkidle0' }); await sleep(900);
      {
        const hit = await page.evaluate(() => {
          const b = document.querySelector('.devmenu-btn').getBoundingClientRect();
          const out = [];
          for (const el of document.querySelectorAll('#panel button, #panel h1, #panel h2, #panel .crumb, #dock button')) {
            if (!el.offsetParent) continue;
            const r = el.getBoundingClientRect();
            if (r.width && r.height && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) out.push((el.id || el.className || el.tagName) + '');
          }
          return out;
        });
        if (hit.length) bad.push(`${where || 'home'}: ${hit.join(', ')}`);
        const strip = await page.evaluate(() => { const d = document.querySelector('.devmenu'), r = d.getBoundingClientRect(), c = getComputedStyle(d); return { pos: c.position, full: r.left === 0 && Math.round(r.width) === innerWidth, solid: c.backgroundColor === 'rgb(14, 26, 64)', pageTop: document.querySelector('#panel').getBoundingClientRect().top }; });
        if (narrow ? !(strip.pos === 'sticky' && strip.full && strip.solid && strip.pageTop >= 30) : strip.pos !== 'fixed') bad.push(`${where || 'home'}: ${JSON.stringify(strip)}`);
      }
      if (where === '&screen=2.1.3') { await shot(`${w}x${h}_2.1.3`); await openMenu(); await shot(`${w}x${h}_2.1.3_open`); }
      if (where === '') await shot(`${w}x${h}_home`);
    }
    const fits = await page.evaluate(() => { document.querySelector('.devmenu-btn').click(); const p = document.querySelector('.devmenu-panel').getBoundingClientRect(); return p.left >= 0 && p.right <= innerWidth && p.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; });
    check(`${w} × ${h}: the button covers no button or heading on home, 2.1.3 or a stage opening (${narrow ? 'in its own full-width strip above the page' : 'as a tab on the frame'}), and the open menu fits the window`, !bad.length && fits, bad.join(' | '));
  }

  await page.goto(BASE + '?devmenu=0', { waitUntil: 'networkidle0' });
  check('?devmenu=0 hides the menu', (await state()) === null);
  check('no console errors or failed requests', !errors.length, errors.slice(0, 3).join(' | '));
} catch (e) { failed++; console.log('FAIL  the check stopped: ' + e.message); }
finally { server.kill(); await Promise.race([browser.close(), sleep(4000)]); }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
