// EARTHWORM: Farmer's Best Friend. Rules and simulation. Drawing lives in art.js, sound in sound.js.
'use strict';

// ---------- World (the whole field fits one screen) ----------
const T = 16, W = 96, H = 54, SURF = 18;
const WW = W * T, WH = H * T, GROUND = SURF * T;
const SKY = 0, SOIL = 1, TUNNEL = 2, ROCK = 3;
const DIG_R = 13, GUT_MAX = 6, WATER_CAP = 800, ROOT_R = 2.7, FOOD_FULL = 3;
const LIVES = 1;
const PRICES = { straw: 150, leaves: 100, water: 80, stop: 200 }; // what the farmer can buy while the crop grows
const DAY = 20; // seconds in one day of the farm

// Six levels, each a season of its own. They get harder from top to bottom.
const SEASONS = [
  { crop: 'tomato', name: 'First Seed', rank: 'Guided', time: 120, price: 300, drain: 0, rotAfter: 16, guided: true,
    brief: 'One seed, one worm, hard ground. Rain is sitting on top of it. Follow the steps.',
    wet: 6, rain: { first: 0, every: 10, len: 10, rate: 0.15 },
    crops: [[60, 42]],
    rocks: [[24, 34, 4, 2], [80, 33, 4, 2], [9, 46, 3, 3], [88, 45, 3, 2]],
    pit: 36, start: [34, 27] },
  { crop: 'tomato', name: 'Tomato', rank: 'Easy', time: 130, price: 300, drain: 1.6, rotAfter: 12,
    brief: 'Three tomato plants. Switch to the farmer too. Beware the tractor: it ploughs the top soil, so dive deep.',
    wet: 4, rain: { first: 20, every: 30, len: 9, rate: 0.5 },
    crops: [[20, 37], [48, 42], [76, 37]],
    rocks: [[48, 31, 6, 1.4], [32, 45, 4, 2], [66, 47, 5, 2], [9, 46, 3, 3], [88, 45, 3, 2]],
    pit: 16, start: [39, 30] },
  { crop: 'paddy', name: 'Paddy', rank: 'Medium', time: 150, price: 350, drain: 3.2, rotAfter: 13,
    brief: 'Four patches of paddy. Birds watch the surface and a rat follows open burrows. Fill them behind you.',
    wet: 5, rain: { first: 16, every: 24, len: 10, rate: 0.6 },
    crops: [[24, 40], [40, 35], [57, 41], [73, 36]],
    rocks: [[18, 31, 5, 1.4], [48, 29, 5, 2], [78, 30, 5, 1.4], [32, 48, 5, 2], [66, 49, 5, 2], [6, 41, 3, 3], [90, 40, 3, 3]],
    pit: 48, start: [48, 35], birds: true },
  { crop: 'chilli', name: 'Chilli', rank: 'Medium', time: 170, price: 400, drain: 2.0, rotAfter: 7,
    brief: 'Five chilli plants. Chillies hate wet feet. A mole hunts below and birds watch the surface.',
    wet: 4, rain: { first: 24, every: 34, len: 8, rate: 0.45 },
    crops: [[11, 39], [29, 43], [49, 35], [68, 43], [85, 38]],
    rocks: [[20, 31, 4, 1.4], [40, 29, 3, 2], [59, 30, 3, 2], [78, 30, 4, 1.4], [40, 45, 3, 3], [58, 45, 3, 3], [15, 49, 5, 2], [80, 49, 5, 2]],
    pit: 39, start: [49, 27], mole: true, birds: true },
  { crop: 'paddy', name: 'Monsoon', rank: 'Hard', time: 185, price: 450, drain: 3.0, rotAfter: 8,
    brief: 'Monsoon. Showers come again and again, and can drown roots under an open burrow.',
    wet: 5, rain: { first: 10, every: 20, len: 11, rate: 0.75 },
    crops: [[11, 41], [31, 45], [49, 34], [68, 45], [85, 40]],
    rocks: [[34, 30, 5, 1.6], [62, 30, 5, 1.6], [20, 35, 3, 1.4], [78, 34, 3, 1.4], [49, 47, 4, 3], [5, 32, 3, 2], [91, 31, 3, 2]],
    pit: 41, start: [48, 27], mole: true, birds: true },
  { crop: 'chilli', name: 'Summer', rank: 'Expert', time: 200, price: 500, drain: 2.7, rotAfter: 6,
    brief: 'Summer. One wet morning, then a long dry spell. Catch the puddles before the sun takes them.',
    wet: 6, rain: { first: 90, every: 100, len: 6, rate: 0.4 },
    crops: [[9, 40], [25, 46], [40, 37], [57, 37], [71, 46], [87, 40]],
    rocks: [[30, 31, 4, 1.6], [66, 31, 4, 1.6], [16, 33, 3, 2], [80, 33, 3, 2], [48, 44, 3, 4], [33, 50, 4, 2], [63, 50, 4, 2]],
    pit: 17, start: [48, 30], mole: true, birds: true, dries: 2 }
];

const SHOP = [
  { id: 'compost', name: 'Compost pit', cost: 600, give: 'Food sinks into the soil twice as fast.' },
  { id: 'mulch', name: 'Straw cover', cost: 700, give: 'Roots stay moist much longer.' },
  { id: 'babies', name: 'Baby worms', cost: 900, give: 'Two more worms join your colony and help open hard soil.' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 500, give: 'Birds stay away from the worm.', from: 1 },
  { id: 'chemical', name: 'Chemical spray', cost: 300, give: 'Crops sell for 40% more. The soil is poisoned for good.', harm: true }
];

// ---------- Utilities ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const idx = (x, y) => y * W + x;

// ---------- State ----------
const grid = new Uint8Array(W * H), water = new Uint8Array(W * H), moved = new Uint8Array(W * H), loose = new Uint8Array(W * H);
const AIR_NEED = 10; // cells of hard soil to open around a root
const puddle = new Float32Array(W); // rain lying on the hard ground, column by column
// One true thing about earthworms after each level. Sources are in the submission document.
const FACTS = [
  'Earthworm burrows help rain soak into the soil instead of running off.',
  'Burrows let air move between the soil and the sky, and roots need that air.',
  'Earthworm castings hold more nutrients than the soil around them.',
  'Across 58 studies, earthworms raised crop yields by about a quarter on average.',
  'Deep, frequent ploughing can cut earthworm numbers by as much as 90%.',
  'Earthworms help crops most where farmers add little nitrogen fertiliser.'
];
let farm, season, worm, crops, foods, mole, bird, particles, floaters, farmer;
let mode = 'title'; // title | brief | play | harvest | ending
let paused = false;
const keys = {};

// ---------- Shortcut keys, which the player can change ----------
const ACTIONS = [
  ['up', 'Move up', 'KeyW'], ['left', 'Move left', 'KeyA'], ['down', 'Move down', 'KeyS'], ['right', 'Move right', 'KeyD'],
  ['fill', 'Fill soil (hold)', 'ShiftLeft'], ['action', 'Feed roots / pick', 'Space'], ['switch', 'Worm ⇄ farmer', 'Tab'], ['market', 'Open the market', 'KeyB'],
  ['item1', 'Use straw', 'Digit1'], ['item2', 'Use leaves', 'Digit2'], ['item3', 'Use water', 'Digit3'], ['item4', 'Stop the plough', 'Digit4'],
  ['view', 'Change view', 'KeyV'], ['pause', 'Pause', 'KeyP'], ['sound', 'Sound on or off', 'KeyM'], ['restart', 'Restart level', 'KeyR']
];
const BIND = {};
function resetKeys() { for (const [id, , code] of ACTIONS) BIND[id] = code; }
resetKeys();
try { Object.assign(BIND, JSON.parse(localStorage.getItem('earthworm-keys')) || {}); } catch (e) { /* keep the usual keys */ }
function saveKeys() { try { localStorage.setItem('earthworm-keys', JSON.stringify(BIND)); } catch (e) { /* not kept */ } }
const ARROWS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const held = id => keys[BIND[id]] || (ARROWS[id] && keys[ARROWS[id]]) || (BIND[id] === 'ShiftLeft' && keys.ShiftRight);
// on a phone the hints name the buttons on the screen instead of keys
const TOUCH = window.matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search);
const TAPS = { fill: 'the Fill button', action: 'the Feed button', switch: 'the Farmer button', market: 'Market' };
function keyName(id) {
  if (TOUCH && TAPS[id]) return TAPS[id];
  const code = BIND[id];
  return code.startsWith('Key') ? code.slice(3) : code.startsWith('Digit') ? code.slice(5) : code.startsWith('Shift') ? 'Shift'
    : code.startsWith('Numpad') ? 'Num ' + code.slice(6) : code;
}
// keys the browser or the game needs for itself (Ctrl+W would close the tab)
const RESERVED = /^(Control|Meta|Alt|Escape|F\d|Arrow|CapsLock|ContextMenu)/;

// ---------- The market: what the farmer keeps, buys and sells ----------
const RESALE = { straw: 75, leaves: 50, water: 40, compost: 50 };
const newBag = () => ({ straw: 0, leaves: 0, water: 0, produce: 0, compost: 0 });
// the price of a basket rises and falls through the day, so the farmer can choose when to sell
const basketPrice = () => Math.round(season.price * (farm.poisoned ? 1.4 : 1) * (1 + 0.35 * Math.sin(season.t / 7 + season.n * 1.7) + 0.15 * Math.sin(season.t / 2.9)));
const sellPrice = item => item === 'produce' ? basketPrice() : RESALE[item];
function marketBuy(item) {
  if (farm.savings < PRICES[item]) return false;
  farm.savings -= PRICES[item]; farm.bag[item]++;
  return true;
}
function marketSell(item, all) {
  const n = all ? farm.bag[item] : Math.min(1, farm.bag[item]);
  if (!n) return 0;
  const money = n * sellPrice(item);
  farm.bag[item] -= n; farm.savings += money; farm.earned += money; season.picked += money;
  return money;
}
const mouse = { down: false, x: 0, y: 0 };
const fliers = []; // picked vegetables on their way into the basket

// How far the small beginning has grown. Spraying chemicals stops it.
function growthLevel() { return !farm || farm.poisoned ? 0 : Math.min(3, Math.ceil(farm.season * 0.6)); }

// Day and night. 0 is full daylight, 1 is deep night.
function nightness() {
  const p = (season.t % DAY) / DAY;
  return p < 0.62 ? 0 : p < 0.74 ? (p - 0.62) / 0.12 : p < 0.9 ? 1 : (1 - p) / 0.1;
}
const dayNumber = () => Math.floor(season.t / DAY) + 1;
const dayCount = () => Math.ceil(season.time / DAY);
function cropStage(c) {
  return c.growth >= 0.95 ? 'Ripe' : c.growth >= 0.6 ? (season.crop === 'paddy' ? 'Grain' : 'Fruit') : c.growth >= 0.25 ? 'Flowering' : 'Seedling';
}

// The first level: what to do right now, worked out from the field itself.
function tutorial() {
  const c = crops[0];
  if (!season.taught.water) {
    if (!season.reached && worm.y < GROUND + 3 * T) season.reached = true;
    return season.reached ? [1, 'Dig from the surface down to the roots and across the circle. The rain will follow you.'] : [0, 'You are the worm. Rain is sitting on the hard ground. Swim up to it.'];
  }
  if (!season.taught.closed) return [2, 'The roots are drinking. Hold ' + keyName('fill') + ' to fill the burrow behind you, so they do not drown.'];
  if (c.food < FOOD_FULL) return worm.gut ? [4, 'Go to the roots and press ' + keyName('action') + ' to leave castings there.'] : [3, 'Swim up and pull a fallen leaf down into the soil.'];
  return [5, 'Well done! Watch the days pass while your plant grows.'];
}
function gutMax() { return GUT_MAX + growthLevel(); }

let farmsStarted = 0;
// The first farm uses the designed layouts. Every replay moves the crops and rocks.
function layoutFor(n) {
  const cfg = SEASONS[n];
  if (!farm || !farm.seed || cfg.guided) return cfg;
  const r = rng(farm.seed * 97 + n);
  const crops = cfg.crops.map(([x, y]) => [clamp(x + Math.round((r() - 0.5) * 6), 7, W - 8), clamp(y + Math.round((r() - 0.5) * 6), 34, 46)]);
  const rocks = cfg.rocks.map(([x, y, rx, ry]) => [clamp(x + Math.round((r() - 0.5) * 10), 4, W - 5), clamp(y + Math.round((r() - 0.5) * 4), 29, 50), rx, ry])
    .filter(([x, y, rx, ry]) => crops.every(([cx, cy]) => Math.abs(x - cx) > rx + 3 || Math.abs(y - cy) > ry + 3));
  return { ...cfg, crops, rocks };
}
function newFarm() {
  // loose: burrows left from earlier levels. colony: worms born here. seed: a new field layout each replay.
  farm = { season: 0, savings: 500, earned: 0, owned: new Set(), poisoned: false, loose: null, colony: 0, seed: farmsStarted++, bag: newBag() };
}

function cellAt(px, py) {
  const x = Math.floor(px / T), y = Math.floor(py / T);
  if (x < 0 || x >= W || y >= H) return ROCK;
  return y < SURF ? SKY : grid[idx(x, y)];
}

function forEllipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x < 1 || x >= W - 1 || y < SURF || y >= H - 1) continue;
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.05) fn(idx(x, y));
    }
}

function loadSeason(n) {
  const cfg = layoutFor(n);
  const rand = rng(400 + n + 31 * (farm ? farm.seed : 0));
  season = { ...cfg, n, t: 0, waterTick: 0, waterAcc: 0, foodAcc: 0, digSound: 0, done: false,
    taught: { water: false, closed: false, fed: false }, intro: 0, reached: false, flow: 0, rainNow: false, role: 'worm', picked: 0, fillIn: 0, thud: -1, lives: LIVES, shake: 0, flash: 0, rat: null, ratIn: 30,
    // the tractor comes from the second level, more often later
    tractor: n ? { state: 'away', in: [0, 50, 42, 36, 32, 30][n], every: [0, 60, 52, 46, 42, 40][n], x: 0, dir: 1 } : null };
  grid.fill(SKY); water.fill(0); loose.fill(0); puddle.fill(cfg.wet);
  if (farm && farm.loose) loose.set(farm.loose); // old burrows are still soft
  for (let y = SURF; y < H; y++)
    for (let x = 0; x < W; x++)
      grid[idx(x, y)] = (x === 0 || x === W - 1 || y === H - 1) ? ROCK : SOIL;
  for (const [cx, cy, rx, ry] of cfg.rocks) forEllipse(cx, cy, rx, ry, i => grid[i] = ROCK);
  paintTerrain(rand, cfg);

  crops = cfg.crops.map(([x, y], i) => ({ i, x, y, px: (x + 0.5) * T, py: (y + 0.5) * T,
    moisture: 25, food: 0, air: 0, growth: 0.04, wet: 0, damp: 0, rotting: false, stars: 0, sip: 0, pop: 0, had: 0, straw: false }));

  foods = [];
  for (let k = 0; k < 80 && foods.length < 8; k++) addFood(rand, false); // leaves fallen on the ground
  for (let k = 0; k < 4; k++) addFood(rand, true); // dung buried by the compost pit

  const [sx, sy] = cfg.start;
  worm = { x: (sx + 0.5) * T, y: (sy + 0.5) * T, a: 0, trail: [], gut: 0, inv: 0, moving: false, surface: 0 };
  for (let i = 0; i < 320; i++) worm.trail.push({ x: worm.x - Math.min(i * 1.2, 40), y: worm.y });
  dig(worm.x, worm.y, 20); dig(worm.x - 28, worm.y, 14);

  mole = cfg.mole ? { x: 70 * T, y: 50 * T, vx: -1, flee: 0 } : null;
  bird = null; particles = []; floaters = [];
  farmer = { x: crops[0].px - 60, dir: 1, step: 0, say: '' };

  // the colony born in earlier levels
  season.helpers = Array.from({ length: farm ? farm.colony : 0 }, (_, i) =>
    ({ x: (8 + i * 37) * T, y: (47 - i) * T, a: 0, work: 0, trail: [] }));
  if (farm && farm.loose) for (let y = SURF; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
    if (loose[idx(x, y)] && grid[idx(x, y)] === SOIL) oldBurrow((x + 0.5) * T, (y + 0.5) * T);

  if (farm.poisoned) {
    season.toxic = [];
    for (let k = 0; k < 200 && season.toxic.length < 6; k++) {
      const x = 5 + rand() * 86 | 0, y = 26 + rand() * 24 | 0;
      if (grid[idx(x, y)] === SOIL && dist(x, y, sx, sy) > 10 && crops.every(c => dist(x, y, c.x, c.y) > 6))
        season.toxic.push({ x: (x + 0.5) * T, y: (y + 0.5) * T });
    }
  } else season.toxic = [];
}

// Leaves fall on the ground; dung is buried near the farmer's compost pit.
function addFood(rand, atPit) {
  const x = atPit ? clamp(season.pit + Math.round((rand() - 0.5) * 14), 2, W - 3) : 3 + (rand() * (W - 6) | 0);
  const y = atPit ? SURF + 2 + (rand() * 8 | 0) : SURF;
  const px = (x + 0.5) * T, py = atPit ? (y + 0.5) * T : GROUND - 3;
  if (atPit && grid[idx(x, y)] !== SOIL) return;
  if (foods.some(f => dist(f.x, f.y, px, py) < 34)) return;
  if (season.crops.some(([cx, cy]) => atPit ? dist(cx, cy, x, y) < 4 : Math.abs(cx - x) < 3)) return;
  foods.push({ x: px, y: py, a: atPit ? rand() * TAU : (rand() - 0.5) * 0.5, kind: atPit ? 'dung' : 'leaf' });
}

// ---------- Digging and plugging ----------
function dig(px, py, r, soften = true) {
  let n = 0;
  const x0 = Math.max(1, Math.floor((px - r) / T)), x1 = Math.min(W - 2, Math.floor((px + r) / T));
  const y0 = Math.max(SURF, Math.floor((py - r) / T)), y1 = Math.min(H - 2, Math.floor((py + r) / T));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = idx(x, y);
      if (grid[i] !== SOIL || dist((x + 0.5) * T, (y + 0.5) * T, px, py) > r) continue;
      grid[i] = TUNNEL; n++;
      if (soften) loose[i] = 1;
      carve((x + 0.5) * T, (y + 0.5) * T, 9.5);
    }
  carve(px, py, 10.5); // a round bore gives the tunnel smooth walls
  return n;
}

// Castings close the tunnel just behind the worm, which stops the water.
function plug(quiet) {
  const tail = worm.trail[24];
  const R = 25;
  let n = 0;
  for (let y = Math.floor((tail.y - R) / T); y <= Math.floor((tail.y + R) / T); y++)
    for (let x = Math.floor((tail.x - R) / T); x <= Math.floor((tail.x + R) / T); x++) {
      if (x < 1 || x >= W - 1 || y < SURF || y >= H - 1) continue;
      const i = idx(x, y);
      if (grid[i] !== TUNNEL || dist((x + 0.5) * T, (y + 0.5) * T, tail.x, tail.y) > R) continue;
      grid[i] = SOIL; water[i] = 0; n++;
      restoreSoil((x + 0.5) * T, (y + 0.5) * T);
    }
  // closing beside roots also soaks up the water standing around them
  const near = crops.find(c => dist(c.px, c.py, tail.x, tail.y) < (ROOT_R + 2) * T);
  if (near) {
    for (let y = near.y - 3; y <= near.y + 3; y++)
      for (let x = near.x - 3; x <= near.x + 3; x++)
        if (water[idx(x, y)] && (x - near.x) ** 2 + (y - near.y) ** 2 <= (ROOT_R + 0.5) ** 2) { water[idx(x, y)] = 0; n++; }
    near.wet = 0; near.damp = 0; near.rotting = false;
  }
  if (!n) { if (!quiet) floater(worm.x, worm.y - 16, 'Nothing to fill here'); return; }
  if (!season.guided || season.taught.water) season.taught.closed = true;
  splash(tail.x, tail.y, '#c98f4e', quiet ? 3 : 12);
  if (!quiet || season.t - season.thud > 0.3) { season.thud = season.t; sound.plug(); }
}

function feed() {
  const c = crops.find(c => c.food < FOOD_FULL && dist(c.px, c.py, worm.x, worm.y) < 5.5 * T);
  if (!worm.gut) { floater(worm.x, worm.y - 16, 'Eat first'); return; }
  if (!c) { floater(worm.x, worm.y - 16, 'Go closer to hungry roots'); return; }
  worm.gut--; c.food++; season.taught.fed = true;
  farm.bag.compost++; // the farmer can bag the castings and sell them
  enrich(c.px, c.py);
  splash(c.px, c.py, '#e8a020', 14);
  floater(c.px, c.py - 30, c.food >= FOOD_FULL ? 'Well fed' : 'Fed');
  sound.feed();
}

// ---------- Water ----------
function isOpen(x, y) {
  if (x < 1 || x >= W - 1 || y < SURF || y >= H - 1) return false;
  const i = idx(x, y);
  return grid[i] === TUNNEL && !water[i];
}
function moveWater(from, to) { water[from] = 0; water[to] = 1; moved[to] = 1; season.flow++; }

function stepWater() {
  moved.fill(0);
  season.flow = 0;
  let total = 0;
  season.waterTick++;
  for (let y = H - 2; y >= SURF; y--) {
    const ltr = (y + season.waterTick) & 1;
    for (let k = 1; k < W - 1; k++) {
      const x = ltr ? k : W - 1 - k, i = idx(x, y);
      if (!water[i] || moved[i]) continue;
      total++;
      if (isOpen(x, y + 1)) { moveWater(i, idx(x, y + 1)); continue; }
      const d = Math.random() < 0.5 ? 1 : -1;
      if (isOpen(x + d, y) && isOpen(x + d, y + 1)) { moveWater(i, idx(x + d, y + 1)); continue; }
      if (isOpen(x - d, y) && isOpen(x - d, y + 1)) { moveWater(i, idx(x - d, y + 1)); continue; }
      let went = false, stopA = false, stopB = false;
      for (let s = 1; s <= 10 && !went; s++)
        for (const dir of [d, -d]) {
          if (dir === d ? stopA : stopB) continue;
          if (!isOpen(x + dir * s, y)) { if (dir === d) stopA = true; else stopB = true; continue; }
          if (isOpen(x + dir * s, y + 1) && isOpen(x + dir, y)) { moveWater(i, idx(x + dir, y)); went = true; break; }
        }
      if (went) continue;
      if (isOpen(x + d, y) && Math.random() < 0.5) { moveWater(i, idx(x + d, y)); continue; }
      if (Math.random() < (y < SURF + 10 ? 0.006 : 0.0008)) water[i] = 0; // shallow burrows dry fast, deep ones hold water
    }
  }
  // puddles drain into any burrow that opens at the surface
  for (let x = 1; x < W - 1 && total < WATER_CAP; x++) {
    const i = idx(x, SURF);
    if (grid[i] !== TUNNEL || water[i] || Math.random() > 0.45) continue;
    for (let d = 0; d <= 9; d++) {
      const from = x - d > 0 && puddle[x - d] >= 1 ? x - d : x + d < W - 1 && puddle[x + d] >= 1 ? x + d : -1;
      if (from < 0) continue;
      puddle[from]--; water[i] = 1; total++; season.flow++;
      break;
    }
  }
}

// Showers come and go. What does not run down a burrow dries in the sun.
function updateRain(dt) {
  const r = season.rain, since = season.t - r.first;
  season.rainNow = since >= 0 && since % r.every < r.len;
  const dry = 0.03 * (season.dries || 1) * (1 - 0.6 * nightness());
  for (let x = 1; x < W - 1; x++)
    puddle[x] = season.rainNow ? Math.min(8, puddle[x] + r.rate * dt) : Math.max(0, puddle[x] - dry * dt);
}

// ---------- Crops ----------
function updateCrops(dt) {
  const drain = season.drain * (farm.owned.has('mulch') ? 0.55 : 1) * lerp(1.15, 0.5, nightness());
  for (const c of crops) {
    let opened = 0;
    for (let y = c.y - 4; y <= c.y + 4; y++)
      for (let x = c.x - 4; x <= c.x + 4; x++) if (loose[idx(x, y)] && (x - c.x) ** 2 + (y - c.y) ** 2 <= 18) opened++;
    if (c.air < 1 && opened >= AIR_NEED) { floater(c.px, c.py - 34, 'Roots can breathe!'); splash(c.px, c.py, '#c9a06a', 16); sound.feed(); }
    c.air = Math.max(c.air, Math.min(1, opened / AIR_NEED));
    c.moisture = Math.max(0, c.moisture - drain * dt * (c.straw ? 0.45 : 1));
    if (c.air < 1) c.moisture = Math.max(c.moisture, 14); // a little rain seeps into hard soil: enough for a poor crop
    c.pop = Math.max(0, c.pop - dt * 1.6);
    c.had = Math.max(0, c.had - dt);
    let standing = 0, first = -1;
    for (let y = c.y - 3; y <= c.y + 3; y++)
      for (let x = c.x - 3; x <= c.x + 3; x++)
        if (water[idx(x, y)] && (x - c.x) ** 2 + (y - c.y) ** 2 <= ROOT_R * ROOT_R) { standing++; first = idx(x, y); }
    c.sip -= dt;
    if (standing) {
      if (!c.had && c.moisture < 60) { floater(c.px, c.py - 34, 'Water!'); splash(c.px, c.py, '#bfe9ff', 16); }
      c.had = 6;
    }
    if (standing && c.sip <= 0) { // full roots still soak up leftovers, just more slowly
      water[first] = 0; c.sip = c.moisture < 96 ? 0.12 : 0.2; c.moisture = Math.min(100, c.moisture + 6);
      splash((first % W + 0.5) * T, (Math.floor(first / W) + 0.5) * T, '#8fd8ff', 2);
      sound.drip(c.moisture / 100);
    }
    if (c.moisture > 60) season.taught.water = true;
    // roots drown when water keeps reaching them although they are already full
    c.damp = standing ? 0.8 : c.damp - dt;
    c.wet = c.damp > 0 && c.moisture > 85 ? c.wet + dt : Math.max(0, c.wet - dt * 2);
    const wasRotting = c.rotting;
    c.rotting = c.wet > season.rotAfter;
    if (c.rotting && !wasRotting) { floater(c.px, c.py - 34, 'Drowning!'); sound.warn(); }

    const before = stars(c), stage = cropStage(c);
    if (c.rotting) c.growth = Math.max(0.04, c.growth - dt * 0.003);
    else if (c.moisture > 12) {
      // without the worm the crop stays small; without castings it cannot fill out
      const cap = c.air < 1 ? 0.3 : !c.food ? 0.62 : c.food < FOOD_FULL ? 0.9 : 1;
      const next = c.growth + dt / (season.guided ? (c.food >= FOOD_FULL ? 22 : 75) : 68) * (0.55 + 0.45 * c.food / FOOD_FULL);
      c.growth = Math.max(c.growth, Math.min(cap, next));
    }
    if (cropStage(c) !== stage) { c.pop = 1; splash(c.px, GROUND - 30, '#b9e36a', 14); }
    if (stars(c) > before) {
      let gift = 0;
      if (stars(c) > (c.paid || 0)) { c.paid = stars(c); gift = 40 + Math.round(Math.random() * 260); farm.savings += gift; farm.earned += gift; sound.coins(); }
      floater(c.px, GROUND - 90, '★'.repeat(stars(c)) + (gift ? '  +' + rupees(gift) : ''));
      splash(c.px, GROUND - 40, '#ffd35a', 18);
      sound.bloom(stars(c));
    }
  }
}
const stars = c => c.growth >= 0.95 ? 3 : c.growth >= 0.6 ? 2 : c.growth >= 0.25 ? 1 : 0;

// ---------- Worm ----------
function inputVector() {
  let x = 0, y = 0;
  if (held('left')) x--;
  if (held('right')) x++;
  if (held('up')) y--;
  if (held('down')) y++;
  if (!x && !y && mouse.down) {
    const [wx, wy] = toWorld(mouse.x, mouse.y);
    if (dist(wx, wy, worm.x, worm.y) > 10) { x = wx - worm.x; y = wy - worm.y; }
  }
  const m = Math.hypot(x, y);
  return m ? [x / m, y / m] : null;
}

function blocked(px, py) {
  if (py < GROUND + 7) return true;
  return [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].some(([ox, oy]) => cellAt(px + ox, py + oy) === ROCK);
}

function updateWorm(dt) {
  worm.inv = Math.max(0, worm.inv - dt);
  const v = season.role === 'worm' ? inputVector() : null;
  worm.moving = false;
  if (v) {
    const want = Math.atan2(v[1], v[0]);
    worm.a += clamp(Math.atan2(Math.sin(want - worm.a), Math.cos(want - worm.a)), -dt * 14, dt * 14);
    const wet = water[idx(clamp(worm.x / T | 0, 0, W - 1), clamp(worm.y / T | 0, 0, H - 1))];
    const inSoil = cellAt(worm.x + v[0] * 14, worm.y + v[1] * 14) === SOIL;
    const old = loose[idx(clamp((worm.x + v[0] * 14) / T | 0, 0, W - 1), clamp((worm.y + v[1] * 14) / T | 0, 0, H - 1))];
    const speed = wet ? 85 : inSoil ? (old ? 150 : 115) : 170; // old burrows are quicker to reopen
    const sx = v[0] * speed * dt, sy = v[1] * speed * dt, ox = worm.x, oy = worm.y;
    if (!blocked(worm.x + sx, worm.y + sy)) { worm.x += sx; worm.y += sy; }
    else if (!blocked(worm.x + sx, worm.y)) worm.x += sx;
    else if (!blocked(worm.x, worm.y + sy)) worm.y += sy;
    worm.moving = dist(ox, oy, worm.x, worm.y) > 0.01;
    if (worm.moving) {
      const n = dig(worm.x, worm.y, DIG_R);
      if (n) {
        if (Math.random() < 0.5) splash(worm.x, worm.y, '#a57b52', 1);
        if ((season.digSound -= n) <= 0) { sound.crunch(); season.digSound = 4; }
      }
    }
  }
  let head = worm.trail[0];
  while (dist(head.x, head.y, worm.x, worm.y) >= 1.2) {
    const d = dist(head.x, head.y, worm.x, worm.y);
    head = { x: head.x + (worm.x - head.x) / d * 1.2, y: head.y + (worm.y - head.y) / d * 1.2 };
    worm.trail.unshift(head);
  }
  if (worm.trail.length > 320) worm.trail.length = 320;

  const mouths = [{ x: worm.x, y: worm.y }];
  for (let i = foods.length - 1; i >= 0; i--) {
    const f = foods[i];
    // a leaf on the ground is pulled down from just below it
    const reach = m => f.kind === 'leaf' ? Math.abs(f.x - m.x) <= 18 && m.y < GROUND + 22 : dist(f.x, f.y, m.x, m.y) <= 16;
    if (worm.gut >= gutMax() || !mouths.some(reach)) continue;
    foods.splice(i, 1); worm.gut = Math.min(gutMax(), worm.gut + (f.kind === 'leaf' ? 2 : 1)); // surface leaves are rich, but birds watch
    splash(f.x, f.y, '#e0a14a', 9);
    if (f.kind === 'leaf') floater(f.x, GROUND + 26, 'Rich leaf +2');
    sound.eat();
  }
  for (const t of season.toxic)
    if (worm.inv <= 0 && dist(t.x, t.y, worm.x, worm.y) < 22) hurt(1, 'Poisoned soil!');
}

function hurt(loss, message) {
  worm.inv = 2.5;
  worm.gut = Math.max(0, worm.gut - loss);
  floater(worm.x, worm.y - 18, message);
  splash(worm.x, worm.y, '#f0a58c', 20);
  sound.hurt();
}

// ---------- Mole and birds ----------
function updateMole(dt) {
  if (!mole) return;
  const cx = mole.x / T | 0, cy = mole.y / T | 0;
  let wet = 0;
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) wet += water[idx(x, y)] || 0;
  if (wet >= 3 && mole.flee <= 0) {
    mole.flee = 9; mole.vx = mole.x < WW / 2 ? 1 : -1;
    floater(mole.x, mole.y - 20, 'Splash!');
  }
  mole.flee -= dt;
  const d = dist(mole.x, mole.y, worm.x, worm.y);
  if (mole.flee <= 0 && d < 10 * T && season.t > 12) {
    const pace = 46 * (1 + 0.35 * nightness());
    mole.x += (worm.x - mole.x) / d * pace * dt;
    mole.y += (worm.y - mole.y) / d * pace * dt;
    mole.vx = worm.x > mole.x ? 1 : -1;
  } else {
    mole.x += mole.vx * (mole.flee > 0 ? 80 : 40) * dt;
    mole.y += (50 * T - mole.y) * dt * 0.3;
    if (mole.x > 88 * T) mole.vx = -1;
    if (mole.x < 8 * T) mole.vx = 1;
  }
  mole.x = clamp(mole.x, 4 * T, 92 * T);
  mole.y = clamp(mole.y, (SURF + 10) * T, 51 * T);
  dig(mole.x, mole.y, 15, false);
  if (d < 22 && worm.inv <= 0 && mole.flee <= 0 && season.role === 'worm') {
    caught('mole');
    mole.flee = 5; mole.vx = worm.x > mole.x ? -1 : 1;
  }
}

function updateBird(dt) {
  // a farmer standing close keeps the birds away
  const guarded = Math.abs(farmer.x - worm.x) < 130;
  if (!season.birds || farm.owned.has('scarecrow') || nightness() > 0.5 || guarded) { bird = null; return; }
  worm.surface = worm.y < GROUND + 3.5 * T ? worm.surface + dt : 0;
  if (!bird && worm.surface > 0.6 && worm.inv <= 0 && season.role === 'worm') { bird = { t: 0, x: worm.x }; floater(worm.x, worm.y - 24, 'Bird! Go down!'); sound.warn(); }
  if (!bird) return;
  bird.t += dt;
  if (bird.t < 1.5) bird.x = lerp(bird.x, worm.x, dt * 4);
  else if (bird.t - dt < 1.6 && worm.y < GROUND + 4.5 * T && Math.abs(worm.x - bird.x) < 34) caught('bird');
  if (bird && bird.t > 2.3) { bird = null; worm.surface = 0; }
}

// ---------- Caught: one life. The warnings are long enough to get away ----------
const ENEMY = { mole: 'The mole caught you', bird: 'A bird ate you', rat: 'A rat ate you', tractor: 'The plough hit you' };
function caught(by) {
  if (worm.inv > 0 || mode !== 'play' || demo) return;
  season.lives--;
  season.shake = 0.6; season.flash = 0.7;
  splash(worm.x, worm.y, by === 'bird' ? '#2b2a33' : '#f0a58c', 34);
  sound.hurt();
  if (season.lives <= 0) { mode = 'lost'; sound.quiet(); showLost(ENEMY[by]); return; }
  floater(worm.x, worm.y - 24, ENEMY[by] + '!');
  const [sx, sy] = layoutFor(farm.season).start;
  worm.x = (sx + 0.5) * T; worm.y = (sy + 0.5) * T; worm.gut = 0; worm.inv = 3; worm.surface = 0;
  worm.trail = Array.from({ length: 320 }, (_, i) => ({ x: worm.x - Math.min(i * 1.2, 40), y: worm.y }));
  dig(worm.x, worm.y, 20);
  bird = null; season.rat = null;
}

// ---------- The tractor: farm work that does not look out for worms ----------
const PLOUGH = 5; // rows of top soil the plough turns
function updateTractor(dt) {
  const tr = season.tractor;
  if (!tr) return;
  if (tr.state === 'away') {
    if ((tr.in -= dt) <= 0) { tr.state = 'warn'; tr.in = 7; tr.dir = Math.random() < 0.5 ? 1 : -1; tr.x = tr.dir > 0 ? -110 : WW + 110; sound.warn(); }
    return;
  }
  if (tr.state === 'warn') { if ((tr.in -= dt) <= 0) tr.state = 'plough'; return; }
  tr.x += tr.dir * 230 * dt;
  season.shake = Math.max(season.shake, 0.12);
  const back = tr.x - tr.dir * 70, col = Math.floor(back / T);
  if (col > 0 && col < W - 1) {
    for (let y = SURF; y < SURF + PLOUGH; y++) {
      const i = idx(col, y);
      if (grid[i] !== TUNNEL) continue;
      grid[i] = SOIL; water[i] = 0; restoreSoil((col + 0.5) * T, (y + 0.5) * T);
    }
    if (Math.random() < 0.7) splash(back, GROUND - 2, Math.random() < 0.5 ? '#8a5a32' : '#b9895c', 2);
  }
  for (const f of foods) if (f.kind === 'leaf' && Math.abs(f.x - back) < 10) { f.kind = 'dung'; f.y = GROUND + 46; } // ploughed under
  if (Math.abs(worm.x - back) < 30 && worm.y < GROUND + PLOUGH * T) caught('tractor');
  if (tr.x < -130 || tr.x > WW + 130) { tr.state = 'away'; tr.in = tr.every; }
}

// ---------- The rat: comes down open burrows ----------
function ratPath(fx, fy) {
  const open = i => grid[i] === TUNNEL && !water[i];
  const goal = idx(clamp(worm.x / T | 0, 1, W - 2), clamp(worm.y / T | 0, SURF, H - 2));
  const start = idx(fx, fy), prev = new Map([[start, -1]]), q = [start];
  for (let h = 0; h < q.length; h++) {
    const k = q[h];
    if (k === goal) { const out = []; for (let j = k; j !== -1; j = prev.get(j)) out.unshift(j); return out; }
    for (const step of [W, -1, 1, -W, W - 1, W + 1, -W - 1, -W + 1]) {
      const n = k + step;
      if (n < 0 || n >= W * H || prev.has(n) || !open(n)) continue;
      prev.set(n, k); q.push(n);
    }
  }
  return null;
}
function updateRat(dt) {
  if (season.n < 2) return;
  let r = season.rat;
  if (!r) {
    if ((season.ratIn -= dt) > 0) return;
    r = season.rat = { x: worm.x < WW / 2 ? WW - 30 : 30, y: GROUND - 12, dir: 1, mode: 'surface', t: 16, think: 0, sniff: 0, path: null };
    floater(clamp(r.x, 90, WW - 90), GROUND - 40, 'A rat!');
    sound.warn();
  }
  r.t -= dt; r.think -= dt;
  const leave = () => { season.rat = null; season.ratIn = 26; };
  if (r.mode === 'leave') { r.y = GROUND - 12; r.x += r.dir * 190 * dt; if (r.x < -40 || r.x > WW + 40) leave(); return; }
  if (water[idx(clamp(r.x / T | 0, 0, W - 1), clamp(r.y / T | 0, 0, H - 1))]) { floater(r.x, r.y - 18, 'Splash!'); r.mode = 'leave'; return; }
  if (r.t <= 0) { r.mode = 'leave'; return; }
  if (r.mode === 'burrow') {
    if (r.think <= 0) {
      r.think = 0.4;
      r.path = ratPath(clamp(r.x / T | 0, 1, W - 2), clamp(r.y / T | 0, SURF, H - 2));
      if (!r.path) { floater(r.x, r.y - 18, 'Shut out!'); r.mode = 'surface'; r.y = GROUND - 12; r.think = 1.5; return; }
    }
    let move = 100 * dt;
    while (move > 0 && r.path.length) {
      const k = r.path[0], tx = (k % W + 0.5) * T, ty = (Math.floor(k / W) + 0.5) * T, d = dist(r.x, r.y, tx, ty);
      if (tx !== r.x) r.dir = Math.sign(tx - r.x);
      if (d <= move) { r.x = tx; r.y = ty; move -= d; r.path.shift(); }
      else { r.x += (tx - r.x) / d * move; r.y += (ty - r.y) / d * move; move = 0; }
    }
  } else {
    r.y = GROUND - 12;
    const gap = worm.x - r.x;
    if (Math.abs(gap) > 4) { r.dir = Math.sign(gap); r.x += r.dir * Math.min(Math.abs(gap), 85 * dt); }
    if (r.think <= 0) {
      r.think = 0.5;
      const col = clamp(r.x / T | 0, 1, W - 2);
      for (let x = Math.max(1, col - 2); x <= Math.min(W - 2, col + 2); x++) {
        const i = idx(x, SURF);
        if (grid[i] !== TUNNEL || water[i]) continue;
        const found = ratPath(x, SURF);
        if (found) { r.mode = 'burrow'; r.path = found; r.x = (x + 0.5) * T; r.y = GROUND + 8; floater(r.x, GROUND + 34, 'Rat in the burrow!'); break; }
      }
    }
    // it can also scratch out a worm lying just under the surface
    r.sniff = Math.abs(gap) < 22 && worm.y < GROUND + 30 ? r.sniff + dt : 0;
    if (r.sniff > 1.6 && season.role === 'worm') caught('rat');
  }
  if (season.rat && season.role === 'worm' && r.mode === 'burrow' && dist(r.x, r.y, worm.x, worm.y) < 20) caught('rat');
}

// ---------- Farmer: the in-world guide ----------
function updateFarmer(dt) {
  const drown = crops.find(c => c.rotting);
  const dry = crops.filter(c => c.moisture < 22).sort((a, b) => a.moisture - b.moisture)[0];
  const hungry = crops.find(c => c.food < FOOD_FULL && c.moisture >= 22);
  const hard = crops.find(c => c.air < 1);
  const ripe = crops.find(c => c.growth >= 0.95);
  farmer.say = drown ? 'Too much water! Close it!' : ripe && !season.guided ? 'Ripe! Come and pick it.' : hard ? 'This soil is hard. Only you can open it.' : dry ? 'This one is thirsty.' : hungry ? 'Feed these roots, friend.' : 'Look how they grow!';
  let d = 0;
  if (season.role === 'farmer') {
    d = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    if (!d && mouse.down) { const gap = toWorld(mouse.x, mouse.y)[0] - farmer.x; if (Math.abs(gap) > 8) d = Math.sign(gap); }
    d *= 190 * dt;
    if (season.t - farmer.act < 1) d = 0; // he finishes the job first
  } else if (season.guided) { // in the first level he walks over to show where help is needed
    const target = drown || hard || dry || hungry, gap = (target ? target.px : WW / 2) - 74 - farmer.x;
    if (Math.abs(gap) > 3) d = Math.sign(gap) * Math.min(Math.abs(gap), 70 * dt);
  }
  if (d) { farmer.dir = Math.sign(d); farmer.x = clamp(farmer.x + d, 40, WW - 40); farmer.step += Math.abs(d) * 0.11; }
}

function switchRole() {
  if (season.guided) return;
  season.role = season.role === 'worm' ? 'farmer' : 'worm';
  mouse.down = false;
  floater(season.role === 'worm' ? worm.x : farmer.x, season.role === 'worm' ? worm.y - 26 : GROUND + 40, season.role === 'worm' ? 'You are the worm' : 'You are the farmer');
}

const beside = test => crops.filter(c => Math.abs(c.px - farmer.x) < 70 && test(c)).sort((a, b) => Math.abs(a.px - farmer.x) - Math.abs(b.px - farmer.x))[0];
function farmerDo(what) {
  if (season.role !== 'farmer') return;
  const say = text => floater(farmer.x, GROUND + 40, text);
  if (what === 'pick') {
    const ripe = beside(c => c.growth >= 0.95);
    if (!ripe) { say('Stand by a ripe crop'); return; }
    farm.bag.produce += 3; farmer.act = season.t; farmer.what = 'pick';
    for (let i = 0; i < 5; i++) fliers.push({ x: ripe.px + (i - 2) * 12, y: GROUND - 50 - (i % 2) * 22, at: performance.now() + 250 + i * 90 });
    ripe.growth = 0.04; ripe.food = 0; ripe.paid = 0; ripe.pop = 1; // sown again in the same soft soil
    say('3 baskets picked. Sell them in the market!'); splash(ripe.px, GROUND - 40, '#ffd35a', 26); sound.coins();
    return;
  }
  const stocked = farm.bag[what] > 0;
  if (!stocked && farm.savings < PRICES[what]) { say('Not enough money'); sound.warn(); return; }
  if (what === 'stop') {
    const tr = season.tractor;
    if (!tr || tr.state === 'plough') { say(tr ? 'Too late, it is ploughing' : 'No tractor today'); return; }
    tr.state = 'away'; tr.in = tr.every * 1.5; say('No ploughing: the burrows are safe');
  } else if (what === 'straw') {
    const crop = beside(c => !c.straw);
    if (!crop) { say('Stand by a bare crop'); return; }
    crop.straw = true; say('Straw laid: stays moist'); splash(crop.px, GROUND - 6, '#e8c96c', 18);
  } else if (what === 'leaves') {
    for (const dx of [-36, 0, 36]) foods.push({ x: clamp(farmer.x + dx, 30, WW - 30), y: GROUND - 3, a: (Math.random() - 0.5) * 0.5, kind: 'leaf' });
    say('Leaves for the worm'); splash(farmer.x, GROUND - 10, '#d99a3c', 14);
  } else {
    const at = clamp(Math.floor(farmer.x / T), 1, W - 2);
    for (let x = Math.max(1, at - 6); x <= Math.min(W - 2, at + 6); x++) puddle[x] = Math.min(8, puddle[x] + 5);
    say('Water poured'); splash(farmer.x, GROUND - 40, '#bfe9ff', 30);
  }
  if (stocked) farm.bag[what]--; else farm.savings -= PRICES[what];
  farmer.act = season.t; farmer.what = what;
  sound.feed();
}

// The colony: small worms that soften hard soil around roots, then leave castings there.
function updateHelpers(dt) {
  season.helpers.forEach((h, i) => {
    const hard = crops.filter(c => c.air < 1);
    const goal = hard.length ? hard[i % hard.length] : crops.filter(c => c.food < FOOD_FULL)[0] || crops[i % crops.length];
    const tx = goal.px + Math.sin(season.t * 0.9 + i * 2) * 46, ty = goal.py + Math.cos(season.t * 1.3 + i) * 22;
    const d = dist(h.x, h.y, tx, ty);
    if (d > 2) {
      h.a = Math.atan2(ty - h.y, tx - h.x);
      const step = Math.min(d, 24 * dt), nx = h.x + Math.cos(h.a) * step, ny = h.y + Math.sin(h.a) * step;
      h.x = nx; h.y = clamp(ny, GROUND + 10, WH - 30);
      const k = idx(h.x / T | 0, h.y / T | 0);
      if (grid[k] === SOIL && !loose[k]) { loose[k] = 1; oldBurrow(h.x, h.y); }
    }
    h.trail.unshift({ x: h.x, y: h.y }); if (h.trail.length > 90) h.trail.length = 90;
    if (dist(h.x, h.y, goal.px, goal.py) < 4 * T && goal.air >= 1 && goal.food < FOOD_FULL) {
      if ((h.work += dt) > 14) { h.work = 0; goal.food++; enrich(goal.px, goal.py); floater(goal.px, goal.py - 30, 'A young worm fed it'); }
    }
  });
}

// ---------- Effects ----------
function splash(x, y, color, n) {
  for (let i = 0; i < n && particles.length < 400; i++)
    particles.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.7) * 90, life: 0.4 + Math.random() * 0.6, color });
}
function floater(x, y, text) {
  floaters = floaters.filter(f => Math.abs(f.x - x) > 220 || Math.abs(f.y - y) > 30); // newest message wins
  floaters.push({ x, y, text, life: 1.5 });
}

// ---------- Season flow ----------
function update(dt) {
  season.intro += dt;
  season.t += dt;
  if (season.guided && crops[0].food < FOOD_FULL) season.t = Math.min(season.t, season.time - 45);
  updateRain(dt);
  updateWorm(dt);
  if (season.role === 'worm' && held('fill')) {
    if ((season.fillIn -= dt) <= 0) { season.fillIn = 0.08; plug(true); }
  } else season.fillIn = 0;
  season.waterAcc += dt;
  while (season.waterAcc >= 1 / 30) {
    season.waterAcc -= 1 / 30; stepWater();
  }
  updateCrops(dt);
  updateMole(dt);
  updateBird(dt);
  updateFarmer(dt);
  updateHelpers(dt);
  updateTractor(dt);
  updateRat(dt);
  season.shake = Math.max(0, season.shake - dt);
  season.flash = Math.max(0, season.flash - dt);
  season.foodAcc += dt * (farm.owned.has('compost') ? 2 : 1) * (farm.poisoned ? 0.6 : 1);
  if (season.foodAcc >= 5) { season.foodAcc = 0; if (foods.length < 16) addFood(Math.random, Math.random() < 0.35); }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].life -= dt; floaters[i].y -= 18 * dt;
    if (floaters[i].life <= 0) floaters.splice(i, 1);
  }
  if (mode === 'play' && !demo && (season.t >= season.time || crops.every(c => c.growth >= 1))) harvest();
  sound.tick(dt, crops.reduce((a, c) => a + c.growth, 0) / crops.length);
  sound.ambient(dt, season.flow, nightness(), season.rainNow);
}

function harvest() {
  mode = 'harvest';
  const bonus = farm.poisoned ? 1.4 : 1;
  // a crop the worm never helped is small and poor, and sells for less than half a star
  const poor = Math.round(season.price * 0.4 * bonus);
  const lines = crops.map(c => ({ stars: stars(c), money: !stars(c) ? 0 : c.air < 1 ? poor : Math.round(stars(c) * season.price * bonus) }));
  const early = Math.floor(Math.max(0, season.time - season.t)) * 10;
  // baskets still unsold go at the plain price
  const unsold = farm.bag.produce * Math.round(season.price * bonus);
  farm.bag.produce = 0;
  const total = lines.reduce((a, l) => a + l.money, 0) + early + unsold;
  farm.savings += total; farm.earned += total;
  // the ending is happy when this harvest earned at least half of its stars
  farm.grown = lines.reduce((a, l) => a + l.stars, 0) * 2 >= lines.length * 3;
  // what carries over: the burrows stay, and a well fed field hatches a new worm
  farm.loose = loose.slice();
  const born = farm.colony < 3 && crops.filter(c => c.air >= 1 && c.food > 0).length >= Math.ceil(crops.length / 2);
  if (born) farm.colony++;
  sound.coins();
  const work = { soil: loose.reduce((a, v) => a + v, 0), castings: crops.reduce((a, c) => a + c.food, 0), opened: crops.filter(c => c.air >= 1).length, crops: crops.length, alone: poor * crops.length, unsold, got: total - early + season.picked, fact: FACTS[farm.season], born, colony: farm.colony, picked: season.picked, stars: lines.reduce((a, l) => a + l.stars, 0) };
  showHarvest(lines, early, total, work);
}

function shopItems() {
  return SHOP.filter(s => !farm.owned.has(s.id) && (s.from === undefined || farm.season >= s.from));
}

function buy(id) {
  if (id) {
    const item = SHOP.find(s => s.id === id);
    if (!item || farm.savings < item.cost) return;
    farm.savings -= item.cost;
    farm.owned.add(id);
    if (id === 'babies') farm.colony = Math.min(5, farm.colony + 2);
    if (id === 'chemical') farm.poisoned = true;
  }
  farm.season++;
  openBrief();
}

function openBrief() {
  loadSeason(farm.season);
  farm.snapshot = farm.savings;
  farm.bagSnapshot = { ...farm.bag };
  mode = 'brief';
  showBrief();
}
