// 3D view for the hold-to-walk activity (2.1.2), drawn with three.js (bundled in vendor/three).
//
// A real corridor is built from geometry in the colours of the supplied illustration: window
// bays on the left with the grounds outside, steel frames, pendant lamps, bollards, and a side
// passage on the right. The learner's camera walks through it. The trolley is a 3D object that
// rolls out of the side passage; the colleague pushing it is the illustrated cut-out, and the
// learner's hands holding the box ride in front of the camera.
//
// The endings stay in this scene: after a safe stop the colleague changes to his "thumbs up"
// pose and the camera turns towards him; after a near miss the trolley brakes hard and rocks.
//
// This module only draws. All timing, distances and outcomes stay in walk.js, which calls
// setLayout() once per attempt, update() whenever the simulation changes and end() once.

let threeModule = null;
const loadThree = () => (threeModule ||= import('../../vendor/three/three.module.js'));

const PAL = {
  steel: 0x1f7fa0, steelDark: 0x14506b, wainscot: 0x7fabc6, wainscotCap: 0xc2dae8, skirting: 0x2b7896,
  wall: 0xf6e8db, wallShade: 0xe8d6c6, ceiling: 0xf1ece8, floor: 0xa9958f,
  bollard: 0xf7b500, bollardDark: 0xd18f00, lamp: 0x2f93a8, bulb: 0xffe9a6,
  card: 0xe7a552, cardDark: 0x8a5522, tape: 0xf4d6a6, deck: 0xc9cdd2, wheel: 0x30343a, door: 0x2a86a4
};
const BAY = 3.2;            // metres between steel frames
const HALF = 2.3;           // half the corridor width
const WALL_H = 3.8, WAINSCOT = 1.02, SILL = 1.2, HEAD = 3.0;
const NEAR_Z = 4, FAR_Z = -60, LEN = NEAR_Z - FAR_Z;
const OPENING = 2.6;        // width of the side passage (the trolley runs down its middle)
const SIDE_LEN = 7, SIDE_H = 3.0;
const EYE = 1.5;
const TROLLEY_HIDDEN_X = 5.8, TROLLEY_STOP_X = 1.1;

export async function createWalk3D(host, art) {
  let T;
  try { T = await loadThree(); } catch { return null; }
  let renderer;
  const canvas = document.createElement('canvas');
  canvas.className = 'walk3d';
  canvas.setAttribute('aria-hidden', 'true');
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new T.Scene();
  scene.background = new T.Color(0xcfeaf7);
  scene.fog = new T.Fog(0xf3e9e0, 26, 84);
  scene.add(new T.HemisphereLight(0xffffff, 0xeadcd2, 2.9));
  const sun = new T.DirectionalLight(0xfff1dc, 1.1); sun.position.set(-4, 5, 3); scene.add(sun);

  // The illustration's horizon sits about a third of the way down the picture. A vertical lens
  // shift (view offset) puts it there without tilting the camera, so walls stay upright.
  const SHIFT = 1.3;
  const camera = new T.PerspectiveCamera(55, 16 / 9 / SHIFT, 0.05, 140);
  camera.position.set(0, EYE, 0);

  // ---------- small helpers ----------
  const disposables = [];
  const keep = o => { disposables.push(o); return o; };
  const geoCache = new Map(), edgeCache = new Map(), matCache = new Map();
  const boxGeo = (w, h, d) => { const k = `${w}|${h}|${d}`; if (!geoCache.has(k)) geoCache.set(k, keep(new T.BoxGeometry(w, h, d))); return geoCache.get(k); };
  const lam = (color, extra) => { const k = color + JSON.stringify(extra || {}); if (!matCache.has(k)) matCache.set(k, keep(new T.MeshLambertMaterial({ color, ...extra }))); return matCache.get(k); };
  const lineMat = color => { const k = 'line' + color; if (!matCache.has(k)) matCache.set(k, keep(new T.LineBasicMaterial({ color }))); return matCache.get(k); };
  function outline(mesh, color = PAL.steelDark) {
    const g = mesh.geometry; if (!edgeCache.has(g)) edgeCache.set(g, keep(new T.EdgesGeometry(g, 20)));
    mesh.add(new T.LineSegments(edgeCache.get(g), lineMat(color)));
  }
  function box(parent, w, h, d, x, y, z, mat, edge) {
    const m = new T.Mesh(boxGeo(w, h, d), mat); m.position.set(x, y, z); parent.add(m);
    if (edge) outline(m, edge === true ? PAL.steelDark : edge);
    return m;
  }
  function canvasTex(w, h, paint, { repeat = null, srgb = true } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = keep(new T.CanvasTexture(c)); if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const colZ = k => NEAR_Z - k * BAY;
  const BAYS = Math.floor(LEN / BAY);

  // ---------- textures painted in code ----------
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a9958f'; g.fillRect(0, 0, w, h);
    const sheen = g.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0, 'rgba(120,100,100,.28)'); sheen.addColorStop(.32, 'rgba(255,240,230,.10)'); sheen.addColorStop(.55, 'rgba(255,246,238,.22)'); sheen.addColorStop(.8, 'rgba(120,104,104,.10)'); sheen.addColorStop(1, 'rgba(96,84,90,.30)');
    g.fillStyle = sheen; g.fillRect(0, 0, w, h);
    // sunlight through the window panes: skewed patches reaching in from the left wall
    g.fillStyle = 'rgba(250,216,184,.46)';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const y0 = 60 + c * 120, x0 = 30 + r * 120, x1 = x0 + 104, sk = 0.36;
      g.beginPath(); g.moveTo(x0, y0 + x0 * sk); g.lineTo(x1, y0 + x1 * sk); g.lineTo(x1, y0 + 100 + x1 * sk); g.lineTo(x0, y0 + 100 + x0 * sk); g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(250, 0, 26, h);     // soft reflection of the lamps
  }, { repeat: [1, LEN / BAY] });
  const sideFloorTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#a3908b'; g.fillRect(0, 0, w, h); });
  const ceilTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#efe9e4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9d2cc'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); }
    g.fillStyle = '#ffffff'; g.strokeStyle = '#cfd6da';
    for (const x of [26, 154]) for (const y of [44, 150]) { g.fillRect(x, y, 76, 58); g.strokeRect(x, y, 76, 58); }
  }, { repeat: [1, LEN / BAY] });
  const skyTex = canvasTex(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.78); sky.addColorStop(0, '#74c4ee'); sky.addColorStop(1, '#e4f5fc');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (const [cx, cy, r] of [[120, 150, 30], [158, 142, 40], [200, 154, 28], [540, 230, 26], [578, 220, 36], [624, 234, 26], [860, 120, 26], [894, 112, 34], [930, 124, 22]]) { g.beginPath(); g.ellipse(cx, cy, r * 1.5, r * 0.6, 0, 0, 7); g.fill(); }
    g.fillStyle = '#c4e8ae'; g.fillRect(0, h * 0.74, w, h * 0.26);                       // far lawn
    const blob = (cx, cy, r, col) => { g.fillStyle = col; for (const [dx, dy, k] of [[0, 0, 1], [-0.7, 0.25, .72], [0.72, 0.2, .76], [-0.3, -0.55, .7], [0.36, -0.5, .66]]) { g.beginPath(); g.arc(cx + dx * r, cy + dy * r, r * k, 0, 7); g.fill(); } };
    for (let i = 0; i < 7; i++) { const cx = 60 + i * 150 + (i % 2) * 34, r = 40 + (i * 37 % 22), top = h * 0.63 - (i % 3) * 10; g.fillStyle = '#8a6a48'; g.fillRect(cx - 6, top, 12, h * 0.78 - top); blob(cx, top, r, i % 2 ? '#7cc466' : '#90d277'); blob(cx + 12, top - 6, r * 0.58, '#a9df8b'); }
    const grass = g.createLinearGradient(0, h * 0.78, 0, h); grass.addColorStop(0, '#aee08a'); grass.addColorStop(1, '#93d271');
    g.fillStyle = grass; g.fillRect(0, h * 0.79, w, h * 0.21);
  }, { repeat: [5, 1] });
  const stripeTex = canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#f7b500'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1d1f';
    for (let y = -64; y < h + 64; y += 64) { g.beginPath(); g.moveTo(0, y + 40); g.lineTo(w, y); g.lineTo(w, y + 30); g.lineTo(0, y + 70); g.closePath(); g.fill(); }
  });
  const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,236,170,.95)'); r.addColorStop(.35, 'rgba(255,226,150,.38)'); r.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const shadowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(40,30,40,.42)'); r.addColorStop(.6, 'rgba(40,30,40,.22)'); r.addColorStop(1, 'rgba(40,30,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

  // ---------- fixed parts: floor, ceiling, window wall, frames, lamps, end wall ----------
  const fixed = new T.Group(); scene.add(fixed);
  const midZ = (NEAR_Z + FAR_Z) / 2;
  {
    const floor = new T.Mesh(keep(new T.PlaneGeometry(HALF * 2, LEN)), keep(new T.MeshBasicMaterial({ map: floorTex })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, midZ); fixed.add(floor);
    const ceil = new T.Mesh(keep(new T.PlaneGeometry(HALF * 2, LEN)), keep(new T.MeshBasicMaterial({ map: ceilTex })));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WALL_H, midZ); fixed.add(ceil);
    // the grounds outside the windows
    const outside = new T.Mesh(keep(new T.PlaneGeometry(LEN + 30, 13)), keep(new T.MeshBasicMaterial({ map: skyTex, fog: false })));
    outside.rotation.y = Math.PI / 2; outside.position.set(-11, 4.6, midZ); fixed.add(outside);

    // left wall: wainscot, sill band, head band, piers; the windows are real openings
    const X = -HALF;
    box(fixed, 0.3, WAINSCOT, LEN, X - 0.13, WAINSCOT / 2, midZ, lam(PAL.wainscot));
    box(fixed, 0.34, 0.05, LEN, X - 0.13, WAINSCOT + 0.025, midZ, lam(PAL.wainscotCap));
    box(fixed, 0.34, 0.12, LEN, X - 0.13, 0.06, midZ, lam(PAL.skirting));
    box(fixed, 0.3, SILL - WAINSCOT - 0.05, LEN, X - 0.15, (SILL + WAINSCOT + 0.05) / 2, midZ, lam(PAL.wall));
    box(fixed, 0.3, WALL_H - HEAD, LEN, X - 0.15, (WALL_H + HEAD) / 2, midZ, lam(PAL.wall));
    const PIER = 0.72, WIN = BAY - PIER, steel = lam(PAL.steel), winH = HEAD - SILL;
    for (let k = 0; k <= BAYS; k++) {
      const z = colZ(k);
      box(fixed, 0.3, winH, PIER, X - 0.15, (SILL + HEAD) / 2, z, lam(PAL.wall));
      box(fixed, 0.16, WALL_H, 0.18, X + 0.08, WALL_H / 2, z, steel, true);                 // column
      // bollard in front of each column
      const b = new T.Mesh(bollardGeo(), lam(PAL.bollard)); b.position.set(X + 0.42, 0.36, z); fixed.add(b);
      const cap = new T.Mesh(sphereGeo(0.085), lam(PAL.bollard)); cap.position.set(X + 0.42, 0.72, z); fixed.add(cap);
      const foot = new T.Mesh(footGeo(), lam(PAL.bollardDark)); foot.position.set(X + 0.42, 0.02, z); fixed.add(foot);
      if (k === BAYS) break;
      // window frame and glazing bars for the bay beyond this column
      const zc = z - BAY / 2, fx = X - 0.04;
      box(fixed, 0.1, 0.09, WIN, fx, SILL + 0.045, zc, steel, true);
      box(fixed, 0.1, 0.09, WIN, fx, HEAD - 0.045, zc, steel, true);
      for (const s of [-1, 1]) box(fixed, 0.1, winH, 0.09, fx, (SILL + HEAD) / 2, zc + s * (WIN / 2 - 0.045), steel);
      for (let i = 1; i < 4; i++) box(fixed, 0.07, winH, 0.055, fx, (SILL + HEAD) / 2, zc - WIN / 2 + i * WIN / 4, steel);
      for (let j = 1; j < 3; j++) box(fixed, 0.07, 0.055, WIN, fx, SILL + j * winH / 3, zc, steel);
      // roof frame across the corridor, with knee braces, and a pendant lamp in the middle of the bay
      box(fixed, HALF * 2, 0.2, 0.16, 0, 3.52, z, steel, true);
      for (const s of [-1, 1]) { const br = box(fixed, 0.62, 0.1, 0.1, s * (HALF - 0.3), 3.26, z, steel); br.rotation.z = s * Math.PI / 4; }
      lamp(0, zc, k < 7);
    }
    for (const s of [-1, 1]) box(fixed, 0.08, 0.08, LEN, s * 1.15, 3.7, midZ, steel);          // purlins
    // far end wall with a window
    box(fixed, HALF * 2, WALL_H, 0.2, 0, WALL_H / 2, FAR_Z - 0.1, lam(PAL.wall));
    box(fixed, HALF * 2, WAINSCOT, 0.24, 0, WAINSCOT / 2, FAR_Z - 0.08, lam(PAL.wainscot));
    const pane = new T.Mesh(keep(new T.PlaneGeometry(1.7, 1.3)), keep(new T.MeshBasicMaterial({ color: 0xbfe6f7, fog: false }))); pane.position.set(0, 2.15, FAR_Z + 0.02); fixed.add(pane);
    for (let i = 0; i <= 4; i++) box(fixed, 0.05, 1.3, 0.05, -0.85 + i * 0.425, 2.15, FAR_Z + 0.04, steel);
    for (let j = 0; j <= 3; j++) box(fixed, 1.75, 0.05, 0.05, 0, 1.5 + j * 0.4333, FAR_Z + 0.04, steel);
  }
  function bollardGeo() { if (!geoCache.has('bollard')) geoCache.set('bollard', keep(new T.CylinderGeometry(0.085, 0.085, 0.72, 18))); return geoCache.get('bollard'); }
  function footGeo() { if (!geoCache.has('foot')) geoCache.set('foot', keep(new T.CylinderGeometry(0.13, 0.14, 0.04, 18))); return geoCache.get('foot'); }
  function sphereGeo(r) { const k = 's' + r; if (!geoCache.has(k)) geoCache.set(k, keep(new T.SphereGeometry(r, 18, 12))); return geoCache.get(k); }
  function lamp(x, z, withGlow) {
    if (!geoCache.has('shade')) {
      geoCache.set('shade', keep(new T.CylinderGeometry(0.08, 0.32, 0.2, 24, 1, true)));
      geoCache.set('rod', keep(new T.CylinderGeometry(0.014, 0.014, 0.6, 8)));
      geoCache.set('neck', keep(new T.CylinderGeometry(0.06, 0.085, 0.1, 16)));
    }
    const g = new T.Group(); g.position.set(x, 0, z);
    const rod = new T.Mesh(geoCache.get('rod'), lam(PAL.steelDark)); rod.position.y = WALL_H - 0.3; g.add(rod);
    const neck = new T.Mesh(geoCache.get('neck'), lam(PAL.lamp)); neck.position.y = WALL_H - 0.63; g.add(neck);
    const shade = new T.Mesh(geoCache.get('shade'), lam(PAL.lamp, { side: T.DoubleSide })); shade.position.y = WALL_H - 0.77; g.add(shade);
    if (!matCache.has('bulb')) { matCache.set('bulb', keep(new T.MeshBasicMaterial({ color: PAL.bulb, fog: false }))); matCache.set('glow', keep(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7, fog: false }))); }
    const bulb = new T.Mesh(sphereGeo(0.1), matCache.get('bulb')); bulb.position.y = WALL_H - 0.86; bulb.scale.y = 0.6; g.add(bulb);
    if (withGlow) { const glow = new T.Sprite(matCache.get('glow')); glow.position.y = WALL_H - 0.9; glow.scale.set(1.0, 0.7, 1); g.add(glow); }
    fixed.add(g);
  }

  // ---------- right-hand wall and the side passage: rebuilt for each attempt ----------
  let right = null;
  function wallRun(parent, zNear, zFar) {
    const len = zNear - zFar; if (len <= 0.02) return;
    const zc = (zNear + zFar) / 2, X = HALF;
    box(parent, 0.3, WALL_H, len, X + 0.15, WALL_H / 2, zc, lam(PAL.wall));
    box(parent, 0.34, WAINSCOT, len, X + 0.15, WAINSCOT / 2, zc, lam(PAL.wainscot));
    box(parent, 0.38, 0.05, len, X + 0.15, WAINSCOT + 0.025, zc, lam(PAL.wainscotCap));
    box(parent, 0.38, 0.12, len, X + 0.15, 0.06, zc, lam(PAL.skirting));
    box(parent, 0.04, 0.04, len, X - 0.06, 3.3, zc, lam(0xb9c0c6));                         // conduit
  }
  function setLayout(dOpen) {
    if (right) { scene.remove(right); }
    right = new T.Group(); scene.add(right);
    const z1 = -dOpen, z2 = -(dOpen + OPENING), zm = (z1 + z2) / 2, X = HALF, steel = lam(PAL.steel);
    wallRun(right, NEAR_Z, z1); wallRun(right, z2, FAR_Z);
    for (let k = 0; k <= BAYS; k++) {
      const z = colZ(k);
      if (z < z1 + 0.35 && z > z2 - 0.35) continue;
      box(right, 0.14, WALL_H, 0.18, X - 0.07, WALL_H / 2, z, steel, true);
      // a door or a notice board in some bays, clear of the passage
      const zc = z - BAY / 2;
      if (k < BAYS && (zc + 0.9 < z2 - 0.5 || zc - 0.9 > z1 + 0.5)) {
        if (k % 3 === 2) { box(right, 0.05, 2.1, 0.95, X - 0.03, 1.05, zc, lam(PAL.door), true); box(right, 0.06, 0.5, 0.36, X - 0.035, 1.55, zc, lam(0xbfe3f2)); box(right, 0.08, 0.04, 0.14, X - 0.08, 1.02, zc + 0.3, lam(0xd8dde2)); }
        else if (k % 3 === 0) { box(right, 0.04, 0.8, 1.2, X - 0.02, 1.85, zc, lam(0xc98a4b), 0x7a4a1e); for (const [dy, dz, c] of [[0.12, -0.3, 0xfdf6e3], [-0.1, 0.1, 0xf8c8d0], [0.14, 0.34, 0xfff1a8]]) box(right, 0.05, 0.3, 0.24, X - 0.03, 1.85 + dy, zc + dz, lam(c)); }
      }
    }
    // the passage: floor, walls, ceiling, header over the opening
    const sx = X + SIDE_LEN / 2;
    const sf = new T.Mesh(keep(new T.PlaneGeometry(SIDE_LEN, OPENING)), keep(new T.MeshBasicMaterial({ map: sideFloorTex }))); sf.rotation.x = -Math.PI / 2; sf.position.set(sx, 0.001, zm); right.add(sf);
    const sc = new T.Mesh(keep(new T.PlaneGeometry(SIDE_LEN, OPENING)), lam(PAL.ceiling)); sc.rotation.x = Math.PI / 2; sc.position.set(sx, SIDE_H, zm); right.add(sc);
    for (const [zw, s] of [[z2, 1], [z1, -1]]) {                                             // far wall faces the learner
      box(right, SIDE_LEN, SIDE_H, 0.2, sx + 0.3, SIDE_H / 2, zw - s * 0.1, lam(s > 0 ? PAL.wall : PAL.wallShade));
      box(right, SIDE_LEN, WAINSCOT, 0.24, sx + 0.3, WAINSCOT / 2, zw - s * 0.09, lam(PAL.wainscot));
      box(right, SIDE_LEN, 0.05, 0.28, sx + 0.3, WAINSCOT + 0.025, zw - s * 0.09, lam(PAL.wainscotCap));
      box(right, SIDE_LEN, 0.12, 0.28, sx + 0.3, 0.06, zw - s * 0.09, lam(PAL.skirting));
    }
    box(right, 0.2, SIDE_H, OPENING, X + SIDE_LEN + 0.1, SIDE_H / 2, zm, lam(PAL.wallShade));
    box(right, 0.3, WALL_H - SIDE_H, OPENING, X + 0.15, (WALL_H + SIDE_H) / 2, zm, lam(PAL.wall));
    box(right, 0.34, 0.16, OPENING + 0.1, X + 0.13, SIDE_H - 0.08, zm, steel, true);         // lintel
    // hazard-striped corner guard on the far corner, as in the illustration
    const guard = new T.Mesh(boxGeo(0.2, 1.25, 0.2), keep(new T.MeshLambertMaterial({ map: stripeTex }))); guard.position.set(X - 0.02, 0.625, z2 + 0.02); outline(guard, 0x1d1d1f); right.add(guard);
    box(right, 0.26, 0.05, 0.26, X - 0.02, 0.025, z2 + 0.02, lam(PAL.bollardDark));
    trolley.position.z = -(dOpen + OPENING / 2);
    trolley.visible = false;
    resetEnd(); cur = { dist: 0, bob: 0, slide: null }; apply();
  }

  // ---------- trolley (3D) with the illustrated colleague ----------
  const trolley = new T.Group(); trolley.visible = false; scene.add(trolley);
  const wheels = [], stack = [];
  let person = null, personSafe = null;
  {
    const DECK_Y = 0.11;
    box(trolley, 0.96, 0.05, 0.6, 0, DECK_Y + 0.025, 0, lam(PAL.deck), 0x6b7078);
    const wg = keep(new T.CylinderGeometry(0.055, 0.055, 0.045, 16)); wg.rotateX(Math.PI / 2);
    for (const [x, z] of [[-0.38, 0.24], [0.38, 0.24], [-0.38, -0.24], [0.38, -0.24]]) {
      const w = new T.Mesh(wg, lam(PAL.wheel)); w.position.set(x, 0.055, z); trolley.add(w); wheels.push(w);
      const hub = new T.Mesh(keep(new T.CylinderGeometry(0.02, 0.02, 0.05, 10).rotateX(Math.PI / 2)), lam(0xd0d4d8)); w.add(hub);
      box(trolley, 0.03, 0.07, 0.07, x, 0.105, z, lam(0xaeb4ba));
    }
    const card = lam(PAL.card), tape = lam(PAL.tape);
    let y = DECK_Y + 0.05;
    for (const [w, h, d, rot, dx] of [[0.8, 0.3, 0.52, 0.03, -0.04], [0.62, 0.26, 0.46, -0.07, -0.06], [0.44, 0.18, 0.36, 0.1, -0.1]]) {
      const b = box(trolley, w, h, d, dx, y + h / 2, 0, card, PAL.cardDark); b.rotation.y = rot; b.userData.x0 = dx; stack.push(b);
      const t1 = new T.Mesh(boxGeo(0.1, 0.006, d + 0.004), tape); t1.position.y = h / 2 + 0.002; b.add(t1);
      const t2 = new T.Mesh(boxGeo(0.1, h * 0.42, 0.006), tape); t2.position.set(0, h * 0.29, d / 2 + 0.002); b.add(t2);
      y += h;
    }
    const sh = new T.Mesh(keep(new T.PlaneGeometry(2.3, 1.0)), keep(new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))); sh.rotation.x = -Math.PI / 2; sh.position.set(0.35, 0.004, 0); trolley.add(sh);
    // the colleague: illustrated cut-outs standing at the handle end of the deck (two poses)
    const gripX = 0.5;                                                     // where the handle meets the deck
    const cutout = (c, z) => {
      const ppm = c.pxPerMetre, [cw, ch] = c.size;
      const tex = keep(new T.TextureLoader().load(c.file, () => requestRender())); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const m = new T.Mesh(keep(new T.PlaneGeometry(cw / ppm, ch / ppm)), keep(new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: T.DoubleSide })));
      m.position.set(gripX + (cw / 2 - c.grip[0]) / ppm, (c.feetY - ch / 2) / ppm, z);
      trolley.add(m); return m;
    };
    person = cutout(art.colleague, 0.02);
    if (art.colleagueSafe) { personSafe = cutout(art.colleagueSafe, 0.024); personSafe.visible = false; }
  }

  // ---------- the learner's hands holding the box: fixed in front of the camera ----------
  scene.add(camera);
  let hands = null;
  const HANDS_D = 0.6, HANDS_WIDTH = 0.56;                                  // distance from the eye; share of the picture width
  if (art.handsBox) {
    const tex = keep(new T.TextureLoader().load(art.handsBox.file, () => requestRender())); tex.colorSpace = T.SRGBColorSpace;
    hands = new T.Mesh(keep(new T.PlaneGeometry(1, 1 / art.handsBox.aspect)), keep(new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false })));
    hands.renderOrder = 10; camera.add(hands);
  }
  const handsHome = { x: 0, y: 0, s: 1, drop: 0 };
  function placeHands(w, h) {
    if (!hands) return;
    const t = Math.tan(camera.fov * Math.PI / 360), visH = 2 * t * HANDS_D / SHIFT * 1, visW = visH * w / h;   // visible size at that distance
    const bottom = -t * HANDS_D;                                           // the lens shift keeps the bottom of the full frame
    handsHome.s = visW * HANDS_WIDTH;
    const hh = handsHome.s / art.handsBox.aspect;
    handsHome.y = bottom - hh * 0.2 + hh / 2;                             // the wrists run off the bottom of the picture
    handsHome.drop = visH * 0.13;                                          // how far the box is lowered at the end, to look over it
    hands.scale.set(handsHome.s, handsHome.s, 1);
  }

  // ---------- drawing ----------
  let needsRender = true, disposed = false, raf = 0;
  const requestRender = () => { needsRender = true; };
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / (h * SHIFT);
    camera.setViewOffset(w, h * SHIFT, 0, h * (SHIFT - 1), w, h);
    camera.updateProjectionMatrix(); placeHands(w, h); apply();
  }
  const ro = new ResizeObserver(resize); ro.observe(host);

  // what walk.js last told us, plus the ending animation's own values
  let cur = { dist: 0, bob: 0, slide: null };
  const fx = { yaw: 0, recoil: 0, shake: 0, jolt: 0, shift: 0, pose: 0, lower: 0 };
  let tweens = [], ending = null;
  const tween = (ms, fn) => { tweens.push({ t0: performance.now(), ms, fn }); needsRender = true; };
  const easeOut = k => 1 - Math.pow(1 - k, 3), easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  function apply() {
    const bob = Math.sin(cur.bob * 7.4) * 0.022, sway = Math.sin(cur.bob * 3.7) * 0.016;
    camera.position.set(sway + fx.shake, EYE + bob, -cur.dist + fx.recoil);
    camera.rotation.set(0, fx.yaw, -sway * 0.25);
    if (hands) {
      hands.position.set(handsHome.x - sway * 0.25, handsHome.y + Math.sin(cur.bob * 7.4 + 0.9) * 0.006 - fx.lower * handsHome.drop, -HANDS_D);
      hands.rotation.z = sway * 0.5;
    }
    if (cur.slide == null) trolley.visible = false;
    else {
      trolley.visible = true;
      const x = TROLLEY_HIDDEN_X + (TROLLEY_STOP_X - TROLLEY_HIDDEN_X) * cur.slide;
      trolley.position.x = x;
      trolley.rotation.z = fx.jolt;
      for (const w of wheels) w.rotation.z = -(TROLLEY_HIDDEN_X - x) / 0.055;
      // a hard stop shifts the load forward a little
      stack.forEach((b, i) => { b.position.x = b.userData.x0 - fx.shift * [0, 0.035, 0.085][i]; b.rotation.z = i === 2 ? fx.shift * 0.07 : 0; });
      if (personSafe) { person.material.opacity = 1 - fx.pose; person.visible = fx.pose < 1; personSafe.material.opacity = fx.pose; personSafe.visible = fx.pose > 0; }
    }
    needsRender = true;
  }
  const loop = () => {
    if (disposed) return; raf = requestAnimationFrame(loop);
    if (tweens.length) {
      const now = performance.now();
      tweens = tweens.filter(t => { const k = Math.min(1, (now - t.t0) / t.ms); t.fn(k); return k < 1; });
      apply();
    }
    if (needsRender) { needsRender = false; renderer.render(scene, camera); }
  };

  // sim: { dist, bob, slide } — slide is null until the warning, then 0 → 1 as the trolley rolls out
  function update(sim) { cur = { dist: sim.dist, bob: sim.bob, slide: sim.slide }; apply(); }

  // The ending, played in the scene. 'safe': thumbs up, and the learner looks across at the colleague.
  // 'nearMiss': the trolley brakes hard just ahead; the learner flinches back. Nothing touches.
  function end(outcome) {
    ending = outcome;
    const ahead = Math.max(1.5, camera.position.z - trolley.position.z);
    const look = -Math.atan2(TROLLEY_STOP_X + 0.45, ahead);
    if (outcome === 'safe') {
      tween(900, k => { fx.yaw = look * 0.38 * easeInOut(k); fx.lower = easeInOut(k); });
      if (personSafe) tween(380, k => { fx.pose = k; });
    } else {
      tween(520, k => { fx.jolt = Math.sin(k * Math.PI * 3) * (1 - k) * 0.045; fx.shift = easeOut(Math.min(1, k * 2.2)); fx.recoil = 0.14 * easeOut(Math.min(1, k * 1.6)); fx.shake = Math.sin(k * 38) * (1 - k) * 0.012; });
      tween(700, k => { fx.yaw = look * 0.3 * easeInOut(k); fx.lower = easeOut(k); });
    }
  }
  function resetEnd() { tweens = []; ending = null; fx.yaw = fx.recoil = fx.shake = fx.jolt = fx.shift = fx.pose = fx.lower = 0; }

  host.prepend(canvas);
  resize();
  raf = requestAnimationFrame(loop);

  return {
    canvas, setLayout, update, end, requestRender, hasHands: !!hands,
    // for automated checks: where the camera and trolley are, and a synchronous draw
    state: () => ({ cameraZ: camera.position.z, cameraYaw: camera.rotation.y, trolleyVisible: trolley.visible, trolleyX: trolley.position.x, trolleyZ: trolley.position.z, ending, pose: fx.pose, animating: tweens.length > 0 }),
    renderNow() { renderer.render(scene, camera); needsRender = false; },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect();
      for (const d of disposables) { try { d.dispose(); } catch { /* ignore */ } }
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
      canvas.remove();
    }
  };
}
