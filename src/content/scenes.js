// Visual scene specifications keyed by logical asset ID.
//
// Supplied artwork (assets/art, imported by tools/import-art.mjs) is used wherever it
// exists: a spec with `frames` is one or more full illustrations that are cross-faded
// between named states, with camera moves (`view`) for motion. `voice` marks where the
// speaking indicator sits for a character. Square cards carry their own edge colour.
//
// 24 of the 32 Stage 2.3 action cards were not supplied. They were generated with ChatGPT from the
// supplied scenes and cards and live in assets/art/generated (tools/import-art.mjs does not touch it).
import { CARD_BG } from './art-layers.js';

export const sceneFile = n => `assets/art/scenes/${n}.webp`;
export const cardFile = n => `assets/art/cards/${n}.webp`;
export const generatedFile = n => `assets/art/generated/${n}.webp`;
const S = sceneFile, K = cardFile;
const pic = (name, extra = {}) => ({ frames: { main: S(name) }, ...extra });
const card = name => ({ frames: { main: K(name) }, square: true, bgc: CARD_BG[name] || '#E2D2F5' });
const made = name => ({ frames: { main: generatedFile(name) }, square: true, bgc: '#DFCBFC', generated: true });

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
  v_watchout: { frames: { main: generatedFile('v_watchout') }, size: [1536, 1024], view: [85, 0, 1365, 1024], generated: true },   // the market card's action, drawn in the full market lane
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

  // Generated with ChatGPT in the style of the supplied cards (awaiting sign-off, see README).
  a_road_stand: made('c232_stand'),
  a_road_cross: made('c232_cross'),
  a_road_run: made('c232_run'),
  a_road_phone: made('c232_phone'),

  a_kitchen_away: made('c234_away'),
  a_kitchen_touch: made('c234_touch'),
  a_kitchen_lift: made('c234_lift'),
  a_kitchen_lean: made('c234_lean'),

  a_home_bend: made('c236_bend'),
  a_home_upright: made('c236_upright'),
  a_home_jump: made('c236_jump'),
  a_home_phone: made('c236_phone'),

  a_help_offer: made('c237_offer'),
  a_help_away: made('c237_away'),
  a_help_photo: made('c237_photo'),
  a_help_phone: made('c237_phone'),

  a_stairs_look: made('c238_look'),
  a_stairs_run: made('c238_run'),
  a_stairs_phone: made('c238_phone'),
  a_stairs_blind: made('c238_blind'),

  a_store_away: made('c239_away'),
  a_store_below: made('c239_below'),
  a_store_catch: made('c239_catch'),
  a_store_towards: made('c239_towards'),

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
