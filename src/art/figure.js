// Parametric character rig (preview art). Every character is drawn from the same
// skeleton so identity (face, hair, clothes, lanyard) stays constant across screens
// while only the pose changes. Local space: feet on y = 0, facing +x in side view.

const rad = d => (d * Math.PI) / 180;
const pt = (p, len, deg) => [p[0] + len * Math.sin(rad(deg)), p[1] + len * Math.cos(rad(deg))];
const f = n => Math.round(n * 10) / 10;

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => {
    const v = (n >> s) & 255;
    const o = amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
    return Math.max(0, Math.min(255, Math.round(o)));
  };
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
}

// ---- Character identities (asset IDs: char_<id>) ---------------------------------
export const CHARS = {
  pic:     { name: 'Person in charge', skin: '#B97A4E', hair: '#8C8F96', hairStyle: 'short', shirt: '#F2F4F7', vest: '#566176', trousers: '#2F3A4D', shoes: '#22262E', lanyard: '#2563EB', glasses: true, moustache: '#8C8F96' },
  trolley: { name: 'Trolley colleague', skin: '#C08552', hair: '#1E1A18', hairStyle: 'short', shirt: '#3F78C9', trousers: '#CDB48C', shoes: '#4A3A2E', lanyard: '#1F9D57', stubble: true },
  pantry:  { name: 'Pantry colleague', skin: '#C99263', hair: '#231B17', hairStyle: 'bun', shirt: '#F3E9D2', apron: '#1F2A4A', trousers: '#3A4358', shoes: '#2A2E38', lanyard: '#D97706' },
  learner: { name: 'Learner', skin: '#C68B59', hair: '#2A201B', hairStyle: 'crop', shirt: '#1F8F86', trousers: '#39414F', shoes: '#F1F1EE', lanyard: '#F59E0B' },
  friend:  { name: 'Friend', skin: '#B5764A', hair: '#1D1917', hairStyle: 'wavy', shirt: '#C2504A', trousers: '#34507A', shoes: '#ECECEC' },
  workerA: { name: 'Colleague A', skin: '#C99263', hair: '#201A17', hairStyle: 'pony', shirt: '#E2A33C', trousers: '#3E4656', shoes: '#2A2E38', lanyard: '#2563EB' },
  workerB: { name: 'Colleague B', skin: '#A96D45', hair: '#1B1715', hairStyle: 'short', shirt: '#7A8F5A', trousers: '#4B4F58', shoes: '#2A2E38', lanyard: '#C93C37', beard: true },
  shopper: { name: 'Shopper', skin: '#BF8256', hair: '#241C18', hairStyle: 'long', shirt: '#8E5BA8', trousers: '#2F3F63', shoes: '#DDD6CC' },
  cook:    { name: 'Cook', skin: '#B97A4E', hair: '#1E1A18', hairStyle: 'short', shirt: '#F4F4F2', apron: '#7C8794', trousers: '#3A4050', shoes: '#22262E' },
  walker:  { name: 'Walker', skin: '#C99263', hair: '#1E1A18', hairStyle: 'short', shirt: '#4E7BA6', trousers: '#5A5148', shoes: '#2A2E38' },
  narrator:{ name: 'Narrator', skin: '#C99263', hair: '#3A2A22', hairStyle: 'long', shirt: '#D9785B', trousers: '#2F3A5A', shoes: '#2A2E38' },
  seated:  { name: 'Person needing help', skin: '#BF8256', hair: '#6F7278', hairStyle: 'short', shirt: '#B9C4A8', trousers: '#6A5F52', shoes: '#3A3028' }
};

// ---- Pose library ---------------------------------------------------------------
// arm: [shoulder, elbow]  leg: [hip, knee]   degrees, 0 = hanging straight down.
// side view: + = towards the facing direction. front view: + = outwards.
export const POSES = {
  stand:      { view: 'side', armN: [4, 8], armF: [-4, 8], legN: [3, 2], legF: [-3, 2] },
  standFront: { view: 'front', armN: [8, 6], armF: [8, 6], legN: [3, 0], legF: [3, 0] },
  talkFront:  { view: 'front', armN: [18, 95], armF: [8, 6], legN: [3, 0], legF: [3, 0] },
  pointFront: { view: 'front', armN: [62, 8], armF: [8, 6], legN: [3, 0], legF: [3, 0] },
  palmFront:  { view: 'front', armN: [28, 138], armF: [8, 6], legN: [3, 0], legF: [3, 0], palm: true, mouth: 'open', brows: 'up' },
  wave:       { view: 'front', armN: [30, 130], armF: [8, 6], legN: [3, 0], legF: [3, 0], palm: true, mouth: 'smile' },
  holdBoxFront: { view: 'front', armN: [20, -108], armF: [20, -108], legN: [3, 0], legF: [3, 0], hold: 'box' },
  walkA:      { view: 'side', armN: [-22, 14], armF: [24, 18], legN: [24, 4], legF: [-20, 22] },
  walkB:      { view: 'side', armN: [24, 18], armF: [-22, 14], legN: [-20, 22], legF: [24, 4] },
  slowWalk:   { view: 'side', armN: [-8, 20], armF: [12, 24], legN: [13, 3], legF: [-10, 10], head: 14 },
  run:        { view: 'side', lean: 16, armN: [-48, 80], armF: [50, 85], legN: [52, 30], legF: [-34, 70], lift: 10 },
  palmSide:   { view: 'side', armN: [84, 28], armF: [-4, 10], legN: [6, 2], legF: [-6, 2], palm: true, mouth: 'open', brows: 'up' },
  pointSide:  { view: 'side', armN: [78, 4], armF: [-4, 10], legN: [5, 2], legF: [-5, 2] },
  callOut:    { view: 'side', armN: [150, 20], armF: [-4, 10], legN: [5, 2], legF: [-5, 2], mouth: 'open', brows: 'up' },
  push:       { view: 'side', lean: 9, armN: [62, 24], armF: [58, 24], legN: [18, 4], legF: [-22, 20] },
  pushStop:   { view: 'side', lean: -6, armN: [64, 18], armF: [60, 18], legN: [22, 0], legF: [-6, 6], brows: 'up' },
  phone:      { view: 'side', armN: [22, 112], armF: [-4, 10], legN: [3, 2], legF: [-3, 2], head: 26, hold: 'phone' },
  phoneWalk:  { view: 'side', armN: [22, 112], armF: [12, 16], legN: [22, 4], legF: [-18, 20], head: 26, hold: 'phone' },
  photo:      { view: 'side', armN: [70, 50], armF: [62, 56], legN: [5, 2], legF: [-5, 2], hold: 'phoneUp' },
  reach:      { view: 'side', lean: 8, armN: [70, 10], armF: [-6, 12], legN: [8, 2], legF: [-8, 4] },
  reachLow:   { view: 'side', lean: 16, armN: [52, 8], armF: [-6, 12], legN: [8, 2], legF: [-8, 4] },
  pullBack:   { view: 'side', lean: -6, armN: [10, 140], armF: [-12, 30], legN: [2, 2], legF: [-10, 4], brows: 'up' },
  grip:       { view: 'side', lean: 6, armN: [58, 30], armF: [-6, 12], legN: [8, 2], legF: [-8, 4] },
  leanOver:   { view: 'side', lean: 34, head: 16, armN: [20, 30], armF: [10, 30], legN: [4, 2], legF: [-6, 4] },
  sit:        { view: 'side', armN: [38, 62], armF: [34, 62], legN: [84, 86], legF: [80, 84] },
  sitGround:  { view: 'side', lean: 4, head: 14, armN: [52, 26], armF: [44, 30], legN: [112, 122], legF: [104, 112], brows: 'worried', mouth: 'concern' },
  pickUp:     { view: 'side', lean: 52, head: 8, armN: [10, 6], armF: [2, 8], legN: [22, 40], legF: [-16, 44] },
  duck:       { view: 'side', lean: 38, head: 22, armN: [-6, 40], armF: [14, 40], legN: [30, 34], legF: [-22, 50] },
  jump:       { view: 'side', armN: [140, 20], armF: [150, 20], legN: [30, 60], legF: [-10, 70], lift: 46, brows: 'up' },
  kneel:      { view: 'side', lean: 12, armN: [58, 20], armF: [140, 30], legN: [82, 84], legF: [-8, 96], dy: -12, mouth: 'open' },
  stepDown:   { view: 'side', head: 30, armN: [48, 30], armF: [-8, 14], legN: [28, 6], legF: [-6, 30] },
  stepBlind:  { view: 'side', head: -22, armN: [-14, 14], armF: [16, 16], legN: [28, 6], legF: [-6, 30] },
  armsUp:     { view: 'side', lean: -4, head: -24, armN: [156, 12], armF: [148, 12], legN: [8, 4], legF: [-10, 6], brows: 'up', mouth: 'open' },
  lookUp:     { view: 'side', head: -24, armN: [4, 8], armF: [-4, 8], legN: [3, 2], legF: [-3, 2] },
  stepAway:   { view: 'side', lean: 8, armN: [-30, 30], armF: [34, 40], legN: [30, 6], legF: [-26, 26], brows: 'up' },
  bag:        { view: 'side', lean: 30, armN: [14, 6], armF: [-8, 12], legN: [14, 20], legF: [-12, 26], hold: 'bag' },
  cup:        { view: 'side', armN: [20, 100], armF: [-4, 8], legN: [3, 2], legF: [-3, 2], hold: 'cup' },
  cupWalk:    { view: 'side', armN: [20, 100], armF: [14, 16], legN: [22, 4], legF: [-18, 20], hold: 'cup' },
  stopShort:  { view: 'side', lean: -8, armN: [30, 60], armF: [-20, 30], legN: [20, 0], legF: [-8, 8], brows: 'up' },
  handOnChest:{ view: 'front', armN: [24, -150], armF: [8, 6], legN: [3, 0], legF: [3, 0], mouth: 'smile' },
  carryBox:   { view: 'side', armN: [40, 62], armF: [36, 62], legN: [3, 2], legF: [-3, 2], hold: 'box' }
};

const BASE = { view: 'side', lean: 0, head: 0, armN: [4, 8], armF: [-4, 8], legN: [3, 2], legF: [-3, 2], mouth: 'neutral', brows: 'neutral', lift: 0, dy: 0, palm: false, hold: null, blink: false };
const NUM_KEYS = ['lean', 'head', 'lift', 'dy'];
const ARR_KEYS = ['armN', 'armF', 'legN', 'legF'];

export function resolvePose(p) {
  if (typeof p === 'string') p = POSES[p] || POSES.stand;
  return { ...BASE, ...p };
}

export function lerpPose(a, b, t) {
  a = resolvePose(a); b = resolvePose(b);
  if (a.view !== b.view) return t < 0.5 ? a : b;
  const o = { ...(t < 0.5 ? a : b) };
  for (const k of NUM_KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
  for (const k of ARR_KEYS) o[k] = [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t];
  return o;
}

export function walkPose(phase, base = {}) {
  const s = Math.sin(phase), c = Math.cos(phase);
  return {
    ...base, view: 'side',
    armN: base.hold ? (POSES[base.holdPose] || POSES.cup).armN : [-22 * s, 14 + 4 * c],
    armF: [22 * s, 14 - 4 * c],
    legN: [24 * s, Math.max(2, 24 * c)],
    legF: [-24 * s, Math.max(2, -24 * c)],
    lift: Math.abs(c) * 3
  };
}

const line = (a, b, w, col) => `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const limb = (a, b, c, w1, w2, col) => `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke="${col}" stroke-width="${w1}" stroke-linecap="round" fill="none"/><path d="M${f(b[0])},${f(b[1])}L${f(c[0])},${f(c[1])}" stroke="${col}" stroke-width="${w2}" stroke-linecap="round" fill="none"/>`;

function heldItem(kind, h, dir = 1) {
  const [x, y] = h;
  if (kind === 'phone') return `<rect x="${f(x - 2)}" y="${f(y - 26)}" width="13" height="26" rx="3" fill="#20242C" transform="rotate(${18 * dir} ${f(x)} ${f(y)})"/><rect x="${f(x)}" y="${f(y - 23)}" width="9" height="19" rx="1.5" fill="#8FD3F4" transform="rotate(${18 * dir} ${f(x)} ${f(y)})"/>`;
  if (kind === 'phoneUp') return `<rect x="${f(x - 4)}" y="${f(y - 34)}" width="15" height="30" rx="3" fill="#20242C"/><circle cx="${f(x + 8)}" cy="${f(y - 28)}" r="2.4" fill="#8FD3F4"/>`;
  if (kind === 'cup') return `<path d="M${f(x - 9)},${f(y - 22)}h20l-3,24h-14z" fill="#FFFFFF" stroke="#D6DBE2" stroke-width="1.5"/><path d="M${f(x + 11)},${f(y - 16)}q10,2 1,12" fill="none" stroke="#D6DBE2" stroke-width="3"/>`;
  if (kind === 'bag') return `<path d="M${f(x - 6)},${f(y)}q8,-22 16,0" fill="none" stroke="#5B4636" stroke-width="4"/><rect x="${f(x - 22)}" y="${f(y)}" width="48" height="40" rx="7" fill="#8A6A4F"/><rect x="${f(x - 22)}" y="${f(y + 8)}" width="48" height="6" fill="#6F543E"/>`;
  if (kind === 'box') return boxSVG(x - 38, y - 44, 76, 58);
  return '';
}

export function boxSVG(x, y, w, h) {
  return `<g><rect x="${f(x)}" y="${f(y)}" width="${w}" height="${h}" rx="4" fill="#C99A63"/><rect x="${f(x)}" y="${f(y)}" width="${w}" height="${f(h * 0.22)}" rx="4" fill="#D8AD78"/><rect x="${f(x + w * 0.42)}" y="${f(y)}" width="${f(w * 0.16)}" height="${h}" fill="#E9D3AE" opacity=".8"/><rect x="${f(x)}" y="${f(y + h - 6)}" width="${w}" height="6" rx="3" fill="#A97C48" opacity=".6"/></g>`;
}

function hairSide(c) {
  const h = c.hair, st = c.hairStyle;
  let back = '', top = '';
  if (st === 'bun') back = `<circle cx="-34" cy="-18" r="15" fill="${h}"/>`;
  if (st === 'pony') back = `<path d="M-30,-14q-26,10 -18,52q10,-22 22,-34z" fill="${h}"/>`;
  if (st === 'long') back = `<path d="M-34,-10q-12,40 -2,62h26v-50z" fill="${h}"/>`;
  if (st === 'wavy') back = `<path d="M-35,-6q-8,22 2,34l10,-10z" fill="${h}"/>`;
  // cap of hair: forehead → crown → nape
  const fringe = st === 'crop' ? 'Q22,-30 30,-18' : st === 'wavy' ? 'Q18,-26 31,-20' : 'Q20,-27 29,-21';
  top = `<path d="M29,-21Q31,-44 2,-44Q-40,-44 -38,-2Q-37,12 -30,20Q-27,6 -22,-2Q-12,-10 -6,-22${fringe.replace('Q', ' Q')}Z" fill="${h}"/>`;
  if (st === 'short' || st === 'crop') top += `<path d="M-22,-2q4,-10 12,-14" stroke="${shade(h, 0.25)}" stroke-width="2" fill="none" opacity=".5"/>`;
  return { back, top };
}

function faceBits(c, p, front) {
  const brow = p.brows === 'up' ? -5 : p.brows === 'worried' ? -3 : 0;
  const dark = '#2A1D16';
  let s = '';
  const eye = (x, y) => p.blink
    ? `<path d="M${x - 5},${y}q5,3 10,0" stroke="${dark}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="${y}" rx="5.6" ry="6.4" fill="#fff"/><circle cx="${x + (front ? 0 : 1.6)}" cy="${y + 0.6}" r="3.6" fill="${dark}"/><circle cx="${x + (front ? 1.2 : 2.8)}" cy="${y - 1}" r="1.1" fill="#fff"/>`;
  if (front) {
    s += eye(-13, -3) + eye(13, -3);
    const tilt = p.brows === 'worried' ? 3 : 0;
    s += `<path d="M-20,${-14 + brow + tilt}q7,${-4 - tilt} 13,${-1 - tilt}" stroke="${shade(c.hair, -0.1)}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20,${-14 + brow + tilt}q-7,${-4 - tilt} -13,${-1 - tilt}" stroke="${shade(c.hair, -0.1)}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M-2,4q2,5 5,1" stroke="${shade(c.skin, -0.25)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    if (c.glasses) s += `<g fill="none" stroke="#3A4250" stroke-width="2"><rect x="-22" y="-11" width="18" height="15" rx="5"/><rect x="4" y="-11" width="18" height="15" rx="5"/><path d="M-4,-4h8"/></g>`;
    if (c.moustache) s += `<path d="M-10,12q10,-6 20,0q-10,3 -20,0z" fill="${c.moustache}"/>`;
    if (c.stubble || c.beard) s += `<path d="M-30,6q4,34 30,34q26,0 30,-34q-8,22 -30,22q-22,0 -30,-22z" fill="${c.hair}" opacity="${c.beard ? 0.9 : 0.22}"/>`;
    const my = 19;
    if (p.mouth === 'open') s += `<ellipse cx="0" cy="${my + 1}" rx="7" ry="6" fill="#5A2420"/><path d="M-5,${my + 4}q5,3 10,0" fill="#C9605A"/>`;
    else if (p.mouth === 'smile') s += `<path d="M-9,${my - 2}q9,9 18,0" stroke="#5A2420" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    else if (p.mouth === 'concern') s += `<ellipse cx="0" cy="${my}" rx="4" ry="3.4" fill="#5A2420"/>`;
    else s += `<path d="M-7,${my}q7,3 14,0" stroke="#5A2420" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  } else {
    s += eye(17, -3);
    const tilt = p.brows === 'worried' ? 3 : 0;
    s += `<path d="M10,${-14 + brow + tilt}q8,${-4 - tilt} 14,0" stroke="${shade(c.hair, -0.1)}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M31,-2q10,8 1,13" fill="${c.skin}" stroke="${shade(c.skin, -0.18)}" stroke-width="1.2"/>`;
    if (c.glasses) s += `<g fill="none" stroke="#3A4250" stroke-width="2"><rect x="8" y="-11" width="17" height="15" rx="5"/><path d="M8,-5h-30"/></g>`;
    if (c.moustache) s += `<path d="M18,13q9,-4 14,1q-8,3 -14,-1z" fill="${c.moustache}"/>`;
    if (c.stubble || c.beard) s += `<path d="M-14,14q10,26 34,22q10,-6 8,-18q-8,14 -22,10q-12,-4 -20,-14z" fill="${c.hair}" opacity="${c.beard ? 0.9 : 0.22}"/>`;
    const mx = 22, my = 20;
    if (p.mouth === 'open') s += `<ellipse cx="${mx + 3}" cy="${my + 1}" rx="6" ry="6" fill="#5A2420"/>`;
    else if (p.mouth === 'smile') s += `<path d="M${mx - 5},${my - 2}q8,7 12,-2" stroke="#5A2420" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    else if (p.mouth === 'concern') s += `<ellipse cx="${mx + 3}" cy="${my}" rx="3.4" ry="3.2" fill="#5A2420"/>`;
    else s += `<path d="M${mx - 4},${my}q6,2 10,-1" stroke="#5A2420" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}

function headSide(c, p) {
  const { back, top } = hairSide(c);
  return `${back}<ellipse cx="0" cy="0" rx="34" ry="37" fill="${c.skin}"/><ellipse cx="0" cy="0" rx="34" ry="37" fill="url(#figShade)"/><ellipse cx="-8" cy="4" rx="5.5" ry="8.5" fill="${shade(c.skin, -0.14)}"/>${faceBits(c, p, false)}${top}`;
}

function headFront(c, p) {
  const h = c.hair, st = c.hairStyle;
  let back = '';
  if (st === 'bun') back = `<circle cx="0" cy="-42" r="15" fill="${h}"/>`;
  if (st === 'long') back = `<path d="M-38,-8q-8,50 4,66h68q12,-16 4,-66z" fill="${h}"/>`;
  if (st === 'pony') back = `<path d="M26,-20q26,14 16,58q-10,-24 -20,-34z" fill="${h}"/>`;
  if (st === 'wavy') back = `<path d="M-38,-8q-6,24 2,34h72q8,-10 2,-34z" fill="${h}"/>`;
  const part = st === 'crop' || st === 'wavy' ? 'Q-8,-20 -30,-14' : 'Q-2,-24 -30,-16';
  const top = `<path d="M-36,-4Q-40,-46 0,-45Q40,-46 36,-4Q34,-18 24,-24${part.replace('Q', ' Q')}Q-34,-12 -36,-4Z" fill="${h}"/>`;
  return `${back}<ellipse cx="-34" cy="2" rx="5" ry="8" fill="${shade(c.skin, -0.12)}"/><ellipse cx="34" cy="2" rx="5" ry="8" fill="${shade(c.skin, -0.12)}"/><ellipse cx="0" cy="0" rx="34" ry="37" fill="${c.skin}"/><ellipse cx="0" cy="0" rx="34" ry="37" fill="url(#figShade)"/>${faceBits(c, p, true)}${top}`;
}

function shoe(foot, dir, col, ang = 0) {
  const [x, y] = foot;
  return `<path d="M${f(x - 13)},${f(y + 9)}v-9q0,-7 9,-7h10q16,3 20,13v3z" fill="${col}" transform="rotate(${f(ang)} ${f(x)} ${f(y)})${dir < 0 ? ` translate(${f(2 * x)},0) scale(-1,1)` : ''}"/>`;
}

function palmSVG(h, skin, up = true) {
  const [x, y] = h;
  return `<g transform="translate(${f(x)},${f(y)})"><rect x="-12" y="-30" width="24" height="34" rx="9" fill="${skin}"/><path d="M-5,-27v14M1,-28v15M7,-26v14" stroke="${shade(skin, -0.2)}" stroke-width="1.6" stroke-linecap="round"/><rect x="-19" y="-14" width="10" height="16" rx="5" fill="${skin}"/></g>`;
}

// Returns the SVG markup for one character in the given pose.
export function figure(charId, pose) {
  const c = CHARS[charId] || CHARS.learner;
  const p = resolvePose(pose);
  return p.view === 'front' ? frontFigure(c, p) : sideFigure(c, p);
}

function sideFigure(c, p) {
  const TH = 86, SH = 84, UA = 58, FA = 54, TORSO = 122;
  const legPts = ([h, k]) => { const knee = pt([0, 0], TH, h); const foot = pt(knee, SH, h - k); return { knee, foot }; };
  const ln = legPts(p.legN), lf = legPts(p.legF);
  const hipY = -(Math.max(ln.foot[1], lf.foot[1]) + 9) - p.lift + p.dy;
  const H = [0, hipY];
  const off = q => [q[0] + H[0], q[1] + H[1]];
  const S = pt(H, TORSO - 14, 180 - p.lean);
  const N = pt(H, TORSO, 180 - p.lean);
  const HC = pt(N, 34, 180 - p.lean - p.head * 0.4);
  const arm = ([a, e], dx) => { const sh = [S[0] + dx, S[1]]; const el = pt(sh, UA, a); const hd = pt(el, FA, a + e); return { sh, el, hd }; };
  const an = arm(p.armN, 2), af = arm(p.armF, -2);
  const far = col => shade(col, -0.16);
  const sleeve = c.vest ? c.shirt : c.shirt;
  let s = `<ellipse cx="0" cy="2" rx="62" ry="11" fill="#1B2430" opacity=".16"/>`;
  // far arm
  s += limb(af.sh, af.el, af.hd, 23, 21, far(sleeve)) + `<circle cx="${f(af.hd[0])}" cy="${f(af.hd[1])}" r="11.5" fill="${far(c.skin)}"/>`;
  // far leg, near leg
  s += limb(H, off(lf.knee), off(lf.foot), 30, 25, far(c.trousers)) + shoe(off(lf.foot), 1, far(c.shoes), -(p.legF[0] - p.legF[1]) * 0.35);
  s += limb(H, off(ln.knee), off(ln.foot), 31, 26, c.trousers) + shoe(off(ln.foot), 1, c.shoes, -(p.legN[0] - p.legN[1]) * 0.35);
  // torso
  const T0 = pt(H, 14, 180 - p.lean), T1 = pt(H, TORSO - 30, 180 - p.lean);
  s += `<circle cx="${f(H[0])}" cy="${f(H[1])}" r="17" fill="${c.trousers}"/>`;
  s += line(T0, T1, 62, c.vest || c.shirt);
  if (c.vest) { const v0 = pt(T0, 6, 90), v1 = pt(T1, 16, 90); s += line(v0, v1, 28, c.shirt); }
  if (c.apron) { const a0 = pt(pt(H, 2, 180 - p.lean), 15, 90 - p.lean), a1 = pt(pt(H, TORSO - 44, 180 - p.lean), 15, 90 - p.lean); s += line(a0, a1, 34, c.apron); const a2 = pt(a0, 40, -p.lean * 0.3); s += line(a0, a2, 34, c.apron); }
  if (c.lanyard) { const l0 = pt(N, 6, 90 - p.lean), l1 = pt(l0, 52, 8 - p.lean * 0.2); s += line(l0, l1, 3.5, c.lanyard) + `<rect x="${f(l1[0] - 9)}" y="${f(l1[1])}" width="18" height="23" rx="3" fill="#fff" stroke="${c.lanyard}" stroke-width="2"/><rect x="${f(l1[0] - 5)}" y="${f(l1[1] + 5)}" width="10" height="7" rx="1.5" fill="${shade(c.lanyard, 0.5)}"/>`; }
  // neck + head
  s += line(pt(N, -8, 180 - p.lean), pt(N, 10, 180 - p.lean), 19, shade(c.skin, -0.1));
  s += `<g transform="translate(${f(HC[0])},${f(HC[1])}) rotate(${f(p.lean * 0.5 + p.head)})">${headSide(c, p)}</g>`;
  // near arm
  if (p.hold === 'box') s += heldItem('box', [(an.hd[0] + af.hd[0]) / 2 + 14, an.hd[1] + 14]);
  s += limb(an.sh, an.el, an.hd, 24, 22, sleeve);
  s += p.palm ? palmSVG(an.hd, c.skin) : `<circle cx="${f(an.hd[0])}" cy="${f(an.hd[1])}" r="12" fill="${c.skin}"/>`;
  if (p.hold && p.hold !== 'box') s += heldItem(p.hold, an.hd);
  return s;
}

function frontFigure(c, p) {
  const TH = 86, SH = 84, UA = 58, FA = 54, TORSO = 122;
  const hipY = -(TH + SH + 9) - p.lift + p.dy;
  const H = [0, hipY];
  const S = [0, hipY - (TORSO - 14)];
  const N = [0, hipY - TORSO];
  const HC = [0, N[1] - 34];
  // screen-right arm = "near" arm (armN), screen-left = armF
  const arm = ([a, e], sx) => { const sh = [sx * 37, S[1]]; const el = pt(sh, UA, sx * a); const hd = pt(el, FA, sx * (a + e)); return { sh, el, hd }; };
  const an = arm(p.armN, 1), af = arm(p.armF, -1);
  const leg = ([h], sx) => { const hip = [sx * 17, hipY]; const knee = pt(hip, TH, sx * h); const foot = pt(knee, SH, sx * h * 0.4); return { hip, knee, foot }; };
  const ln = leg(p.legN, 1), lf = leg(p.legF, -1);
  let s = `<ellipse cx="0" cy="2" rx="66" ry="11" fill="#1B2430" opacity=".16"/>`;
  for (const l of [lf, ln]) {
    s += limb(l.hip, l.knee, l.foot, 31, 26, c.trousers);
    s += `<path d="M${f(l.foot[0] - 15)},${f(l.foot[1] + 9)}v-7q0,-9 15,-9q15,0 15,9v7z" fill="${c.shoes}"/>`;
  }
  s += `<rect x="-33" y="${f(hipY - 14)}" width="66" height="30" rx="14" fill="${c.trousers}"/>`;
  s += `<path d="M-37,${f(S[1] + 6)}q0,-22 22,-22h30q22,0 22,22v${TORSO - 36}q0,12 -12,12h-50q-12,0 -12,-12z" fill="${c.vest || c.shirt}"/>`;
  s += `<path d="M-37,${f(S[1] + 6)}q0,-22 22,-22h30q22,0 22,22v${TORSO - 36}q0,12 -12,12h-50q-12,0 -12,-12z" fill="url(#figBody)"/>`;
  if (c.vest) s += `<path d="M-12,${f(S[1] - 16)}h24l-4,${TORSO - 14}h-16z" fill="${c.shirt}"/>`;
  if (c.apron) s += `<path d="M-22,${f(S[1] + 12)}h44v${TORSO + 10}q0,8 -8,8h-28q-8,0 -8,-8z" fill="${c.apron}"/><path d="M-22,${f(S[1] + 14)}L-12,${f(S[1] - 16)}M22,${f(S[1] + 14)}L12,${f(S[1] - 16)}" stroke="${c.apron}" stroke-width="5"/>`;
  if (c.lanyard) s += `<path d="M-13,${f(N[1] + 4)}L0,${f(N[1] + 52)}L13,${f(N[1] + 4)}" stroke="${c.lanyard}" stroke-width="3.5" fill="none"/><rect x="-10" y="${f(N[1] + 52)}" width="20" height="25" rx="3" fill="#fff" stroke="${c.lanyard}" stroke-width="2"/><rect x="-6" y="${f(N[1] + 58)}" width="12" height="8" rx="1.5" fill="${shade(c.lanyard, 0.5)}"/>`;
  s += `<rect x="-10" y="${f(N[1] - 8)}" width="20" height="20" rx="8" fill="${shade(c.skin, -0.1)}"/>`;
  s += `<g transform="translate(0,${f(HC[1])}) rotate(${f(p.head * 0.3)})">${headFront(c, p)}</g>`;
  if (p.hold === 'box') s += heldItem('box', [0, an.hd[1] + 22]);
  for (const [a, isN] of [[af, false], [an, true]]) {
    s += limb(a.sh, a.el, a.hd, 24, 22, c.shirt);
    s += (isN && p.palm) ? palmSVG(a.hd, c.skin) : `<circle cx="${f(a.hd[0])}" cy="${f(a.hd[1])}" r="12" fill="${c.skin}"/>`;
  }
  if (p.hold && p.hold !== 'box') s += heldItem(p.hold, an.hd);
  return s;
}

// Shared gradients used by every figure. Injected once into the document.
export const FIGURE_DEFS = `
<radialGradient id="figShade" cx=".62" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1d0c" stop-opacity=".2"/></radialGradient>
<linearGradient id="figBody" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>`;
