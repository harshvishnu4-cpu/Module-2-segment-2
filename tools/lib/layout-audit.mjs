// Layout audit that runs INSIDE the page (passed to page.evaluate by tools/smoke-test.mjs --only=audit).
// It looks at what is on screen right now and reports:
//   overlap    two separate pieces of interface (a control, a line of text, a filled box) drawn on top of each other
//   chrome     the bottom dock, the header or the instruction bar drawn over the stage content
//   covered    a control whose centre is under something else, so a click would not reach it
//   clipped    text cut off by its own box (hidden overflow, or an ellipsis)
//   spill      text that runs outside the card or button it belongs to
//   offscreen  something that runs past the left or right edge of the window
//   hscroll    the page scrolls sideways
//   vscroll    a desktop (one-window) screen that scrolls, in the page or inside the stage
//   cropped    a picture of which a part is cut off by its frame
//   collapsed  a content box squeezed to almost nothing
//   tight      two separate controls closer than 3 px
// Pictures are not counted as boxes: labels, bubbles and the answer bar sit on them on purpose.
export function layoutAudit() {
  const issues = [];
  const vw = innerWidth, vh = innerHeight;
  const b = document.body.classList;
  const fit = b.contains('fit');
  const modal = document.querySelector('#modal');
  const gate = document.querySelector('#soundGate');
  const root = modal && !modal.hidden ? modal : gate && !gate.hidden ? gate : document.body;
  const say = (kind, a, other = '', detail = '') => { const key = `${kind}|${a}|${other}`; if (!issues.some(i => i.key === key)) issues.push({ key, kind, a, b: other, detail }); };
  const label = e => {
    if (!e || !e.tagName) return '?';
    const cls = typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '';
    const txt = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${cls ? '.' + cls.trim().split(/\s+/).slice(0, 2).join('.') : ''}${txt ? ` "${txt}"` : ''}`;
  };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const shown = e => {
    if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false;   // also: inside a closed <details>
    for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
      if (n.namespaceURI === SVGNS && n.hasAttribute('opacity') && +n.getAttribute('opacity') < 0.05) return false;
      if (n.classList.contains('sr-only')) return false;
    }
    // the face of a flip card that is turned away
    const face = e.closest('.flip-face');
    if (face) { const flipped = face.closest('.flip').classList.contains('flipped'); if (face.classList.contains('flip-back') !== flipped) return false; }
    return true;
  };
  const cut = (r, c) => ({ left: Math.max(r.left, c.left), top: Math.max(r.top, c.top), right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom) });
  const size = r => ({ w: r.right - r.left, h: r.bottom - r.top });
  // the part of a box that is really drawn: cut by every ancestor that hides or scrolls its overflow.
  // `hard` = cut by an ancestor that hides it for good (overflow hidden), not by a scrolling area.
  const drawn = (e, r, from = e.parentElement) => {
    let out = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, hard: false };
    for (let n = from; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = cut(out, n.getBoundingClientRect());
      const lost = (out.right - out.left) - (c.right - c.left) > 2 || (out.bottom - out.top) - (c.bottom - c.top) > 2;
      const hid = v => v === 'hidden' || v === 'clip';
      out = { ...c, hard: out.hard || (lost && (hid(cs.overflowX) || hid(cs.overflowY)) && !n.matches(PICTURE)) };
    }
    return out;
  };
  const PICTURE = '.nfig, .nfig > *, .scene, .scene-host, .pic-opt, .flip-face, .flip-in, .thumb, .hub-bg, .ship, .pane, .panes, canvas, svg, img, .art, .say-pic, .ov-art, .ico';
  const CONTROL = 'button, a[href], input, select, textarea, summary, [role="button"]';
  const SKIP = '#live, noscript, script, style, option';

  // On a page that scrolls, measure with the page scrolled to its end: everything that is in the normal flow is
  // then where it belongs, and the dock (which sticks to the bottom while scrolling) sits in its own place.
  const sy = scrollY;
  if (!fit && root === document.body) scrollTo(0, document.documentElement.scrollHeight);

  // An item is a control, a filled box or a piece of text. Text is kept line by line (`rects`), so a heading and
  // the sentence that wraps round it are not mistaken for an overlap.
  // a filled box: has a background of its own, is not a picture and not one of the page's big containers
  const boxMemo = new Map();
  const isBox = el => {
    if (boxMemo.has(el)) return boxMemo.get(el);
    const cs = getComputedStyle(el), bg = cs.backgroundColor.match(/[\d.]+/g) || [];
    const v = ((bg.length === 3 || +bg[3] > 0.5) || cs.backgroundImage !== 'none') && cs.display !== 'contents' && !el.matches(PICTURE) && !el.matches('body, .panel, .modal, .sound-gate, .stage-view, .home-wrap, .dock, #stBody');
    boxMemo.set(el, v); return v;
  };
  const items = [];
  const add = (el, kind, rect, lines = null) => {
    const r = drawn(el, rect); const s = size(r);
    if (s.w <= 2 || s.h <= 2) return;
    const rects = lines ? lines.map(q => drawn(el, q)).filter(q => q.right - q.left > 2 && q.bottom - q.top > 2) : [r];
    if (rects.length) items.push({ el, kind, r, rects });
    if (kind === 'text' && r.hard) say('clipped', label(el), '', 'partly hidden by a box that cuts its content');
  };
  for (const el of root.querySelectorAll('*')) {
    if (el.closest(SKIP) || !shown(el)) continue;
    const svg = el.namespaceURI === SVGNS;
    if (svg) { if (el.tagName === 'text' && el.textContent.trim()) add(el, 'text', el.getBoundingClientRect()); continue; }
    if (el.matches(CONTROL)) { add(el, 'control', el.getBoundingClientRect()); continue; }
    if (el.closest(CONTROL)) continue;                        // text inside a button belongs to the button
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (isBox(el) && r.width * r.height < vw * vh * 0.7) add(el, 'box', r);
    // a line of text: measured tightly round the words, not the element's whole box
    const nodes = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (nodes.length) {
      let u = null; const lines = [];
      for (const n of nodes) { const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) { if (q.width < 1 || q.height < 1) continue; lines.push({ left: q.left, top: q.top + q.height * 0.12, right: q.right, bottom: q.bottom - q.height * 0.12 }); u = u ? { left: Math.min(u.left, q.left), top: Math.min(u.top, q.top), right: Math.max(u.right, q.right), bottom: Math.max(u.bottom, q.bottom) } : { left: q.left, top: q.top, right: q.right, bottom: q.bottom }; } }
      if (u) add(el, 'text', u, lines);
      // cut off by its own box
      const hid = v => v === 'hidden' || v === 'clip';
      if ((hid(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) || (hid(cs.overflowY) && el.scrollHeight > el.clientHeight + 1)) say('clipped', label(el), '', `${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
      // outside the card or button it belongs to
      // the card, button or other filled box the words sit in (the nearest one)
      let home = el.parentElement;
      while (home && home !== document.body && !(home.matches(CONTROL) || home.matches('.q2-frame.card, .nboard') || isBox(home))) home = home.parentElement;
      if (home === document.body) home = null;
      if (u && home && home !== el) { const hr = home.getBoundingClientRect(); u = drawn(el, u); if (u.right - u.left > 2 && u.bottom - u.top > 2 && hr.width > 0) if (u.left < hr.left - 2 || u.right > hr.right + 2 || u.top < hr.top - 2 || u.bottom > hr.bottom + 2) say('spill', label(el), label(home), `text ${Math.round(u.left)},${Math.round(u.top)}–${Math.round(u.right)},${Math.round(u.bottom)} box ${Math.round(hr.left)},${Math.round(hr.top)}–${Math.round(hr.right)},${Math.round(hr.bottom)}`); }
    }
  }
  // controls inside a button-like control are part of it
  const nested = (x, y) => x.el.contains(y.el) || y.el.contains(x.el);
  const lap = (p, q) => { const c = cut(p, q); return { w: c.right - c.left, h: c.bottom - c.top }; };
  const lapAny = (x, y) => { let best = { w: 0, h: 0 }; for (const p of x.rects) for (const q of y.rects) { const o = lap(p, q); if (o.w > 2 && o.h > 2 && o.w * o.h > best.w * best.h) best = o; } return best; };

  // 1. separate pieces drawn on top of each other
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const x = items[i], y = items[j];
    if (nested(x, y)) continue;
    const o = lapAny(x, y);
    if (o.w > 2 && o.h > 2) { say('overlap', label(x.el), label(y.el), `${Math.round(o.w)}×${Math.round(o.h)} px`); continue; }
    if (x.kind === 'control' && y.kind === 'control') {
      const gx = Math.max(x.r.left - y.r.right, y.r.left - x.r.right), gy = Math.max(x.r.top - y.r.bottom, y.r.top - x.r.bottom);
      if ((gx >= 0 && gx < 3 && o.h > 4) || (gy >= 0 && gy < 3 && o.w > 4)) say('tight', label(x.el), label(y.el), `${Math.max(gx, gy).toFixed(1)} px apart`);
    }
  }
  // 2. the dock, the header and the instruction bar against the stage content
  if (root === document.body && b.contains('in-stage')) {
    const body = document.querySelector('#stBody');
    const chrome = [...document.querySelectorAll('.dock > *, .dock-mid > *, #menuBtn, .part-nav, #fb, #cap, .stage-head, #instr')].filter(e => shown(e) && !e.contains(body));
    for (const c of chrome) {
      const cr = c.getBoundingClientRect(); if (cr.width < 2 || cr.height < 2) continue;
      for (const it of items) { if (!body.contains(it.el)) continue; const o = lapAny({ rects: [cr] }, it); if (o.w > 2 && o.h > 2) say('chrome', label(c), label(it.el), `${Math.round(o.w)}×${Math.round(o.h)} px`); }
      for (const pic of body.querySelectorAll('.scene, .pic-opt, .flip, .sum-card, .vcard, canvas')) { if (!shown(pic) || pic.closest('.nfig')) continue;   /* the narrator's own screen: header and menu button stand over her figure by design */ const o = lap(cr, drawn(pic, pic.getBoundingClientRect())); if (o.w > 2 && o.h > 2) say('chrome', label(c), label(pic), `${Math.round(o.w)}×${Math.round(o.h)} px`); }
    }
  }
  // 3. edges, scrolling, squeezed boxes
  for (const it of items) if (it.r.right > vw + 1 || it.r.left < -1) say('offscreen', label(it.el), '', `${Math.round(it.r.left)}–${Math.round(it.r.right)} of ${vw}`);
  if (document.documentElement.scrollWidth > vw + 1) say('hscroll', 'page', '', `${document.documentElement.scrollWidth} > ${vw}`);
  if (fit) {
    if (document.documentElement.scrollHeight > vh + 1) say('vscroll', 'page', '', `${document.documentElement.scrollHeight} > ${vh}`);
    const sb = document.querySelector('#stBody');
    if (b.contains('fit-scroll') || (sb && sb.scrollHeight > sb.clientHeight + 2)) say('vscroll', 'stage', '', `${sb.scrollHeight} > ${sb.clientHeight}`);
  }
  for (const e of root.querySelectorAll('#stBody > *, #stBody .box, #stBody .lay > *, #instr, #fb')) { if (!shown(e) || !e.textContent.trim()) continue; const r = e.getBoundingClientRect(); if (r.height < 10 || r.width < 40) say('collapsed', label(e), '', `${Math.round(r.width)}×${Math.round(r.height)}`); }

  // every picture is shown whole: compare the full image with the frame (svg, card, box) that cuts it. A picture that is
  // only scrolled out of view does not count, nor the walking game's moving layers and the blurred tints.
  for (const im of root.querySelectorAll('#stBody svg image, #stBody img')) {
    if (im.closest('.hub-bg, .is-3d, .t-walk, .nfig') || im.matches('.safe-fill') || !shown(im)) continue;
    const r = im.getBoundingClientRect(); if (r.width < 24 || r.height < 24) continue;
    let lost = 0;
    if (im.tagName === 'IMG' && getComputedStyle(im).objectFit === 'cover' && im.naturalWidth) lost = Math.abs(1 - (im.naturalWidth / im.naturalHeight) / (r.width / r.height)) * r.width;
    for (let n = im.parentElement; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/auto|scroll/.test(cs.overflowX + cs.overflowY)) break;
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = n.getBoundingClientRect();
      lost = Math.max(lost, c.left - r.left, c.top - r.top, r.right - c.right, r.bottom - c.bottom);
    }
    if (lost > 3) say('cropped', (im.getAttribute('href') || im.getAttribute('src') || '').split('/').pop(), '', `${Math.round(lost)} px cut off of ${Math.round(r.width)}×${Math.round(r.height)}`);
  }

  // 4. can every control be reached? (its centre must not be under something else)
  for (const it of items) {
    if (it.kind !== 'control' || it.el.disabled || getComputedStyle(it.el).pointerEvents === 'none') continue;
    if (!fit && root === document.body) it.el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = drawn(it.el, it.el.getBoundingClientRect()); const s = size(r);
    if (s.w < 3 || s.h < 3) continue;
    const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    if (cx < 0 || cy < 0 || cx > vw || cy > vh) { if (fit) say('offscreen', label(it.el), '', 'centre outside the window'); continue; }
    const hit = document.elementFromPoint(cx, cy);
    if (hit && hit !== it.el && !it.el.contains(hit) && !hit.contains(it.el) && !(hit.closest('label') && hit.closest('label').contains(it.el))) say('covered', label(it.el), label(hit));
  }
  if (!fit && root === document.body) scrollTo(0, sy);

  const bar = document.querySelector('#instr'), fb = document.querySelector('#fb'), sb = document.querySelector('#stBody');
  return {
    issues: issues.map(({ kind, a, b: other, detail }) => ({ kind, a, b: other, detail })),
    info: {
      fit, zoom: sb && sb.firstElementChild ? +(sb.firstElementChild.style.zoom || 1) : 1,
      pageScroll: Math.max(0, document.documentElement.scrollHeight - vh),
      narrator: document.querySelector('.nboard') ? 'on her own screen' : bar && shown(bar) && bar.classList.contains('speaking') ? 'in the bar' : 'silent',
      bar: bar && shown(bar) ? document.querySelector('#instrText').textContent.trim() : '',
      twoWaysOn: ['#nextPart', '#fbNext'].every(q => { const e = document.querySelector(q); return e && shown(e); }),
      feedback: fb && !fb.hidden, items: items.length
    }
  };
}
