// UI icons and pictograms (inline SVG, no external requests).
const S = (body, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

export const ICON = {
  back: S('<path d="M15 5l-7 7 7 7"/>'),
  next: S('<path d="M9 5l7 7-7 7"/>'),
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
export const PICTO = {
  palm: P('<circle cx="60" cy="60" r="54" fill="#FDE3E1"/><g fill="#C93C37"><rect x="38" y="34" width="12" height="44" rx="6"/><rect x="52" y="24" width="12" height="54" rx="6"/><rect x="66" y="28" width="12" height="50" rx="6"/><rect x="80" y="40" width="11" height="40" rx="5.500"/><path d="M38 66h53v10c0 14-10 24-26 24S38 90 38 78z"/><rect x="24" y="58" width="12" height="30" rx="6" transform="rotate(-28 30 73)"/></g>'),
  eye: P('<circle cx="60" cy="60" r="54" fill="#FDF0D5"/><path d="M16 62c12-20 28-30 44-30s32 10 44 30c-12 20-28 30-44 30S28 82 16 62z" fill="#fff" stroke="#D97706" stroke-width="6"/><circle cx="60" cy="62" r="16" fill="#D97706"/><circle cx="60" cy="62" r="7" fill="#243746"/><g fill="#D97706"><rect x="90" y="14" width="8" height="22" rx="4"/><circle cx="94" cy="44" r="4.500"/></g>'),
  triangle: P('<circle cx="60" cy="60" r="54" fill="#FDF0D5"/><path d="M60 22l40 70H20z" fill="#F5B83D" stroke="#B45F06" stroke-width="6" stroke-linejoin="round"/><rect x="56" y="46" width="8" height="24" rx="4" fill="#243746"/><circle cx="60" cy="80" r="5" fill="#243746"/>'),
  flame: P('<circle cx="60" cy="60" r="54" fill="#FDE3E1"/><path d="M60 18c4 16 26 24 26 48a26 26 0 0 1-52 0c0-10 5-17 10-22 1 8 5 11 9 11-2-14 1-27 7-37z" fill="#E4572E"/><path d="M60 58c2 8 12 10 12 22a12 12 0 0 1-24 0c0-6 3-9 6-12 0 4 2 6 4 6-1-6 0-11 2-16z" fill="#F9C74F"/>'),
  hand: P('<circle cx="60" cy="60" r="54" fill="#DCEBFB"/><circle cx="52" cy="38" r="11" fill="#2563EB"/><path d="M34 96V70c0-10 8-16 18-16s18 6 18 16v26z" fill="#2563EB"/><path d="M68 62l16-30" stroke="#2563EB" stroke-width="11" stroke-linecap="round"/><circle cx="86" cy="26" r="8" fill="#2563EB"/><g stroke="#2563EB" stroke-width="4" stroke-linecap="round"><path d="M98 14l6-6M102 26h8M92 10V2"/></g>'),
  step: P('<circle cx="60" cy="60" r="54" fill="#DDF3EC"/><path d="M22 92h30V74h24V56h24" fill="none" stroke="#16866B" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><rect x="20" y="22" width="80" height="12" rx="4" fill="#16866B"/><g stroke="#16866B" stroke-width="4" stroke-linecap="round"><path d="M36 40v8M60 40v8M84 40v8"/></g>'),
  // stage icons
  box: P('<circle cx="60" cy="60" r="54" fill="#FBEBD3"/><path d="M26 46l34-16 34 16v36L60 98 26 82z" fill="#C99A63"/><path d="M26 46l34 16 34-16M60 62v36" stroke="#8F6A3D" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="M43 38l34 16v12" stroke="#EBD8B4" stroke-width="7" fill="none"/>'),
  cards: P('<circle cx="60" cy="60" r="54" fill="#E3E8FB"/><rect x="28" y="34" width="40" height="54" rx="8" fill="#fff" stroke="#3557C5" stroke-width="5" transform="rotate(-10 48 61)"/><rect x="52" y="32" width="40" height="54" rx="8" fill="#3557C5" transform="rotate(8 72 59)"/><path d="M64 52h18M64 62h12" stroke="#fff" stroke-width="5" stroke-linecap="round" transform="rotate(8 72 59)"/>'),
  ear: P('<circle cx="60" cy="60" r="54" fill="#DDF3EC"/><path d="M40 52a22 22 0 0 1 44 0c0 14-13 16-13 30a13 13 0 0 1-24 6" fill="none" stroke="#16866B" stroke-width="8" stroke-linecap="round"/><path d="M52 54a9 9 0 0 1 18 0" fill="none" stroke="#16866B" stroke-width="7" stroke-linecap="round"/><g stroke="#16866B" stroke-width="5" stroke-linecap="round"><path d="M22 44c-3 8-3 16 0 24M96 40c5 10 5 22 0 32"/></g>'),
  gauge: P('<circle cx="60" cy="60" r="54" fill="#FDF0D5"/><path d="M24 78a36 36 0 0 1 72 0" fill="none" stroke="#E8D3A8" stroke-width="12" stroke-linecap="round"/><path d="M24 78a36 36 0 0 1 20-32" fill="none" stroke="#16866B" stroke-width="12" stroke-linecap="round"/><path d="M76 46a36 36 0 0 1 20 32" fill="none" stroke="#C93C37" stroke-width="12" stroke-linecap="round"/><path d="M60 78l18-26" stroke="#243746" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="78" r="8" fill="#243746"/>'),
  mic: P('<circle cx="60" cy="60" r="54" fill="#FDE3E1"/><rect x="46" y="22" width="28" height="48" rx="14" fill="#C93C37"/><path d="M34 58a26 26 0 0 0 52 0M60 84v14M46 98h28" fill="none" stroke="#C93C37" stroke-width="7" stroke-linecap="round"/>'),
  book: P('<circle cx="60" cy="60" r="54" fill="#E3E8FB"/><path d="M22 36c14-6 26-6 38 2v52c-12-8-24-8-38-2z" fill="#fff" stroke="#3557C5" stroke-width="5" stroke-linejoin="round"/><path d="M98 36c-14-6-26-6-38 2v52c12-8 24-8 38-2z" fill="#fff" stroke="#3557C5" stroke-width="5" stroke-linejoin="round"/><path d="M32 50c7-2 13-2 19 1M32 62c7-2 13-2 19 1M88 50c-7-2-13-2-19 1M88 62c-7-2-13-2-19 1" stroke="#3557C5" stroke-width="4" stroke-linecap="round" fill="none"/>')
};
