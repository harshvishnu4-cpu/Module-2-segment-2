// UI icons and pictograms (inline SVG, no external requests).
import { WORD_ART } from '../content/art-layers.js';
const S = (body, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

export const ICON = {
  back: S('<path d="M15 5l-7 7 7 7"/>'),
  next: S('<path d="M9 5l7 7-7 7"/>'),
  down: S('<path d="M5 9l7 7 7-7"/>'),
  play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>`,
  sound: S('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  soundOff: S('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  fsIn: S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  fsOut: S('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
  menu: S('<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="3.6" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="3.6" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="3.6" cy="18" r="1.2" fill="currentColor" stroke="none"/>'),
  mic: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
  stop: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>`,
  redo: S('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>'),
  check: S('<path d="M5 12.5l4.2 4.2L19 7"/>', 'stroke-width="3"'),
  cross: S('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="3"'),
  info: S('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>'),
  retry: S('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>'),
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  cc: S('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17 10.2a2.4 2.4 0 1 0 0 3.6"/>'),
  words: S('<rect x="3.5" y="4" width="11" height="15" rx="2.5"/><path d="M9.5 8.5h11v11.5a1.500 1.500 0 0 1-1.500 1.500H11a1.500 1.500 0 0 1-1.500-1.500z" fill="var(--card,#fff)"/><path d="M13 13h4.500M13 16.500h3"/>'),
  notes: S('<path d="M6 3.5h9l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M9 11h6M9 15h6M14.500 3.500V8H19"/>'),
  flip: S('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
  reset: S('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'),
  ear: S('<path d="M7 9.500a5 5 0 0 1 10 0c0 3-3 3.700-3 6.500a3 3 0 0 1-5.600 1.500"/><path d="M10 10a2 2 0 0 1 4 0"/>'),
  walk: S('<circle cx="13" cy="4.500" r="1.800"/><path d="M13 8l-3 4 3 2.500V20M10 12l-3.500 1.500M13 9.500l3.500 2.500M10 16l-2 4"/>'),
  aside: S('<circle cx="8" cy="5" r="1.800"/><path d="M8 8.500v6l-2 5.500M8 14.500l2.500 5.500"/><path d="M14 9h6M17 6l3 3-3 3" />'),
  act: S('<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>'),
  wave: S('<path d="M4 12h1.500M8 8v8M12 4.500v15M16 8v8M19.500 12H21"/>'),
  repeat: S('<path d="M5 9V8a2 2 0 0 1 2-2h11l-2.500-2.500M19 15v1a2 2 0 0 1-2 2H6l2.500 2.500"/>'),
  now: `<svg viewBox="0 0 48 24" aria-hidden="true"><text x="24" y="19" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="800" font-size="19" fill="currentColor">NOW</text></svg>`,
  clock: S('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'),
  globe: S('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/>'),
  bubble: S('<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-4.500 4v-4H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5z"/>'),
  book: S('<path d="M4 5.500c3-1.500 5.500-1.500 8 0v14c-2.500-1.500-5-1.500-8 0zM20 5.500c-3-1.500-5.500-1.500-8 0v14c2.500-1.500 5-1.500 8 0z"/>'),
  lock: S('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  hand: S('<path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11M11 10.500V4.500a1.500 1.500 0 0 1 3 0v6M14 11V6a1.500 1.500 0 0 1 3 0v8.500c0 3.500-2 6-5.500 6S6 18.500 5 16l-1.500-3.500a1.400 1.400 0 0 1 2.500-1.200L8 14"/>'),
  settings: S('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>')
};

// Stage / pictogram art (colour, used large). No text that could act as an answer cue.
const P = (body, vb = '0 0 120 120') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
// Vocabulary pictograms. The supplied transparent pictures (WORD_ART, built by tools/import-art.mjs)
// are used when present; the outlined drawings below are the fallback for a missing picture.
const INK = '#2B3140';
// Several shapes drawn as one outlined silhouette: ink underlay, then the fill on top.
const union = (shapes, fill, ink = INK, w = 7) =>
  `<g fill="${ink}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${shapes}</g><g fill="${fill}">${shapes}</g>`;
// A thick rounded line with an ink outline (arms, handles).
const limb = (d, w, fill, o = 2.2) =>
  [`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + o * 2}" stroke-linecap="round" stroke-linejoin="round"/>`,
   `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`];
const disc = (tint, ring) => `<circle cx="60" cy="60" r="56" fill="${tint}"/><circle cx="60" cy="60" r="50.5" fill="none" stroke="${ring}" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>`;

const HAND = '<rect x="43.5" y="37" width="10" height="36" rx="5"/><rect x="55" y="31" width="10" height="42" rx="5"/><rect x="66.5" y="35" width="10" height="38" rx="5"/><rect x="78" y="45" width="9" height="30" rx="4.5"/><path d="M43.5 62h43.5v12c0 12-9 19-22 19s-21.5-8-21.5-19z"/><rect x="31" y="57" width="10.5" height="27" rx="5.25" transform="rotate(-32 36 71)"/>';
const OCT = 'M77.6 17.5L102.5 42.4V77.6L77.6 102.5H42.4L17.5 77.6V42.4L42.4 17.5z';
const OCT_IN = 'M75.1 23.5L96.5 44.9V75.1L75.1 96.5H44.9L23.5 75.1V44.9L44.9 23.5z';

const arm = limb('M72 82L91 43', 12, '#2F6BE0');
const TORSO = 'M28 101V90c0-14 11-22 26-22s24 8 24 22v11z';

const stripes = [32, 46, 60, 74].map(x => `<path d="M${x} 29l6-13h7l-6 13z"/>`).join('');

const DRAWN = {
  // STOP: stop-sign shape with a raised palm (no lettering).
  palm: P(`${disc('#FDE3E1', '#F2B8B3')}<path d="${OCT}" fill="#D8433B"/><path d="M42.4 102.5L17.5 77.6V62H102.5V77.6L77.6 102.5z" fill="#BC352F"/><path d="${OCT_IN}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="${OCT}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>${union(HAND, '#fff', '#7E1F1B', 3.5)}<path d="M50 81c5 4 14 5 22 1" fill="none" stroke="#E9B9B5" stroke-width="2.5" stroke-linecap="round"/>`),

  // WATCH OUT / LOOK OUT: a wide-open eye.
  eye: P(`${disc('#FDF0D5', '#EFD49B')}<path d="M13 63C27 41 44 32 60 32s33 9 47 31C93 85 76 93 60 93S27 85 13 63z" fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="60" cy="62" r="18.5" fill="#E8921E" stroke="${INK}" stroke-width="3.5"/><circle cx="60" cy="62" r="12.5" fill="#C46F0B"/><circle cx="60" cy="62" r="7.5" fill="${INK}"/><circle cx="66.5" cy="55.5" r="3.6" fill="#fff"/><circle cx="54" cy="68" r="1.7" fill="#fff" opacity=".8"/><path d="M13 63C27 41 44 32 60 32s33 9 47 31" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><g stroke="${INK}" stroke-width="4.5" stroke-linecap="round"><path d="M34 36l-5-9M60 24V13M86 36l5-9"/></g>`),

  // CAREFUL: caution triangle.
  triangle: P(`${disc('#FDF0D5', '#EFD49B')}<ellipse cx="60" cy="101" rx="36" ry="4.5" fill="#E9CF9A"/><path d="M60 26l37 64H23z" fill="${INK}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="M60 26l37 64H23z" fill="#FFC93C" stroke="#FFC93C" stroke-width="5" stroke-linejoin="round"/><path d="M60 26l37 64H60z" fill="#F4AE22" stroke="#F4AE22" stroke-width="5" stroke-linejoin="round"/><path d="M56 31L27 82" stroke="#FFE9AC" stroke-width="3.5" stroke-linecap="round"/><rect x="55.2" y="45" width="9.6" height="26" rx="4.8" fill="${INK}"/><circle cx="60" cy="81" r="5.6" fill="${INK}"/>`),

  // FIRE: three-tone flame with sparks.
  flame: P(`${disc('#FDE3E1', '#F2B8B3')}<ellipse cx="60" cy="101" rx="26" ry="4" fill="#F0BDB7"/><path d="M61 13c3 17 28 27 28 55a29 29 0 0 1-58 0c0-12 5-21 12-27 1 8 4 13 9 14-3-16 1-31 9-42z" fill="#E5482B" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M61 42c2 11 18 17 18 32a19 19 0 0 1-38 0c0-7 3-12 7-16 1 5 3 8 6 9-2-9 1-18 7-25z" fill="#F7901E"/><path d="M60 67c1 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-7 4-9 0 3 1 4 3 5-1-5 0-9 2-13z" fill="#FFD84A"/><g fill="#F7901E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"><path d="M27 30c2 4 5 5 5 9a5 5 0 0 1-10 0c0-4 4-5 5-9z"/><path d="M95 26c1.5 3 4 4 4 7a4 4 0 0 1-8 0c0-3 3-4 4-7z"/></g>`),

  // HELP: a person waving one arm and calling out.
  hand: P(`${disc('#DCEBFB', '#B4D0F3')}${arm[0]}<path d="${TORSO}" fill="${INK}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>${arm[1]}<path d="${TORSO}" fill="#2F6BE0"/><path d="M54 68c-6 0-11 1.5-15 4 3 6 9 9 15 9s12-3 15-9c-4-2.5-9-4-15-4z" fill="#1F4FB8"/><circle cx="93" cy="35" r="9" fill="#F2B98A" stroke="${INK}" stroke-width="3.5"/><path d="M47 66v6c0 4 3 6 7 6s7-2 7-6v-6z" fill="#E3A374" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="54" cy="47" r="16" fill="#F2B98A" stroke="${INK}" stroke-width="3.5"/><path d="M38.5 44C38 32 46 27.5 55 27.5S71 33 69.5 44C65 40 59 37 51 38c-5 .6-9 3-12.5 6z" fill="#3A2A22" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="48" cy="48" r="2" fill="${INK}"/><circle cx="60" cy="48" r="2" fill="${INK}"/><ellipse cx="54" cy="56" rx="3.6" ry="3.2" fill="#7A2B22"/><g fill="none" stroke="#1F4FB8" stroke-width="3.5" stroke-linecap="round"><path d="M106 25c3 6 3 12 1 18M79 23c-3 4-4 9-3 14"/><path d="M26 44l-8-3M27 55h-9M30 34l-6-6"/></g>`),

  // MIND: a step with marked edges and a low beam (mind your step / mind your head).
  step: P(`${disc('#DDF3EC', '#AEDFCF')}<path d="M23 96V85h36V67h40v29z" fill="#2FA587" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M59 96V85" stroke="#1F8168" stroke-width="3"/><path d="M25.5 93.5h71" stroke="#1F8168" stroke-width="3" stroke-linecap="round"/><g fill="#FFC93C" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"><rect x="21" y="81.5" width="40" height="7" rx="2"/><rect x="57" y="63.5" width="44" height="7" rx="2"/></g><rect x="27" y="16" width="66" height="13" rx="3" fill="#FFC93C"/><g fill="${INK}">${stripes}</g><rect x="27" y="16" width="66" height="13" rx="3" fill="none" stroke="${INK}" stroke-width="3.5"/><rect x="61" y="35" width="17" height="9" rx="2.5" fill="#3E4C6B" stroke="${INK}" stroke-width="3"/>${union('<path d="M63 60V44h13v6c8 0 17 3 17 9v1z"/>', '#A36A3C', INK, 4)}<path d="M76 50c-3 0-5 1-6 3" fill="none" stroke="#6E4424" stroke-width="2.2" stroke-linecap="round"/><path d="M61.5 61.5h32.5" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`)
};
// A supplied picture on the word's tinted disc (the picture may overlap the disc edge).
const TINT = { palm: ['#FDE3E1', '#F2B8B3'], eye: ['#FDF0D5', '#EFD49B'], triangle: ['#FDF0D5', '#EFD49B'], flame: ['#FDE3E1', '#F2B8B3'], hand: ['#DCEBFB', '#B4D0F3'], step: ['#DDF3EC', '#AEDFCF'] };
const word = key => WORD_ART?.[key]
  ? P(`${disc(...TINT[key])}<image href="${WORD_ART[key]}" x="9" y="9" width="102" height="102" preserveAspectRatio="xMidYMid meet"/>`)
  : DRAWN[key];

export const PICTO = {
  palm: word('palm'), eye: word('eye'), triangle: word('triangle'), flame: word('flame'), hand: word('hand'), step: word('step'),
  // stage icons
  box: P('<circle cx="60" cy="60" r="54" fill="#FBEBD3"/><path d="M26 46l34-16 34 16v36L60 98 26 82z" fill="#C99A63"/><path d="M26 46l34 16 34-16M60 62v36" stroke="#8F6A3D" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="M43 38l34 16v12" stroke="#EBD8B4" stroke-width="7" fill="none"/>'),
  cards: P('<circle cx="60" cy="60" r="54" fill="#E3E8FB"/><rect x="28" y="34" width="40" height="54" rx="8" fill="#fff" stroke="#3557C5" stroke-width="5" transform="rotate(-10 48 61)"/><rect x="52" y="32" width="40" height="54" rx="8" fill="#3557C5" transform="rotate(8 72 59)"/><path d="M64 52h18M64 62h12" stroke="#fff" stroke-width="5" stroke-linecap="round" transform="rotate(8 72 59)"/>'),
  ear: P('<circle cx="60" cy="60" r="54" fill="#DDF3EC"/><path d="M40 52a22 22 0 0 1 44 0c0 14-13 16-13 30a13 13 0 0 1-24 6" fill="none" stroke="#16866B" stroke-width="8" stroke-linecap="round"/><path d="M52 54a9 9 0 0 1 18 0" fill="none" stroke="#16866B" stroke-width="7" stroke-linecap="round"/><g stroke="#16866B" stroke-width="5" stroke-linecap="round"><path d="M22 44c-3 8-3 16 0 24M96 40c5 10 5 22 0 32"/></g>'),
  gauge: P('<circle cx="60" cy="60" r="54" fill="#FDF0D5"/><path d="M24 78a36 36 0 0 1 72 0" fill="none" stroke="#E8D3A8" stroke-width="12" stroke-linecap="round"/><path d="M24 78a36 36 0 0 1 20-32" fill="none" stroke="#16866B" stroke-width="12" stroke-linecap="round"/><path d="M76 46a36 36 0 0 1 20 32" fill="none" stroke="#C93C37" stroke-width="12" stroke-linecap="round"/><path d="M60 78l18-26" stroke="#243746" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="78" r="8" fill="#243746"/>'),
  mic: P('<circle cx="60" cy="60" r="54" fill="#FDE3E1"/><rect x="46" y="22" width="28" height="48" rx="14" fill="#C93C37"/><path d="M34 58a26 26 0 0 0 52 0M60 84v14M46 98h28" fill="none" stroke="#C93C37" stroke-width="7" stroke-linecap="round"/>'),
  book: P('<circle cx="60" cy="60" r="54" fill="#E3E8FB"/><path d="M22 36c14-6 26-6 38 2v52c-12-8-24-8-38-2z" fill="#fff" stroke="#3557C5" stroke-width="5" stroke-linejoin="round"/><path d="M98 36c-14-6-26-6-38 2v52c12-8 24-8 38-2z" fill="#fff" stroke="#3557C5" stroke-width="5" stroke-linejoin="round"/><path d="M32 50c7-2 13-2 19 1M32 62c7-2 13-2 19 1M88 50c-7-2-13-2-19 1M88 62c-7-2-13-2-19 1" stroke="#3557C5" stroke-width="4" stroke-linecap="round" fill="none"/>')
};
