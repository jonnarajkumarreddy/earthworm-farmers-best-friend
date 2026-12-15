// "How to play" pictures and the self-playing demo. The demo drives the real game, so what it shows is what you play.
'use strict';

// ---------- The two characters, drawn for the role cards ----------
function portrait(g, who, x, y, w, h) {
  const main = ctx;
  ctx = g;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(IMG.soil, 200, 60, 320, 170, x, y, w, h);
  if (who === 'worm') {
    const cx = x + w / 2, cy = y + h / 2;
    const trail = Array.from({ length: 150 }, (_, i) => ({ x: 62 - i * 1.2, y: Math.sin(i / 24) * 14 }));
    g.translate(cx, cy); g.scale(h / 78, h / 78);
    line(trail.filter((_, i) => i < 110).map(p => [p.x, p.y]), 'rgba(15,6,2,.9)', 30);
    drawBody(0, 120, 12, 0, trail, false);
  } else {
    g.fillStyle = '#7fb0d8'; g.fillRect(x, y, w, h * 0.82);
    g.fillStyle = '#5f7a2c'; g.fillRect(x, y + h * 0.82, w, 6);
    const s = h / 215;
    g.translate(x + w / 2, y + h * 0.84); g.scale(s, s); g.translate(0, -GROUND);
    drawFarmer(0, 3, 1, 0, false);
  }
  g.restore();
  ctx = main;
}
function showGuide() {
  sound.start();
  for (const el of document.querySelectorAll('#guide canvas')) {
    const g = el.getContext('2d');
    portrait(g, el.dataset.who, 0, 0, el.width, el.height);
  }
  screen('guide');
}

// ---------- The demo ----------
let demo = null;
const P = (c, r) => [c * T, r * T];

// steer whoever is being played towards a spot in the field; true once there
function go(x, y) {
  const worms = season.role === 'worm', p = panes[0];
  const there = worms ? dist(worm.x, worm.y, x, y) < 14 : Math.abs(farmer.x - x) < 10;
  mouse.down = !there;
  mouse.x = (x - p.x) * p.z;
  mouse.y = p.top + ((worms ? y : GROUND) - p.y) * p.z;
  return there;
}
// follow a list of spots, one after another
function follow(s, points) {
  s.at ??= 0;
  if (s.at < points.length && go(...points[s.at])) s.at++;
  return s.at >= points.length;
}
function level(n) {
  farm.season = n; loadSeason(n);
  mode = 'play'; season.intro = 3; fliers.length = 0;
  if (season.tractor) season.tractor.in = 999;
  season.ratIn = 999;
  if (mole) mole.flee = 999;
}
function put(x, y) {
  worm.x = x; worm.y = y; worm.inv = 0; worm.surface = 0;
  worm.trail = Array.from({ length: 320 }, (_, i) => ({ x: x - Math.min(i * 1.2, 40), y }));
  dig(x, y, 20);
}
const nearestLeaf = () => foods.filter(f => f.kind === 'leaf').sort((a, b) => Math.abs(a.x - worm.x) - Math.abs(b.x - worm.x))[0];

// ----- full-screen cards, laid out on a 1280 x 720 sheet -----
const INKY = '#f2f5ea', LIME = '#a6d420', AMBER = '#ffb81c';
function words(g, text, x, y, size, colour = INKY, align = 'center', weight = 700) {
  g.font = `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y);
}
function panel(g, x, y, w, h, edge = LIME) {
  g.fillStyle = 'rgba(16,20,14,.94)'; g.fillRect(x, y, w, h);
  g.fillStyle = edge; g.fillRect(x, y, w, 6);
}
function sheet(draw) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const s = Math.min(VW / 1280, VH / 720);
  ctx.translate((VW - 1280 * s) / 2, (VH - 720 * s) / 2); ctx.scale(s, s);
  draw(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function backdrop(g) { g.fillStyle = 'rgba(8,11,6,.88)'; g.fillRect(-640, -360, 2560, 1440); }

const titleCard = g => {
  backdrop(g);
  words(g, 'THEME: SMALL BEGINNINGS', 640, 150, 40, AMBER);
  words(g, 'EARTHWORM', 640, 300, 160);
  g.fillStyle = LIME; g.fillRect(430, 395, 420, 54);
  words(g, "FARMER'S BEST FRIEND", 640, 423, 34, '#101408');
  words(g, 'One tiny worm changes the life of a poor farming family', 640, 530, 38);
  words(g, 'Team UFO · J Raj Kumar Reddy (solo)', 640, 620, 26, '#a9b29c');
};
const rolesCard = g => {
  backdrop(g);
  words(g, 'YOU PLAY TWO ROLES', 640, 62, 54);
  [['worm', 80, 'THE WORM', 'works under the ground', ['Digs: air and rain reach the roots', 'Pulls fallen leaves down as food', 'Fills burrows so roots do not drown']],
    ['farmer', 660, 'THE FARMER', 'works on top of the field', ['Lays straw and pours water', 'Picks the ripe crop', 'Takes it to the village market']]
  ].forEach(([who, x, name, where, jobs]) => {
    panel(g, x, 110, 540, 520);
    portrait(g, who, x + 20, 136, 500, 230);
    words(g, name, x + 270, 405, 46, LIME);
    words(g, where, x + 270, 448, 26, '#a9b29c');
    jobs.forEach((j, i) => words(g, j, x + 270, 500 + i * 40, 30, INKY, 'center', 600));
  });
  words(g, 'Switch between them any time', 640, 672, 32, AMBER);
};
function threeColumns(g, y, columns) {
  columns.forEach(([name, a, b, c, colour], i) => {
    const x = 80 + i * 380;
    panel(g, x, y, 360, 300, colour);
    words(g, name, x + 180, y + 68, 48, colour);
    [a, b, c].forEach((line, k) => words(g, line, x + 180, y + 145 + k * 48, 30, INKY, 'center', 600));
  });
}
const whyCard = g => {
  backdrop(g);
  words(g, 'WHY A WORM?', 640, 90, 64);
  words(g, 'Real earthworm burrows let in air and water, and their castings feed the soil', 640, 165, 34, AMBER);
  threeColumns(g, 240, [['AIR', 'Hard soil', 'chokes the roots.', 'Dig through it.', '#c9a06a'], ['WATER', 'Rain sits on top.', 'Dig it a path', 'down to the roots.', '#43b4f5'], ['FOOD', 'Pull leaves down,', 'then feed', 'the roots.', '#8fd63f']]);
  words(g, 'Every plant needs all three', 640, 620, 38, LIME);
};
const mdaCard = g => {
  backdrop(g);
  words(g, 'THE MDA FRAMEWORK', 640, 110, 64);
  threeColumns(g, 210, [['MECHANICS', 'Dig and fill', 'Eat and feed', 'Farm and sell', LIME], ['DYNAMICS', 'Where to dig', 'When to close', 'Risk near the surface', AMBER], ['AESTHETICS', 'Care', 'Discovery', 'Watching something grow', '#43b4f5']]);
  words(g, 'Rules make the choices, and the choices make the feeling', 640, 600, 36, INKY, 'center', 600);
};
const endCard = g => {
  backdrop(g);
  words(g, 'Something small can begin', 640, 250, 64, INKY);
  words(g, 'something big.', 640, 325, 64, LIME);
  words(g, 'EARTHWORM', 640, 470, 110);
  words(g, "FARMER'S BEST FRIEND", 640, 560, 36, AMBER);
};
function marketCard(g, s) {
  panel(g, 360, 170, 560, 260);
  words(g, 'VILLAGE MARKET', 640, 215, 44);
  words(g, s.sold ? 'Sold!' : `Vegetable baskets × ${farm.bag.produce}`, 640, 295, 38, INKY, 'center', 600);
  words(g, s.sold ? `+ ${rupees(s.sold)}` : 'Sell all', 640, 365, 50, AMBER);
}

// ----- the parts of the demo: one part for each narration line, in order -----
const themeCard = g => {
  backdrop(g);
  words(g, 'OUR THEME', 640, 80, 34, AMBER);
  words(g, 'SMALL BEGINNINGS', 640, 160, 100);
  g.save(); g.translate(0, 0); portrait(g, 'worm', 390, 240, 500, 210); g.restore();
  ['ONE WORM', 'ONE TUNNEL', 'ONE PLANT', 'A WHOLE FARM'].forEach((w, i) => {
    if (demo.t < 0.4 + i * 0.9) return;
    const x = 70 + i * 290;
    panel(g, x, 510, 250, 90);
    words(g, w, x + 125, 560, 38, i === 3 ? LIME : INKY);
    if (i < 3) words(g, '›', x + 270, 556, 60, AMBER);
  });
};
function keycap(g, label, x, y, w = 74) { panel(g, x, y, w, 70); words(g, label, x + w / 2, y + 40, 36); }
const controlsCard = g => {
  backdrop(g);
  words(g, 'HOW YOU PLAY', 640, 80, 64);
  panel(g, 80, 150, 540, 480); panel(g, 660, 150, 540, 480, AMBER);
  words(g, 'COMPUTER', 350, 200, 44, LIME); words(g, 'PHONE', 930, 200, 44, AMBER);
  keycap(g, 'W', 313, 250); keycap(g, 'A', 233, 328); keycap(g, 'S', 313, 328); keycap(g, 'D', 393, 328);
  words(g, 'Move', 350, 432, 30);
  keycap(g, 'SHIFT', 140, 470, 130); words(g, 'Fill', 205, 570, 28);
  keycap(g, 'SPACE', 290, 470, 130); words(g, 'Feed / pick', 355, 570, 28);
  keycap(g, 'TAB', 440, 470, 120); words(g, 'Switch role', 500, 570, 28);
  g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(810, 380, 100, 0, 7); g.fill();
  g.fillStyle = LIME; g.beginPath(); g.arc(810 + Math.cos(demo.t * 2) * 38, 380 + Math.sin(demo.t * 2) * 38, 44, 0, 7); g.fill();
  words(g, 'Thumb stick', 810, 520, 30);
  ['Fill soil', 'Feed', 'Switch', 'Market'].forEach((b, i) => keycap(g, b, 965, 250 + i * 86, 190));
};
const needsCard = g => {
  backdrop(g);
  words(g, 'EVERY PLANT NEEDS THREE THINGS', 640, 80, 60);
  [['AIR', '#c9a06a', 'Hard soil chokes the roots'], ['WATER', '#43b4f5', 'Rain sits on the hard ground'], ['FOOD', '#8fd63f', 'The roots are hungry']].forEach(([name, colour, why], i) => {
    const y = 170 + i * 150, fill = Math.min(1, Math.max(0, (demo.t - 0.5 - i * 0.7) / 1.6));
    panel(g, 140, y, 1000, 120, colour);
    words(g, name, 180, y + 62, 56, colour, 'left');
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(410, y + 30, 690, 32);
    g.fillStyle = colour; g.fillRect(410, y + 30, 690 * fill, 32);
    words(g, why, 410, y + 90, 30, INKY, 'left', 600);
  });
  words(g, 'The bars show what is missing', 640, 650, 36, AMBER);
};
function marketAndShop(g, s) {
  if (s.t < 4) return marketCard(g, s);
  panel(g, 200, 90, 880, 450);
  words(g, 'IMPROVE THE FARM', 640, 140, 52, LIME);
  SHOP.filter(item => !item.harm).forEach((item, i) => {
    if (s.t < 4.4 + i * 0.9) return;
    const y = 200 + i * 82;
    g.fillStyle = 'rgba(166,212,32,.16)'; g.fillRect(230, y, 820, 70);
    words(g, item.name, 260, y + 36, 38, AMBER, 'left');
    words(g, item.give, 520, y + 36, 26, INKY, 'left', 600);
  });
}
const growCard = g => {
  const n = Math.min(SEASONS.length - 1, Math.floor(demo.t / 1.3));
  if (demo.s.level !== n) {
    demo.s.level = n; level(n); season.intro = 3; demo.cam = { x: WW / 2, y: GROUND + 60, z: 1 };
    for (const c of crops) Object.assign(c, { growth: 1, air: 1, food: FOOD_FULL, moisture: 70 });
  }
  panel(g, 140, 590, 1000, 110);
  words(g, `LEVEL ${n + 1}: ${SEASONS[n].name.toUpperCase()}`, 640, 632, 46, LIME);
  words(g, `${crops.length} plant${crops.length > 1 ? 's' : ''}. The farm grows level by level.`, 640, 676, 30, INKY, 'center', 600);
};

const card = (seconds, draw, o = {}) => ({ seconds, card: draw, ...o });
const scene = (seconds, who, head, text, o = {}) => ({ seconds, who, head, text, ...o });
const WORM = 'YOU ARE THE WORM', FARMER = 'YOU ARE THE FARMER', DANGER = 'DANGER';
const PARTS = [
  card(4.6, titleCard),
  card(6.8, themeCard),
  { seconds: 6.8, story: 2, head: 'THE PROBLEM', text: 'The field is hard and dry. Nothing grows.' },
  { seconds: 7.4, story: 6.5, head: 'YOUR GOAL', text: 'Six levels. A new well and a new home.' },
  card(4.6, rolesCard),
  card(5.5, controlsCard),
  card(6.8, needsCard),
  scene(7.5, WORM, 'SWIM TO THE RAIN, THEN DIG', 'Your tunnel gives the roots air, and the water follows you down.',
    { speed: 2.2, enter() { level(0); season.intro = 0; }, tick: s => follow(s, [[760, GROUND + 14], [850, 450], [925, 610], [968, 696], [925, 668], [1012, 668], [968, 700]]) }),
  scene(5.3, WORM, 'FILL THE BURROW', 'Close the way behind you, or the roots drown.',
    { speed: 1.6, tick(s) { keys[BIND.fill] = true; follow(s, [[900, 560], [830, 420], [790, 360]]); }, leave() { keys[BIND.fill] = false; season.taught.closed = true; } }),
  scene(7.5, WORM, 'EAT LEAVES, FEED THE ROOTS', 'Three feeds make a full crop.',
    { speed: 2, belly: true, tick(s) {
      if (!s.full) { const f = nearestLeaf(); if (worm.gut >= 3 || !f || s.t > 2.5) { s.full = true; worm.gut = Math.max(worm.gut, 3); } else go(f.x, GROUND + 12); return; }
      if (go(968, 650) || s.t > 5) { mouse.down = false; if ((s.wait = (s.wait ?? 0.2) - s.dt) <= 0 && crops[0].food < FOOD_FULL) { worm.gut = Math.max(1, worm.gut); feed(); s.wait = 0.45; } }
    } }),
  scene(6, WORM, 'THE PLANT GROWS', 'Up to three stars, and a surprise reward.',
    { speed: 4, look: () => [crops[0].px, GROUND + 90, 1.5], enter() { crops[0].food = FOOD_FULL; }, tick: () => { go(860, 640); } }),
  scene(8.5, FARMER, 'STRAW, WATER, HARVEST', 'Look after the field above while the worm works below.',
    { speed: 2, enter() { level(1); season.role = 'farmer'; farm.savings = 900; farmer.x = 220; },
      tick(s) {
        if (!s.straw) { if (go(crops[0].px - 40, GROUND)) { farmerDo('straw'); s.straw = s.t; } }
        else if (!s.water) { if (s.t - s.straw > 0.8 && go(crops[1].px - 40, GROUND)) { farmerDo('water'); s.water = s.t; Object.assign(crops[2], { growth: 1, air: 1, food: FOOD_FULL, moisture: 80, paid: 3 }); } }
        else if (!s.done) { if (s.t - s.water > 0.8 && go(crops[2].px - 40, GROUND)) { farmerDo('pick'); s.done = s.t; } }
      } }),
  scene(11.3, FARMER, 'MARKET AND FARM SHOP', 'The money improves the farm.',
    { enter() { farm.bag.produce = Math.max(farm.bag.produce, 3); }, overlay: marketAndShop,
      tick(s) { mouse.down = false; if (s.t > 1.4 && !s.sold) s.sold = marketSell('produce', true); } }),
  scene(7, DANGER, 'ONE LIFE: TRACTOR AND BIRDS', 'The plough cuts the top soil. Birds hunt near the surface.',
    { enter() { level(1); put(520, GROUND + 40); Object.assign(season.tractor, { state: 'warn', in: 1, dir: 1, x: -110 }); },
      tick(s) {
        if (s.t < 4) { go(560, GROUND + 230); return; }
        if (!s.birds) { s.birds = true; level(2); put(700, GROUND + 16); demo.cam = null; }
        if (s.t > 5.2) go(720, GROUND + 220); else mouse.down = false;
      } }),
  scene(8, DANGER, 'RAT AND MOLE', 'Fill your tunnel to shut the rat out. Keep away from the mole.',
    { enter() { level(2); puddle.fill(0); for (let y = GROUND + 4; y < GROUND + 170; y += 6) dig(450, y, 13); for (let x = 450; x < 640; x += 6) dig(x, GROUND + 170, 13); put(590, GROUND + 170); season.rat = { x: 400, y: GROUND - 12, dir: 1, mode: 'surface', t: 16, think: 0, sniff: 0, path: null }; },
      tick(s) {
        if (s.t < 5) { keys[BIND.fill] = s.t > 2.2; go(s.t > 2.2 ? 1000 : 640, GROUND + 190); return; }
        if (!s.mole) { s.mole = true; keys[BIND.fill] = false; level(3); put(500, 560); season.t = 14; mole.x = 760; mole.y = 600; mole.flee = 0; demo.cam = null; }
        go(160, 470);
      }, leave() { keys[BIND.fill] = false; } }),
  card(8.3, growCard, { bare: true }),
  card(5, mdaCard),
  card(5, endCard)
];
PARTS.forEach((p, i) => p.voice = i);

function startDemo() {
  sound.start();
  const seeds = farmsStarted;
  newFarm(); farm.seed = 0; farm.colony = 0; // the same fields every time
  demo = { i: -1, t: 0, view: viewMode, seeds };
  viewMode = 0; paused = false; level(0);
  screen(null); current = 'demo';
  $('hud').hidden = true; $('demoBar').hidden = false;
  nextPart();
}
function stopDemo() {
  if (!demo) return;
  viewMode = demo.view; farmsStarted = demo.seeds; demo = null;
  for (const k in keys) keys[k] = false;
  mouse.down = false; $('demoBar').hidden = true;
  mainMenu();
}
function nextPart() {
  const old = PARTS[demo.i];
  old?.leave?.();
  mouse.down = false;
  if (++demo.i >= PARTS.length) return stopDemo();
  demo.t = 0; demo.s = { t: 0 };
  demo.cam = null;
  PARTS[demo.i].enter?.();
  if (PARTS[demo.i].voice !== undefined) demo.say?.(PARTS[demo.i].voice);
}

function demoFrame(dt, now) {
  const p = PARTS[demo.i], s = demo.s;
  demo.t += dt; s.t = demo.t; s.dt = dt;
  let done = demo.t >= p.seconds;
  if (p.story) {
    const film = $('storyFilm');
    drawStory(film, Math.min(p.story + demo.t * 0.45, STORY_END - 0.4));
    sheet(g => { g.drawImage(film, 0, 0, 1280, 720); panel(g, 140, 580, 1000, 116, AMBER); words(g, p.head, 640, 622, 46, AMBER); words(g, p.text, 640, 668, 32, INKY, 'center', 600); });
  } else if (p.card) {
    draw(now);
    sheet(p.card);
  } else {
    p.tick?.(s);
    for (let left = p.speed || 1; left > 0.01; left -= 1) {
      season.t = Math.min(season.t, season.time - 30); // the demo never runs out of days
      update(dt * Math.min(1, left));
      if (season.t % DAY > DAY * 0.6) season.t = Math.ceil(season.t / DAY) * DAY; // always daylight in the demo
    }
    const farming = p.who === FARMER, tx = farming ? farmer.x : worm.x, ty = farming ? GROUND - 40 : worm.y, k = Math.min(1, dt * 3);
    const want = farming ? 1.55 : p.who === DANGER ? 1.35 : 1.65;
    const [ax, ay, az] = p.look ? p.look(s) : [tx, ty, want]; // some parts look at the plant, not the player
    demo.cam ??= { x: ax, y: ay, z: az };
    demo.cam.x += (ax - demo.cam.x) * k; demo.cam.y += (ay - demo.cam.y) * k; demo.cam.z += (az - demo.cam.z) * k;
    draw(now);
    sheet(g => {
      p.overlay?.(g, s);
      const tint = p.who === DANGER ? '#e0442a' : p.who === FARMER ? AMBER : LIME;
      panel(g, 40, 596, 1200, 112, tint);
      g.fillStyle = tint; g.fillRect(64, 618, 214, 34);
      words(g, p.who, 171, 636, 24, '#101408');
      words(g, p.head, 300, 636, 36, INKY, 'left');
      words(g, p.text, 64, 682, 29, INKY, 'left', 600);
      if (p.belly) for (let i = 0; i < gutMax(); i++) { g.fillStyle = i < worm.gut ? '#ffb0a0' : 'rgba(255,255,255,.18)'; g.fillRect(1060 + i * 26, 668, 20, 28); }
    });
  }
  // a new narration line waits for the one before it to finish
  if (demo && done && !(demo.busy?.() && (!PARTS[demo.i + 1] || PARTS[demo.i + 1].voice !== undefined))) nextPart();
}

$('watch').onclick = $('guideWatch').onclick = () => startDemo();
$('guideStart').onclick = () => tell();
$('demoNext').onclick = () => nextPart();
$('demoStop').onclick = () => stopDemo();
