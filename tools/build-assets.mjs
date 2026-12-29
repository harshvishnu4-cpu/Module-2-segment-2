#!/usr/bin/env node
// Script-driven asset builder.
//   node tools/build-assets.mjs            → writes assets/manifest.json (status only)
//   node tools/build-assets.mjs --audio    → also (re)generates PREVIEW audio on macOS
//   node tools/build-assets.mjs --audio=missing → generates PREVIEW audio only for lines that have no file yet
//
// PREVIEW AUDIO IS SYNTHETIC (macOS `say` + ffmpeg). It is NOT approved production
// media: calm/urgent pairs must be re-recorded by voice performers before release.
// To replace a file, drop the final recording at the same path and re-run this script
// with no flag; the manifest keeps status "final" for files listed in FINAL_AUDIO below.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINES, SCREENS, WORDS, READING } from '../src/content/segment2.js';
import { SCENES } from '../src/content/scenes.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MISSING_ONLY = process.argv.includes('--audio=missing');
const GEN = process.argv.includes('--audio') || MISSING_ONLY;
const FINAL_AUDIO = new Set([]);   // add line IDs here once approved recordings are supplied

// Preview voice casting. `pitch` re-pitches the synthetic voice so that speakers
// who share a system voice still sound like different people.
const CAST = {
  narrator: { voice: 'Tara', pitch: 1.0 },
  model: { voice: 'Aman', pitch: 1.0 },
  pic: { voice: 'Rishi', pitch: 0.9 },
  trolley: { voice: 'Rishi', pitch: 1.0 },
  pantry: { voice: 'Tara', pitch: 1.09 },
  friend: { voice: 'Aman', pitch: 1.08 },
  announcer: { voice: 'Tara', pitch: 0.93 },
  voiceM1: { voice: 'Aman', pitch: 0.95 },
  voiceM2: { voice: 'Rishi', pitch: 1.05 },
  voiceF1: { voice: 'Tara', pitch: 1.05 },
  voiceF2: { voice: 'Tara', pitch: 0.96 }
};
// rate (words/min), extra pitch factor and gain per tone
const TONE = {
  neutral: { rate: 165, pitch: 1, gain: 1 }, warm: { rate: 165, pitch: 1.02, gain: 1 }, reading: { rate: 150, pitch: 1, gain: 1 },
  calm: { rate: 140, pitch: 0.97, gain: 0.8 }, firm: { rate: 185, pitch: 1.05, gain: 1.15 }, concerned: { rate: 175, pitch: 1.04, gain: 1 },
  urgent: { rate: 215, pitch: 1.14, gain: 1.45 }, urgentRepeat: { rate: 225, pitch: 1.17, gain: 1.55 }
};

const sh = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
const has = cmd => { try { execFileSync('which', [cmd], { stdio: 'ignore' }); return true; } catch { return false; } };
const fileFor = (id, l) => `assets/audio/${l.dir}/${id}.mp3`;

function synth(id, l) {
  const out = join(ROOT, fileFor(id, l));
  mkdirSync(dirname(out), { recursive: true });
  const cast = CAST[l.speaker] || CAST.narrator, tone = TONE[l.tone] || TONE.neutral;
  const tmp = join(ROOT, 'assets/audio/.tmp.aiff');
  const text = l.text.replace(/[‘’]/g, '').replace(/CAREFUL/g, 'Careful').replace(/MIND YOUR HEAD/g, 'Mind your head').replace(/3 PM/g, 'three P M');
  sh('say', ['-v', cast.voice, '-r', String(tone.rate), '-o', tmp, text]);
  const p = cast.pitch * tone.pitch;
  const sr = parseInt(String(sh('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', tmp])).trim(), 10) || 22050;
  const filters = [`asetrate=${Math.round(sr * p)}`, 'aresample=44100', `atempo=${(1 / p).toFixed(3)}`, 'highpass=f=70', `volume=${tone.gain}`, 'alimiter=limit=0.89', 'afade=t=in:d=0.02', 'apad=pad_dur=0.12'];
  sh('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-af', filters.join(','), '-ac', '1', '-ar', '44100', '-b:a', '80k', out]);
  rmSync(tmp, { force: true });
}

// Synthetic ambience beds (quiet, loopable noise textures).
const AMBIENCE = {
  amb_traffic: { label: 'Light traffic', f: 'anoisesrc=d=12:c=brown:r=44100:a=0.9,lowpass=f=420,tremolo=f=0.13:d=0.55' },
  amb_market: { label: 'Market crowd and cart wheels', f: 'anoisesrc=d=12:c=pink:r=44100:a=0.8,bandpass=f=900:w=1100,tremolo=f=5.5:d=0.35,tremolo=f=0.4:d=0.4' },
  amb_kitchen: { label: 'Kitchen utensils and cooking', f: 'anoisesrc=d=12:c=white:r=44100:a=0.35,highpass=f=2600,lowpass=f=9000,tremolo=f=9:d=0.3' },
  amb_workplace: { label: 'Workplace room tone', f: 'anoisesrc=d=12:c=pink:r=44100:a=0.6,bandpass=f=420:w=500,tremolo=f=0.25:d=0.3' },
  amb_busy_workplace: { label: 'Busier workplace', f: 'anoisesrc=d=12:c=pink:r=44100:a=0.9,bandpass=f=700:w=1200,tremolo=f=4.2:d=0.4,tremolo=f=0.3:d=0.3' },
  amb_household: { label: 'Household sounds', f: 'anoisesrc=d=12:c=brown:r=44100:a=0.8,bandpass=f=300:w=420,tremolo=f=0.2:d=0.4' },
  amb_street: { label: 'Street noise', f: 'anoisesrc=d=12:c=pink:r=44100:a=0.9,lowpass=f=1500,tremolo=f=0.17:d=0.5' },
  amb_footsteps: { label: 'Footsteps and conversation', f: 'anoisesrc=d=12:c=pink:r=44100:a=0.9,bandpass=f=600:w=900,tremolo=f=2.1:d=0.75,tremolo=f=6:d=0.2' }
};
function synthAmbience(id, a) {
  const out = join(ROOT, `assets/audio/ambience/${id}.mp3`);
  mkdirSync(dirname(out), { recursive: true });
  sh('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', a.f, '-af', 'afade=t=in:d=0.3,afade=t=out:st=11.7:d=0.3,volume=0.9', '-ac', '1', '-ar', '44100', '-b:a', '72k', out]);
}

if (GEN) {
  if (process.platform !== 'darwin' || !has('say') || !has('ffmpeg')) { console.error('Preview audio generation needs macOS `say` and ffmpeg.'); process.exit(1); }
  let n = 0;
  for (const [id, l] of Object.entries(LINES)) { if (FINAL_AUDIO.has(id) || (MISSING_ONLY && existsSync(join(ROOT, fileFor(id, l))))) continue; synth(id, l); n++; }
  let m = 0;
  for (const [id, a] of Object.entries(AMBIENCE)) { if (MISSING_ONLY && existsSync(join(ROOT, `assets/audio/ambience/${id}.mp3`))) continue; synthAmbience(id, a); m++; }
  console.log(`Generated ${n} preview voice files and ${m} ambience loops.`);
}

// ---- manifest ---------------------------------------------------------------
const audio = Object.entries(LINES).map(([id, l]) => {
  const file = fileFor(id, l), exists = existsSync(join(ROOT, file));
  return { id, file, transcript: l.text, speaker: l.speaker, tone: l.tone, locale: 'en-IN', assess: !!l.assess, status: !exists ? 'missing' : FINAL_AUDIO.has(id) ? 'final' : 'preview', usedBy: SCREENS.filter(s => JSON.stringify(s.audio || {}).includes(`"${id}"`) || JSON.stringify(s.feedback || {}).includes(`"${id}"`) || JSON.stringify(s.subrounds || []).includes(`"${id}"`) || JSON.stringify(s.tone || {}).includes(`"${id}"`)).map(s => s.id) };
});
const ambience = Object.entries(AMBIENCE).map(([id, a]) => { const file = `assets/audio/ambience/${id}.mp3`; return { id, file, label: a.label, status: existsSync(join(ROOT, file)) ? 'preview' : 'missing' }; });

// ---- art: supplied illustrations (assets/art, see tools/import-art.mjs) + what is still placeholder ----
// status: supplied   = artwork handed over by the client, converted to WebP (not yet signed off as final)
//         derived    = made from supplied artwork by this build (a crop, or a layer cut out of a frame)
//         generated  = made with an image generator in the style of the supplied artwork, awaiting sign-off
//         preview    = placeholder drawn in code, to be replaced
//         missing    = needed by the design, not supplied; listed so it can be commissioned
const artIndexPath = join(ROOT, 'assets/art/index.json');
const artIndex = existsSync(artIndexPath) ? JSON.parse(readFileSync(artIndexPath, 'utf8')) : { scenes: {}, cards: {}, walk: {} };
const byFile = Object.fromEntries([...Object.values(artIndex.scenes), ...Object.values(artIndex.cards)].map(e => [e.file, e.source]));
const usedBy = id => SCREENS.filter(sc => sc.visual === id || sc.safeAnim === id || (sc.choices || []).some(c => c.art === id)).map(sc => sc.id);
const usedFiles = new Set();
const art = [];
for (const [id, spec] of Object.entries(SCENES)) {
  if (spec.frames) {
    const files = Object.values(spec.frames); files.forEach(f => usedFiles.add(f));
    art.push({ id, kind: spec.square ? 'card' : 'scene', status: !files.every(f => existsSync(join(ROOT, f))) ? 'missing' : spec.generated ? 'generated' : spec.view ? 'derived' : 'supplied', files, sources: files.map(f => byFile[f] || null), ...(spec.generated ? { note: 'generated with ChatGPT from the supplied scenes and cards; awaiting sign-off' } : {}), ...(spec.view && !spec.generated ? { note: 'crop of the supplied frame' } : {}), usedBy: usedBy(id) });
  } else art.push({ id, kind: 'card', status: 'preview', source: `src/content/scenes.js#${id} (drawn in code)`, usedBy: usedBy(id) });
}
for (const [id, e] of Object.entries(artIndex.cards)) if (!usedFiles.has(e.file)) art.push({ id, kind: 'icon', status: existsSync(join(ROOT, e.file)) ? 'supplied' : 'missing', files: [e.file], sources: [e.source] });
for (const [id, e] of Object.entries(artIndex.walk || {})) art.push({ id: `walk_${id}`, kind: 'layer', status: !existsSync(join(ROOT, e.file)) ? 'missing' : e.source ? 'supplied' : 'derived', files: [e.file], sources: [e.source || e.derivedFrom], note: e.source ? 'supplied on its own for the walking activity' : 'cut out of the supplied 2.1.2 frame for the walking activity', usedBy: ['2.1.2'] });
for (const w of WORDS) {
  const e = (artIndex.words || {})[w.pictogram];
  if (e) art.push({ id: `picto_${w.pictogram}`, kind: 'pictogram', status: existsSync(join(ROOT, e.file)) ? 'supplied' : 'missing', files: [e.file], sources: [e.source], note: 'supplied on its own for the vocabulary cards; shown on a tinted disc drawn in code', usedBy: ['2.2.1', w.screenId, '2.2.8', '2.2.10'] });
  else art.push({ id: `picto_${w.pictogram}`, kind: 'pictogram', status: 'preview', source: `src/art/icons.js#PICTO.${w.pictogram} (interface icon drawn in code)`, usedBy: ['2.2.1', w.screenId, '2.2.8', '2.2.10'] });
}
// The narrator figure on her own screen (2.1.1 opening) and in the dock portrait: made from the supplied drawing.
{
  const files = ['assets/art/narrator/narrator-talk-body.webm', 'assets/art/narrator/narrator-vest-face.webp', 'assets/art/narrator/narrator-talk-idle.webp'];
  art.push({ id: 'narrator_figure', kind: 'character', status: files.every(f => existsSync(join(ROOT, f))) ? 'generated' : 'missing', files, sources: files.map(() => 'supplied talking animation of the narrator (assets/characters/narrator/talking)'), note: 'supplied animation; mouth shapes and blinks generated with ChatGPT; awaiting sign-off', usedBy: ['2.1.1', 'narrator panel portrait (every screen)'] });
}
// Needed by the design but not in the supplied set.
const artMissing = [
  ...Object.entries(SCENES).filter(([k, v]) => k.startsWith('a_') && !v.frames).map(([k]) => ({ id: k, kind: 'card', need: 'Stage 2.3 action card (square, same style as the market and fire cards)', usedBy: usedBy(k) })),
  ...WORDS.flatMap(w => w.back.map(bk => ({ id: bk, kind: 'card', need: `Vocabulary picture for “${w.say}” (${SCENES[bk].generated ? 'a ChatGPT picture' : 'a crop of a supplied scene'} is used meanwhile)`, usedBy: [w.screenId, '2.2.9'] }))),
  { id: 'sp_kitchen_outcome', kind: 'scene', need: '2.5.2 safe outcome frame (hand pulled back from the hot pan)', usedBy: ['2.5.2'] },
  { id: 'sp_drain_outcome', kind: 'scene', need: '2.5.3 safe outcome frame (walker stops before the open drain)', usedBy: ['2.5.3'] },
  { id: 'sp_pantry_outcome', kind: 'scene', need: '2.5.4 safe outcome frame (colleague walks round the wet patch)', usedBy: ['2.5.4'] },
  { id: 'u_cable_start', kind: 'scene', need: '2.4.9 start frame without the cable (the supplied frame is opened on a tight crop meanwhile)', usedBy: ['2.4.9'] },
  { id: 'videos', kind: 'video', need: 'The supplied Videos folder was empty', usedBy: [] }
];
const references = ['image(1).webp', 'Workplace Safety Moments: Six-Panel Storyboard.png', 'Workplace Safety: Six-Panel Warning Storyboard.png'].map(name => ({ name, expectedAt: `references/${name}`, status: existsSync(join(ROOT, 'references', name)) ? 'present' : 'missing' }));

const manifest = {
  generatedBy: 'tools/build-assets.mjs', note: 'Audio status: final | preview | missing (preview audio is synthetic). Art status: supplied | derived | generated | preview | missing (supplied = client artwork, not yet signed off as final; generated = made with ChatGPT in the same style, not yet signed off; preview = placeholder drawn in code).',
  counts: { audio: audio.length, audioMissing: audio.filter(a => a.status === 'missing').length, ambience: ambience.length, art: art.length, artSupplied: art.filter(a => a.status === 'supplied').length, artDerived: art.filter(a => a.status === 'derived').length, artGenerated: art.filter(a => a.status === 'generated').length, artPreview: art.filter(a => a.status === 'preview').length, artMissing: artMissing.length, actionCards23: Object.keys(SCENES).filter(k => k.startsWith('a_')).length },
  reading: { id: READING.id, approved: READING.approved, words: READING.text.join(' ').split(/\s+/).length },
  references, fonts: [{ id: 'font_outfit', file: 'assets/fonts/outfit-latin-wght-normal.woff2', licence: 'SIL Open Font License 1.1', status: 'final' }],
  audio, ambience, art, artMissing
};
writeFileSync(join(ROOT, 'assets/manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`manifest: ${audio.length} voice lines (${manifest.counts.audioMissing} missing), ${ambience.length} ambience, ${art.length} art entries (${manifest.counts.artSupplied} supplied, ${manifest.counts.artDerived} derived, ${manifest.counts.artGenerated} generated, ${manifest.counts.artPreview} placeholder; ${artMissing.length} still needed), ${manifest.counts.actionCards23} Stage 2.3 action cards, references missing: ${references.filter(r => r.status === 'missing').length}/3`);
