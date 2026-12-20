#!/usr/bin/env node
// Script-driven asset builder.
//   node tools/build-assets.mjs            → writes assets/manifest.json (status only)
//   node tools/build-assets.mjs --audio    → also (re)generates PREVIEW audio on macOS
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
const GEN = process.argv.includes('--audio');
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
  for (const [id, l] of Object.entries(LINES)) { if (FINAL_AUDIO.has(id)) continue; synth(id, l); n++; }
  for (const [id, a] of Object.entries(AMBIENCE)) synthAmbience(id, a);
  console.log(`Generated ${n} preview voice files and ${Object.keys(AMBIENCE).length} ambience loops.`);
}

// ---- manifest ---------------------------------------------------------------
const audio = Object.entries(LINES).map(([id, l]) => {
  const file = fileFor(id, l), exists = existsSync(join(ROOT, file));
  return { id, file, transcript: l.text, speaker: l.speaker, tone: l.tone, locale: 'en-IN', assess: !!l.assess, status: !exists ? 'missing' : FINAL_AUDIO.has(id) ? 'final' : 'preview', usedBy: SCREENS.filter(s => JSON.stringify(s.audio || {}).includes(`"${id}"`) || JSON.stringify(s.feedback || {}).includes(`"${id}"`) || JSON.stringify(s.subrounds || []).includes(`"${id}"`) || JSON.stringify(s.tone || {}).includes(`"${id}"`)).map(s => s.id) };
});
const ambience = Object.entries(AMBIENCE).map(([id, a]) => { const file = `assets/audio/ambience/${id}.mp3`; return { id, file, label: a.label, status: existsSync(join(ROOT, file)) ? 'preview' : 'missing' }; });

const bgIds = { reception: 'bg_reception', corridorSide: 'bg_corridor_side', desk: 'bg_desk', pantry: 'bg_pantry', doorway: 'bg_doorway', storage: 'bg_storage', road: 'bg_road', market: 'bg_market', kitchen: 'bg_kitchen', home: 'bg_home', street: 'bg_street', stairs: 'bg_stairs', shop: 'bg_shop', fireExit: 'bg_fire_exit', shipRadio: 'art_ship_radio' };
const art = [
  ...Object.entries(bgIds).map(([k, id]) => ({ id, kind: 'background', source: `src/art/backgrounds.js#${k}`, status: 'preview' })),
  { id: 'bg_corridor_corner', kind: 'background', source: 'src/components/walk.js (procedural first-person corridor)', status: 'preview' },
  { id: 'bg_corridor_top', kind: 'background', source: 'src/components/replay.js (overhead map)', status: 'preview' },
  ...['pic', 'trolley', 'pantry', 'learner', 'friend', 'workerA', 'workerB', 'shopper', 'cook', 'walker', 'seated', 'narrator'].map(c => ({ id: `char_${c}`, kind: 'character', source: `src/art/figure.js#CHARS.${c}`, status: 'preview' })),
  ...['trolley', 'box', 'puddle', 'cable', 'pan', 'glass', 'drain', 'scooter', 'car', 'cart', 'beam', 'step', 'fallBox', 'speaker', 'chair', 'workdesk', 'bag', 'haze', 'cup', 'shelf', 'fpBox', 'fpHand', 'exitDoor'].map(p => ({ id: `prop_${p}`, kind: 'prop', source: `src/art/props.js#${p}`, status: 'preview' })),
  ...Object.keys(SCENES).filter(k => /^(a_|v_)/.test(k)).map(k => ({ id: k, kind: 'action-card', source: `src/content/scenes.js#${k}`, status: 'preview' })),
  ...WORDS.map(w => ({ id: `picto_${w.pictogram}`, kind: 'pictogram', source: `src/art/icons.js#PICTO.${w.pictogram}`, status: 'preview' }))
];
const references = ['image(1).webp', 'Workplace Safety Moments: Six-Panel Storyboard.png', 'Workplace Safety: Six-Panel Warning Storyboard.png'].map(name => ({ name, expectedAt: `references/${name}`, status: existsSync(join(ROOT, 'references', name)) ? 'present' : 'missing' }));

const manifest = {
  generatedBy: 'tools/build-assets.mjs', note: 'status: final | preview | missing. Preview audio is synthetic; preview art is vector placeholder art drawn in code.',
  counts: { audio: audio.length, audioMissing: audio.filter(a => a.status === 'missing').length, ambience: ambience.length, art: art.length, actionCards23: Object.keys(SCENES).filter(k => k.startsWith('a_')).length },
  reading: { id: READING.id, approved: READING.approved, words: READING.text.join(' ').split(/\s+/).length },
  references, fonts: [{ id: 'font_outfit', file: 'assets/fonts/outfit-latin-wght-normal.woff2', licence: 'SIL Open Font License 1.1', status: 'final' }],
  audio, ambience, art
};
writeFileSync(join(ROOT, 'assets/manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`manifest: ${audio.length} voice lines (${manifest.counts.audioMissing} missing), ${ambience.length} ambience, ${art.length} art assets, ${manifest.counts.actionCards23} Stage 2.3 action cards, references missing: ${references.filter(r => r.status === 'missing').length}/3`);
