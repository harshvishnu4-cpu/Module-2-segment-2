// Separate prop layers (preview art). Local origin = ground contact, centre.
import { boxSVG, shade } from './figure.js';

const wheel = (x, y, r = 22) => `<g class="wheel" transform="translate(${x},${y})"><circle r="${r}" fill="#2B303A"/><circle r="${r * 0.5}" fill="#9AA3B2"/><g class="spin"><path d="M0,${-r * 0.8}V${r * 0.8}M${-r * 0.8},0H${r * 0.8}" stroke="#5C6573" stroke-width="3"/></g></g>`;

export const PROPS = {
  // prop_trolley: loaded platform trolley, handle on the right (pushed towards -x).
  trolley: () => `<ellipse cx="0" cy="4" rx="190" ry="14" fill="#1B2430" opacity=".16"/>
    <path d="M150,-40V-250q0,-14 14,-14h26" fill="none" stroke="#6B7686" stroke-width="12" stroke-linecap="round"/>
    <rect x="-170" y="-62" width="330" height="22" rx="8" fill="#56606F"/><rect x="-170" y="-62" width="330" height="8" rx="4" fill="#7A8696"/>
    ${boxSVG(-150, -168, 130, 106)}${boxSVG(-12, -150, 120, 88)}${boxSVG(-120, -262, 110, 94)}${boxSVG(-2, -226, 96, 76)}
    ${wheel(-120, -20)}${wheel(110, -20)}`,
  // prop_supply_box
  box: (w = 150, h = 110) => `<ellipse cx="0" cy="3" rx="${w * 0.58}" ry="9" fill="#1B2430" opacity=".16"/>${boxSVG(-w / 2, -h, w, h)}<rect x="${-w * 0.3}" y="${-h * 0.62}" width="${w * 0.24}" height="${h * 0.2}" rx="3" fill="#fff" opacity=".85"/>`,
  // prop_wet_floor: puddle overlay
  puddle: (w = 260) => `<ellipse cx="0" cy="0" rx="${w / 2}" ry="${w * 0.085}" fill="#7CC4E8" opacity=".55"/><ellipse cx="${-w * 0.12}" cy="-3" rx="${w * 0.2}" ry="${w * 0.025}" fill="#fff" opacity=".6"/><ellipse cx="${w * 0.2}" cy="5" rx="${w * 0.1}" ry="${w * 0.014}" fill="#fff" opacity=".45"/>`,
  // prop_cable
  cable: () => `<path d="M-260,-6C-160,-30 -90,24 0,-4S170,-28 270,2" fill="none" stroke="#20242C" stroke-width="12" stroke-linecap="round"/><path d="M-260,-9C-160,-33 -90,21 0,-7S170,-31 270,-1" fill="none" stroke="#5B6472" stroke-width="3" stroke-linecap="round" opacity=".7"/><rect x="262" y="-14" width="34" height="24" rx="5" fill="#3A4250"/>`,
  // prop_pan (+ steam layer)
  pan: () => `<rect x="-78" y="-56" width="156" height="56" rx="12" fill="#3B424E"/><rect x="-78" y="-56" width="156" height="14" rx="7" fill="#596273"/><rect x="72" y="-46" width="120" height="16" rx="8" fill="#22262E"/>
    <g class="steam" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"><path d="M-40,-74q-16,-26 0,-50t0,-50"/><path d="M0,-80q-16,-26 0,-50t0,-50"/><path d="M40,-74q-16,-26 0,-50t0,-50"/></g>`,
  // prop_glass: broken glass on floor
  glass: () => `<g fill="#BFE6F5" stroke="#7FB9D2" stroke-width="2" opacity=".95"><path d="M-90,0l26,-22l14,20z"/><path d="M-36,-4l30,-30l20,26z"/><path d="M26,0l18,-20l34,14z"/><path d="M84,-2l20,-14l10,14z"/><path d="M-10,8l14,-8l18,10z"/><path d="M-120,10l16,-10l10,8z"/></g><path d="M-30,-10l10,-12M40,-4l12,-8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  // prop_drain: open drain in footpath
  drain: () => `<ellipse cx="0" cy="0" rx="120" ry="30" fill="#14171C"/><ellipse cx="0" cy="-4" rx="120" ry="30" fill="none" stroke="#8D949E" stroke-width="8"/><path d="M150,-6l150,-10l20,26l-160,12z" fill="#7D858F"/><path d="M168,6l118,-8M172,16l118,-8" stroke="#555C66" stroke-width="5"/>`,
  // prop_scooter with rider (generic)
  scooter: () => `<ellipse cx="0" cy="4" rx="170" ry="13" fill="#1B2430" opacity=".16"/>
    <path d="M-110,-40q20,-60 90,-60h60l40,60z" fill="#E0892F"/><path d="M80,-40l-20,-120h40" fill="none" stroke="#3A4250" stroke-width="12" stroke-linecap="round"/><rect x="-100" y="-118" width="110" height="24" rx="12" fill="#2B303A"/>
    <circle cx="96" cy="-166" r="10" fill="#FFE9A8"/>
    <g transform="translate(-30,-108)"><path d="M0,0V-110" stroke="#4E5A6B" stroke-width="58" stroke-linecap="round"/><path d="M10,-96L84,-52" stroke="#4E5A6B" stroke-width="22" stroke-linecap="round"/><path d="M0,0L62,6L66,60" fill="none" stroke="#3A4050" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4" cy="-150" r="36" fill="#2F6FB7"/><path d="M4,-150h36" stroke="#1D2430" stroke-width="14"/></g>
    ${wheel(-104, -34, 34)}${wheel(104, -34, 34)}`,
  // prop_car
  car: (col = '#C8553D') => `<ellipse cx="0" cy="4" rx="230" ry="14" fill="#1B2430" opacity=".18"/><path d="M-230,-40q0,-52 44,-58l52,-66q10,-14 30,-14h120q20,0 34,14l62,64q88,8 88,60v20q0,12 -12,12h-406q-12,0 -12,-12z" fill="${col}"/><path d="M-118,-100l40,-52q6,-8 16,-8h42v60zM0,-160h50q10,0 16,6l52,54h-118z" fill="#CFE8F5"/><path d="M-230,-52h460" stroke="${shade(col, -0.2)}" stroke-width="6"/>${wheel(-130, -26, 40)}${wheel(130, -26, 40)}<rect x="196" y="-74" width="30" height="14" rx="6" fill="#FFE9A8"/>`,
  // prop_cart: loaded market hand cart
  cart: () => `<ellipse cx="0" cy="4" rx="180" ry="13" fill="#1B2430" opacity=".16"/><rect x="-150" y="-108" width="280" height="26" rx="6" fill="#8A5A34"/><path d="M130,-96h90" stroke="#6B4424" stroke-width="12" stroke-linecap="round"/>
    <g><circle cx="-100" cy="-134" r="30" fill="#E07A3A"/><circle cx="-46" cy="-140" r="34" fill="#E8973F"/><circle cx="10" cy="-134" r="30" fill="#D9682F"/><circle cx="-72" cy="-184" r="30" fill="#EDA24A"/><circle cx="-16" cy="-186" r="30" fill="#E07A3A"/><rect x="44" y="-190" width="76" height="82" rx="6" fill="#B9C77A"/><path d="M44,-164h76M44,-138h76" stroke="#93A257" stroke-width="5"/></g>
    <g transform="translate(-30,-52)"><circle r="52" fill="none" stroke="#4A3320" stroke-width="12"/><g class="spin"><path d="M0,-48V48M-48,0H48M-34,-34L34,34M-34,34L34,-34" stroke="#6B4424" stroke-width="5"/></g><circle r="9" fill="#4A3320"/></g>`,
  // prop_low_beam
  beam: (w = 620) => `<rect x="${-w / 2}" y="-64" width="${w}" height="64" rx="6" fill="#8A6340"/><rect x="${-w / 2}" y="-64" width="${w}" height="16" rx="6" fill="#A67B52"/><path d="M${-w / 2 + 30},-34h${w - 60}" stroke="#6F4D30" stroke-width="3" opacity=".6"/>`,
  // prop_step
  step: (w = 420) => `<rect x="${-w / 2}" y="-46" width="${w}" height="46" rx="4" fill="#AEB7C0"/><rect x="${-w / 2}" y="-46" width="${w}" height="12" rx="4" fill="#CBD3DA"/>`,
  // prop_falling_box layer
  fallBox: () => boxSVG(-70, -110, 140, 110),
  // prop_wall_speaker
  speaker: () => `<rect x="-50" y="-70" width="100" height="70" rx="12" fill="#E9EDF1" stroke="#B8C1CC" stroke-width="3"/><circle cx="0" cy="-35" r="22" fill="#56606F"/><circle cx="0" cy="-35" r="9" fill="#2B303A"/>`,
  // prop_chair (side) and prop_workdesk (side, with monitor)
  chair: () => `<rect x="-52" y="-112" width="100" height="18" rx="9" fill="#3D5A80"/><rect x="-58" y="-236" width="18" height="132" rx="9" fill="#3D5A80"/><path d="M0,-96V-30M-44,-6H44M0,-30L-44,-6M0,-30L44,-6" stroke="#59616E" stroke-width="9" stroke-linecap="round" fill="none"/>`,
  workdesk: () => `<rect x="-170" y="-186" width="340" height="18" rx="6" fill="#B98A5C"/><rect x="-158" y="-168" width="14" height="168" fill="#8F6A45"/><rect x="144" y="-168" width="14" height="168" fill="#8F6A45"/><rect x="-10" y="-300" width="150" height="96" rx="8" fill="#2B303A"/><rect x="-2" y="-292" width="134" height="80" rx="4" fill="#8FD3F4"/><rect x="56" y="-204" width="18" height="18" fill="#59616E"/><rect x="-120" y="-196" width="96" height="10" rx="4" fill="#59616E"/>`,
  // prop_bag on floor
  bag: () => `<path d="M-14,-56q14,-34 28,0" fill="none" stroke="#5B4636" stroke-width="6"/><rect x="-42" y="-58" width="84" height="58" rx="10" fill="#8A6A4F"/><rect x="-42" y="-46" width="84" height="8" fill="#6F543E"/>`,
  // prop_haze: soft smoke haze used only in action art (no flames)
  haze: () => `<g opacity=".8"><ellipse cx="0" cy="-200" rx="150" ry="90" fill="#9AA1AB"/><ellipse cx="-70" cy="-320" rx="120" ry="80" fill="#B4BAC2"/><ellipse cx="60" cy="-420" rx="140" ry="90" fill="#C6CBD2"/></g>`,
  // prop_cup
  cup: () => `<path d="M-14,-34h28l-4,34h-20z" fill="#fff" stroke="#D6DBE2" stroke-width="2"/>`,
  // prop_shelf_unit: tall storage shelf with boxes; top box is a separate layer
  shelf: () => `<g><rect x="-190" y="-620" width="18" height="620" fill="#6B7686"/><rect x="172" y="-620" width="18" height="620" fill="#6B7686"/>
    ${[-600, -420, -240, -60].map(y => `<rect x="-200" y="${y}" width="400" height="18" rx="4" fill="#7E8998"/>`).join('')}
    ${boxSVG(-160, -334, 130, 94)}${boxSVG(-10, -344, 150, 104)}${boxSVG(-170, -160, 150, 100)}${boxSVG(10, -150, 120, 90)}${boxSVG(-150, -516, 120, 96)}</g>`,
  // prop_fp_box: first-person hands holding the supply box (anchored bottom-centre)
  fpBox: () => `<path d="M-700,160L-420,-120L-330,-60L-520,160z" fill="#1F8F86"/><path d="M700,160L420,-120L330,-60L520,160z" fill="#1F8F86"/>
    <path d="M-330,-300h660l70,80h-800z" fill="#E2BC8A"/><rect x="-400" y="-220" width="800" height="400" fill="#C99A63"/><rect x="-400" y="-220" width="800" height="26" fill="#B98A55" opacity=".6"/>
    <path d="M-52,-300h104l12,80h-128z" fill="#EBD8B4"/><rect x="-64" y="-220" width="128" height="120" fill="#EBD8B4" opacity=".85"/><rect x="150" y="-150" width="180" height="110" rx="8" fill="#fff" opacity=".9"/><path d="M172,-120h136M172,-94h100M172,-68h120" stroke="#B8C1CC" stroke-width="8" stroke-linecap="round"/>
    <g fill="#C68B59"><rect x="-470" y="-190" width="110" height="170" rx="50"/><rect x="360" y="-190" width="110" height="170" rx="50"/></g>
    <g stroke="#A8703F" stroke-width="5" stroke-linecap="round"><path d="M-400,-150h34M-400,-112h34M-400,-74h34M400,-150h-34M400,-112h-34M400,-74h-34"/></g>`,
  // prop_fp_hand: first-person reaching hand (anchored bottom-right)
  fpHand: () => `<path d="M260,200L40,-60L-40,0L80,200z" fill="#1F8F86"/><g fill="#C68B59"><rect x="-90" y="-150" width="150" height="130" rx="52" transform="rotate(-38 -10 -80)"/><rect x="-150" y="-190" width="34" height="96" rx="17" transform="rotate(-48 -130 -140)"/><rect x="-116" y="-222" width="34" height="110" rx="17" transform="rotate(-40 -100 -170)"/><rect x="-74" y="-240" width="34" height="112" rx="17" transform="rotate(-32 -58 -186)"/><rect x="-30" y="-238" width="32" height="100" rx="16" transform="rotate(-24 -14 -190)"/></g>`,
  // prop_exit_door: green safe exit door with pictogram (no text)
  exitDoor: () => `<rect x="-120" y="-470" width="240" height="470" rx="6" fill="#1F9D57"/><rect x="-100" y="-450" width="200" height="430" rx="4" fill="#27B565"/><rect x="60" y="-250" width="16" height="60" rx="8" fill="#E8F6EE"/>
    <g transform="translate(0,-560)"><rect x="-80" y="-44" width="160" height="88" rx="10" fill="#1F9D57"/><g stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"><circle cx="-8" cy="-22" r="7" fill="#fff" stroke="none"/><path d="M-12,-8L-22,14L-40,22M-12,-8L8,0L22,-10M-18,10L-2,22L-6,36"/><path d="M40,-26v52h22v-52z" stroke-width="5"/></g></g>`
};

export function prop(id, ...args) {
  const fn = PROPS[id];
  return fn ? fn(...args) : '';
}
