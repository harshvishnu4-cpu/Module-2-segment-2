// Visual scene specifications keyed by logical asset ID.
//
// Supplied artwork (assets/art, imported by tools/import-art.mjs) is used wherever it
// exists: a spec with `frames` is one or more full illustrations that are cross-faded
// between named states, with camera moves (`view`) for motion. `voice` marks where the
// speaking indicator sits for a character. Square cards carry their own edge colour.
//
// The 24 Stage 2.3 action cards below marked PLACEHOLDER were not supplied; they are
// still drawn in code on a 1920×1080 canvas and are listed in the missing-media report.
import { CARD_BG } from './art-layers.js';

export const sceneFile = n => `assets/art/scenes/${n}.webp`;
export const cardFile = n => `assets/art/cards/${n}.webp`;
const S = sceneFile, K = cardFile;
const pic = (name, extra = {}) => ({ frames: { main: S(name) }, ...extra });
const card = name => ({ frames: { main: K(name) }, square: true, bgc: CARD_BG[name] || '#E2D2F5' });
const fig = (id, char, pose, x, y, s = 1.5, extra = {}) => ({ id, fig: char, pose, x, y, s, ...extra });
const prp = (id, prop, x, y, s = 1, extra = {}) => ({ id, prop, x, y, s, ...extra });

export const SCENES = {
  // ---------- Stage 2.1 ----------
  reception_box: { frames: { ask: S('s211_reception'), carry: S('s211_firstperson') }, voice: { pic: [655, 100] } },
  corridor_corner: { frames: { main: S('s212_corridor'), warning: S('s212_warning'), safe: S('s212_safe'), nearMiss: S('s212_near') } },
  corridor_top: pic('s213_map'),
  corridor_colleague: pic('s214_colleague', { voice: { colleague: [985, 160] } }),
  desk_arrive: { frames: { walk: S('s211_firstperson'), desk: S('s215_desk') }, voice: { narrator: [1290, 200] } },
  desk_muted: pic('s215_desk'),
  reception_wrap: pic('s265_wrap', { voice: { pic: [1395, 180] } }),

  // ---------- Stage 2.2 vocabulary back art ----------
  // No vocabulary pictures were supplied. These are crops of supplied scenes that show
  // the same action (flagged for sign-off in the README).
  v_stop: pic('s243_pantry_urgent', { view: [0, 100, 1200, 900] }),
  v_watchout: card('c233_aside'),
  v_careful: pic('s242_pantry_calm', { view: [180, 110, 1200, 900] }),
  v_fire: pic('s247_corridor_fire', { view: [720, 150, 1200, 900] }),
  v_help: pic('s237_street', { view: [720, 130, 1200, 900] }),
  v_mind_step: pic('s244_door_step', { view: [330, 160, 1200, 900] }),
  v_mind_head: pic('s245_door_beam', { view: [360, 120, 1200, 900] }),

  // ---------- Stage 2.3 neutral situation scenes ----------
  sit_road: pic('s232_road'),
  sit_market: pic('s233_market'),
  sit_kitchen: pic('s234_kitchen'),
  sit_work: pic('s235_workplace'),
  sit_home: pic('s236_home'),
  sit_street: pic('s237_street'),
  sit_stairs: pic('s238_stairs'),
  sit_storage: pic('s239_storage'),

  // ---------- Stage 2.3 action cards (4 per round, 32 slots) ----------
  // Supplied: market lane and workplace fire.
  a_market_aside: card('c233_aside'),
  a_market_forward: card('c233_forward'),
  a_market_towards: card('c233_towards'),
  a_market_path: card('c233_path'),
  a_fire_exit: card('c235_exit'),
  a_fire_work: card('c235_work'),
  a_fire_bag: card('c235_bag'),
  a_fire_towards: card('c235_towards'),

  // PLACEHOLDER (code-drawn) until the remaining 24 cards are supplied.
  a_road_stand: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'stand', 820, 960, 1.3)] },
  a_road_cross: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'walkA', 840, 830, 1.12)] },
  a_road_run: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'run', 840, 830, 1.12)] },
  a_road_phone: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'phoneWalk', 830, 880, 1.2)] },

  a_kitchen_away: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'pullBack', 900, 950, 1.6)] },
  a_kitchen_touch: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'reach', 1050, 950, 1.6)] },
  a_kitchen_lift: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1340, 478, 1, { flip: true, r: 6 }), fig('p', 'learner', { view: 'side', lean: 6, armN: [80, 50], armF: [-6, 12], legN: [8, 2], legF: [-8, 4] }, 990, 950, 1.6)] },
  a_kitchen_lean: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'leanOver', 1110, 950, 1.6)] },

  a_home_bend: { bg: 'home', view: [330, 260, 1000, 750], layers: [prp('b', 'beam', 1050, 470, 1), fig('p', 'learner', 'duck', 800, 960, 1.5)] },
  a_home_upright: { bg: 'home', view: [330, 260, 1000, 750], layers: [prp('b', 'beam', 1050, 470, 1), fig('p', 'learner', 'walkA', 610, 960, 1.5)] },
  a_home_jump: { bg: 'home', view: [330, 260, 1000, 750], layers: [prp('b', 'beam', 1050, 470, 1), fig('p', 'learner', 'jump', 600, 960, 1.5)] },
  a_home_phone: { bg: 'home', view: [330, 260, 1000, 750], layers: [prp('b', 'beam', 1050, 470, 1), fig('p', 'learner', 'phoneWalk', 610, 960, 1.5)] },

  a_help_offer: { bg: 'street', view: [480, 290, 1000, 750], layers: [fig('h', 'seated', 'sitGround', 1180, 930, 1.5, { flip: true }), fig('p', 'learner', 'kneel', 840, 930, 1.5)] },
  a_help_away: { bg: 'street', view: [480, 290, 1000, 750], layers: [fig('h', 'seated', 'sitGround', 1180, 930, 1.5, { flip: true }), fig('p', 'learner', 'walkA', 760, 930, 1.5, { flip: true })] },
  a_help_photo: { bg: 'street', view: [480, 290, 1000, 750], layers: [fig('h', 'seated', 'sitGround', 1180, 930, 1.5, { flip: true }), fig('p', 'learner', 'photo', 800, 930, 1.5)] },
  a_help_phone: { bg: 'street', view: [480, 290, 1000, 750], layers: [fig('h', 'seated', 'sitGround', 1180, 930, 1.5, { flip: true }), fig('p', 'learner', 'phone', 800, 930, 1.5)] },

  a_stairs_look: { bg: 'stairs', view: [500, 90, 840, 630], layers: [fig('p', 'learner', 'stepDown', 930, 580, 1.3)] },
  a_stairs_run: { bg: 'stairs', view: [500, 90, 840, 630], layers: [fig('p', 'learner', 'run', 930, 580, 1.3)] },
  a_stairs_phone: { bg: 'stairs', view: [500, 90, 840, 630], layers: [fig('p', 'learner', 'phoneWalk', 930, 580, 1.3)] },
  a_stairs_blind: { bg: 'stairs', view: [500, 90, 840, 630], layers: [fig('p', 'learner', 'stepBlind', 930, 580, 1.3)] },

  a_store_away: { bg: 'storage', view: [440, 120, 1200, 900], layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1290, 196, 1, { r: 16 }), fig('p', 'learner', 'stepAway', 760, 960, 1.5, { flip: true })] },
  a_store_below: { bg: 'storage', view: [440, 120, 1200, 900], layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1290, 196, 1, { r: 16 }), fig('p', 'learner', 'lookUp', 1330, 965, 1.5)] },
  a_store_catch: { bg: 'storage', view: [440, 120, 1200, 900], layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1290, 196, 1, { r: 16 }), fig('p', 'learner', 'armsUp', 1330, 965, 1.5)] },
  a_store_towards: { bg: 'storage', view: [440, 120, 1200, 900], layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1290, 196, 1, { r: 16 }), fig('p', 'learner', 'walkA', 860, 960, 1.5)] },

  // ---------- Stage 2.4 ----------
  urgency_intro: pic('s215_desk', { view: [420, 180, 1500, 844], voice: { narrator: [1290, 200] } }),
  // Pairs share one spec and one start frame, so both screens of a pair open identically.
  u_pantry: { frames: { start: S('s24_pantry_start'), calm: S('s242_pantry_calm'), urgent: S('s243_pantry_urgent') }, voice: { colleague: [1455, 175] } },
  u_doorway: { frames: { start: S('s24_door_start'), step: S('s244_door_step'), beam: S('s245_door_beam') }, voice: { colleague: [1625, 195] } },
  u_corridor: { frames: { start: S('s246_corridor_drill'), fire: S('s247_corridor_fire') }, voice: { speaker: [705, 120], colleague: [835, 330] } },
  // One frame: the opening view is framed on the two colleagues; the cable and the
  // avatar's step around it come into view only after the first response.
  u_cable: { frames: { main: S('s249_cable') }, view: [900, 240, 810, 456], voice: { colleague: [1615, 300] } },
  u_shelf: { frames: { start: S('s2410_shelf_start'), fall: S('s2410_shelf_fb') }, voice: { colleague: [335, 300] } },

  // ---------- Stage 2.5 speaking scenes ----------
  // `bubble` places the model text inside the empty speech bubble drawn in the artwork.
  sp_shop: { frames: { walk: S('s251_shop'), stop: S('s251_shop_out') }, bubble: { left: 58.5, top: 6.5, width: 32, height: 34 } },
  sp_kitchen: pic('s252_kitchen'),
  sp_drain: pic('s253_drain'),
  sp_pantry: pic('s254_pantry', { voice: { colleague: [600, 140] } }),
  sp_shelf: { frames: { slide: S('s255_store'), clear: S('s255_store_out') } },
  sp_relay: pic('s256_relay', { voice: { colleague: [300, 215] } }),
  sp_scooter: { frames: { before: S('s257_scooter'), after: S('s258_friend') } },
  sp_after: pic('s258_friend', { voice: { friend: [1010, 120] } }),
  tone_small: card('tone_calm'),
  tone_danger: card('tone_urgent'),

  // ---------- Stage 2.6 ----------
  art_ship_radio: pic('s261_boat'),
  cmp_trolley: card('c264_trolley')
};

export const scene = id => SCENES[id] || { bg: null, layers: [] };
