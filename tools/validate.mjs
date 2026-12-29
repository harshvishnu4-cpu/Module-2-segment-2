// Automated data validation (no browser needed):  node tools/validate.mjs
// Checks the 49-screen contract, routing, answer keys, line / art / audio
// references and the asset manifest. Exits non-zero on any failure.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCREENS, SCREEN_BY_ID, STAGES, LINES, WORDS, CLUES, URGENCY_LEVELS, READING, screensOfStage, NARRATION, narratorSeed } from '../src/content/segment2.js';
import { SCENES, cardFile } from '../src/content/scenes.js';
import { WALK_ART, WORD_ART } from '../src/content/art-layers.js';
import { NARRATOR_ART } from '../src/narrator-figure.js';
import { LIPSYNC } from '../src/content/lipsync.js';
import { lipLines, lipHash, lipFile } from './lipsync.mjs';
import { BACKGROUNDS } from '../src/art/backgrounds.js';
import { PROPS } from '../src/art/props.js';
import { CHARS, POSES } from '../src/art/figure.js';
import { ICON, PICTO } from '../src/art/icons.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [], warns = [];
let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) fails.push(msg); };
const warn = msg => warns.push(msg);

// ---- 1. screen inventory -------------------------------------------------------------
const expected = { '2.1': 5, '2.2': 10, '2.3': 10, '2.4': 10, '2.5': 9, '2.6': 5 };
ok(SCREENS.length === 49, `expected 49 screens, found ${SCREENS.length}`);
ok(new Set(SCREENS.map(s => s.id)).size === SCREENS.length, 'screen IDs are not unique');
for (const [stage, n] of Object.entries(expected)) {
  const list = screensOfStage(stage);
  ok(list.length === n, `stage ${stage}: expected ${n} screens, found ${list.length}`);
  list.forEach((s, i) => ok(s.id === `${stage}.${i + 1}`, `stage ${stage}: expected ${stage}.${i + 1} at position ${i + 1}, found ${s.id}`));
}
ok(STAGES.length === 6, 'expected six stages');
for (const s of SCREENS) for (const k of ['id', 'stage', 'title', 'type', 'lo', 'instruction', 'visual', 'audio', 'assets']) ok(s[k] !== undefined, `${s.id}: missing "${k}" in the screen record`);

// ---- 2. component registry (read as text: components need a DOM to import) -------------
const registry = readFileSync(join(root, 'src/components/index.js'), 'utf8');
const registered = (registry.match(/COMPONENTS\s*=\s*\{([^}]*)\}/) || [, ''])[1].split(',').map(s => s.trim()).filter(Boolean);
for (const t of new Set(SCREENS.map(s => s.type))) ok(registered.includes(t), `screen type "${t}" has no registered component`);

// ---- 3. routing ---------------------------------------------------------------------------
const visited = new Set();
let cur = SCREENS[0], guard = 0;
while (cur && guard++ < 200) {
  visited.add(cur.id);
  if (cur.type === 'vocabHub') for (const id of cur.cards) { ok(SCREEN_BY_ID[id] && SCREEN_BY_ID[id].next === cur.id, `card ${id} does not return to the hub`); visited.add(id); }
  ok(cur.next === null || !!SCREEN_BY_ID[cur.next], `${cur.id}: next "${cur.next}" does not exist`);
  cur = cur.next ? SCREEN_BY_ID[cur.next] : null;
}
ok(visited.size === 49, `route from 2.1.1 reaches ${visited.size} of 49 screens`);
ok(SCREENS.filter(s => s.final).length === 1 && SCREEN_BY_ID['2.6.5'].final && SCREEN_BY_ID['2.6.5'].next === null, '2.6.5 must be the single final screen');

// ---- 4. spoken lines -----------------------------------------------------------------------
const used = new Set();
const useLine = (id, where) => { used.add(id); ok(!!LINES[id], `${where}: line "${id}" is not defined`); };
const collect = (v, where) => {
  if (typeof v === 'string') useLine(v, where);
  else if (Array.isArray(v)) v.forEach(x => collect(x, where));
  else if (v && typeof v === 'object') { if (v.line) useLine(v.line, where); else Object.values(v).forEach(x => collect(x, where)); }
};
for (const s of SCREENS) {
  collect(s.audio, s.id);
  if (s.feedback) collect(s.feedback, s.id);
  if (s.tone) collect(s.tone.feedback, s.id);
  for (const r of s.subrounds || []) { if (r.audio) useLine(r.audio, s.id); if (r.feedback) useLine(r.feedback, s.id); }
}
for (const w of WORDS) { w.audio.forEach(a => useLine(a, `word ${w.id}`)); useLine(w.okLine, `word ${w.id}`); useLine(w.matchAudio, `word ${w.id}`); }
for (const c of CLUES) useLine(c.example, `clue ${c.id}`);
// ---- 4b. narrator panel ---------------------------------------------------------------------
// opening lines exist and are the narrator's; every screen opens with a narrator line or a text reminder;
// a reminder repeats words the learner has already met (its source); nothing assessed can reach the panel
{
  const o = NARRATION.opening;
  for (const id of [o.hi, ...o.goals, o.scene]) { useLine(id, 'narrator opening'); ok(LINES[id]?.speaker === 'narrator' && !LINES[id]?.assess, `narrator opening: "${id}" must be a narrator line`); }
  ok(o.goals.length === 4 && /four things/.test(LINES[o.hi]?.text || ''), 'narrator opening: the welcome line announces four goals and four are listed');
  ok(SCREENS.filter(s => s.opening).length === 1 && SCREENS[0].opening === true, 'the segment opening belongs to the first screen only');
  // the narrator's own screen: her three pictures are in the project (no remote file), the board has a heading,
  // and the story component draws her there
  for (const k of ['clip', 'face', 'still']) { ok(existsSync(join(root, NARRATOR_ART[k])), `narrator figure: ${NARRATOR_ART[k]} is missing`); ok(!/^https?:/i.test(NARRATOR_ART[k]), `narrator figure: remote file (${k})`); }
  // lip sync: every narrator line has mouth shapes made from the recording and text in use now
  for (const id of lipLines()) {
    const l = LIPSYNC[id], t = l ? l.track.split(' ') : [];
    ok(!!l && existsSync(join(root, lipFile(id))) && l.hash === lipHash(id), `lip sync: "${id}" is missing or was made from another recording or text: run npm run lipsync`);
    ok(t.length > 2 && t.every((s, i) => /^\d+[xsaoefg]$/.test(s) && (!i || parseInt(s, 10) > parseInt(t[i - 1], 10))) && t[t.length - 1].endsWith('x'), `lip sync: "${id}": times must rise and the mouth must end shut`);
    const w = l && l.words ? l.words.split(' ').map(Number) : [];
    ok(w.length === LINES[id].text.split(/\s+/).length && w.every((n, i) => n >= 0 && (!i || n >= w[i - 1])), `lip sync: "${id}": every word of the text needs its start time, in order: run npm run lipsync`);
  }
  ok(/:$/.test(o.listTitle || ''), 'narrator opening: the board needs its heading');
  // every stage opens on the narrator's own screen: the first stage with the goals, each later stage with the
  // narrator line the script gives its first screen (so nothing new is spoken)
  for (const st of STAGES) {
    const first = screensOfStage(st.id)[0], line = first.audio && first.audio.intro;
    ok(first.opening === true || (typeof line === 'string' && LINES[line]?.speaker === 'narrator' && !LINES[line]?.assess), `stage ${st.id}: its first screen (${first.id}) needs a narrator line for the stage opening`);
    if (!first.opening && typeof line === 'string') ok((LINES[line].text.match(/[^.!?]+[.!?]+/g) || []).length >= 2, `stage ${st.id}: the opening line should give the board at least two points`);
  }
  ok(typeof NARRATION.stageKicker === 'function' && NARRATION.stageKicker(2, 6) === 'Stage 2 of 6', 'narrator: stage kicker text');
  { const src = readFileSync(join(root, 'src/app.js'), 'utf8'); ok(/stageOpener\(ctx/.test(src), 'app.js: stage openings must use the narrator\'s own screen'); }
  { const story = readFileSync(join(root, 'src/components/story.js'), 'utf8'), board = readFileSync(join(root, 'src/narrator-board.js'), 'utf8'); ok(/narratorScreen\(/.test(story) && /narratorFigure\(/.test(board) && /nboard-go/.test(board), 'the opening must draw the narrator figure and a Continue button on her screen (story.js, narrator-board.js)'); }
  ok(!/https?:\/\//.test(readFileSync(join(root, 'src/narrator-figure.js'), 'utf8')), 'narrator-figure.js: remote reference found');
  for (const s of SCREENS) {
    const seed = narratorSeed(s);
    ok(!!seed && (!!seed.text || !!LINES[seed.line]), `${s.id}: the narrator panel has nothing to show when the screen opens`);
    if (seed && seed.line) ok(LINES[seed.line].speaker === 'narrator' && !LINES[seed.line].assess, `${s.id}: narrator panel would open on "${seed.line}", which is not a narrator line`);
  }
  for (const [type, r] of Object.entries(NARRATION.remind)) {
    ok(SCREENS.some(s => s.type === type), `narrator reminder "${type}": no screen of that type`);
    const src = r.from.line ? LINES[r.from.line]?.text : SCREEN_BY_ID[r.from.screen]?.instruction;
    ok(!!src && src.includes(r.text), `narrator reminder "${type}": the text must be taken unchanged from ${JSON.stringify(r.from)}`);
    const first = SCREENS.find(s => s.type === type), origin = r.from.line ? SCREENS.find(s => JSON.stringify(s.audio || {}).includes(`"${r.from.line}"`)) : SCREEN_BY_ID[r.from.screen];
    ok(!!origin && origin.index < first.index, `narrator reminder "${type}": its source must come before the first screen that shows it`);
  }
  for (const [id, l] of Object.entries(LINES)) if (l.assess) ok(l.speaker !== 'narrator', `line "${id}": an assessed line must not be spoken by the narrator (it would show in the narrator panel)`);
}
for (const id of Object.keys(LINES)) { if (!used.has(id)) warn(`line "${id}" is defined but never referenced`); ok(LINES[id].text.trim().length > 0, `line "${id}" has no text`); }
// listening assessments must never be captioned before the answer
for (const s of SCREENS.filter(x => x.type === 'listen' || x.type === 'urgency')) ok(LINES[s.audio.warning]?.assess === true, `${s.id}: warning line must be flagged assess:true`);
for (const k of ['a', 'b']) ok(LINES[SCREEN_BY_ID['2.6.4'].audio[k]]?.assess === true, `2.6.4: clip ${k} must be flagged assess:true`);

// ---- 5. answers and subrounds ------------------------------------------------------------------
const listenRounds = SCREENS.filter(s => s.type === 'listen');
ok(listenRounds.length === 8, 'expected eight listening rounds');
for (const s of listenRounds) {
  ok(s.choices.length === 4 && new Set(s.choices.map(c => c.id)).size === 4, `${s.id}: needs four choices with unique stable IDs`);
  ok(s.choices.some(c => c.id === s.correctId), `${s.id}: correctId is not one of the choices`);
  ok(new Set(s.choices.map(c => c.art)).size === 4, `${s.id}: four distinct action illustrations required`);
  for (const c of s.choices) ok(c.alt && !/\b(correct|safe|right|wrong|danger|unsafe)\b/i.test(c.alt), `${s.id}/${c.id}: alt text must be neutral ("${c.alt}")`);
  ok(!!s.ambience && s.ambience.level > 0, `${s.id}: ambience missing`);
}
ok(listenRounds.every((s, i) => i === 0 || s.ambience.level >= listenRounds[i - 1].ambience.level), 'Stage 2.3 ambience should rise gradually');
const urg = SCREENS.filter(s => s.type === 'urgency');
ok(urg.length === 8, 'expected eight urgency questions');
for (const s of urg) {
  ok(s.choices === URGENCY_LEVELS && s.choices.map(c => c.id).join('') === 'ABC', `${s.id}: must use the fixed A/B/C levels`);
  ok(['A', 'B', 'C'].includes(s.correctId), `${s.id}: bad correctId`);
  ok(!/calm|urgent/i.test(s.title), `${s.id}: learner-visible title must not say calm/urgent`);
}
for (const pair of ['pantry', 'doorway', 'corridor']) { const two = urg.filter(s => s.pair === pair); ok(two.length === 2 && two[0].visual === two[1].visual, `pair "${pair}" must share one scene spec`); }
ok(urg.map(s => s.correctId).join('') === 'ACACACBC', `urgency keys should be A C A C A C B C, found ${urg.map(s => s.correctId).join(' ')}`);
ok(WORDS.length === 6 && new Set(WORDS.map(w => w.id)).size === 6, 'expected six vocabulary words');
ok(SCREEN_BY_ID['2.2.8'].subrounds.length === 6 && SCREEN_BY_ID['2.2.9'].subrounds.length === 6, '2.2.8 and 2.2.9 need six subrounds each');
for (const r of SCREEN_BY_ID['2.2.9'].subrounds) ok(SCREEN_BY_ID['2.2.9'].choices.some(c => c.id === r.correctId), `2.2.9/${r.id}: correctId is not one of the choices`);
ok(CLUES.length === 3, 'expected three urgency clues');
const mcq = SCREEN_BY_ID['2.6.2']; ok(mcq.choices.length === 3 && mcq.correctId === 'A', '2.6.2: three options, A correct');
const sort = SCREEN_BY_ID['2.6.3']; ok(sort.choices.length === 4 && sort.correctIds.length === 3 && sort.correctIds.every(id => sort.choices.some(c => c.id === id)), '2.6.3: four cards, three correct');
ok(SCREEN_BY_ID['2.6.4'].correctId === 'A', '2.6.4: A is correct');
const speaking = SCREENS.filter(s => s.type === 'speak');
ok(speaking.filter(s => s.stage === '2.5').length === 7, 'expected seven recording screens in Stage 2.5 (2.5.2–2.5.8)');
ok(SCREEN_BY_ID['2.1.4'].recorder.maxSeconds === 15, '2.1.4 recording limit must be 15 seconds');
for (const s of SCREENS.filter(x => x.recorder)) ok(s.recorder.maxSeconds >= 15 && s.recorder.maxSeconds <= 20, `${s.id}: recording limit should be 15–20 seconds`);
const walk = SCREEN_BY_ID['2.1.2'].walk; ok(walk.triggerMin === 3 && walk.triggerMax === 6, '2.1.2: trolley trigger must be 3–6 s of cumulative walking');

// ---- 6. art references -------------------------------------------------------------------------
const sceneRefs = new Set();
for (const s of SCREENS) {
  if (SCENES[s.visual]) sceneRefs.add(s.visual);
  for (const c of s.choices || []) if (c.art) { sceneRefs.add(c.art); ok(!!SCENES[c.art], `${s.id}: art "${c.art}" has no scene spec`); }
  if (s.safeAnim) ok(!!SCENES[s.safeAnim], `${s.id}: safeAnim "${s.safeAnim}" has no scene spec`);
}
for (const t of ['story', 'speak', 'example', 'listen', 'urgency', 'compare']) for (const s of SCREENS.filter(x => x.type === t)) ok(!!SCENES[s.visual], `${s.id}: scene "${s.visual}" is not defined`);
for (const w of WORDS) { [...w.back, w.matchCard].forEach(a => ok(!!SCENES[a], `word ${w.id}: art "${a}" missing`)); ok(!!PICTO[w.pictogram], `word ${w.id}: pictogram missing`); }
for (const c of CLUES) { ok(!!ICON[c.icon], `clue ${c.id}: icon missing`); ok(!!c.pic && existsSync(join(root, cardFile(c.pic))), `clue ${c.id}: picture file missing`); }
for (const lv of URGENCY_LEVELS) { ok(!!ICON[lv.icon], `urgency level ${lv.id}: icon missing`); ok(!!lv.pic && existsSync(join(root, cardFile(lv.pic))), `urgency level ${lv.id}: picture file missing`); }
for (const c of SCREEN_BY_ID['2.6.3'].choices) if (c.pic) ok(existsSync(join(root, cardFile(c.pic))), `2.6.3 reason ${c.id}: picture file missing`);
for (const n of ['sum_listen', 'sum_understand', 'sum_act', 'c2210_mywords']) ok(existsSync(join(root, cardFile(n))), `picture file missing: ${n}`);
// supplied artwork: every frame of every illustrated scene exists; pairs share their start frame
let suppliedScenes = 0, generatedCards = 0, placeholderCards = [];
for (const [id, spec] of Object.entries(SCENES)) {
  if (spec.frames) {
    if (spec.generated) generatedCards++; else suppliedScenes++;
    for (const [name, f] of Object.entries(spec.frames)) { ok(existsSync(join(root, f)), `scene ${id}: frame "${name}" file missing (${f})`); ok(!/^https?:/i.test(f), `scene ${id}: remote frame`); }
    if (spec.view) ok(spec.view.length === 4 && spec.view[0] >= 0 && spec.view[1] >= 0 && spec.view[0] + spec.view[2] <= (spec.square ? 1000 : 1920) && spec.view[1] + spec.view[3] <= (spec.square ? 1000 : 1080), `scene ${id}: view is outside the artwork`);
  } else placeholderCards.push(id);
}
for (const s of SCREENS.filter(x => x.type === 'urgency')) { const spec = SCENES[s.visual]; ok(!!spec.frames, `${s.id}: urgency scene must be illustrated`); const first = spec.first || Object.keys(spec.frames)[0]; ok(!/calm|urgent|fire|fall|beam/.test(first), `${s.id}: the opening frame must be the neutral start frame`); }
ok(WALK_ART && ['plate'].every(k => existsSync(join(root, WALK_ART[k]))) && existsSync(join(root, WALK_ART.hands.file)) && existsSync(join(root, WALK_ART.trolley.file)), 'walking activity layers are missing (run: node tools/import-art.mjs <Assets folder>)');
ok(WALK_ART && WALK_ART.colleague && existsSync(join(root, WALK_ART.colleague.file)) && WALK_ART.colleague.pxPerMetre > 0, '3D walking view: colleague cut-out is missing (run: node tools/import-art.mjs <Assets folder>)');
ok(WALK_ART && WALK_ART.colleagueSafe && existsSync(join(root, WALK_ART.colleagueSafe.file)), '3D walking view: the "thumbs up" colleague cut-out is missing (run: node tools/import-art.mjs <Assets folder>)');
for (const w of WORDS) { const f = WORD_ART && WORD_ART[w.pictogram]; if (f) { ok(existsSync(join(root, f)), `word ${w.id}: supplied icon ${f} is missing`); ok(PICTO[w.pictogram].includes(f), `word ${w.id}: the card icon does not use the supplied picture`); } else warns.push(`word ${w.id}: no supplied icon, the code-drawn one is used`); }
ok(WALK_ART && WALK_ART.handsBox && existsSync(join(root, WALK_ART.handsBox.file)) && existsSync(join(root, 'assets/art/supplied/hands_box.png')), '3D walking view: the supplied hands-and-box picture is missing (assets/art/supplied/hands_box.png)');
// microphone: the designed icon file exists and is the one the recorder draws
ok(existsSync(join(root, 'assets/ui/mic.svg')), 'microphone icon assets/ui/mic.svg is missing');
ok(readFileSync(join(root, 'src/components/recorder.js'), 'utf8').includes('assets/ui/mic.svg'), 'recorder does not use the designed microphone icon (assets/ui/mic.svg)');
for (const f of ['vendor/three/three.module.js', 'vendor/three/three.core.js', 'vendor/three/LICENSE']) ok(existsSync(join(root, f)), `3D walking view: ${f} is missing (three.js is bundled, not loaded from a CDN)`);
ok(!/https?:\/\//.test(readFileSync(join(root, 'src/components/walk3d.js'), 'utf8')), 'walk3d.js: remote reference found');
for (const k of ['main', 'warning', 'safe', 'nearMiss']) ok(!!SCENES.corridor_corner.frames[k], `2.1.2: corridor frame "${k}" missing`);
for (const [id, spec] of Object.entries(SCENES)) {
  ok(!spec.bg || !!BACKGROUNDS[spec.bg], `scene ${id}: background "${spec.bg}" missing`);
  for (const l of spec.layers || []) {
    if (l.prop) ok(!!PROPS[l.prop], `scene ${id}: prop "${l.prop}" missing`);
    if (l.fig) { ok(!!CHARS[l.fig], `scene ${id}: character "${l.fig}" missing`); if (typeof l.pose === 'string') ok(!!POSES[l.pose], `scene ${id}: pose "${l.pose}" missing`); }
  }
}
ok(Object.keys(SCENES).filter(k => k.startsWith('a_')).length === 32, 'expected 32 Stage 2.3 action cards');

// ---- 7. manifest and files on disk ------------------------------------------------------------------
const manifestPath = join(root, 'assets/manifest.json');
ok(existsSync(manifestPath), 'assets/manifest.json is missing (run: npm run assets)');
let previewAudio = 0, missingAudio = 0, missingRefs = [];
if (existsSync(manifestPath)) {
  const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const byId = Object.fromEntries(m.audio.map(a => [a.id, a]));
  for (const [id, line] of Object.entries(LINES)) {
    const a = byId[id];
    ok(!!a, `manifest: no audio entry for line "${id}"`);
    if (!a) continue;
    ok(a.transcript === line.text, `manifest: transcript for "${id}" is out of date (run: npm run assets)`);
    ok(!!a.speaker && !!a.tone, `manifest: "${id}" needs speaker and tone`);
    if (a.status === 'missing' || !existsSync(join(root, a.file))) { missingAudio++; warn(`audio file missing for "${id}" (speech-synthesis fallback will be used)`); }
    else if (a.status === 'preview') previewAudio++;
  }
  for (const a of m.ambience) ok(existsSync(join(root, a.file)), `ambience file missing: ${a.file}`);
  for (const s of SCREENS.filter(x => x.ambience)) ok(m.ambience.some(a => a.id === s.ambience.id), `${s.id}: ambience "${s.ambience.id}" not in manifest`);
  const names = ['image(1).webp', 'Workplace Safety Moments: Six-Panel Storyboard.png', 'Workplace Safety: Six-Panel Warning Storyboard.png'];
  for (const n of names) { const r = m.references.find(x => x.name === n); ok(!!r, `manifest: reference "${n}" is not listed`); if (r && !existsSync(join(root, r.expectedAt))) missingRefs.push(n); }
  for (const f of m.fonts) ok(existsSync(join(root, f.file)), `font file missing: ${f.file}`);
  ok(m.reading.approved === READING.approved, 'manifest: reading approval flag is out of date');
}
const words = READING.text.join(' ').split(/\s+/).length;
ok(words >= 110 && words <= 160, `reading passage length ${words} words is outside the expected range`);

// ---- 8. no remote runtime dependencies ---------------------------------------------------------------
for (const f of ['index.html', 'src/styles.css', 'src/app.js']) {
  const text = readFileSync(join(root, f), 'utf8');
  ok(!/(src|href)\s*=\s*["']https?:\/\//i.test(text) && !/url\(\s*["']?https?:\/\//i.test(text) && !/@import\s+url\(\s*["']?https?:/i.test(text), `${f}: remote resource reference found`);
}

// ---- 9. the testing-only page menu (dev-menu/): reported, and it must be removed whole ---------------------
// Not counted as a check, so the total is the same with and without it.
const devLine = /dev-menu\//.test(readFileSync(join(root, 'index.html'), 'utf8'));
const devFolder = existsSync(join(root, 'dev-menu', 'dev-menu.js'));
if (devLine && !devFolder) fails.push('index.html still loads dev-menu/dev-menu.js, but the folder is gone: delete the line marked DEV MENU');

// ---- report ----------------------------------------------------------------------------------------------
console.log(`Screens: ${SCREENS.length} (${Object.entries(expected).map(([s]) => `${s}: ${screensOfStage(s).length}`).join(', ')})`);
console.log(`Spoken lines: ${Object.keys(LINES).length} · preview (synthetic) audio files: ${previewAudio} · missing audio files: ${missingAudio}`);
console.log(`Scene specs: ${Object.keys(SCENES).length} · illustrated from supplied art: ${suppliedScenes} · generated in the same style (awaiting sign-off): ${generatedCards} · still placeholder (drawn in code): ${placeholderCards.length} action cards`);
console.log(`Reading R-A3: ${words} words · approved: ${READING.approved}${READING.approved ? '' : '  ← RELEASE BLOCKER (draft text)'}`);
console.log(`Reference images missing: ${missingRefs.length ? missingRefs.join(' | ') : 'none'}`);
if (devLine || devFolder) console.log(`Testing menu (dev-menu/): ${devLine && devFolder ? 'present and loaded' : devFolder ? 'folder present, not loaded' : 'line present, folder missing'}  ← remove before release (delete the folder and the DEV MENU line in index.html)`);
for (const w of warns) console.log('  warning: ' + w);
if (fails.length) { console.log(`\nFAILED ${fails.length} of ${checks} checks:`); for (const f of fails) console.log('  ✗ ' + f); process.exit(1); }
console.log(`\nOK — ${checks} checks passed${warns.length ? `, ${warns.length} warning(s)` : ''}.`);
