#!/usr/bin/env node
// Imports the supplied illustration set into the app.
//
//   node tools/import-art.mjs "/path/to/Assets"      (the folder that holds Scenes/ and Cards/)
//
// Needs ffmpeg and cwebp on the PATH. It
//   1. converts every mapped scene (16:9) and card (square) to WebP under assets/art/,
//   2. splits the four pixel-aligned 2.1.2 corridor frames into real layers for the
//      walking activity: a clean corridor plate (hands painted out), the hands + box,
//      and the trolley + colleague sprite, and
//   3. trims the six vocabulary-word pictures in assets/art/supplied/words/ to square WebP icons,
//   4. writes src/content/art-layers.js (layer positions, card edge colours, word icons) and
//      assets/art/index.json (source file → output file, used by the manifest).
// Source PNGs are not kept in the project.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync, mkdtempSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv[2];
if (!SRC || !existsSync(join(SRC, 'Scenes')) || !existsSync(join(SRC, 'Cards'))) { console.error('Usage: node tools/import-art.mjs "/path/to/Assets"  (folder containing Scenes/ and Cards/)'); process.exit(2); }
for (const bin of ['ffmpeg', 'cwebp']) { try { execFileSync(bin, ['-version'], { stdio: 'ignore' }); } catch { console.error(`${bin} was not found on the PATH.`); process.exit(2); } }

const W = 1672, H = 941, CARD = 640;
// output id → source file (relative to the Assets folder)
export const SCENES = {
  s211_reception: 'Scenes/2.1.1_01_Reception_PIC_points_to_box.png',
  s211_firstperson: 'Scenes/2.1.1_02_First_person_holding_box.png',
  s212_corridor: 'Scenes/2.1.2_01_Corridor_background_right_corner.png',
  s212_warning: 'Scenes/2.1.2_02_Trolley_warning_Watch_out_Stop.png',
  s212_safe: 'Scenes/2.1.2_03_Safe_ending_thumbs_up.png',
  s212_near: 'Scenes/2.1.2_04_Near_miss_ending.png',
  s213_map: 'Scenes/2.1.3_Top_down_replay_map.png',
  s214_colleague: 'Scenes/2.1.4_Colleague_asks_are_you_all_right.png',
  s215_desk: 'Scenes/2.1.5_Desk_with_narrator.png',
  s232_road: 'Scenes/2.3.2_Warning1_Road.png',
  s233_market: 'Scenes/2.3.3_Warning2_Market.png',
  s234_kitchen: 'Scenes/2.3.4_Warning3_Kitchen.png',
  s235_workplace: 'Scenes/2.3.5_Warning4_Workplace_Fire.png',
  s236_home: 'Scenes/2.3.6_Warning5_Home.png',
  s237_street: 'Scenes/2.3.7_Warning6_Street.png',
  s238_stairs: 'Scenes/2.3.8_Warning7_Stairs.png',
  s239_storage: 'Scenes/2.3.9_Warning8_Storage.png',
  s24_pantry_start: 'Scenes/2.4.2-2.4.3_Pantry_start.png',
  s242_pantry_calm: 'Scenes/2.4.2_Pantry_feedback_calm_walk_carefully.png',
  s243_pantry_urgent: 'Scenes/2.4.3_Pantry_feedback_urgent_stop.png',
  s24_door_start: 'Scenes/2.4.4_Doorway_step_start.png',
  s244_door_step: 'Scenes/2.4.4_Doorway_step_feedback.png',
  s245_door_beam: 'Scenes/2.4.5_Doorway_low_beam_feedback.png',
  s246_corridor_drill: 'Scenes/2.4.6_Corridor_fire_drill_announcement.png',
  s247_corridor_fire: 'Scenes/2.4.7_Corridor_fire_feedback_exit.png',
  s249_cable: 'Scenes/2.4.9_Corridor_cable_step_around.png',
  s2410_shelf_start: 'Scenes/2.4.10_Storage_shelf_start.png',
  s2410_shelf_fb: 'Scenes/2.4.10_Storage_shelf_feedback.png',
  s251_shop: 'Scenes/2.5.1_Shop_broken_glass.png',
  s251_shop_out: 'Scenes/2.5.1_Shop_outcome_stopped.png',
  s252_kitchen: 'Scenes/2.5.2_Kitchen_hot_pan.png',
  s253_drain: 'Scenes/2.5.3_Footpath_open_drain.png',
  s254_pantry: 'Scenes/2.5.4_Pantry_slightly_wet.png',
  s255_store: 'Scenes/2.5.5_Store_room_sliding_box.png',
  s255_store_out: 'Scenes/2.5.5_Store_room_outcome.png',
  s256_relay: 'Scenes/2.5.6_Corridor_pass_warning_on.png',
  s257_scooter: 'Scenes/2.5.7_Street_scooter_warn_friend.png',
  s258_friend: 'Scenes/2.5.8_Street_friend_asks_why.png',
  s261_boat: 'Scenes/2.6.1_Boat_Mayday_reading.png',
  s265_wrap: 'Scenes/2.6.5_Wrap_PIC_thanks_at_desk.png'
};
export const CARDS = {
  c2210_mywords: 'Cards/2.2.10_My_Words_icon.png',
  c233_aside: 'Cards/2.3_Action_Cards/Warning2_Market/A_correct_Stepping_aside.png',
  c233_forward: 'Cards/2.3_Action_Cards/Warning2_Market/B_wrong_Continuing_forward.png',
  c233_towards: 'Cards/2.3_Action_Cards/Warning2_Market/C_wrong_Walking_towards_cart.png',
  c233_path: 'Cards/2.3_Action_Cards/Warning2_Market/D_wrong_Standing_in_path.png',
  c235_exit: 'Cards/2.3_Action_Cards/Warning4_Workplace_Fire/A_correct_Leaving_by_safe_exit.png',
  c235_work: 'Cards/2.3_Action_Cards/Warning4_Workplace_Fire/B_wrong_Continuing_work.png',
  c235_bag: 'Cards/2.3_Action_Cards/Warning4_Workplace_Fire/C_wrong_Collecting_bag.png',
  c235_towards: 'Cards/2.3_Action_Cards/Warning4_Workplace_Fire/D_wrong_Moving_towards_fire.png',
  clue_tone: 'Cards/2.4.8_Clue_Cards/1_Tone_loudspeaker.png',
  clue_repeat: 'Cards/2.4.8_Clue_Cards/2_Repetition_arrows.png',
  clue_now: 'Cards/2.4.8_Clue_Cards/3_Strong_words_NOW.png',
  lvl_a: 'Cards/2.4_Response_Buttons/A_Carry_on_carefully.png',
  lvl_b: 'Cards/2.4_Response_Buttons/B_Slow_down_or_step_aside.png',
  lvl_c: 'Cards/2.4_Response_Buttons/C_Act_immediately.png',
  tone_calm: 'Cards/2.5.9_Tone_Cards/Calm_warning.png',
  tone_urgent: 'Cards/2.5.9_Tone_Cards/Urgent_warning.png',
  why_clock: 'Cards/2.6.3_Reason_Icons/1_Clock_little_time.png',
  why_ear: 'Cards/2.6.3_Reason_Icons/2_Ear_easy_to_hear.png',
  why_globe: 'Cards/2.6.3_Reason_Icons/3_Globe_international.png',
  c264_trolley: 'Cards/2.6.4_Trolley_corner_small.png',
  sum_listen: 'Cards/2.6.5_Summary_Icons/1_Listen_ear.png',
  sum_understand: 'Cards/2.6.5_Summary_Icons/2_Understand_warning.png',
  sum_act: 'Cards/2.6.5_Summary_Icons/3_Act_step_aside.png'
};

const ff = (...a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a], { maxBuffer: 1 << 28 });
function load(file, w, h) {
  const buf = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-vf', `scale=${w}:${h}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 });
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
}
function savePng(file, data, w, h, fmt) {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', fmt, '-s', `${w}x${h}`, '-i', '-', file], { input: Buffer.from(data.buffer, data.byteOffset, data.length), maxBuffer: 1 << 28 });
}
const webp = (inp, outp, args = []) => execFileSync('cwebp', ['-quiet', ...args, inp, '-o', outp]);

const outScenes = join(ROOT, 'assets/art/scenes'), outCards = join(ROOT, 'assets/art/cards'), outWalk = join(ROOT, 'assets/art/walk'), outWords = join(ROOT, 'assets/art/words');
for (const d of [outScenes, outCards, outWalk, outWords]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
const tmp = mkdtempSync(join(tmpdir(), 'art-'));
const index = { scenes: {}, cards: {}, walk: {}, words: {} };
// pictogram key (WORDS[].pictogram) → transparent picture supplied on its own, kept in assets/art/supplied/words/
export const WORD_PICS = { palm: 'stop.png', eye: 'look-out.png', triangle: 'careful.png', flame: 'fire.png', hand: 'help.png', step: 'mind-your-step.png' };
const missing = [];

for (const [id, rel] of Object.entries(SCENES)) {
  const src = join(SRC, rel);
  if (!existsSync(src)) { missing.push(rel); continue; }
  webp(src, join(outScenes, `${id}.webp`), ['-q', '82', '-resize', String(W), String(H)]);
  index.scenes[id] = { source: rel, file: `assets/art/scenes/${id}.webp` };
}
const cardBg = {};
for (const [id, rel] of Object.entries(CARDS)) {
  const src = join(SRC, rel);
  if (!existsSync(src)) { missing.push(rel); continue; }
  webp(src, join(outCards, `${id}.webp`), ['-q', '84', '-resize', String(CARD), String(CARD)]);
  const px = load(src, 64, 64); const c = [0, 0, 0]; let n = 0;      // background colour, for letterboxing square cards
  for (const y of [0, 1]) for (let x = 24; x < 40; x++) { for (let k = 0; k < 3; k++) c[k] += px[(y * 64 + x) * 3 + k]; n++; }   // top-centre strip = card background
  cardBg[id] = '#' + c.map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('');
  index.cards[id] = { source: rel, file: `assets/art/cards/${id}.webp` };
}

// ---------------------------------------------------------------------------
// Walking activity layers (2.1.2). The four frames share one corridor drawing.
// ---------------------------------------------------------------------------
let layers = null;
const need = ['s212_corridor', 's212_warning', 's212_safe'].map(k => join(SRC, SCENES[k]));
if (need.every(existsSync)) {
  const I1 = load(need[0], W, H), I2 = load(need[1], W, H), I3 = load(need[2], W, H);
  const N = W * H;
  const idx = (x, y) => y * W + x;
  const nonFloor = (img, i) => { const r = img[i * 3], g = img[i * 3 + 1], b = img[i * 3 + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const sat = mx ? (mx - mn) / mx : 0; return sat > 0.40 || mx < 115 || b > r + 22; };
  function component(mask, seeds) {            // 4-connected flood from seeds
    const outm = new Uint8Array(N), st = [];
    for (const [x, y] of seeds) { const i = idx(x, y); if (mask[i] && !outm[i]) { outm[i] = 1; st.push(i); } }
    while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && mask[j] && !outm[j]) { outm[j] = 1; st.push(j); } }
    return outm;
  }
  function fillHoles(mask, x0, y0, x1, y1) {   // anything not reachable from the box border becomes mask
    const inv = new Uint8Array(N); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) inv[idx(x, y)] = mask[idx(x, y)] ? 0 : 1;
    const seeds = []; for (let x = x0; x <= x1; x++) seeds.push([x, y0], [x, y1]); for (let y = y0; y <= y1; y++) seeds.push([x0, y], [x1, y]);
    const reach = component(inv, seeds); const o = mask.slice();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (!reach[i]) o[i] = 1; }
    return o;
  }
  function morph(mask, r, dil) { const o = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = dil ? 0 : 1;
      for (let dy = -r; dy <= r && (dil ? !v : v); dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; const m = xx >= 0 && yy >= 0 && xx < W && yy < H ? mask[idx(xx, yy)] : 0; if (dil ? m : !m) { v = dil ? 1 : 0; break; } }
      o[idx(x, y)] = v; } return o; }
  function comps(mask, minArea, box) {        // keep components ≥ minArea inside box
    const seen = new Uint8Array(N), o = new Uint8Array(N); const [x0, y0, x1, y1] = box;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const s = idx(x, y); if (!mask[s] || seen[s]) continue;
      const st = [s], mem = [s]; seen[s] = 1;
      while (st.length) { const i = st.pop(), xx = i % W, yy = (i / W) | 0; for (const j of [i - 1, i + 1, i - W, i + W]) { const jx = j % W, jy = (j / W) | 0; if (j < 0 || j >= N || Math.abs(jx - xx) + Math.abs(jy - yy) !== 1) continue; if (jx < x0 || jx > x1 || jy < y0 || jy > y1) continue; if (mask[j] && !seen[j]) { seen[j] = 1; st.push(j); mem.push(j); } } }
      if (mem.length >= minArea) for (const i of mem) o[i] = 1; }
    return o; }

  // ---- 1. hands + box matte from image 01 ----
  const POLY = [[628, 536], [1090, 536], [1178, 655], [1262, 700], [1300, 850], [1425, 941], [285, 941], [410, 850], [430, 690], [520, 650]];
  const inPoly = (x, y) => { let c = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, yi] = POLY[i], [xj, yj] = POLY[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const nf1 = new Uint8Array(N); for (let y = 500; y < H; y++) for (let x = 250; x < 1450; x++) if (inPoly(x, y + 0.5) && nonFloor(I1, idx(x, y))) nf1[idx(x, y)] = 1;
  let core = component(morph(nf1, 3, false), [[850, 760], [560, 780], [1150, 780]]);
  let hands = morph(core, 4, true); for (let i = 0; i < N; i++) hands[i] = hands[i] && nf1[i] ? 1 : 0;
  { // the box faces (pale tape included) are always part of the layer
    const BOXP = [[643, 548], [1072, 548], [1162, 662], [1157, 921], [551, 921], [548, 662]];
    const inB = (x, y) => { let c = false; for (let i = 0, j = BOXP.length - 1; i < BOXP.length; j = i++) { const [xi, yi] = BOXP[i], [xj, yj] = BOXP[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    for (let y = 540; y < 925; y++) for (let x = 540; x < 1170; x++) if (inB(x, y + 0.5)) hands[idx(x, y)] = 1; }
  hands = fillHoles(hands, 250, 500, 1450, H - 1);
  { const core2 = component(morph(hands, 2, false), [[850, 760]]); const back = morph(core2, 3, true); for (let i = 0; i < N; i++) hands[i] = hands[i] && back[i] ? 1 : 0; }
  // ---- 2. clean plate: fill the (dilated) hands region by row interpolation ----
  let hole = morph(hands, 4, true);
  const plate = I1.slice();
  const floor3 = new Uint8Array(N); for (let y = 500; y < H; y++) for (let x = 250; x < 1450; x++) if (!nonFloor(I3, idx(x, y)) && ((x > 1100 && y > 735) || (y < 600 && x > 560 && x < 830))) floor3[idx(x, y)] = 1;
  const safe3 = morph(floor3, 6, false);
  for (let y = 500; y < H; y++) for (let x = 251; x < 1450; x++) { const i = idx(x, y); if (hole[i] && safe3[idx(x - 1, y)]) { for (let k = 0; k < 3; k++) plate[i * 3 + k] = I3[idx(x - 1, y) * 3 + k]; hole[i] = 0; } }
  for (let y = 500; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (!hole[idx(x, y)]) { x++; continue; }
      let a = x; while (x < W && hole[idx(x, y)]) x++; let b = x - 1;
      const avg = (xs) => { const c = [0, 0, 0]; let n = 0; for (const xx of xs) if (xx >= 0 && xx < W && !hole[idx(xx, y)]) { for (let k = 0; k < 3; k++) c[k] += plate[idx(xx, y) * 3 + k]; n++; } return n ? c.map(v => v / n) : null; };
      const L = avg([a - 3, a - 4, a - 5, a - 6, a - 7, a - 8]), R = avg([b + 3, b + 4, b + 5, b + 6, b + 7, b + 8]);
      const l = L || R, r = R || L; if (!l) continue;
      for (let xx = a; xx <= b; xx++) { const t = (xx - a + 1) / (b - a + 2); for (let k = 0; k < 3; k++) plate[idx(xx, y) * 3 + k] = l[k] + (r[k] - l[k]) * t; }
    }
  }
  // vertical smoothing inside the hole to remove row streaks
  const sm = plate.slice();
  for (let y = 500; y < H; y++) for (let x = 0; x < W; x++) if (hole[idx(x, y)]) for (let k = 0; k < 3; k++) { let s = 0, n = 0; for (let d = -34; d <= 34; d++) { const yy = y + d; if (yy >= 500 && yy < H && hole[idx(x, yy)]) { s += plate[idx(x, yy) * 3 + k]; n++; } } sm[idx(x, y) * 3 + k] = s / n; }
  // ---- 3. trolley sprite from image 02 (difference against the plate, shift tolerant) ----
  const BOX = [850, 175, 1342, 700];
  const m2 = new Uint8Array(N);
  const edgeY = x => (x <= 1010 ? 568 : x <= 1088 ? 568 + (x - 1010) * (692 - 568) / 78 : 9999);
  for (let y = BOX[1]; y <= BOX[3]; y++) for (let x = BOX[0]; x <= BOX[2]; x++) {
    if (y >= edgeY(x)) continue;
    const p = idx(x, y) * 3; let best = 999;
    for (let sy = -2; sy <= 2 && best > 0; sy++) for (let sx = -1; sx <= 3; sx++) { const q = idx(Math.min(W - 1, x + sx), Math.min(H - 1, Math.max(0, y + sy))) * 3; const d = Math.max(Math.abs(I2[p] - sm[q]), Math.abs(I2[p + 1] - sm[q + 1]), Math.abs(I2[p + 2] - sm[q + 2])); if (d < best) best = d; }
    const wains = I2[p + 2] - I2[p] > 45 && I2[p] > 75 && I2[p + 1] > 120;   // side-corridor wall band, not part of the sprite
    if (best > 30 && !wains) m2[idx(x, y)] = 1;
  }
  for (let y = 356; y <= 411; y++) for (let x = 1050; x <= 1100; x++) m2[idx(x, y)] = 0;   // second copy of the hazard post
  let tr = morph(morph(m2, 1, false), 1, true);
  const main = component(tr, [[1230, 340], [1250, 420], [1060, 520]]);
  const marks = comps(tr, 60, [BOX[0], BOX[1], 1318, 520]);
  for (let i = 0; i < N; i++) tr[i] = main[i] || (marks[i] && !main[i]) ? 1 : 0;
  tr = morph(morph(tr, 2, true), 2, false);     // close small gaps
  { // fill only small enclosed holes (interior misses), not background seen through the handle
    const filled = fillHoles(tr, BOX[0] - 4, BOX[1] - 4, BOX[2] + 4, BOX[3] + 4); const holes = new Uint8Array(N); for (let i = 0; i < N; i++) holes[i] = filled[i] && !tr[i] ? 1 : 0;
    const big = comps(holes, 2600, [BOX[0] - 4, BOX[1] - 4, BOX[2] + 4, BOX[3] + 4]); for (let i = 0; i < N; i++) if (holes[i] && !big[i] && !(I2[i * 3 + 2] - I2[i * 3] > 45 && I2[i * 3] > 75 && I2[i * 3 + 1] > 120)) tr[i] = 1; }
  function rgba(img, mask, erode) {
    const m = erode ? morph(mask, erode, false) : mask; const o = new Uint8Array(N * 4);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = idx(x, y); let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += m[idx(x + dx, y + dy)];
      o[i * 4] = img[i * 3]; o[i * 4 + 1] = img[i * 3 + 1]; o[i * 4 + 2] = img[i * 3 + 2]; o[i * 4 + 3] = Math.round(s / 9 * 255); }
    return o; }
  function bbox(mask) { let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[idx(x, y)]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [Math.max(0, x0 - 2), Math.max(0, y0 - 2), Math.min(W - 1, x1 + 2), Math.min(H - 1, y1 + 2)]; }
  const crop = (data, [x0, y0, x1, y1]) => { const w = x1 - x0 + 1, h = y1 - y0 + 1, o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) o.set(data.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4), y * w * 4); return [o, w, h]; };
  const hb = bbox(hands), tb = bbox(tr);
  const [hd, hw, hh] = crop(rgba(I1, hands, 1), hb), [td, tw, th] = crop(rgba(I2, tr, 1), tb);
  // ---- 4. colleague cut-out for the 3D walking game: the person and the handle he holds, without the
  //         boxes (the 3D scene has a real trolley), the floor patch, the speed lines and stray pixels ----
  const cd = td.slice();
  const HANDLE = [[390, 225], [384, 240], [370, 290], [358, 350], [353, 375], [350, 388]];
  const handleDist = (x, y) => { let best = 1e9; for (let i = 0; i < HANDLE.length - 1; i++) { const [ax, ay] = HANDLE[i], [bx, by] = HANDLE[i + 1]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d < best) best = d; } return best; };
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = (y * tw + x) * 4, r = cd[i], g = cd[i + 1], bl = cd[i + 2], lum = 0.3 * r + 0.59 * g + 0.11 * bl;
    const shoeB = x >= 370 && x <= 405 && y >= 385 && y <= 418;
    let keep = true;
    if (x < 338 && y > 170) keep = false;                 // boxes and platform
    else if (y > 414 && !shoeB) keep = false;             // wheels and floor
    else if (y < 20 && x > 300) keep = false;             // stray streak above the hair
    else if (x >= 338 && y >= 262) {
      const navy = bl - r > 20 && lum < 135 && g < 125 && g - r < 40, dark = lum < 62;
      const brown = r > g + 20 && g > bl && lum < 160 && ((x > 440 && y > 330 && y < 400) || shoeB);
      keep = x >= 346 && (navy || dark || brown);
      if (dark && y > 398 && !shoeB && Math.hypot(x - 353, y - 420) < 22) keep = false;   // rear wheel
    }
    if (!keep) cd[i + 3] = 0;
    // the handle below his fist is redrawn as a clean tube (the original is broken up by the speed lines)
    if (y >= 244 && y <= 390) { const d = handleDist(x, y); if (d <= 8.5) { const k = d / 7; const c = d > 7 ? [58, 63, 72] : [242 - 92 * k * k, 244 - 88 * k * k, 247 - 82 * k * k]; cd[i] = c[0]; cd[i + 1] = c[1]; cd[i + 2] = c[2]; cd[i + 3] = 255; } }
  }
  { // drop specks, then crop
    const m = new Uint8Array(tw * th); for (let i = 0; i < tw * th; i++) m[i] = cd[i * 4 + 3] > 40 ? 1 : 0;
    const seen = new Uint8Array(tw * th);
    for (let s0 = 0; s0 < tw * th; s0++) { if (!m[s0] || seen[s0]) continue; const st = [s0], all = []; seen[s0] = 1; while (st.length) { const q = st.pop(); all.push(q); const qx = q % tw, qy = (q / tw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + dx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= tw || ny >= th) continue; const n = ny * tw + nx; if (m[n] && !seen[n]) { seen[n] = 1; st.push(n); } } } if (all.length < 40) for (const q of all) cd[q * 4 + 3] = 0; }
  }
  let cx0 = tw, cy0 = th, cx1 = 0, cy1 = 0; for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) if (cd[(y * tw + x) * 4 + 3] > 8) { if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; }
  const cw = cx1 - cx0 + 1, ch = cy1 - cy0 + 1, co = new Uint8Array(cw * ch * 4);
  for (let y = 0; y < ch; y++) co.set(cd.subarray(((y + cy0) * tw + cx0) * 4, ((y + cy0) * tw + cx0 + cw) * 4), y * cw * 4);
  savePng(join(tmp, 'colleague.png'), co, cw, ch, 'rgba');
  webp(join(tmp, 'colleague.png'), join(outWalk, 'colleague.webp'), ['-q', '90', '-alpha_q', '100']);
  // feet: ground line; grip: where the handle meets the trolley deck (both in cut-out pixels); 225 px ≈ 1 m
  const colleague = { file: 'assets/art/walk/colleague.webp', size: [cw, ch], feetY: 413 - cy0, grip: [350 - cx0, 388 - cy0], pxPerMetre: 225 };
  // ---- 5. colleague, "thumbs up" pose, from the safe-ending frame (image 03): used when the 3D game ends safely.
  //         Background (wall, wainscot, floor) is removed by colour inside a box round the figure; the boxes,
  //         deck and wheels are cut away and the handle below his fist is redrawn, as for the warning pose. ----
  const RX0 = 1084, RY0 = 160, RX1 = 1340, RY1 = 700, rw = RX1 - RX0 + 1, rh = RY1 - RY0 + 1;   // frame coordinates
  const CX = 972, CY = 120;                                                                    // working origin used below
  const fig = new Uint8Array(rw * rh);
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    const p = idx(x + RX0, y + RY0) * 3, r = I3[p], g = I3[p + 1], bl = I3[p + 2], lum = 0.3 * r + 0.59 * g + 0.11 * bl, sat = Math.max(r, g, bl) - Math.min(r, g, bl);
    const cx = x + RX0 - CX, cy = y + RY0 - CY;
    const cream = lum > 188 && sat < 62 && r >= bl;
    const blue = (bl - r > 45 && g - r > 25 && lum > 60) || (bl > r + 25 && g > r + 15 && lum > 150);
    const floor = cy > 395 && sat < 70 && lum > 105;
    let bg = cream || blue || floor;
    if (cx >= 186 && cx <= 191 && cy >= 288 && cy <= 322) bg = true;
    if (cx < 122 && cy >= 236) bg = true;                                   // corner guard and boxes
    if (cx < 186 && cy > 288) bg = true;                                    // boxes and the bar to the left of his hand
    if (cy > 468 && cx < 250) { const navy = bl - r > 20 && lum < 135, brown = r > g + 18 && g > bl && lum < 112; if (!(navy || brown)) bg = true; }
    if (cy > 556) bg = true;
    fig[y * rw + x] = bg ? 0 : 1;
  }
  { // the shaded wall inside the passage is warm and mid-light like parts of the figure, so it is removed by
    // spreading in from the top and right edges of the box; the figure's dark outline stops the spread
    const warm = i => { const p = idx(i % rw + RX0, ((i / rw) | 0) + RY0) * 3, r = I3[p], g = I3[p + 1], bl = I3[p + 2]; return r > g && g >= bl && r - bl > 14 && Math.max(r, g, bl) - Math.min(r, g, bl) < 80 && 0.3 * r + 0.59 * g + 0.11 * bl > 135; };
    const st = []; for (let x = 0; x < rw; x++) st.push(x); for (let y = 0; y < 120; y++) st.push(y * rw + rw - 1);
    const seen = new Uint8Array(rw * rh);
    const behindHead = q => { const cx = q % rw + RX0 - CX, cy = ((q / rw) | 0) + RY0 - CY; return cy < 150 || (cx > 305 && cy < 188) || (cx > 352 && cy < 262); };
    while (st.length) { const q = st.pop(); if (seen[q]) continue; seen[q] = 1; if (fig[q] && !(warm(q) && behindHead(q))) continue; fig[q] = 0; const qx = q % rw, qy = (q / rw) | 0; if (qx > 0) st.push(q - 1); if (qx < rw - 1) st.push(q + 1); if (qy > 0) st.push(q - rw); if (qy < rh - 1) st.push(q + rw); }
    // opening (erode, then grow back) removes one-pixel lines such as the wainscot edge
    const er = new Uint8Array(rw * rh); for (let y = 1; y < rh - 1; y++) for (let x = 1; x < rw - 1; x++) { const i = y * rw + x; er[i] = fig[i] && fig[i - 1] && fig[i + 1] && fig[i - rw] && fig[i + rw] ? 1 : 0; }
    for (let y = 1; y < rh - 1; y++) for (let x = 1; x < rw - 1; x++) { const i = y * rw + x; fig[i] = fig[i] && (er[i] || er[i - 1] || er[i + 1] || er[i - rw] || er[i + rw]) ? 1 : 0; }
  }
  { // keep the figure (largest connected piece), then close the small holes left by eye whites and highlights
    const lab = new Int32Array(rw * rh); let best = 0, bestN = 0, next = 0;
    const flood = (start, src, val, id) => { const st = [start], all = []; lab[start] = id; while (st.length) { const q = st.pop(); all.push(q); const qx = q % rw, qy = (q / rw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + dx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue; const n = ny * rw + nx; if (src[n] === val && !lab[n]) { lab[n] = id; st.push(n); } } } return all; };
    for (let i = 0; i < rw * rh; i++) if (fig[i] && !lab[i]) { const all = flood(i, fig, 1, ++next); if (all.length > bestN) { bestN = all.length; best = next; } }
    for (let i = 0; i < rw * rh; i++) fig[i] = lab[i] === best ? 1 : 0;
    lab.fill(0); next = 0;
    for (let i = 0; i < rw * rh; i++) if (!fig[i] && !lab[i]) { const all = flood(i, fig, 0, ++next); const edge = all.some(q => { const qx = q % rw, qy = (q / rw) | 0; return qx === 0 || qy === 0 || qx === rw - 1 || qy === rh - 1; }); if (!edge && all.length < 500) for (const q of all) fig[q] = 1; }
  }
  const so = new Uint8Array(rw * rh * 4);
  const SAFE_HANDLE = [[255, 316], [253, 345], [240, 395], [225, 445], [213, 480], [209, 492]];
  const segDist = (pts, x, y) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d < best) best = d; } return best; };
  for (let y = 1; y < rh - 1; y++) for (let x = 1; x < rw - 1; x++) {
    const i = y * rw + x, p = idx(x + RX0, y + RY0) * 3; let a = 0, mn = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = fig[i + dy * rw + dx]; a += v; if (!v) mn = 0; }
    so[i * 4] = I3[p]; so[i * 4 + 1] = I3[p + 1]; so[i * 4 + 2] = I3[p + 2]; so[i * 4 + 3] = fig[i] ? Math.round((mn ? 1 : a / 9 * 0.8) * 255) : 0;
    const cx = x + RX0 - CX, cy = y + RY0 - CY;
    if (cx >= 186 && cx <= 217 && cy >= 292 && cy <= 320) { const r = I3[p], g = I3[p + 1], bl = I3[p + 2], lum = 0.3 * r + 0.59 * g + 0.11 * bl, sat = Math.max(r, g, bl) - Math.min(r, g, bl); if (!(r > bl + 60) && cx >= 191) { so[i * 4] = 134; so[i * 4 + 1] = 131; so[i * 4 + 2] = 134; so[i * 4 + 3] = 255; } }   // stub of the bar, painted out in shirt grey
    if (cy >= 318 && cy <= 494) { const d = segDist(SAFE_HANDLE, cx, cy); if (d <= 11.5) { const k = d / 10; const c = d > 10 ? [58, 63, 72] : [242 - 92 * k * k, 244 - 88 * k * k, 247 - 82 * k * k]; so[i * 4] = c[0]; so[i * 4 + 1] = c[1]; so[i * 4 + 2] = c[2]; so[i * 4 + 3] = 255; } }
  }
  let sx0 = rw, sy0 = rh, sx1 = 0, sy1 = 0; for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) if (so[(y * rw + x) * 4 + 3] > 8) { if (x < sx0) sx0 = x; if (x > sx1) sx1 = x; if (y < sy0) sy0 = y; if (y > sy1) sy1 = y; }
  const sw = sx1 - sx0 + 1, shh = sy1 - sy0 + 1, sc = new Uint8Array(sw * shh * 4);
  for (let y = 0; y < shh; y++) sc.set(so.subarray(((y + sy0) * rw + sx0) * 4, ((y + sy0) * rw + sx0 + sw) * 4), y * sw * 4);
  savePng(join(tmp, 'colleague_safe.png'), sc, sw, shh, 'rgba');
  webp(join(tmp, 'colleague_safe.png'), join(outWalk, 'colleague_safe.webp'), ['-q', '90', '-alpha_q', '100']);
  const toSprite = ([px, py]) => [px + CX - RX0 - sx0, py + CY - RY0 - sy0];
  const colleagueSafe = { file: 'assets/art/walk/colleague_safe.webp', size: [sw, shh], feetY: toSprite([0, 556])[1], grip: toSprite([209, 492]), pxPerMetre: 296 };
  // ---- 6. the learner's hands holding the box: a transparent picture supplied on its own ----
  let handsBox = null;
  const hbSrc = join(ROOT, 'assets/art/supplied/hands_box.png');
  if (existsSync(hbSrc)) {
    const dim = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', hbSrc]).toString().trim().split(',').map(Number);
    const out = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', hbSrc, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
    let x0 = dim[0], y0 = dim[1], x1 = 0, y1 = 0;
    for (let y = 0; y < dim[1]; y++) for (let x = 0; x < dim[0]; x++) if (out[(y * dim[0] + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w2 = x1 - x0 + 1, h2 = y1 - y0 + 1;
    ff('-i', hbSrc, '-vf', `crop=${w2}:${h2}:${x0}:${y0}`, join(tmp, 'hands_box.png'));
    webp(join(tmp, 'hands_box.png'), join(outWalk, 'hands_box.webp'), ['-q', '90', '-alpha_q', '100', '-resize', '1400', '0']);
    handsBox = { file: 'assets/art/walk/hands_box.webp', aspect: +(w2 / h2).toFixed(4) };
  }
  savePng(join(tmp, 'plate.png'), sm, W, H, 'rgb24'); savePng(join(tmp, 'hands.png'), hd, hw, hh, 'rgba'); savePng(join(tmp, 'trolley.png'), td, tw, th, 'rgba');
  webp(join(tmp, 'plate.png'), join(outWalk, 'plate.webp'), ['-q', '84']);
  webp(join(tmp, 'hands.png'), join(outWalk, 'hands.webp'), ['-q', '88', '-alpha_q', '100']);
  webp(join(tmp, 'trolley.png'), join(outWalk, 'trolley.webp'), ['-q', '88', '-alpha_q', '100']);
  layers = { size: [W, H], vanish: [865, 332], wallEdge: 1340, hands: { file: 'assets/art/walk/hands.webp', box: [hb[0], hb[1], hw, hh] }, trolley: { file: 'assets/art/walk/trolley.webp', box: [tb[0], tb[1], tw, th] }, colleague, colleagueSafe, handsBox, plate: 'assets/art/walk/plate.webp' };
  index.walk = { plate: { derivedFrom: SCENES.s212_corridor, file: layers.plate }, hands: { derivedFrom: SCENES.s212_corridor, file: layers.hands.file }, trolley: { derivedFrom: SCENES.s212_warning, file: layers.trolley.file }, colleague: { derivedFrom: SCENES.s212_warning, file: colleague.file }, colleagueSafe: { derivedFrom: SCENES.s212_safe, file: colleagueSafe.file } };
  if (handsBox) index.walk.handsBox = { source: 'assets/art/supplied/hands_box.png (supplied separately, not in the Drive folder)', file: handsBox.file };
} else missing.push('2.1.2 corridor frames (walking layers not built)');
// ---- 7. vocabulary-word icons: trim the transparent margin, centre on a square, 512 px ----
const wordArt = {};
for (const [key, name] of Object.entries(WORD_PICS)) {
  const src = join(ROOT, 'assets/art/supplied/words', name);
  if (!existsSync(src)) { missing.push(`word picture ${name} (the code-drawn icon is used instead)`); continue; }
  const [iw, ih] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src]).toString().trim().split(',').map(Number);
  const px = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
  let x0 = iw, y0 = ih, x1 = 0, y1 = 0;
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) if (px[(y * iw + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, side = Math.round(Math.max(cw, ch) * 1.04);
  const out = key + '.webp';
  ff('-i', src, '-vf', `format=rgba,crop=${cw}:${ch}:${x0}:${y0},pad=${side}:${side}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,scale=512:512:flags=lanczos`, join(tmp, key + '.png'));
  webp(join(tmp, key + '.png'), join(outWords, out), ['-q', '90', '-alpha_q', '100']);
  wordArt[key] = 'assets/art/words/' + out;
  index.words[key] = { source: `assets/art/supplied/words/${name} (supplied separately, not in the Drive folder)`, file: wordArt[key] };
}
rmSync(tmp, { recursive: true, force: true });

writeFileSync(join(ROOT, 'src/content/art-layers.js'), `// GENERATED by tools/import-art.mjs — do not edit by hand.\n// Positions are in source pixels of the ${W}×${H} corridor frames.\nexport const WALK_ART = ${JSON.stringify(layers, null, 2)};\nexport const CARD_BG = ${JSON.stringify(cardBg, null, 2)};\n// Vocabulary-word icons, keyed by WORDS[].pictogram. A missing key falls back to the code-drawn icon.\nexport const WORD_ART = ${JSON.stringify(wordArt, null, 2)};\n`);
writeFileSync(join(ROOT, 'assets/art/index.json'), JSON.stringify(index, null, 2) + '\n');
const size = d => execFileSync('du', ['-sk', d]).toString().split('\t')[0];
console.log(`Scenes: ${Object.keys(index.scenes).length}/${Object.keys(SCENES).length} · cards: ${Object.keys(index.cards).length}/${Object.keys(CARDS).length} · walking layers: ${layers ? 'built' : 'NOT built'} · word icons: ${Object.keys(wordArt).length}/${Object.keys(WORD_PICS).length}`);
console.log(`assets/art is ${size(join(ROOT, 'assets/art'))} KB`);
if (missing.length) { console.log('Missing source files:'); for (const m of missing) console.log('  - ' + m); }
