// Visual scene specifications keyed by logical asset ID. Layers are separate
// characters / props so they can be animated. All art is PREVIEW placeholder art
// (see assets/manifest.json) composed on a 1920×1080 canvas.

const fig = (id, char, pose, x, y, s = 1.5, extra = {}) => ({ id, fig: char, pose, x, y, s, ...extra });
const prp = (id, prop, x, y, s = 1, extra = {}) => ({ id, prop, x, y, s, ...extra });
const CARD = [460, 330, 1000, 750];

export const SCENES = {
  // ---------- Stage 2.1 ----------
  reception_box: { bg: 'reception', layers: [prp('box', 'box', 1130, 962, 1.25), fig('pic', 'pic', 'standFront', 860, 950, 1.55), prp('fp', 'fpBox', 960, 1700, 1, { o: 0 })] },
  corridor_colleague: { bg: 'corridorSide', layers: [prp('trolley', 'trolley', 1330, 960, 1.2), fig('colleague', 'trolley', { view: 'front', armN: [8, 6], armF: [8, 6], brows: 'worried' }, 900, 960, 1.6)] },
  desk_arrive: { bg: 'desk', layers: [prp('box', 'box', 1250, 640, 1.0, { o: 0 }), fig('narrator', 'narrator', 'standFront', 250, 1010, 1.7), prp('fp', 'fpBox', 960, 1120, 1)] },
  desk_muted: { bg: 'desk', layers: [prp('box', 'box', 1250, 640, 1.0)] },
  reception_wrap: { bg: 'reception', layers: [prp('box', 'box', 1130, 962, 1.25, { o: 0 }), fig('pic', 'pic', { view: 'front', armN: [8, 6], armF: [8, 6], mouth: 'smile' }, 860, 950, 1.55)] },

  // ---------- Stage 2.2 vocabulary back art ----------
  v_stop: { bg: 'corridorSide', view: CARD, layers: [fig('p', 'learner', 'standFront', 960, 965, 1.55)] },
  v_watchout: { bg: 'corridorSide', view: [330, 330, 1000, 750], layers: [prp('t', 'trolley', 1130, 965, 1.05), fig('p', 'learner', 'stepAway', 640, 965, 1.5, { flip: true })] },
  v_careful: { bg: 'pantry', view: [300, 330, 1000, 750], layers: [prp('w', 'puddle', 980, 985, 1.2), fig('p', 'learner', 'slowWalk', 650, 965, 1.5)] },
  v_fire: { bg: 'fireExit', view: [720, 190, 1040, 780], layers: [prp('d', 'exitDoor', 1500, 800, 1), fig('p', 'learner', 'walkA', 1120, 960, 1.45)] },
  v_help: { bg: 'street', view: [480, 290, 1000, 750], layers: [fig('h', 'seated', 'sitGround', 1180, 930, 1.5, { flip: true }), fig('p', 'learner', 'kneel', 840, 930, 1.5)] },
  v_mind_step: { bg: 'stairs', view: [500, 90, 840, 630], layers: [fig('p', 'learner', 'stepDown', 930, 580, 1.3)] },
  v_mind_head: { bg: 'home', view: [330, 260, 1000, 750], layers: [prp('b', 'beam', 1050, 470, 1), fig('p', 'learner', 'duck', 800, 960, 1.5)] },

  // ---------- Stage 2.3 neutral situation scenes ----------
  sit_road: { bg: 'road', layers: [prp('car2', 'car', 420, 700, 0.9, { args: ['#4E7BA6'] }), prp('car', 'car', 1420, 790, 1.05, { flip: true }), fig('p', 'learner', 'stand', 900, 950, 1.3)] },
  sit_market: { bg: 'market', layers: [prp('cart', 'cart', 1350, 950, 1.15), fig('p', 'learner', 'stand', 620, 960, 1.35)] },
  sit_kitchen: { bg: 'kitchen', layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'stand', 900, 1000, 1.6)] },
  sit_work: { bg: 'fireExit', layers: [prp('d', 'exitDoor', 1560, 800, 1), prp('desk', 'workdesk', 1000, 960, 1.5), prp('chair', 'chair', 760, 960, 1.3), fig('p', 'learner', 'sit', 770, 960, 1.5)] },
  sit_home: { bg: 'home', layers: [prp('b', 'beam', 1050, 470, 1), fig('p', 'learner', 'stand', 520, 960, 1.5)] },
  sit_street: { bg: 'street', layers: [fig('h', 'seated', 'sitGround', 1180, 930, 1.5, { flip: true }), fig('p', 'learner', 'stand', 560, 930, 1.5)] },
  sit_stairs: { bg: 'stairs', layers: [fig('p', 'learner', 'stand', 420, 420, 1.12)] },
  sit_storage: { bg: 'storage', layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1250, 200, 1, { r: 0 }), fig('p', 'learner', 'stand', 760, 960, 1.5)] },

  // ---------- Stage 2.3 action cards (4 per round, 32 slots) ----------
  a_road_stand: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'stand', 820, 960, 1.3)] },
  a_road_cross: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'walkA', 840, 830, 1.12)] },
  a_road_run: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'run', 840, 830, 1.12)] },
  a_road_phone: { bg: 'road', view: [420, 330, 1000, 750], layers: [prp('car', 'car', 1330, 790, 1.0, { flip: true }), fig('p', 'learner', 'phoneWalk', 830, 880, 1.2)] },

  a_market_aside: { bg: 'market', view: [380, 330, 1000, 750], layers: [fig('p', 'learner', 'stand', 600, 830, 1.12), prp('cart', 'cart', 1130, 970, 1.1)] },
  a_market_forward: { bg: 'market', view: [380, 330, 1000, 750], layers: [prp('cart', 'cart', 1130, 970, 1.1), fig('p', 'learner', 'walkA', 640, 985, 1.4)] },
  a_market_towards: { bg: 'market', view: [380, 330, 1000, 750], layers: [prp('cart', 'cart', 1130, 970, 1.1), fig('p', 'learner', 'reach', 820, 985, 1.4)] },
  a_market_path: { bg: 'market', view: [380, 330, 1000, 750], layers: [prp('cart', 'cart', 1130, 970, 1.1), fig('p', 'learner', 'standFront', 760, 990, 1.4)] },

  a_kitchen_away: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'pullBack', 900, 950, 1.6)] },
  a_kitchen_touch: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'reach', 1050, 950, 1.6)] },
  a_kitchen_lift: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1340, 478, 1, { flip: true, r: 6 }), fig('p', 'learner', { view: 'side', lean: 6, armN: [80, 50], armF: [-6, 12], legN: [8, 2], legF: [-8, 4] }, 990, 950, 1.6)] },
  a_kitchen_lean: { bg: 'kitchen', view: [600, 220, 1000, 750], layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('p', 'learner', 'leanOver', 1110, 950, 1.6)] },

  a_fire_exit: { bg: 'fireExit', view: [780, 190, 1040, 780], layers: [prp('d', 'exitDoor', 1560, 800, 1), fig('p', 'learner', 'walkA', 1180, 960, 1.45)] },
  a_fire_work: { bg: 'fireExit', view: [400, 330, 1000, 750], layers: [prp('desk', 'workdesk', 1000, 960, 1.5), prp('chair', 'chair', 760, 960, 1.3), fig('p', 'learner', 'sit', 770, 960, 1.5)] },
  a_fire_bag: { bg: 'fireExit', view: [500, 330, 1000, 750], layers: [prp('desk', 'workdesk', 1250, 960, 1.5), fig('p', 'learner', 'bag', 900, 960, 1.5)] },
  a_fire_towards: { bg: 'fireExit', view: [60, 330, 1000, 750], layers: [prp('haze', 'haze', 300, 800, 1), fig('p', 'learner', 'walkA', 760, 960, 1.45, { flip: true })] },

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

  urgency_intro: { bg: 'desk', view: [0, 236, 1500, 844], layers: [fig('narrator', 'narrator', 'standFront', 430, 1010, 1.7)] },
  // ---------- Stage 2.4 urgency scenes (pairs share one spec = identical start) ----------
  u_pantry: { bg: 'pantry', layers: [prp('hazard', 'puddle', 1010, 985, 1.3, { o: 0 }), fig('colleague', 'pantry', 'standFront', 1480, 960, 1.5), fig('avatar', 'learner', 'stand', 360, 965, 1.5)] },
  u_doorway: { bg: 'doorway', layers: [prp('step', 'step', 1020, 800, 1.12), prp('hazard', 'beam', 1020, 400, 0.86, { o: 0 }), fig('colleague', 'workerA', 'standFront', 1560, 960, 1.5), fig('avatar', 'learner', 'stand', 360, 965, 1.5)] },
  u_corridor: { bg: 'corridorSide', layers: [prp('speaker', 'speaker', 1060, 270, 1.5), prp('hazard', 'exitDoor', 285, 800, 1.1, { o: 0 }), fig('colleague', 'workerB', 'standFront', 1340, 960, 1.5), fig('avatar', 'learner', 'stand', 720, 965, 1.5)] },
  u_cable: { bg: 'corridorSide', layers: [fig('bg1', 'workerA', 'stand', 1380, 900, 1.2), fig('bg2', 'workerB', 'stand', 1530, 900, 1.2, { flip: true }), prp('hazard', 'cable', 1010, 985, 1, { o: 0 }), fig('colleague', 'trolley', 'standFront', 1760, 965, 1.5), fig('avatar', 'learner', 'stand', 360, 965, 1.5)] },
  u_shelf: { bg: 'storage', layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('hazard', 'fallBox', 1250, 200, 1), fig('bg1', 'workerA', 'stand', 300, 900, 1.2), fig('colleague', 'workerB', 'standFront', 560, 965, 1.5), fig('avatar', 'learner', 'stand', 1040, 965, 1.5)] },

  // ---------- Stage 2.5 speaking scenes ----------
  sp_shop: { bg: 'shop', layers: [prp('glass', 'glass', 1180, 985, 2.1), fig('target', 'shopper', 'walkA', 240, 965, 1.5)] },
  sp_kitchen: { bg: 'kitchen', layers: [prp('pan', 'pan', 1330, 540, 1, { flip: true }), fig('target', 'cook', 'stand', 820, 950, 1.6)] },
  sp_drain: { bg: 'street', layers: [prp('drain', 'drain', 1180, 905, 1), fig('target', 'walker', 'phoneWalk', 220, 920, 1.5)] },
  sp_pantry: { bg: 'pantry', layers: [prp('puddle', 'puddle', 900, 985, 0.9), fig('colleague', 'pantry', 'cupWalk', 1640, 960, 1.5, { flip: true })] },
  sp_shelf: { bg: 'storage', layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1250, 200, 1), fig('target', 'workerB', { view: 'side', head: 22, armN: [24, 100], armF: [-4, 8], legN: [3, 2], legF: [-3, 2] }, 1420, 965, 1.5, { flip: true })] },
  sp_relay: { bg: 'corridorSide', layers: [prp('puddle', 'puddle', 1500, 975, 0.9), fig('w1', 'workerA', 'stand', 1180, 930, 1.3), fig('w2', 'workerB', 'stand', 1330, 930, 1.3, { flip: true }), prp('trolley', 'trolley', 250, 975, 1.15), fig('colleague', 'trolley', 'pointSide', 560, 975, 1.6)] },
  sp_scooter: { bg: 'street', layers: [fig('target', 'friend', 'phone', 1060, 950, 1.5), prp('scooter', 'scooter', -320, 1060, 1.15), prp('hand', 'fpHand', 1640, 1080, 1)] },
  sp_after: { bg: 'street', layers: [fig('friend', 'friend', 'standFront', 1000, 930, 1.6)] },
  tone_small: { bg: 'pantry', view: [330, 380, 1100, 688], layers: [prp('puddle', 'puddle', 900, 985, 0.9), fig('c', 'pantry', 'cupWalk', 1180, 960, 1.5, { flip: true })] },
  tone_danger: { bg: 'storage', view: [330, 130, 1500, 938], layers: [prp('shelf', 'shelf', 1250, 800, 1), prp('fall', 'fallBox', 1300, 196, 1, { r: 16 }), fig('c', 'workerB', 'stepAway', 820, 965, 1.5, { flip: true })] },

  // ---------- Stage 2.6 ----------
  art_ship_radio: { bg: 'shipRadio', layers: [] },
  cmp_trolley: { bg: 'corridorSide', view: [300, 240, 1320, 743], layers: [prp('trolley', 'trolley', 1060, 965, 1.15), fig('c', 'trolley', 'push', 1400, 965, 1.5, { flip: true })] }
};

export const scene = id => SCENES[id] || { bg: null, layers: [] };
