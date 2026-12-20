// Scene backgrounds (preview art), authored on a 1920×1080 canvas.
// Floor line sits at y = 800 for interiors so characters and props share anchors.
import { boxSVG } from './figure.js';

const R = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const room = (wallA, wallB, floorA, floorB, fy = 800) =>
  `<defs><linearGradient id="w${wallA.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wallA}"/><stop offset="1" stop-color="${wallB}"/></linearGradient><linearGradient id="f${floorA.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${floorA}"/><stop offset="1" stop-color="${floorB}"/></linearGradient></defs>` +
  R(0, 0, 1920, fy, `url(#w${wallA.slice(1)})`) + R(0, fy, 1920, 1080 - fy, `url(#f${floorA.slice(1)})`) + R(0, fy - 14, 1920, 14, '#fff', 0, 'opacity=".55"');
const tiles = (fy = 800, col = '#000', op = 0.06) => {
  let s = `<g stroke="${col}" stroke-opacity="${op}" stroke-width="3">`;
  for (let i = -6; i <= 18; i++) s += `<path d="M${960 + (i - 6) * 150},${fy}L${960 + (i - 6) * 330},1080"/>`;
  for (const y of [fy + 40, fy + 100, fy + 180]) s += `<path d="M0,${y}H1920"/>`;
  return s + '</g>';
};
const door = (x, w = 230, h = 520, col = '#C9A27A', fy = 800) => R(x - 14, fy - h - 14, w + 28, h + 14, '#fff', 6, 'opacity=".7"') + R(x, fy - h, w, h, col, 4) + R(x + 18, fy - h + 20, w - 36, h * 0.42, '#000', 4, 'opacity=".07"') + R(x + 18, fy - h * 0.5, w - 36, h * 0.44, '#000', 4, 'opacity=".07"') + `<circle cx="${x + w - 30}" cy="${fy - h * 0.48}" r="9" fill="#E9EDF1"/>`;
const windowPane = (x, y, w, h) => R(x - 10, y - 10, w + 20, h + 20, '#fff', 10) + R(x, y, w, h, '#CFE9F7', 4) + `<path d="M${x},${y + h * 0.62}q${w * 0.25},-${h * 0.2} ${w * 0.5},-${h * 0.06}t${w * 0.5},-${h * 0.1}V${y + h}H${x}z" fill="#A9D7B5" opacity=".8"/><path d="M${x + w / 2},${y}V${y + h}M${x},${y + h / 2}H${x + w}" stroke="#fff" stroke-width="8"/>`;
const plant = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,-70C-60,-130 -70,-200 -30,-250C-20,-190 0,-130 0,-70C10,-150 40,-220 80,-240C80,-170 50,-110 0,-70C-10,-150 -10,-250 10,-300C40,-230 30,-140 0,-70" fill="#3E9B6E"/><path d="M-36,-80h72l-10,80h-52z" fill="#E7DCCB"/><rect x="-40" y="-84" width="80" height="14" rx="6" fill="#D6C8B2"/></g>`;
const light = (x, w = 200) => R(x - w / 2, 0, w, 16, '#fff', 8) + `<path d="M${x - w / 2},16h${w}l60,150h-${w + 120}z" fill="#fff" opacity=".12"/>`;
const frame = (x, y, w, h, c) => R(x, y, w, h, '#fff', 6) + R(x + 10, y + 10, w - 20, h - 20, c, 3);

export const BACKGROUNDS = {
  // bg_reception — PIC and supply-box space
  reception: () => room('#E9F0F2', '#DCE7EA', '#CCD5DB', '#B8C3CB') + tiles() +
    R(620, 150, 700, 650, '#1F8F86', 0, 'opacity=".14"') + windowPane(110, 210, 360, 380) +
    `<g transform="translate(970,330)"><circle r="78" fill="#fff"/><circle r="66" fill="none" stroke="#1F8F86" stroke-width="10"/><path d="M0,0L-34,-22M0,0L-2,-52" stroke="#243746" stroke-width="7" stroke-linecap="round"/><circle r="6" fill="#243746"/></g>` +
    R(1250, 560, 620, 240, '#C9A27A', 10) + R(1230, 536, 660, 34, '#F4F6F8', 10) + R(1250, 600, 620, 12, '#000', 0, 'opacity=".08"') +
    R(1560, 440, 150, 96, '#2B303A', 8) + R(1570, 450, 130, 76, '#8FD3F4', 4) + plant(1180, 800, 1) + plant(560, 800, 0.8) + light(480) + light(1300),
  // bg_corridor_side — long wall, doors, store room at far right
  corridorSide: () => room('#E9EEF0', '#DCE4E8', '#C9D2D9', '#B4C0C9') + tiles() +
    R(0, 640, 1920, 26, '#1F8F86', 0, 'opacity=".5"') + door(170) + door(820, 230, 520, '#C9A27A') + door(1560, 250, 520, '#8FA4B8') +
    `<g transform="translate(1685,220)">${R(-56, -40, 112, 80, '#fff', 10)}<g transform="translate(-28,-22) scale(.5)">${boxSVG(0, 0, 110, 88)}</g></g>` +
    frame(500, 300, 200, 150, '#BFD9D5') + frame(1180, 300, 240, 150, '#E7D9BE') + light(360) + light(960) + light(1560),
  // bg_desk — workstation, quiet learning / reading
  desk: () => room('#EEF2F1', '#E2E9E8', '#CFC6B8', '#BDB3A3') + windowPane(140, 170, 420, 400) +
    R(1260, 170, 520, 22, '#B98A5C', 6) + R(1260, 360, 520, 22, '#B98A5C', 6) +
    [1290, 1340, 1392, 1450, 1640, 1700].map((x, i) => R(x, 170 - 120 + (i % 3) * 8, 42, 120 - (i % 3) * 8, ['#3D7A8A', '#D98E5A', '#6C8F5E', '#8D6CA6', '#C9A24B', '#4E6F9E'][i], 4)).join('') +
    plant(1560, 360, 0.55) + R(1300, 250, 130, 110, '#E7DCCB', 8) +
    R(380, 640, 1160, 30, '#C79A68', 8) + R(420, 670, 28, 250, '#A57C50') + R(1470, 670, 28, 250, '#A57C50') + R(1040, 670, 420, 180, '#B98A5C', 6) + R(1066, 700, 368, 54, '#000', 6, 'opacity=".08"') + R(1066, 772, 368, 54, '#000', 6, 'opacity=".08"') +
    R(640, 400, 380, 220, '#2B303A', 12) + R(654, 414, 352, 192, '#DCEEF7', 6) + R(810, 620, 40, 20, '#59616E') + R(730, 630, 200, 12, '#59616E', 6) + R(520, 610, 96, 30, '#fff', 6) +
    `<path d="M1180,640v-70q0,-14 14,-14h60" fill="none" stroke="#59616E" stroke-width="9" stroke-linecap="round"/><path d="M1250,556l40,-30l26,26l-36,22z" fill="#F1C453"/>` + light(960, 260),
  // bg_pantry — shared environment for wet-floor pair and speaking
  pantry: () => room('#EAF1F0', '#DDE8E6', '#D5DADF', '#C1C9D0') + tiles(800, '#000', 0.08) +
    R(760, 150, 1100, 210, '#2A9D8F', 8) + [770, 1042, 1314, 1586].map(x => R(x + 8, 162, 256, 186, '#000', 6, 'opacity=".08"') + `<circle cx="${x + 240}" cy="330" r="7" fill="#E9EDF1"/>`).join('') +
    R(760, 560, 1100, 240, '#F4F6F8', 6) + R(740, 536, 1140, 30, '#8D99A6', 8) + [780, 1050, 1320, 1590].map(x => R(x, 590, 250, 190, '#000', 6, 'opacity=".05"')).join('') +
    R(1180, 500, 220, 36, '#C3CCD6', 8) + `<path d="M1290,500v-60q0,-22 22,-22h18" fill="none" stroke="#8D99A6" stroke-width="10" stroke-linecap="round"/>` +
    R(880, 440, 70, 96, '#E9EDF1', 12) + R(1500, 470, 110, 66, '#2B303A', 8) + `<circle cx="1640" cy="512" r="24" fill="#E7DCCB"/><circle cx="1700" cy="512" r="24" fill="#E7DCCB"/>` +
    R(90, 250, 330, 550, '#fff', 6, 'opacity=".6"') + R(110, 270, 290, 530, '#C7D3DA', 4) + R(110, 270, 290, 530, '#000', 4, 'opacity=".05"') + light(600) + light(1300),
  // bg_doorway — step and (separately layered) low beam
  doorway: () => room('#ECEFF1', '#DFE5E8', '#CBD2D8', '#B7C1C9') + tiles() +
    R(760, 180, 520, 620, '#fff', 8) + R(784, 204, 472, 596, '#AEBBC6') + R(784, 204, 472, 596, 'url(#f' + 'CBD2D8' + ')', 0, 'opacity=".5"') + R(784, 660, 472, 140, '#9AA7B3') +
    frame(280, 320, 220, 160, '#BFD9D5') + plant(1500, 800, 0.9) + R(0, 640, 760, 22, '#1F8F86', 0, 'opacity=".4"') + R(1280, 640, 640, 22, '#1F8F86', 0, 'opacity=".4"') + light(420) + light(1600),
  // bg_storage — high shelving, room to step away
  storage: () => room('#E6EAEE', '#D7DEE4', '#C3C9CF', '#ACB5BD') + tiles(800, '#000', 0.08) +
    R(0, 120, 1920, 16, '#B8C1CC') + door(120, 240, 520, '#8FA4B8') +
    `<g opacity=".55" transform="translate(1680,800)"><rect x="-150" y="-560" width="14" height="560" fill="#6B7686"/><rect x="136" y="-560" width="14" height="560" fill="#6B7686"/>${[-540, -360, -180].map(y => `<rect x="-160" y="${y}" width="320" height="14" fill="#7E8998"/>`).join('')}${boxSVG(-120, -270, 110, 90)}${boxSVG(10, -450, 110, 90)}${boxSVG(-110, -90, 120, 90)}</g>` + light(500) + light(1200),
  // bg_road — road edge, traffic lane
  road: () => `<defs><linearGradient id="skyR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE1F4"/><stop offset="1" stop-color="#EAF4F8"/></linearGradient></defs>` + R(0, 0, 1920, 620, 'url(#skyR)') +
    [[60, 260, 260, '#C9D3DA'], [340, 200, 300, '#D9CFC2'], [680, 300, 240, '#C5CFD8'], [960, 230, 320, '#DDD3C4'], [1320, 280, 260, '#CBD5DC'], [1610, 210, 300, '#D6CCBF']].map(([x, y, w, c]) => R(x, y, w, 620 - y, c, 6) + Array.from({ length: 3 }, (_, i) => R(x + 30 + i * ((w - 60) / 3), y + 40, (w - 100) / 3, 50, '#fff', 4, 'opacity=".55"') + R(x + 30 + i * ((w - 60) / 3), y + 130, (w - 100) / 3, 50, '#fff', 4, 'opacity=".55"')).join('')).join('') +
    R(0, 560, 1920, 60, '#BFC7CE') + R(0, 620, 1920, 250, '#5E6672') + `<path d="M0,742H1920" stroke="#fff" stroke-width="10" stroke-dasharray="110 90" opacity=".85"/>` +
    R(0, 870, 1920, 26, '#E3E6EA') + R(0, 896, 1920, 184, '#C9CED5') + `<g stroke="#000" stroke-opacity=".07" stroke-width="3">${[200, 520, 840, 1160, 1480, 1800].map(x => `<path d="M${x},896L${x - 40},1080"/>`).join('')}</g>`,
  // bg_market — market lane with stalls
  market: () => `<defs><linearGradient id="skyM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E3C5"/><stop offset="1" stop-color="#F9F1E4"/></linearGradient></defs>` + R(0, 0, 1920, 800, 'url(#skyM)') + R(0, 760, 1920, 320, '#CDBFA9') +
    [[40, '#D9534F'], [520, '#2A9D8F'], [1000, '#E9A23B'], [1480, '#5B7DB1']].map(([x, c]) => R(x + 20, 330, 14, 430, '#7A5A3C') + R(x + 386, 330, 14, 430, '#7A5A3C') + `<path d="M${x - 10},330h440l-30,-90h-380z" fill="${c}"/><path d="M${x - 10},330h440v30q-36,26 -73,0q-37,26 -73,0q-37,26 -74,0q-37,26 -73,0q-37,26 -74,0q-36,26 -73,0z" fill="#fff" opacity=".9"/>` + R(x + 10, 600, 400, 170, '#A9825A', 8) + Array.from({ length: 6 }, (_, i) => `<circle cx="${x + 50 + i * 64}" cy="${592 - (i % 2) * 10}" r="30" fill="${['#E07A3A', '#7FB069', '#D9534F', '#E9C46A', '#8E5BA8', '#7FB069'][i]}"/>`).join('')).join('') +
    `<path d="M0,170Q480,230 960,170T1920,170" fill="none" stroke="#7A5A3C" stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${80 + i * 160}" cy="${196 + (i % 2) * 8}" r="12" fill="#FFE9A8"/>`).join('')}` +
    `<g stroke="#000" stroke-opacity=".06" stroke-width="3"><path d="M0,860H1920M0,960H1920"/></g>`,
  // bg_kitchen — stove and worktop (pan is a separate prop)
  kitchen: () => room('#F1EDE6', '#E8E2D8', '#D2CBC0', '#BEB5A8') +
    `<g stroke="#000" stroke-opacity=".05" stroke-width="3">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 160},250V560"/>`).join('')}<path d="M0,350H1920M0,455H1920"/></g>` +
    R(0, 110, 1920, 140, '#C79A68') + [40, 520, 1000, 1480].map(x => R(x, 120, 440, 120, '#000', 6, 'opacity=".07"')).join('') +
    R(0, 560, 1920, 40, '#7D8792') + R(0, 600, 1920, 200, '#E9E3D9') + [40, 520, 1480].map(x => R(x, 620, 440, 160, '#000', 6, 'opacity=".05"')).join('') +
    R(1000, 548, 440, 252, '#3A4250', 6) + R(1020, 540, 400, 24, '#22262E', 6) + [1090, 1220, 1350].map(x => `<circle cx="${x}" cy="640" r="18" fill="#C3CCD6"/>`).join('') + R(1040, 690, 360, 96, '#1F2329', 8) +
    `<g transform="translate(330,420)"><path d="M-200,0H200" stroke="#7D8792" stroke-width="8"/><path d="M-150,0v70M-150,70a18,26 0 1 0 .1,0" fill="none" stroke="#8D99A6" stroke-width="8"/><path d="M-60,0v110" stroke="#8D99A6" stroke-width="8"/><ellipse cx="-60" cy="130" rx="20" ry="30" fill="#8D99A6"/><path d="M40,0v60l-18,60h36l-18,-60" fill="#8D99A6" stroke="#8D99A6" stroke-width="6"/></g>` + light(700, 240),
  // bg_home — passage with low beam area (beam is a separate prop)
  home: () => room('#F4E9DA', '#EBDDCA', '#C9A47A', '#B38D62') +
    `<g stroke="#000" stroke-opacity=".08" stroke-width="3">${Array.from({ length: 9 }, (_, i) => `<path d="M0,${830 + i * 30}H1920"/>`).join('')}</g>` +
    R(0, 700, 1920, 100, '#fff', 0, 'opacity=".35"') + frame(200, 300, 180, 220, '#D9A679') + frame(430, 340, 140, 140, '#A9C4B7') + door(1500, 240, 540, '#A8774D') +
    R(880, 150, 340, 650, '#E3D3BD') + R(900, 170, 300, 630, '#D2BFA4') + `<path d="M900,800V170h300" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="20"/>` + plant(700, 800, 0.85),
  // bg_street — footpath with shopfronts
  street: () => `<defs><linearGradient id="skyS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9E6F5"/><stop offset="1" stop-color="#EEF6F9"/></linearGradient></defs>` + R(0, 0, 1920, 800, 'url(#skyS)') +
    [[0, '#E3D5C3', '#C2504A'], [640, '#D5DEE4', '#2A9D8F'], [1280, '#E6DAC8', '#5B7DB1']].map(([x, c, a]) => R(x, 120, 640, 640, c) + R(x + 60, 420, 520, 340, '#fff', 8, 'opacity=".5"') + R(x + 80, 440, 300, 320, '#BFDCEA', 4) + R(x + 410, 440, 150, 320, '#8D6B4B', 4) + `<path d="M${x + 30},420h580l-24,-70h-532z" fill="${a}"/>` + R(x + 90, 170, 150, 130, '#fff', 6, 'opacity=".6"') + R(x + 400, 170, 150, 130, '#fff', 6, 'opacity=".6"')).join('') +
    R(0, 760, 1920, 200, '#CFD4DA') + `<g stroke="#000" stroke-opacity=".07" stroke-width="3">${[160, 480, 800, 1120, 1440, 1760].map(x => `<path d="M${x},760L${x - 50},960"/>`).join('')}<path d="M0,850H1920"/></g>` + R(0, 960, 1920, 22, '#E6E9EC') + R(0, 982, 1920, 98, '#5E6672') +
    `<g transform="translate(1180,760)"><rect x="-9" y="-520" width="18" height="520" fill="#4B5563"/><path d="M0,-520q0,-40 60,-40" fill="none" stroke="#4B5563" stroke-width="14"/><ellipse cx="74" cy="-556" rx="30" ry="12" fill="#FFE9A8"/></g>`,
  // bg_stairs — floor-level change with handrail
  stairs: () => room('#ECEFF1', '#DEE4E8', '#CBD2D8', '#B7C1C9', 900) +
    `<path d="M0,420H700V500H860V580H1020V660H1180V740H1340V820H1500V900H0z" fill="#B9C2CB"/>` + [[700, 420], [860, 500], [1020, 580], [1180, 660], [1340, 740], [1500, 820]].map(([x, y]) => R(x - 160, y, 160, 14, '#DDE3E8') + R(x - 2, y, 6, 80, '#000', 0, 'opacity=".08"')).join('') + R(0, 420, 540, 14, '#DDE3E8') +
    `<path d="M520,250L1500,740" stroke="#59616E" stroke-width="14" stroke-linecap="round"/>${[[560, 270], [900, 440], [1240, 610], [1480, 730]].map(([x, y]) => `<path d="M${x},${y}V${y + 160}" stroke="#59616E" stroke-width="9"/>`).join('')}` + windowPane(1560, 200, 260, 300) + light(300),
  // bg_shop — shop floor with shelves (glass is a separate prop)
  shop: () => room('#F3F1EC', '#E9E5DD', '#D9D3C8', '#C6BFB2') + tiles(800, '#000', 0.07) +
    [60, 700, 1340].map(x => R(x, 190, 520, 610, '#E7E1D6', 8) + [300, 440, 580, 720].map(y => R(x + 12, y, 496, 14, '#B7AE9F')).join('') + [210, 350, 490, 630].map((y, r) => Array.from({ length: 7 }, (_, i) => R(x + 26 + i * 68, y + 20 + ((i + r) % 3) * 8, 52, 70 - ((i + r) % 3) * 8, ['#D9534F', '#E9C46A', '#2A9D8F', '#5B7DB1', '#E07A3A', '#8E5BA8', '#7FB069'][(i + r * 2) % 7], 6)).join('')).join('')).join('') + light(380, 260) + light(1020, 260) + light(1660, 260),
  // bg_fire_exit — corridor end with safe exit (door is a prop)
  fireExit: () => room('#E9EEF0', '#DCE4E8', '#C9D2D9', '#B4C0C9') + tiles() + R(0, 640, 1920, 26, '#1F8F86', 0, 'opacity=".5"') + door(180, 230, 520, '#C9A27A') + frame(560, 300, 220, 150, '#BFD9D5') + light(400) + light(1100) + light(1700),
  // art_ship_radio — boat, sailor, radio (reading illustration)
  shipRadio: () => `<defs><linearGradient id="skyQ" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27456B"/><stop offset="1" stop-color="#7FA7C4"/></linearGradient></defs>` + R(0, 0, 1920, 1080, 'url(#skyQ)') +
    `<circle cx="1520" cy="230" r="70" fill="#F7F1DA" opacity=".9"/><path d="M0,690Q240,640 480,690T960,690T1440,690T1920,690V1080H0z" fill="#1E5F86"/><path d="M0,770Q240,720 480,770T960,770T1440,770T1920,770V1080H0z" fill="#17506F"/>` +
    `<g transform="translate(860,700) rotate(-4)"><path d="M-430,-60h860l-110,170h-640z" fill="#E7EDF2"/><path d="M-430,-60h860l-18,28h-824z" fill="#C93C37"/><rect x="-190" y="-230" width="330" height="170" rx="10" fill="#F6F8FA"/><rect x="-160" y="-200" width="80" height="70" rx="6" fill="#8FD3F4"/><rect x="-60" y="-200" width="80" height="70" rx="6" fill="#8FD3F4"/><rect x="40" y="-200" width="70" height="70" rx="6" fill="#8FD3F4"/><path d="M110,-230V-400" stroke="#C3CCD6" stroke-width="10"/><path d="M110,-400l-90,60M110,-360l-70,46" stroke="#C3CCD6" stroke-width="5"/><g fill="none" stroke="#FFE9A8" stroke-width="7" stroke-linecap="round" opacity=".9"><path d="M140,-420q30,20 0,44"/><path d="M168,-440q54,42 0,84"/><path d="M196,-460q78,62 0,124"/></g></g>` +
    `<path d="M0,850Q240,800 480,850T960,850T1440,850T1920,850V1080H0z" fill="#123F59"/>`
};

export function background(id) {
  const fn = BACKGROUNDS[id];
  return fn ? fn() : R(0, 0, 1920, 1080, '#E9EEF0');
}
