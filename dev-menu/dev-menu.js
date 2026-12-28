// DEV ONLY — a page-jump menu for testing. Not part of the learner's build.
// To remove it: delete this folder and the one line in index.html marked "DEV MENU".
//
// It reads the screen list the app already uses and drives the app through window.__watchOut;
// nothing in src/ knows about it.
import { SCREENS, STAGES } from '../src/content/segment2.js';

const params = new URLSearchParams(location.search);
// Automated browser runs test the learner's build, so the menu stays out of them unless asked for (?devmenu=1).
// ?devmenu=0 hides it in an ordinary browser, for a clean look at a page.
const flag = params.get('devmenu');
if (flag === '1' || (flag !== '0' && !navigator.webdriver)) start();

function start() {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./dev-menu.css', import.meta.url).href;
  document.head.append(css);

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const row = (id, code, title) =>
    `<li><button type="button" class="devmenu-item" data-go="${id}"><b>${esc(code)}</b><span>${esc(title)}</span><i aria-hidden="true"></i></button></li>`;

  const root = document.createElement('div');
  root.className = 'devmenu';
  root.innerHTML = `
    <button type="button" class="devmenu-btn" aria-expanded="false" aria-controls="devMenuPanel" title="Test menu: jump to any page">
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
      <span class="devmenu-cur"></span>
    </button>
    <div class="devmenu-shade" hidden></div>
    <nav class="devmenu-panel" id="devMenuPanel" aria-label="Pages (testing only)" hidden>
      <div class="devmenu-head"><strong>Pages</strong><span>Testing only</span></div>
      <ul>${row('home', 'Home', 'The six stages')}</ul>
      ${STAGES.map((st, i) => `
        <h3>Stage ${i + 1} · ${esc(st.title)}</h3>
        <ul>${SCREENS.filter(s => s.stage === st.id).map(s => row(s.id, s.id, s.title)).join('')}</ul>`).join('')}
    </nav>`;
  document.body.prepend(root);

  const btn = root.querySelector('.devmenu-btn');
  const label = root.querySelector('.devmenu-cur');
  const shade = root.querySelector('.devmenu-shade');
  const panel = root.querySelector('.devmenu-panel');
  const items = [...root.querySelectorAll('.devmenu-item')];
  const app = () => window.__watchOut;

  // the page on show: a screen ID, or 'home'
  const currentPage = () =>
    document.body.classList.contains('in-stage') && app() ? app().store.state.currentScreenId : 'home';

  function refresh() {
    const cur = currentPage();
    label.textContent = cur === 'home' ? 'Home' : cur;
    for (const it of items) {
      const on = it.dataset.go === cur;
      it.classList.toggle('active', on);
      if (on) it.setAttribute('aria-current', 'page'); else it.removeAttribute('aria-current');
      it.classList.toggle('done', it.dataset.go !== 'home' && !!app() && app().store.isComplete(it.dataset.go));
    }
    // in debug mode a browser refresh comes back to the page being tested
    if (app() && app().debug) {
      const url = new URL(location.href);
      if (cur === 'home') url.searchParams.delete('screen'); else url.searchParams.set('screen', cur);
      if (url.href !== location.href) history.replaceState(null, '', url);
    }
  }

  const isOpen = () => !panel.hidden;
  function open() {
    refresh();
    panel.hidden = false; shade.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    const active = root.querySelector('.devmenu-item.active') || items[0];
    active.scrollIntoView({ block: 'center' });
    active.focus({ preventScroll: true });
  }
  function close(refocus = false) {
    if (!isOpen()) return;
    panel.hidden = true; shade.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
  }

  function go(id) {
    close();
    const a = app();
    const modalX = document.querySelector('#modal:not([hidden]) #modalClose');
    if (modalX) modalX.click();
    if (id === 'home') { if (a) a.showHome(); return; }
    // every page is open in debug mode; outside it, later pages are locked, so the first jump reloads into debug mode
    if (a && a.debug) { a.openScreen(id); return; }
    const url = new URL(location.href);
    url.searchParams.set('debug', '1');
    url.searchParams.set('screen', id);
    location.assign(url);
  }

  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  shade.addEventListener('click', () => close());              // a click outside closes the menu and does nothing else
  panel.addEventListener('click', e => {
    const it = e.target.closest('.devmenu-item');
    if (it) go(it.dataset.go);
  });
  document.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(true); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const i = items.indexOf(document.activeElement);
      const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
      next.focus(); e.preventDefault();
    }
  }, true);

  // follow the app: the body class flips between home and a screen, and #stWhere is rewritten on every screen
  const watch = new MutationObserver(refresh);
  watch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const where = document.getElementById('stWhere');
  if (where) watch.observe(where, { childList: true, characterData: true, subtree: true });
  refresh();
  setTimeout(refresh, 600);   // the app opens its first page after its manifest has loaded
}
