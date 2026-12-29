// Lip sync for the narrator (her figure and the portrait in the dock): finds when each sound of a line is spoken and writes the mouth
// shapes with their times to src/content/lipsync.js. Run it again whenever a narrator recording changes
// (npm run validate says so):   npm run lipsync
// Needs ffmpeg and Python with pocketsphinx (python3 -m pip install pocketsphinx; another Python: LIPSYNC_PYTHON=<path>).
import { readFileSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { LINES } from '../src/content/segment2.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// every line the narrator speaks (the same rule as the narrator panel: nothing assessed, not the reading passage)
export const lipLines = () => Object.keys(LINES).filter(id => LINES[id].speaker === 'narrator' && !LINES[id].assess && !LINES[id].fromPassage);
export const lipFile = id => `assets/audio/${LINES[id].dir}/${id}.mp3`;
export const lipHash = id => createHash('sha1').update(LINES[id].text).update(readFileSync(join(root, lipFile(id)))).digest('hex').slice(0, 12);

// x shut · s slightly open · a wide open · g open smile · e teeth, wide · o round · f lower lip on teeth
const SHAPE = { SIL: 'x', M: 'x', B: 'x', P: 'x', F: 'f', V: 'f', AA: 'a', AE: 'a', AH: 's', AO: 'o', UW: 'o', UH: 'o', W: 'o', IY: 'e', IH: 'e', Y: 'e', EH: 'g', S: 'e', Z: 'e', CH: 'o', SH: 'o', JH: 'o', ZH: 'o' };
const GLIDE = { AY: 'ae', AW: 'ao', OW: 'oo', OY: 'oe', EY: 'ge' };        // two-part vowels: from, to
const LEAD = 40, SHORT = 50, FIRM = 70;                                       // ms: the mouth leads the sound; shortest shape; shortest lip contact

export function mouthTrack(phones, dur) {
  let segs = [];
  const add = (m, a, b) => { const l = segs[segs.length - 1]; if (l && l.m === m) l.b = b; else segs.push({ m, a, b }); };
  phones.forEach(([p, a, b], i) => {
    const key = p.replace(/[<>\d]/g, '').toUpperCase();
    if (GLIDE[key]) { const mid = a + (b - a) * .55; add(GLIDE[key][0], a, mid); add(GLIDE[key][1], mid, b); }
    else if (key === 'SIL' && b - a < 130 && i && i < phones.length - 1) add('s', a, b);   // a tiny gap is not a pause
    else if (key === 'AH' && b - a >= 80) add('a', a, b);                                   // a stressed "uh" opens wide
    else add(SHAPE[key] || 's', a, b);
  });
  // lips really meet for m, b, p and f, v: give those a moment, taken from the neighbours
  segs.forEach((s, i) => { const need = FIRM - (s.b - s.a); if ('xf'.includes(s.m) && need > 0) { const p = segs[i - 1], n = segs[i + 1]; if (p) { const t = Math.min(need / 2, (p.b - p.a) / 2); s.a -= t; p.b -= t; } if (n) { const t = Math.min(need / 2, (n.b - n.a) / 2); s.b += t; n.a += t; } } });
  // too short to see: the shape before stays
  const kept = [];
  for (const s of segs) { const l = kept[kept.length - 1]; if (l && ((s.b - s.a < SHORT && !'xf'.includes(s.m)) || l.m === s.m)) l.b = s.b; else kept.push({ ...s }); }
  // between shut and wide open the mouth passes a small opening
  const out = [];
  kept.forEach((s, i) => {
    const before = kept[i - 1], after = kept[i + 1], len = s.b - s.a, wide = 'ag'.includes(s.m);
    let { a, b } = s;
    if (wide && len >= 110 && before && before.m === 'x') { out.push({ m: 's', a }); a += 35; }
    out.push({ m: s.m, a });
    if (wide && len >= 150 && after && after.m === 'x') out.push({ m: 's', a: b - 40 });
  });
  const track = out.map((s, i) => [i ? Math.max(0, Math.round(s.a - LEAD)) : 0, s.m]);
  if (track[track.length - 1][1] !== 'x') track.push([dur, 'x']);
  return track.filter((t, i) => !track[i + 1] || track[i + 1][0] > t[0]).map(([t, m]) => t + m).join(' ');
}

// Start (ms) of each word as it is shown (the text split at spaces), for the highlighted word on the narrator's own screen.
// `spoken`: the start of each word the recogniser was given (a digit is a word of its own, as in tools/lib/align.py).
export function wordStarts(text, spoken) {
  let k = 0;
  return text.split(/\s+/).map(shown => { const n = (shown.toLowerCase().replace(/’/g, "'").replace(/\d/g, ' a ').match(/[a-z']+/g) || []).filter(w => /[a-z]/.test(w)).length, at = spoken[Math.min(k, spoken.length - 1)]; k += n; return at; });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = lipLines();
  const input = JSON.stringify(ids.map(id => ({ id, file: join(root, lipFile(id)), text: LINES[id].text })));
  let found;
  try { found = JSON.parse(execFileSync(process.env.LIPSYNC_PYTHON || 'python3', [join(root, 'tools/lib/align.py')], { input, encoding: 'utf8', maxBuffer: 1 << 26 })); }
  catch (e) { console.error('Lip sync was not updated. It needs ffmpeg and Python with pocketsphinx (python3 -m pip install pocketsphinx).\n' + (e.stderr || e.message)); process.exit(1); }
  const rows = ids.map(id => `  ${id}: { hash: '${lipHash(id)}', track: '${mouthTrack(found[id].phones, found[id].dur)}', words: '${wordStarts(LINES[id].text, found[id].words).join(' ')}' }`);
  writeFileSync(join(root, 'src/content/lipsync.js'), `// Made by tools/lipsync.mjs (npm run lipsync) from the recordings; do not edit by hand.
// track: milliseconds into the recording + mouth shape from then on
// (x shut, s slightly open, a wide open, g open smile, e teeth, o round, f lip on teeth). words: when each word of the text starts (ms).
// hash: the text and recording it was made from.
export const LIPSYNC = {\n${rows.join(',\n')}\n};\n`);
  console.log(`lip sync: ${ids.length} lines`);
}
