// The scene, drawn frame by frame. paint.js makes the sprites it uses and draws the farmer.
'use strict';

const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
const view = { x: 0, y: 0, z: 1 };
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const IMG = {};
let artReady; // paint.js fills IMG and settles this when the last picture is done

function makeLayer() {
  const c = document.createElement('canvas');
  c.width = WW; c.height = WH;
  return [c, c.getContext('2d')];
}
const [soilCanvas, soilCtx] = makeLayer();
const [cleanCanvas, cleanCtx] = makeLayer();
const [backCanvas, backCtx] = makeLayer();
const [rockCanvas, rockCtx] = makeLayer();

let sharpness = 1; // lowered by itself if the computer cannot keep up
function resize() {
  VW = window.innerWidth; VH = window.innerHeight;
  // never draw more than about 1.5 million pixels: sharp enough, and smooth on an ordinary laptop
  DPR = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / Math.max(1, VW * VH))) * sharpness;
  canvas.width = VW * DPR; canvas.height = VH * DPR;
  canvas.style.width = VW + 'px'; canvas.style.height = VH + 'px';
}
window.addEventListener('resize', resize);
resize();

// ---------- Terrain ----------
function paintTerrain(rand, cfg) {
  const g = cleanCtx, h = WH - GROUND;
  g.clearRect(0, 0, WW, WH);
  if (IMG.soil) g.drawImage(IMG.soil, 0, GROUND, WW, h);
  else { g.fillStyle = '#6b4630'; g.fillRect(0, GROUND, WW, h); }
  const lift = g.createLinearGradient(0, GROUND, 0, WH);
  lift.addColorStop(0, 'rgba(255,190,130,.14)'); lift.addColorStop(0.5, 'rgba(255,190,130,.04)'); lift.addColorStop(1, 'rgba(0,0,0,.18)');
  g.fillStyle = lift; g.fillRect(0, GROUND, WW, h);
  // every good season leaves the soil darker, with more fine roots and castings
  const rich = growthLevel();
  for (let i = 0; i < rich * 1100; i++) {
    const x = rand() * WW, y = GROUND + 6 + rand() * h;
    g.fillStyle = 'rgba(22,10,2,.55)';
    g.beginPath(); g.arc(x, y, 1 + rand() * 2.6, 0, TAU); g.fill();
    if (i % 4 === 0) { g.strokeStyle = 'rgba(240,222,180,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rand() * 20 - 10, y + 8, x + rand() * 30 - 15, y + 10 + rand() * 14); g.stroke(); }
  }

  soilCtx.globalCompositeOperation = 'source-over';
  soilCtx.clearRect(0, 0, WW, WH);
  soilCtx.drawImage(cleanCanvas, 0, 0);

  backCtx.clearRect(0, 0, WW, WH);
  backCtx.drawImage(cleanCanvas, 0, 0);
  backCtx.fillStyle = 'rgba(8,3,1,.82)'; backCtx.fillRect(0, GROUND, WW, h);

  const r = rockCtx;
  r.clearRect(0, 0, WW, WH);
  cfg.rocks.forEach(([cx, cy, rx, ry], n) => {
    const x = (cx + 0.5) * T, y = (cy + 0.5) * T, a = (rx + 0.6) * T, b = (ry + 0.6) * T;
    r.save();
    r.translate(x, y); if (n % 2) r.scale(-1, 1);
    r.shadowColor = 'rgba(0,0,0,.65)'; r.shadowBlur = 14; r.shadowOffsetY = 5;
    const shape = IMG[rx > ry * 2.4 ? 'rock0' : ry > rx * 0.75 ? 'rock1' : 'rock2'];
    if (shape) { r.drawImage(shape, -a * 1.08, -b * 1.12, a * 2.16, b * 2.24); }
    else { r.fillStyle = '#7d756c'; r.beginPath(); r.ellipse(0, 0, a, b, 0, 0, TAU); r.fill(); }
    r.restore();
  });
  r.fillStyle = '#1d1009';
  r.fillRect(0, GROUND, T, h); r.fillRect(WW - T, GROUND, T, h); r.fillRect(0, WH - T, WW, T);
}

function carve(x, y, r0) {
  const radius = r0 + 1;
  // a faint dark lip builds up around the bore, so tunnels read as depth
  soilCtx.globalCompositeOperation = 'source-atop';
  soilCtx.strokeStyle = 'rgba(15,6,1,.22)'; soilCtx.lineWidth = 7;
  soilCtx.beginPath(); soilCtx.arc(x, y, radius + 3, 0, TAU); soilCtx.stroke();
  soilCtx.strokeStyle = 'rgba(255,196,140,.14)'; soilCtx.lineWidth = 1.5;
  soilCtx.beginPath(); soilCtx.arc(x, y, radius + 1, 0, TAU); soilCtx.stroke();
  soilCtx.globalCompositeOperation = 'destination-out';
  soilCtx.fillStyle = '#000';
  soilCtx.beginPath(); soilCtx.arc(x, y, radius, 0, TAU); soilCtx.fill();
  soilCtx.globalCompositeOperation = 'source-over';
}
function restoreSoil(x, y) {
  soilCtx.save();
  soilCtx.beginPath(); soilCtx.arc(x, y, 12, 0, TAU); soilCtx.clip();
  soilCtx.drawImage(cleanCanvas, 0, 0);
  soilCtx.fillStyle = 'rgba(30,14,4,.4)'; soilCtx.fillRect(x - 12, y - 12, 24, 24);
  soilCtx.restore();
}
function oldBurrow(x, y) {
  soilCtx.globalCompositeOperation = 'source-atop';
  soilCtx.fillStyle = 'rgba(46,24,8,.2)';
  soilCtx.beginPath(); soilCtx.arc(x + Math.random() * 4 - 2, y + Math.random() * 4 - 2, 9, 0, TAU); soilCtx.fill();
  soilCtx.globalCompositeOperation = 'source-over';
}
function enrich(x, y) {
  soilCtx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 40; i++) {
    soilCtx.fillStyle = i % 4 ? 'rgba(20,9,2,.8)' : 'rgba(150,120,55,.8)';
    soilCtx.beginPath(); soilCtx.arc(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 60, 1 + Math.random() * 3, 0, TAU); soilCtx.fill();
  }
  soilCtx.globalCompositeOperation = 'source-over';
}

// ---------- Camera: three ways of looking at the farm ----------
const VIEWS = [{ id: 'field', name: '70 / 30' }, { id: 'half', name: '50 / 50' }, { id: 'down', name: 'Underground' }];
let viewMode = 0, panes = [{ top: 0, h: 1, x: 0, y: 0, z: 1 }];
function toWorld(sx, sy) {
  const p = panes.find(q => sy < q.top + q.h) || panes[panes.length - 1];
  return [p.x + sx / p.z, p.y + (sy - p.top) / p.z];
}
const along = (focus, size, world) => size >= world ? (world - size) / 2 : clamp(focus - size / 2, 0, world - size);
function layout() {
  const cam = demo?.cam; // the demo moves in close, leaving room for its captions at the bottom
  if (cam) {
    const z = VW / WW * cam.z, h = VH / z;
    panes = [{ top: 0, h: VH, z, x: along(cam.x, VW / z, WW), y: clamp(cam.y - h * 0.42, 0, WH - h + 125 / z) }];
    return;
  }
  const id = mode === 'play' && season.role === 'worm' ? VIEWS[viewMode].id : 'field';
  if (id === 'half') { // the top half shows the crops, the bottom half follows the worm
    const h = VH / 2;
    const zt = Math.max(VW / WW, h / (GROUND + 14)), zb = Math.max(VW / WW, h / (WH - GROUND));
    panes = [
      { top: 0, h, z: zt, x: along(worm.x, VW / zt, WW), y: GROUND + 14 - h / zt },
      { top: h, h, z: zb, x: along(worm.x, VW / zb, WW), y: clamp(worm.y - h / zb / 2, GROUND, Math.max(GROUND, WH - h / zb)) }
    ];
    return;
  }
  if (id === 'down') {
    const z = Math.max(VW / WW, VH / (WH - GROUND + 24)), h = VH / z;
    panes = [{ top: 0, h: VH, z, x: along(worm.x, VW / z, WW), y: h >= WH - GROUND + 24 ? GROUND - 24 : clamp(worm.y - h / 2, GROUND - 24, WH - h) }];
    return;
  }
  if (TOUCH && mode === 'play') { // a phone screen is small: stay close and follow whoever is being played
    // sideways, far enough out to see the nearest roots; upright the height decides
    const z = Math.max(VW / WW * 1.15, VH / (WH * 0.9)), farming = season.role === 'farmer';
    panes = [{ top: 0, h: VH, z, x: along(farming ? farmer.x : worm.x, VW / z, WW), y: along(farming ? GROUND - 20 : worm.y, VH / z, WH) }];
    return;
  }
  const wide = VW / VH > 1.25;
  let z = wide ? Math.min(VW / WW, VH / WH) : VH / (WH * 1.12);
  const farming = mode === 'play' && season.role === 'farmer';
  let fx = WW / 2, fy = WH / 2;
  if (!wide && worm) fx = farming ? farmer.x : worm.x;
  // each level opens close on the small worm, then pulls back to the whole farm
  if (mode === 'play' && !still && season.intro < 2.6) {
    const k = clamp((season.intro - 1) / 1.6, 0, 1), e = k * k * (3 - 2 * k);
    z = lerp(z * 2.6, z, e); fx = lerp(worm.x, fx, e); fy = lerp(worm.y, fy, e);
  }
  panes = [{ top: 0, h: VH, z, x: along(fx, VW / z, WW), y: along(fy, VH / z, WH) }];
}

// ---------- Helpers ----------
function disc(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill(); }
function oval(x, y, rx, ry, rot, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); }
function line(points, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
}
function curve(x0, y0, cx, cy, x1, y1, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
}
function shape(color, fn) { ctx.fillStyle = color; ctx.beginPath(); fn(); ctx.closePath(); ctx.fill(); }
function box(x, y, w, h, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function ramp(x0, y0, x1, y1, ...colors) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}
function label(text, x, y, size, color, bold, align = 'center') {
  ctx.font = `${bold ? '700 ' : ''}${size}px "Barlow Condensed", "Segoe UI", sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}

// A botanical leaf: pointed blade, shaded halves and a midrib.
function blade(x, y, len, wid, angle, light, dark) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shape(light, () => { ctx.moveTo(0, 0); ctx.bezierCurveTo(len * 0.25, -wid, len * 0.7, -wid * 0.8, len, 0); });
  shape(dark, () => { ctx.moveTo(0, 0); ctx.bezierCurveTo(len * 0.25, wid, len * 0.7, wid * 0.8, len, 0); });
  curve(0, 0, len * 0.5, -wid * 0.08, len * 0.92, 0, 'rgba(225,240,170,.45)', 0.7);
  ctx.restore();
}

// ---------- Sprites ----------
// Draw a picture standing on (x, y), at a given height or width, centred on x.
function stand(img, x, y, { h, w, flip = false, lean = 0 }) {
  const H1 = h ?? w * img.height / img.width, W1 = w ?? h * img.width / img.height;
  ctx.save(); ctx.translate(x, y); ctx.transform(flip ? -1 : 1, 0, lean, 1, 0, 0);
  ctx.drawImage(img, -W1 / 2, -H1, W1, H1);
  ctx.restore();
}
// Dry and drowning plants are tinted copies, made once.
const tints = {};
function tinted(name, look) {
  if (!look) return IMG[name];
  const key = name + look;
  if (!tints[key]) {
    const o = document.createElement('canvas'), img = IMG[name];
    o.width = img.width; o.height = img.height;
    const g = o.getContext('2d');
    g.filter = look === 'far' ? 'brightness(.62) saturate(.9)' : look === 'dry' ? 'sepia(.75) saturate(1.1) brightness(.95)' : 'sepia(.5) saturate(.55) brightness(.7)';
    g.drawImage(img, 0, 0);
    tints[key] = o;
  }
  return tints[key];
}
function drawPhotoCrop(c, t) {
  const g = c.growth, stage = g < 0.25 ? 0 : g < 0.6 ? 1 : 2;
  const h = stage === 0 ? 24 + g * 90 : stage === 1 ? 56 + (g - 0.25) * 90 : 96 + (g - 0.6) * 95;
  const look = c.rotting ? 'sick' : c.moisture < 15 ? 'dry' : '';
  oval(c.px, GROUND - 1, 40, 7, 0, c.moisture > 40 ? '#2e1a0c' : '#8d6037');
  stand(tinted(season.crop + stage, look), c.px, GROUND + 1, { h: h * 1.18 * (1 + Math.sin(c.pop * Math.PI) * 0.18), lean: still ? 0 : Math.sin(t * 1.3 + c.i * 2) * 0.025 });
}

// ---------- Sky, farm buildings ----------
function drawSky() {
  const left = Math.min(view.x, 0), width = Math.max(view.x + VW / view.z, WW) - left, top = Math.min(view.y, 0);
  ctx.fillStyle = '#5f8fc4'; ctx.fillRect(left, top, width, GROUND - top);
  if (IMG.sky) ctx.drawImage(IMG.sky, 0, 0, WW, GROUND);
  // every day ends in an orange sunset
  if (mode === 'play') {
    const p = (season.t % DAY) / DAY, dusk = Math.max(0, 1 - Math.abs(p - 0.66) / 0.13);
    if (dusk) { ctx.fillStyle = `rgba(210,80,25,${dusk * 0.34})`; ctx.fillRect(left, top, width, GROUND - top); }
  }
  drawSkyLife(performance.now() / 1000);
}

// soft clouds, drawn once and then carried across the sky
let cloudSprite = null;
function makeCloud() {
  const o = document.createElement('canvas'); o.width = 260; o.height = 110;
  const g = o.getContext('2d'), r = rng(33);
  for (let i = 0; i < 34; i++) {
    const x = 45 + r() * 170, y = 48 + r() * 24 - Math.sin((x - 45) / 170 * Math.PI) * 18, rad = 20 + r() * 24;
    const soft = g.createRadialGradient(x, y, 2, x, y, rad);
    soft.addColorStop(0, 'rgba(255,240,218,.34)'); soft.addColorStop(1, 'rgba(255,240,218,0)');
    g.fillStyle = soft; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
  return o;
}
function drawSkyLife(t) {
  if (still) return;
  cloudSprite ??= makeCloud();
  const storm = mode === 'play' && season.rainNow;
  ctx.globalAlpha = storm ? 1 : 0.85;
  [[0, 18, 1.1, 9], [520, 56, 0.75, 6], [930, 6, 1.35, 12], [1300, 74, 0.6, 5]].forEach(([at, y, size, speed]) => {
    const x = (at + t * speed) % (WW + 300) - 280;
    ctx.drawImage(cloudSprite, x, y, 260 * size, 110 * size);
    if (storm) ctx.drawImage(cloudSprite, x + 90, y + 10, 300 * size, 130 * size);
  });
  ctx.globalAlpha = 1;
  if (mode === 'play' && nightness() > 0.5) return;
  ctx.beginPath(); // a flock crossing the sky
  for (let i = 0; i < 9; i++) {
    const x = (t * 46 + i * 23 + (i % 3) * 9) % (WW + 500) - 200, y = 78 + Math.abs(i - 4) * 9 + Math.sin(t * 0.8 + i) * 5, flap = Math.sin(t * 9 + i * 1.7) * 4;
    ctx.moveTo(x - 7, y - flap); ctx.quadraticCurveTo(x - 3, y - 2, x, y); ctx.quadraticCurveTo(x + 3, y - 2, x + 7, y - flap);
  }
  ctx.strokeStyle = 'rgba(45,30,25,.75)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function drawFieldLife(t) {
  if (still) return;
  // cooking smoke from the home
  for (let i = 0; i < 5; i++) { const p = (t * 0.22 + i / 5) % 1; disc(128 + Math.sin(p * 5 + i) * 7 + p * 34, GROUND - 92 - p * 70, 4 + p * 11, `rgba(225,215,205,${0.34 * (1 - p)})`); }
  // leaves drifting down from the big tree
  for (let i = 0; i < 7; i++) {
    const p = (t * (0.07 + i * 0.006) + i * 0.37) % 1, x = 30 + i * 34 + Math.sin(p * 11 + i) * 22 + p * 60, y = 50 + p * (GROUND - 56);
    oval(x, y, 4.5, 2.2, Math.sin(p * 17 + i) * 1.4, i % 2 ? '#c98a2e' : '#8da23c');
  }
  if (mode === 'play' && (nightness() > 0.5 || season.rainNow)) return;
  // butterflies over the field
  for (let i = 0; i < 5; i++) {
    const x = 230 + i * 290 + Math.sin(t * 0.5 + i * 2) * 120, y = GROUND - 56 - Math.sin(t * 1.3 + i) * 30, wing = Math.abs(Math.sin(t * 11 + i)) * 6 + 1, color = ['#ffd23a', '#f4f0e2', '#ff8f3a'][i % 3];
    oval(x - wing * 0.6, y, wing, 5, -0.5, color); oval(x + wing * 0.6, y, wing, 5, 0.5, color); line([[x, y - 4], [x, y + 5]], '#2a1a10', 1.6);
  }
}
function shadow(x, w) { oval(x, GROUND - 1, w, 4, 0, 'rgba(20,10,2,.4)'); }

function drawHouse(x, grand) {
  const y = GROUND;
  const rand = rng(91);
  if (grand) {
    shadow(x + 62, 76);
    ctx.fillStyle = ramp(x, 0, x + 124, 0, '#f3e8d0', '#c9b694'); ctx.fillRect(x + 6, y - 76, 112, 76);
    ctx.fillStyle = '#8d7c63'; ctx.fillRect(x + 6, y - 8, 112, 8);
    for (const wx of [x + 18, x + 84]) {
      ctx.fillStyle = '#4a2f1d'; ctx.fillRect(wx, y - 58, 24, 30);
      ctx.fillStyle = ramp(wx, y - 55, wx + 18, y - 31, '#2d6f70', '#123b40'); ctx.fillRect(wx + 3, y - 55, 18, 24);
      line([[wx + 12, y - 55], [wx + 12, y - 31]], '#4a2f1d', 2); line([[wx + 3, y - 43], [wx + 21, y - 43]], '#4a2f1d', 2);
    }
    ctx.fillStyle = ramp(x + 52, 0, x + 74, 0, '#7a3f22', '#4d2613'); ctx.fillRect(x + 51, y - 48, 22, 48);
    disc(x + 68, y - 24, 1.6, '#e8c46a');
    shape(ramp(0, y - 122, 0, y - 72, '#c8613c', '#8a3220'), () => { ctx.moveTo(x - 8, y - 72); ctx.lineTo(x + 26, y - 118); ctx.lineTo(x + 98, y - 118); ctx.lineTo(x + 132, y - 72); });
    for (let row = 0; row < 5; row++) {
      const yy = y - 112 + row * 10, inset = (4 - row) * 7;
      for (let tx = x + inset; tx < x + 124 - inset; tx += 9) curve(tx, yy, tx + 4.5, yy + 6, tx + 9, yy, 'rgba(60,18,8,.5)', 1.2);
    }
  } else {
    shadow(x + 48, 60);
    ctx.fillStyle = ramp(x, 0, x + 92, 0, '#b98a5a', '#7d5533'); ctx.fillRect(x + 10, y - 46, 76, 46);
    for (let i = 0; i < 90; i++) disc(x + 12 + rand() * 72, y - 44 + rand() * 42, rand() * 1.6, 'rgba(60,32,14,.3)');
    ctx.fillStyle = '#26140a'; ctx.beginPath(); ctx.roundRect(x + 38, y - 32, 20, 32, [8, 8, 0, 0]); ctx.fill();
    shape(ramp(0, y - 90, 0, y - 40, '#c2a25a', '#6f5526'), () => { ctx.moveTo(x - 4, y - 40); ctx.quadraticCurveTo(x + 24, y - 70, x + 48, y - 90); ctx.quadraticCurveTo(x + 72, y - 70, x + 100, y - 40); });
    for (let i = 0; i < 130; i++) {
      const u = rand(), v = rand(), px = lerp(x + 48, x - 4 + u * 104, v), py = lerp(y - 90, y - 40, v);
      line([[px, py], [px + (px - x - 48) * 0.08, py + 5 + rand() * 4]], rand() < 0.5 ? 'rgba(80,58,22,.7)' : 'rgba(232,205,130,.6)', 1);
    }
  }
}
function drawWell(x) {
  const rand = rng(17);
  shadow(x + 28, 36);
  line([[x + 6, GROUND - 30], [x + 6, GROUND - 68]], '#5c3b20', 5); line([[x + 50, GROUND - 30], [x + 50, GROUND - 68]], '#5c3b20', 5);
  line([[x, GROUND - 68], [x + 56, GROUND - 68]], '#714a2a', 6);
  disc(x + 28, GROUND - 62, 6, '#3f2915'); disc(x + 28, GROUND - 62, 2, '#a88656');
  line([[x + 28, GROUND - 57], [x + 28, GROUND - 40]], '#c9ae7c', 1.2);
  shape('#8b5a2b', () => { ctx.moveTo(x + 21, GROUND - 42); ctx.lineTo(x + 35, GROUND - 42); ctx.lineTo(x + 33, GROUND - 32); ctx.lineTo(x + 23, GROUND - 32); });
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5; i++) box(x + i * 11.5 + (row % 2) * 4 - 2, GROUND - 10 - row * 9, 10.5, 8.5, 2.5, `hsl(28,${10 + rand() * 8}%,${42 + rand() * 18}%)`);
  box(x - 4, GROUND - 32, 64, 6, 2, '#a89b89');
}
function drawPit(x) {
  const rand = rng(33);
  shadow(x, 46);
  shape(ramp(0, GROUND - 24, 0, GROUND, '#5a3c1c', '#2c1a0a'), () => { ctx.moveTo(x - 40, GROUND); ctx.quadraticCurveTo(x - 4, GROUND - 40, x + 40, GROUND); });
  for (let i = 0; i < 110; i++) {
    const u = rand() * 2 - 1, v = rand(), px = x + u * 34 * (1 - v * 0.5), py = GROUND - 2 - v * 18 * (1 - u * u);
    if (i % 3) oval(px, py, 1.5 + rand() * 2.5, 1 + rand() * 1.5, rand() * 3, `hsl(${24 + rand() * 18},${40 + rand() * 25}%,${16 + rand() * 24}%)`);
    else line([[px, py], [px + rand() * 10 - 5, py + rand() * 4 - 2]], '#c7a558', 1);
  }
}
function drawScarecrow(x) {
  const y = GROUND;
  shadow(x, 20);
  line([[x, y], [x, y - 70]], '#5c3b20', 4.5); line([[x - 28, y - 52], [x + 28, y - 50]], '#5c3b20', 4);
  shape(ramp(x - 16, 0, x + 16, 0, '#9a4a35', '#5f2a1d'), () => { ctx.moveTo(x - 24, y - 56); ctx.lineTo(x + 24, y - 54); ctx.lineTo(x + 12, y - 44); ctx.lineTo(x + 14, y - 22); ctx.lineTo(x - 14, y - 24); ctx.lineTo(x - 12, y - 44); });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) line([[x + s * 27, y - 51], [x + s * (32 + i), y - 56 + i * 3.5]], '#d9b968', 1);
  oval(x, y - 66, 9, 10, 0, '#b4683f'); oval(x - 3, y - 69, 3, 4, 0, 'rgba(255,225,190,.3)');
  disc(x - 3, y - 67, 1.3, '#f4ead4'); disc(x + 4, y - 67, 1.3, '#f4ead4');
  shape('#8a6b2e', () => { ctx.moveTo(x - 18, y - 72); ctx.lineTo(x, y - 90); ctx.lineTo(x + 18, y - 72); });
}

// ---------- Crops ----------
function drawCrop(c, t) {
  if (IMG[season.crop + '2']) return drawPhotoCrop(c, t);
  const g = c.growth, x = c.px, y = GROUND;
  const dry = c.moisture < 15, sick = c.rotting;
  const sway = still ? 0 : Math.sin(t * 1.3 + c.i * 2) * 1.6 * g;
  const light = sick ? '#8a8448' : dry ? '#c4a44a' : '#6da83a';
  const dark = sick ? '#57532b' : dry ? '#8d7430' : '#3b6f24';
  const droop = dry || sick ? 0.7 : 0;
  const rand = rng(c.i * 97 + 5);
  oval(x, y - 1, 40, 7, 0, c.moisture > 40 ? '#2e1a0c' : '#8d6037');
  ctx.save(); ctx.translate(x, y); ctx.scale(1.35, 1.35); ctx.translate(-x, -y);
  if (season.crop === 'paddy') {
    const n = 14 + Math.floor(g * 30);
    for (let i = 0; i < n; i++) {
      const bx = x + (rand() - 0.5) * 22, lean = (rand() - 0.5) * (26 + g * 22), h = (18 + g * 68) * (0.6 + rand() * 0.45);
      const tx = bx + lean + sway, ty = y - h * (droop ? 0.6 : 1);
      shape(i % 2 ? light : dark, () => { ctx.moveTo(bx - 1.6, y); ctx.quadraticCurveTo(bx + lean * 0.2 - 1, y - h * 0.85, tx, ty); ctx.quadraticCurveTo(bx + lean * 0.2 + 2, y - h * 0.8, bx + 1.6, y); });
      if (g > 0.55 && i % 4 === 0) {
        const s = lean < 0 ? -1 : 1, ripe = g >= 0.95;
        curve(tx, ty + 2, tx + s * 8, ty - 4, tx + s * 13, ty + 12, ripe ? '#b98a22' : '#97a83f', 1);
        for (let k = 1; k < 9; k++) {
          const u = k / 9, px = tx + s * (16 * u * (1 - u) + 13 * u * u), py = ty + 2 * (1 - u) * (1 - u) - 8 * u * (1 - u) + 12 * u * u;
          oval(px + (k % 2 ? 2 : -2), py + 1, 1.5, 3, s * -0.4, ripe ? (k % 2 ? '#f2c14a' : '#c99526') : (k % 2 ? '#c4cf63' : '#98a844'));
        }
      }
    }
  } else {
    const chilli = season.crop === 'chilli';
    const h = 14 + g * 72;
    const stems = [[0, h]];
    if (g > 0.25) stems.push([-(8 + g * 18), h * 0.72], [8 + g * 18, h * 0.78]);
    for (const [dx, sh] of stems) curve(x, y, x + dx * 0.2, y - sh * 0.6, x + dx + sway, y - sh, sick ? '#6a6432' : '#4d7a2a', 1.6 + g * 2.6);
    const count = 4 + Math.floor(g * (chilli ? 46 : 34));
    for (let i = 0; i < count; i++) {
      const [dx, sh] = stems[i % stems.length];
      const u = 0.25 + rand() * 0.75, side = rand() < 0.5 ? -1 : 1;
      const px = x + dx * u * u + sway * u + (rand() - 0.5) * 4, py = y - sh * u + droop * 6;
      const len = (chilli ? 8 + rand() * 7 : 9 + rand() * 10) * (0.55 + g * 0.6), wid = len * (chilli ? 0.24 : 0.38);
      const a = side > 0 ? -0.5 + rand() * 0.9 + droop : Math.PI + 0.5 - rand() * 0.9 - droop;
      blade(px, py, len, wid, a, i % 3 ? light : '#86bd48', dark);
    }
    if (g > 0.3 && g < 0.75) for (let i = 0; i < 6; i++) {
      const px = x + (rand() - 0.5) * (20 + g * 30) + sway, py = y - h * (0.35 + rand() * 0.6);
      for (let k = 0; k < 5; k++) oval(px + Math.cos(k * 1.26) * 2.4, py + Math.sin(k * 1.26) * 2.4, 2, 1.2, k * 1.26, chilli ? '#f7f5ea' : '#f4d23a');
      disc(px, py, 1, chilli ? '#8aa83a' : '#c98a10');
    }
    const fruits = g >= 0.95 ? 9 : g >= 0.6 ? 6 : g >= 0.4 ? 3 : 0;
    for (let i = 0; i < fruits; i++) {
      const px = x + (rand() - 0.5) * (26 + g * 34) + sway, py = y - h * (0.18 + rand() * 0.55);
      const ripe = g >= 0.6 && (g >= 0.95 || i % 3);
      if (chilli) {
        const len = 12 + rand() * 9, bend = (rand() - 0.5) * 9;
        shape(ramp(px - 3, py, px + 3, py + len, ripe ? '#ff5a3a' : '#a9cf4c', ripe ? '#8e130a' : '#4f7a1e'), () => { ctx.moveTo(px - 2.6, py); ctx.quadraticCurveTo(px - 3 + bend * 0.3, py + len * 0.6, px + bend, py + len); ctx.quadraticCurveTo(px + 4 + bend * 0.3, py + len * 0.55, px + 2.6, py); });
        line([[px, py], [px - 1, py - 4]], '#3f6420', 1.6);
        curve(px - 1, py + 2, px - 1.4 + bend * 0.2, py + len * 0.5, px + bend * 0.6, py + len * 0.75, 'rgba(255,255,255,.4)', 0.8);
      } else {
        const r = 3.4 + g * 2.6 + rand();
        const rg = ctx.createRadialGradient(px - r * 0.35, py - r * 0.4, 0.5, px, py, r);
        rg.addColorStop(0, ripe ? '#ff9a6a' : '#d3e88a'); rg.addColorStop(0.5, ripe ? '#d8321c' : '#8db23c'); rg.addColorStop(1, ripe ? '#7d1208' : '#496a1c');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
        for (let k = 0; k < 5; k++) line([[px, py - r + 0.6], [px + Math.cos(k * 1.26 - 1.57) * 3.4, py - r + 0.6 + Math.sin(k * 1.26) * 1.8]], '#3f6420', 1.2);
      }
    }
  }
  ctx.restore();
}

function drawDrowning(c) {
  if (mode !== 'play' || c.wet < 0.4) return;
  const left = Math.max(0, season.rotAfter - c.wet), part = Math.min(1, c.wet / season.rotAfter), R = ROOT_R * T + 9;
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20,10,4,.55)'; ctx.beginPath(); ctx.arc(c.px, c.py, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = left < 3 ? '#ff5a36' : '#ffb02e'; ctx.beginPath(); ctx.arc(c.px, c.py, R, -Math.PI / 2, -Math.PI / 2 + TAU * part); ctx.stroke();
  pill(c.px, c.py - R - 44, left ? `drowns in ${Math.ceil(left)}` : 'drowning!', left < 3 ? '#c0341c' : '#a2620a');
}
function drawCastings(c) {
  for (let i = 0; i < c.food; i++) {
    const x = c.px - 17 + i * 17, y = c.py + 15;
    for (const [dx, dy, r] of [[-3, 2, 3.6], [3, 2, 3.2], [0, -1, 3.4], [1, -4, 2.2]]) { disc(x + dx, y + dy, r, '#2a170a'); disc(x + dx - 0.8, y + dy - 0.9, r * 0.45, '#6e4a26'); }
  }
}
function rootPath(c) {
  for (const margin of [2, 1, 0]) {
    const stony = (x, y) => { for (let v = -margin; v <= margin; v++) for (let u = -margin; u <= margin; u++) if (grid[idx(clamp(x + u, 1, W - 2), clamp(y + v, SURF, H - 2))] === ROCK) return true; return false; };
    const start = idx(c.x, SURF), goal = idx(c.x, c.y), cost = new Map([[start, 0]]), prev = new Map(), open = [start];
    while (open.length) {
      let best = 0;
      for (let i = 1; i < open.length; i++) if (cost.get(open[i]) < cost.get(open[best])) best = i;
      const k = open.splice(best, 1)[0], x = k % W, y = Math.floor(k / W);
      if (k === goal) break;
      for (const [u, v] of [[0, 1], [-1, 1], [1, 1], [-1, 0], [1, 0]]) {
        const nx = x + u, ny = y + v;
        if (nx < 2 || nx > W - 3 || ny > H - 3 || stony(nx, ny)) continue;
        const n = idx(nx, ny), price = cost.get(k) + (u && v ? 1.5 : u ? 1.1 : 1) + Math.abs(nx - c.x) * 0.02;
        if (cost.has(n) && cost.get(n) <= price) continue;
        if (!cost.has(n)) open.push(n);
        cost.set(n, price); prev.set(n, k);
      }
    }
    if (!prev.has(goal)) continue;
    let pts = [];
    for (let k = goal; k !== undefined; k = prev.get(k)) pts.unshift([(k % W + 0.5) * T, (Math.floor(k / W) + 0.5) * T]);
    pts.unshift([c.px, GROUND]);
    for (let pass = 0; pass < 3; pass++)
      pts = pts.map((p, i) => !i || i === pts.length - 1 ? p : [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4]);
    return pts.map(([x, y], i) => [x + (i && i < pts.length - 1 ? Math.sin(i * 0.9 + c.i) * 2.5 : 0), y]);
  }
  return [[c.px, GROUND], [c.px, c.py]];
}
function drawRoots(c, t) {
  const rand = rng(c.i * 13 + 3), root = 'rgba(236,216,175,.85)', spread = 0.28 + 0.72 * c.air;
  if (c.air < 1) { // packed, cracked soil that no root can push through
    const hard = 1 - c.air, R = (ROOT_R + 1.3) * T, crack = rng(c.i * 31 + 9);
    disc(c.px, c.py, R, `rgba(196,168,138,${0.34 * hard})`);
    for (let i = 0; i < 9; i++) {
      let x = c.px + (crack() - 0.5) * R * 1.5, y = c.py + (crack() - 0.5) * R * 1.5;
      const pts = [[x, y]];
      for (let k = 0; k < 3; k++) pts.push([x += (crack() - 0.5) * 22, y += (crack() - 0.3) * 14]);
      line(pts, `rgba(35,20,10,${0.65 * hard})`, 1.3);
    }
  }
  // taproot from the plant down to the root ball
  ctx.strokeStyle = root; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  line(c.root ??= rootPath(c), root, 2.6);
  const thick = new Path2D(), fine = new Path2D();
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.04 + 0.92 * i / 10), len = (20 + c.growth * 18) * (0.6 + rand() * 0.5) * spread;
    const ex = c.px + Math.cos(a) * len, ey = c.py + Math.sin(a) * len * 0.85;
    thick.moveTo(c.px, c.py); thick.quadraticCurveTo(c.px + Math.cos(a) * len * 0.6 + (rand() - 0.5) * 10, c.py + Math.sin(a) * len * 0.3, ex, ey);
    fine.moveTo(ex, ey); fine.quadraticCurveTo(ex + (rand() - 0.5) * 8, ey + 4, ex + (rand() - 0.5) * 14, ey + 8 + rand() * 5);
  }
  ctx.strokeStyle = root; ctx.lineWidth = 1.5; ctx.stroke(thick);
  ctx.strokeStyle = 'rgba(236,216,175,.5)'; ctx.lineWidth = 0.8; ctx.stroke(fine);
  const state = c.rotting ? '#ff6a4d' : c.moisture < 22 ? '#7fd0ff' : 'rgba(255,240,205,.45)';
  const pulse = still ? 1 : 1 + Math.sin(t * 3 + c.i) * 0.04;
  ctx.setLineDash([8, 8]); ctx.lineDashOffset = still ? 0 : -t * 10;
  ctx.strokeStyle = state; ctx.lineWidth = c.rotting || c.moisture < 22 ? 3 : 1.6;
  ctx.beginPath(); ctx.arc(c.px, c.py, (ROOT_R + 0.5) * T * pulse, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
}

// ---------- Status cards: says in words what each crop needs ----------
function cropStatus(c) {
  if (c.rotting) return ['TOO WET', '#c0341c'];
  if (c.air < 1) return ['HARD SOIL', '#75533c'];
  if (c.moisture < 40) return ['NEEDS WATER', '#1f6fae'];
  if (c.food < FOOD_FULL) return ['NEEDS FOOD', '#a2620a'];
  return [c.growth >= 0.95 ? 'READY' : 'GROWING', '#3f7a24'];
}
function dropIcon(x, y, color) { shape(color, () => { ctx.moveTo(x, y - 6); ctx.bezierCurveTo(x + 6, y + 1, x + 4, y + 5, x, y + 5); ctx.bezierCurveTo(x - 4, y + 5, x - 6, y + 1, x, y - 6); }); }
function drawTag(c) {
  const x = c.px, y = c.py + 40 + (c.wet >= 0.4 ? 18 : 0), [word, color] = cropStatus(c);
  const near = season.guided || c.rotting || dist(c.px, c.py, worm.x, worm.y) < 9 * T;
  if (!near) { box(x - 46, y + 6, 92, 20, 10, color); label(word, x, y + 16.5, 11, '#fff', true); return; }
  box(x - 57, y, 114, 76, 8, 'rgba(250,242,222,.96)');
  box(x - 57, y, 114, 17, [8, 8, 0, 0], color);
  label(word, x, y + 9, 11, '#fff', true);
  const bar = (row, name, amount, fill) => {
    label(name, x - 51, row, 9, '#3a2414', true, 'left');
    box(x - 16, row - 3.5, 66, 7, 3.5, 'rgba(58,36,20,.18)');
    if (amount > 0.02) box(x - 16, row - 3.5, 66 * Math.min(1, amount), 7, 3.5, fill);
  };
  bar(y + 26, 'AIR', c.air, '#8c6a4c');
  bar(y + 39, 'WATER', c.moisture / 100, c.rotting ? '#c0341c' : '#2486c4');
  label('FOOD', x - 51, y + 52, 9, '#3a2414', true, 'left');
  for (let i = 0; i < FOOD_FULL; i++) disc(x - 10 + i * 17, y + 52, 5, i < c.food ? '#c47d0e' : 'rgba(58,36,20,.18)');
  label(`${cropStage(c)} · day ${dayNumber()}`, x, y + 67, 10, '#6a4a2c', true);
}
function drawStars(c) {
  const n = stars(c);
  box(c.px - 32, GROUND - 182, 64, 20, 10, 'rgba(25,14,6,.55)');
  for (let i = 0; i < 3; i++) label('★', c.px - 18 + i * 18, GROUND - 171, 16, i < n ? '#ffc33c' : 'rgba(255,255,255,.3)');
}

// ---------- Water ----------
// The simulation is a grid of cells. Its outline is found by blurring the cells and contouring
// them (marching squares), then rounding the loops so the water reads as a liquid.
const WET = new Float32Array(W * H);
function waterLoops() {
  for (let y = SURF - 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const k = idx(x, y);
      const near = !!water[k - 1] + !!water[k + 1] + !!water[k - W] + !!water[k + W];
      WET[k] = (water[k] && near ? 0.5 : 0) + 0.125 * near; // lone cells are drawn as falling drops
    }
  const LEVEL = 0.3, next = new Map(), at = new Map();
  for (let y = SURF - 1; y < H - 2; y++)
    for (let x = 1; x < W - 2; x++) {
      const k = idx(x, y), v = [WET[k], WET[k + 1], WET[k + W + 1], WET[k + W]];
      const inside = v.map(n => n > LEVEL), count = inside[0] + inside[1] + inside[2] + inside[3];
      if (!count || count === 4) continue;
      const corner = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      const edge = [2 * k, 2 * (k + 1) + 1, 2 * (k + W), 2 * k + 1]; // top, right, bottom, left
      const cross = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (inside[i] === inside[j]) continue;
        const f = (LEVEL - v[i]) / (v[j] - v[i]);
        at.set(edge[i], [(lerp(corner[i][0], corner[j][0], f) + 0.5) * T, (lerp(corner[i][1], corner[j][1], f) + 0.5) * T]);
        cross.push({ id: edge[i], leaving: inside[i] });
      }
      cross.forEach((c, n) => { if (c.leaving) next.set(c.id, cross[(n + 1) % cross.length].id); });
    }
  const loops = [];
  for (const start of [...next.keys()]) {
    const loop = [];
    for (let id = start; next.has(id);) { loop.push(at.get(id)); const to = next.get(id); next.delete(id); id = to; }
    if (loop.length < 3) continue;
    let pts = loop;
    const n = pts.length;
    for (let pass = 0; pass < 2; pass++)
      pts = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    // push the edge a little outwards so the water meets the soil walls
    loops.push(pts.map((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      return [p[0] + dy / len * 3.5, p[1] - dx / len * 3.5];
    }));
  }
  return loops;
}
function addSmooth(path, pts) {
  const n = pts.length, mid = i => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
  path.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i++) path.quadraticCurveTo(pts[i][0], pts[i][1], ...mid(i));
  path.closePath();
}

// A tile of drifting light ripples, made once.
let ripples = null;
function rippleTile() {
  const o = document.createElement('canvas'); o.width = 192; o.height = 96;
  const g = o.getContext('2d'), rand = rng(211);
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = rand() * 192, y = rand() * 96, w = 8 + rand() * 26;
    for (const dx of [-192, 0, 192]) {
      g.strokeStyle = `rgba(210,240,235,${0.1 + rand() * 0.28})`; g.lineWidth = 0.7 + rand() * 1.3;
      g.beginPath(); g.moveTo(x + dx - w / 2, y); g.quadraticCurveTo(x + dx, y - 2 - rand() * 4, x + dx + w / 2, y + rand() * 2 - 1); g.stroke();
    }
  }
  return o;
}

// The soil darkens where water has been and dries again slowly. One pixel per cell, scaled up softly.
const damp = new Float32Array(W * H);
let dampCanvas = null, dampData = null, dampFor = null, dampAt = 0;
function drawDamp(t) {
  if (!dampCanvas) {
    dampCanvas = document.createElement('canvas'); dampCanvas.width = W; dampCanvas.height = H - SURF;
    dampData = dampCanvas.getContext('2d').createImageData(W, H - SURF);
  }
  if (dampFor !== season) { damp.fill(0); dampFor = season; dampAt = t; }
  if (t - dampAt < 0.1 && t >= dampAt) { ctx.imageSmoothingEnabled = true; ctx.drawImage(dampCanvas, 0, GROUND, WW, WH - GROUND); return; } // ten updates a second is plenty
  const dt = clamp(t - dampAt, 0, 0.2); dampAt = t;
  for (let y = SURF; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const k = idx(x, y);
      const wet = water[k] || water[k - 1] || water[k + 1] || water[k - W] || water[k + W];
      const top = y === SURF ? puddle[x] / 8 : y === SURF + 1 ? puddle[x] / 16 : 0;
      damp[k] = Math.max(top, wet ? Math.min(1, damp[k] + dt * 2.5) : damp[k] - dt * 0.05, 0);
      const o = ((y - SURF) * W + x) * 4;
      dampData.data[o] = 26; dampData.data[o + 1] = 13; dampData.data[o + 2] = 3; dampData.data[o + 3] = damp[k] * 165;
    }
  dampCanvas.getContext('2d').putImageData(dampData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(dampCanvas, 0, GROUND, WW, WH - GROUND);
}

// Rain lying on hard ground: thin sheets that mirror the sky.
function drawPuddles(t) {
  const hollow = x => clamp(0.35 + Math.sin(x * 0.52) + 0.6 * Math.sin(x * 0.19 + 2), 0, 1); // water gathers in dips
  const h = x => x < 1 || x >= W - 1 ? 0 : (puddle[x - 1] + 2 * puddle[x] + puddle[x + 1]) / 4 * hollow(x);
  let x = 1;
  while (x < W - 1) {
    if (h(x) < 0.6) { x++; continue; }
    const from = x;
    while (x < W - 1 && h(x) >= 0.6) x++;
    const top = [[from * T, GROUND - 1]];
    for (let k = from; k < x; k++) top.push([(k + 0.5) * T, GROUND - 2 - h(k) * 1.3]);
    top.push([x * T, GROUND - 1]);
    shape(ramp(0, GROUND - 9, 0, GROUND + 3, 'rgba(188,212,226,.96)', 'rgba(96,108,104,.95)'), () => { top.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.lineTo(x * T, GROUND + 4); ctx.lineTo(from * T, GROUND + 4); });
    line(top.slice(1, -1).length > 1 ? top.slice(1, -1) : top, 'rgba(255,252,240,.95)', 1.6);
  }
}

function drawRain(t) {
  if (mode !== 'play' || !season.rainNow) return;
  ctx.fillStyle = 'rgba(40,52,72,.24)'; ctx.fillRect(0, 0, WW, GROUND);
  const drop = rng(12);
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = drop() * WW, y = (drop() * GROUND + (still ? 0 : t * 520)) % (GROUND - 12);
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14);
  }
  ctx.strokeStyle = 'rgba(205,220,240,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const x = drop() * WW, age = (drop() + (still ? 0 : t * 1.8)) % 1, rx = 1 + age * 7;
    ctx.moveTo(x + rx, GROUND - 2); ctx.ellipse(x, GROUND - 2, rx, 0.5 + age * 1.8, 0, 0, TAU);
  }
  ctx.strokeStyle = 'rgba(240,244,250,.35)'; ctx.lineWidth = 1; ctx.stroke();
}

function drawWater(t) {
  const loops = waterLoops(), shape = new Path2D(), surface = new Path2D();
  for (const pts of loops) {
    addSmooth(shape, pts);
    // the parts of the outline that run left to right are free surfaces
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], dx = q[0] - p[0];
      if (dx > 4 && Math.abs(q[1] - p[1]) < dx * 0.6) { surface.moveTo(p[0], p[1] + 1.5); surface.lineTo(q[0], q[1] + 1.5); }
    });
  }
  const move = still ? 0 : t;
  if (!loops.length) return;
  let x0 = WW, y0 = WH, x1 = 0, y1 = 0;
  for (const pts of loops) for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
  x0 -= 8; y0 -= 8; x1 += 8; y1 += 8;
  ctx.save();
  ctx.clip(shape);
  // rain water running through soil: brown, thin, the earth showing through
  ctx.fillStyle = ramp(0, GROUND, 0, WH, 'rgba(150,126,92,.58)', 'rgba(108,92,74,.64)', 'rgba(70,64,58,.72)');
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (false) { // refraction: a faint, swaying ghost of the soil
    ctx.globalAlpha = 0.3;
    ctx.drawImage(IMG.soil, Math.sin(move * 0.9) * 4 - 6, GROUND + Math.cos(move * 0.7) * 3 - 6, WW + 12, WH - GROUND + 12);
    ctx.globalAlpha = 1;
  }
  ripples ??= ctx.createPattern(rippleTile(), 'repeat');
  ctx.globalCompositeOperation = 'lighter';
  for (const [sx, sy, alpha] of [[14, 3, 0.2]]) {
    ripples.setTransform(new DOMMatrix().translate(move * sx, move * sy + Math.sin(move + sx) * 3));
    ctx.globalAlpha = alpha; ctx.fillStyle = ripples; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  // shade where the water meets the walls, then a warm glint just under the surface
  ctx.strokeStyle = 'rgba(30,16,6,.45)'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.stroke(shape);
  ctx.strokeStyle = 'rgba(255,224,170,.22)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(surface);
  ctx.restore();
  ctx.strokeStyle = 'rgba(238,228,205,.55)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.stroke(surface);
  ctx.strokeStyle = 'rgba(210,190,150,.18)'; ctx.lineWidth = 0.8; ctx.stroke(shape);

  // falling water and rising bubbles
  const lone = (x, y) => water[idx(x, y)] && !water[idx(x - 1, y)] && !water[idx(x + 1, y)] && !water[idx(x, y - 1)] && !water[idx(x, y + 1)];
  for (let y = SURF; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (!water[idx(x, y)]) continue;
      const cx = (x + 0.5) * T, cy = (y + 0.5) * T;
      if (lone(x, y)) {
        let joined = false;
        for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) if (water[idx(x + a, y + b)]) { curve(cx, cy, cx + a * T * 0.3, cy + b * T * 0.6, cx + a * T, cy + b * T, 'rgba(150,130,100,.7)', 4.5); joined = true; }
        if (!joined) oval(cx, cy, 2.6, 5.5, 0, 'rgba(165,150,120,.8)');
        disc(cx - 0.8, cy - 2, 1, 'rgba(240,252,255,.9)');
      } else if (!still && (x * 11 + y * 17) % 29 === 0 && water[idx(x, y - 1)] && x % 4 === 0) {
        const rise = (t * 0.6 + x * 0.37) % 1;
        disc(cx + Math.sin(t * 3 + x) * 2, cy + 8 - rise * 16, 1.1 + (x % 3) * 0.4, `rgba(225,248,255,${0.55 * (1 - rise)})`);
      }
    }
}

// ---------- Food ----------
function drawFood(f, t) {
  const pulse = still ? 1 : 1 + Math.sin(t * 3 + f.x) * 0.1;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1.3, 1.3);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18 * pulse);
  glow.addColorStop(0, 'rgba(255,215,120,.85)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
  if (f.y > GROUND) disc(0, 0, 18 * pulse, glow);
  if (f.kind === 'dung') {
    const rand = rng(f.x | 0);
    for (const [dx, dy, r] of [[-4, 3, 6], [5, 3, 5], [0, -2, 6]]) { disc(dx, dy, r, '#4a2e14'); disc(dx - 1.5, dy - 2, r * 0.55, '#7a5526'); }
    for (let i = 0; i < 6; i++) { const a = rand() * 14 - 7, b = rand() * 10 - 5; line([[a, b], [a + rand() * 7 - 3, b - rand() * 3]], '#e0bd68', 0.9); }
  } else {
    ctx.rotate(f.a);
    blade(-11, 0, 22, 9, 0, '#d99a3c', '#a4611d');
    for (const k of [-4, 1, 6]) { line([[k, 0], [k + 4, -4]], 'rgba(90,45,10,.6)', 0.8); line([[k, 0], [k + 4, 4]], 'rgba(90,45,10,.6)', 0.8); }
    line([[-11, 0], [-15, 3]], '#8a5218', 1.4);
  }
  ctx.restore();
}

// ---------- Earthworm ----------
function drawBody(offset, length, R, gut, trail = worm.trail, moving = worm.moving) {
  const n = Math.floor(length / 2), t = performance.now() / 1000;
  if (trail.length < 3) return;
  const raw = [];
  for (let i = 0; i <= n; i++) raw.push(trail[Math.min(trail.length - 1, offset + Math.round(i * 2 / 1.2))]);
  // the body sways a little as it pushes forward
  const pts = raw.map((p, i) => {
    const a = raw[Math.max(0, i - 1)], b = raw[Math.min(n, i + 1)], len = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const sway = still || !moving ? 0 : Math.sin(i * 0.33 - t * 9) * 1.8 * Math.min(1, i / 6);
    return { x: p.x - (a.y - b.y) / len * sway, y: p.y + (a.x - b.x) / len * sway, nx: -(a.y - b.y) / len, ny: (a.x - b.x) / len };
  });
  const radius = i => {
    const u = i / n;
    const taper = u < 0.16 ? 0.42 + u * 3.6 : u > 0.7 ? 1 - (u - 0.7) * 2.1 : 1;
    const full = gut && u > 0.18 && u < 0.18 + gut * 0.055 ? 1.3 : 0;
    const squeeze = still ? 0 : Math.sin(t * (moving ? 10 : 2.2) - u * 13) * (moving ? 1 : 0.4); // waves of muscle
    return Math.max(1.6, R * taper + full + squeeze * taper);
  };
  const band = i => i / n > 0.27 && i / n < 0.39; // the saddle every grown earthworm has
  const pass = (scale, lift, color) => {
    for (let i = n; i >= 0; i--) disc(pts[i].x, pts[i].y - lift * radius(i), radius(i) * scale, typeof color === 'function' ? color(i / n, i) : color);
  };
  pass(1.14, -0.06, 'rgba(40,14,10,.9)');
  pass(1, 0, (u, i) => band(i) ? '#c9806c' : u < 0.2 ? '#7f3f42' : u > 0.8 ? '#b77570' : '#985255');
  pass(0.72, 0.16, (u, i) => band(i) ? '#dd9a80' : u < 0.2 ? '#955052' : '#b36a69');
  for (let i = 2; i < n - 1; i += 2) { // rings
    const p = pts[i], r = radius(i) * 0.97, dx = p.ny * 1.8, dy = -p.nx * 1.8;
    curve(p.x + p.nx * r, p.y + p.ny * r, p.x + dx, p.y + dy, p.x - p.nx * r, p.y - p.ny * r, band(i) ? 'rgba(130,70,45,.28)' : 'rgba(58,18,16,.42)', 0.75);
  }
  pass(0.2, 0.5, 'rgba(255,221,210,.42)'); // wet shine
  for (let i = 3; i < n; i += 5) disc(pts[i].x + pts[i].nx * 2, pts[i].y + pts[i].ny * 2 - radius(i) * 0.35, 0.8, 'rgba(255,240,230,.7)');
}
function drawWorm(t) {
  for (const h of season.helpers) drawBody(0, 46, 4.4, 0, h.trail, true);
  if (worm.inv > 0 && Math.floor(worm.inv * 10) % 2) return;
  if (mode !== 'play' || season.role === 'worm') {
    const glow = ctx.createRadialGradient(worm.x, worm.y, 4, worm.x, worm.y, 38);
    glow.addColorStop(0, 'rgba(255,224,185,.5)'); glow.addColorStop(1, 'rgba(255,214,170,0)');
    disc(worm.x, worm.y, 38, glow);
  }
  const grown = growthLevel();
  drawBody(0, 84 + worm.gut * 8 + grown * 16, 9.4 + grown * 0.7, worm.gut);
}

// ---------- Mole and bird ----------
function drawMole() {
  if (IMG.mole) return stand(IMG.mole, mole.x, mole.y + 17 - (still ? 0 : Math.abs(Math.sin(mole.x * 0.2)) * 1.5), { w: 78, flip: mole.vx < 0 });
  const rand = rng(5);
  ctx.save(); ctx.translate(mole.x, mole.y); ctx.scale(mole.vx < 0 ? -1 : 1, 1);
  shape(ramp(0, -16, 0, 16, '#6a5a58', '#241a1c'), () => { ctx.moveTo(-26, 3); ctx.bezierCurveTo(-24, -18, 8, -20, 20, -5); ctx.quadraticCurveTo(28, 0, 30, 3); ctx.quadraticCurveTo(22, 8, 16, 9); ctx.bezierCurveTo(4, 18, -22, 17, -26, 3); });
  for (let i = 0; i < 90; i++) { const x = -22 + rand() * 40, y = -11 + rand() * 22; line([[x, y], [x - 4, y + rand() * 2]], rand() < 0.5 ? 'rgba(170,150,150,.35)' : 'rgba(10,5,8,.4)', 0.8); }
  oval(29, 3, 4, 3.2, 0, '#d98a86'); disc(31, 2.4, 1.2, '#8a3f42');
  disc(16, -4, 1.4, '#0c0708');
  for (const [px, py] of [[10, 12], [-14, 13]]) { oval(px, py, 6.5, 4, 0.3, '#cf8e83'); for (let k = 0; k < 4; k++) line([[px + 2 + k, py + 1], [px + 6 + k * 1.6, py + 4]], '#f0d8c8', 1); }
  for (let k = -1; k < 2; k++) curve(27, 4 + k, 34, 4 + k * 4, 39, 3 + k * 6, 'rgba(240,225,215,.6)', 0.6);
  curve(-25, 4, -32, 2, -34, 7, '#b0716c', 2.4);
  ctx.restore();
}
function drawBird() {
  if (IMG.crow) {
    const k = bird.t < 1.6 ? bird.t / 1.6 : Math.max(0, 2.3 - bird.t) / 0.7, y = lerp(40, GROUND - 8, k * k);
    oval(bird.x, GROUND - 2, 20 * k, 3.5, 0, 'rgba(0,0,0,.35)');
    ctx.save(); ctx.translate(bird.x, y); ctx.scale(1, still ? 1 : 0.85 + Math.abs(Math.sin(bird.t * 14)) * 0.3);
    ctx.drawImage(IMG.crow, -36, -37, 72, 74);
    ctx.restore();
    return;
  }
  const k = bird.t < 1.6 ? bird.t / 1.6 : Math.max(0, 2.3 - bird.t) / 0.7;
  const x = bird.x, y = lerp(40, GROUND - 8, k * k), f = Math.sin(bird.t * 16);
  oval(x, GROUND - 2, 18 * k, 3.5, 0, 'rgba(0,0,0,.35)');
  shape('#15141c', () => { ctx.moveTo(x - 8, y - 2); ctx.quadraticCurveTo(x - 16, y - 24 * f - 6, x - 30, y - 26 * f); ctx.quadraticCurveTo(x - 6, y - 10 * f + 2, x + 6, y - 1); });
  shape('#201f29', () => { ctx.moveTo(x - 24, y + 6); ctx.lineTo(x - 10, y - 4); ctx.quadraticCurveTo(x + 4, y - 10, x + 14, y - 5); ctx.quadraticCurveTo(x + 6, y + 9, x - 10, y + 5); });
  disc(x + 13, y - 5, 6, '#201f29'); disc(x + 10, y - 3, 4.5, '#4b4a55'); disc(x + 15, y - 6.5, 1.1, '#e8e4d8');
  shape('#2b2b30', () => { ctx.moveTo(x + 18, y - 7); ctx.lineTo(x + 28, y - 3); ctx.lineTo(x + 18, y - 2); });
  shape('#2c2b38', () => { ctx.moveTo(x - 4, y - 3); ctx.quadraticCurveTo(x - 2, y - 26 * f - 8, x - 14, y - 30 * f); ctx.quadraticCurveTo(x + 8, y - 12 * f, x + 10, y - 3); });
}

// ---------- Guidance drawn in the field ----------
let guide = { season: -1, path: null };
function findPath(from, to) {
  const ok = (x, y) => x > 1 && x < W - 2 && y > SURF && y < H - 2 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => grid[idx(x + a, y + b)] !== ROCK);
  const prev = new Map([[idx(...from), null]]), queue = [from];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === to[0] && y === to[1]) break;
    for (const [a, b] of [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0]]) {
      const k = idx(x + a, y + b);
      if (!prev.has(k) && ok(x + a, y + b)) { prev.set(k, idx(x, y)); queue.push([x + a, y + b]); }
    }
  }
  const path = [];
  for (let k = idx(...to); k != null && prev.has(k); k = prev.get(k)) path.unshift([(k % W + 0.5) * T, (Math.floor(k / W) + 0.5) * T]);
  return path;
}

function pill(x, y, text, color, ink = '#fff', key) {
  ctx.font = '700 13px "Barlow Condensed", "Segoe UI", sans-serif';
  const keyW = key ? ctx.measureText(key).width + 14 : 0;
  const w = ctx.measureText(text).width + 20 + keyW + (key ? 6 : 0);
  // in a close view the label stays on screen
  const from = mode === 'play' ? view.x : 0, to = mode === 'play' ? view.x + VW / view.z : WW;
  const left = clamp(x - w / 2, Math.max(6, from + 6), Math.max(6, Math.min(WW, to) - w - 6));
  box(left, y - 13, w, 26, 13, color);
  if (key) { box(left + 5, y - 9, keyW, 18, 5, '#fff'); label(key, left + 5 + keyW / 2, y + 0.5, 12, '#1d1009', true); }
  label(text, left + (key ? keyW + 11 : 10), y + 0.5, 13, ink, true, 'left');
}

function arrowDown(x, y, color) { shape(color, () => { ctx.moveTo(x - 8, y - 12); ctx.lineTo(x + 8, y - 12); ctx.lineTo(x, y); }); }
function drawGuides(t) {
  const bob = still ? 0 : Math.sin(t * 4) * 3;
  if (season.guided) {
    const [step] = tutorial(), c = crops[0], mouth = Math.max(3, c.x - 7), mx0 = (mouth + 0.5) * T;
    if (step === 0) { pill(mx0, GROUND + 46 + bob, '1  Swim up to the puddle', '#1f6fae'); shape('#1f6fae', () => { ctx.moveTo(mx0 - 8, GROUND + 30 + bob); ctx.lineTo(mx0 + 8, GROUND + 30 + bob); ctx.lineTo(mx0, GROUND + 18 + bob); }); }
    if (step === 1) {
      if (guide.season !== season) guide = { season, path: findPath([mouth, SURF], [c.x, c.y - 2]) };
      if (guide.path.length > 3) {
        ctx.setLineDash([10, 9]); ctx.lineDashOffset = still ? 0 : -t * 30;
        line(guide.path, 'rgba(174,228,255,.95)', 3); ctx.setLineDash([]);
        const [mx, my] = guide.path[guide.path.length >> 1];
        pill(mx, my - 24 + bob, '2  Dig along this line', '#1f6fae');
      }
    }
    if (step === 2) pill(worm.x, worm.y - 36 + bob, '3  fill the burrow', '#1f6fae', '#fff', keyName('fill').toUpperCase());
    if (step === 3) {
      const near = foods.filter(f => f.kind === 'leaf').sort((a, b) => dist(a.x, a.y, worm.x, worm.y) - dist(b.x, b.y, worm.x, worm.y))[0];
      if (near) { pill(near.x, GROUND - 44 + bob, '4  Pull this leaf down', '#8a5a08'); arrowDown(near.x, GROUND - 14 + bob, '#8a5a08'); }
    }
    if (step === 4) {
      if (dist(c.px, c.py, worm.x, worm.y) < 5.5 * T) pill(worm.x, worm.y - 36 + bob, '5  feed the roots', '#8a5a08', '#fff', keyName('action').toUpperCase());
      else { pill(c.px, c.py - 74 + bob, '5  Take food to the roots', '#8a5a08'); arrowDown(c.px, c.py - 50 + bob, '#8a5a08'); }
    }
  }
  if (season.role === 'farmer') { pill(farmer.x, GROUND - 212 + bob, 'YOU', '#2f7d4f'); arrowDown(farmer.x, GROUND - 190 + bob, '#2f7d4f'); return; }
  if (season.intro > 2.6 && season.t < 9) { pill(worm.x, worm.y - 34 + bob, 'YOU', '#a6463f'); arrowDown(worm.x, worm.y - 14 + bob, '#a6463f'); }
  if (season.guided) return;
  const full = crops.find(c => c.moisture > 80 && c.damp > 0 && dist(c.px, c.py, worm.x, worm.y) < 11 * T);
  const hungry = crops.find(c => c.food < FOOD_FULL && dist(c.px, c.py, worm.x, worm.y) < 5.5 * T);
  if (full) pill(worm.x, worm.y - 34 + bob, 'fill the burrow', full.rotting ? '#c0341c' : '#1f6fae', '#fff', keyName('fill').toUpperCase());
  else if (hungry && worm.gut) pill(worm.x, worm.y - 34 + bob, 'feed the roots', '#8a5a08', '#fff', keyName('action').toUpperCase());
}

function bubble(x, y, text) {
  ctx.font = '700 14px "Barlow Condensed", "Segoe UI", sans-serif';
  const w = ctx.measureText(text).width + 24, bx = clamp(x - w / 2, 8, WW - w - 8);
  box(bx, y - 15, w, 30, 15, '#fbf3dc');
  shape('#fbf3dc', () => { ctx.moveTo(x - 6, y + 13); ctx.lineTo(x + 2, y + 24); ctx.lineTo(x + 10, y + 13); });
  label(text, bx + w / 2, y, 14, '#3a2414', true);
}

function drawSurface(t) {
  const left = Math.min(view.x, 0), right = Math.max(view.x + VW / view.z, WW);
  ctx.fillStyle = ramp(0, GROUND - 6, 0, GROUND + 7, farm.poisoned ? '#a39455' : '#6f7f2c', '#3b2410');
  ctx.fillRect(left, GROUND - 4, right - left, 9);
  const rand = rng(71);
  for (let x = 0; x < WW; x += 6) {
    const h = 4 + rand() * 9 + growthLevel() * 5, lean = (rand() - 0.5) * 6 + (still ? 0 : Math.sin(t * 1.5 + x * 0.04) * 1.4);
    curve(x, GROUND - 2, x, GROUND - 2 - h * 0.6, x + lean, GROUND - 2 - h, farm.poisoned ? '#b0a060' : rand() < 0.5 ? '#72902e' : '#96ab45', 1.3);
    if (growthLevel() && x % 90 === 0) disc(x + lean, GROUND - 3 - h, 2.2, x % 180 ? '#f4d23a' : '#f7f5ea');
  }
}

// The home prospers as the seasons go well.
function drawProsperity(level) {
  if (IMG.paddy2) {
    // the harvest is stacked beside the home: one sheaf after season one, more after season two
    const sheaves = tinted('paddy2', 'dry');
    for (const [x, h] of [[292, 58], [322, 48], [348, 62], [270, 44]].slice(0, level * 2)) { shadow(x, 22); stand(sheaves, x, GROUND + 2, { h }); }
    return;
  }
  const rand = rng(57);
  for (const [x, s] of [[298, 1], [342, 0.75]].slice(0, level)) {
    shadow(x, 30 * s);
    shape(ramp(x - 30 * s, 0, x + 30 * s, 0, '#d9b45c', '#8d6a27'), () => { ctx.moveTo(x - 28 * s, GROUND); ctx.quadraticCurveTo(x - 30 * s, GROUND - 46 * s, x, GROUND - 60 * s); ctx.quadraticCurveTo(x + 30 * s, GROUND - 46 * s, x + 28 * s, GROUND); });
    for (let i = 0; i < 70; i++) { const px = x + (rand() - 0.5) * 46 * s, py = GROUND - 3 - rand() * 46 * s; line([[px, py], [px + (rand() - 0.5) * 7, py + 5]], rand() < 0.5 ? 'rgba(90,65,20,.7)' : 'rgba(250,225,150,.7)', 1); }
    line([[x, GROUND - 58 * s], [x, GROUND - 68 * s]], '#5c3b20', 2.5);
  }
  if (level > 1) for (const [x, r] of [[150, 9], [166, 7]]) { disc(x, GROUND - r, r, '#a8552f'); disc(x - r * 0.3, GROUND - r * 1.3, r * 0.3, 'rgba(255,210,170,.45)'); box(x - r * 0.5, GROUND - r * 2 - 3, r, 4, 1.5, '#7d3b1f'); }
}

// ---------- Farm work and hunters ----------
function drawTractor(t) {
  const tr = season.tractor;
  if (mode !== 'play' || !tr || tr.state === 'away') return;
  if (tr.state === 'warn') { // the soil the plough will turn
    const beat = still ? 0.3 : 0.22 + 0.16 * Math.abs(Math.sin(t * 6));
    ctx.fillStyle = `rgba(220,60,20,${beat})`; ctx.fillRect(0, GROUND, WW, PLOUGH * T);
    ctx.setLineDash([14, 10]); line([[0, GROUND + PLOUGH * T], [WW, GROUND + PLOUGH * T]], '#ff7a45', 2.5); ctx.setLineDash([]);
    for (let x = 150; x < WW; x += 320) pill(x, GROUND + PLOUGH * T - 16, 'PLOUGH ZONE', '#b8391a');
    return;
  }
  ctx.save(); ctx.translate(tr.x, GROUND); ctx.scale(tr.dir, 1);
  const spin = tr.x * tr.dir;
  const wheel = (x, y, r) => {
    disc(x, y, r, '#17130f'); disc(x, y, r * 0.62, '#3b342c'); disc(x, y, r * 0.42, '#d8a21c'); disc(x, y, r * 0.12, '#4a3608');
    for (let i = 0; i < 12; i++) { const a = spin / r + i * TAU / 12; line([[x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7], [x + Math.cos(a) * r, y + Math.sin(a) * r]], '#4a4238', 3.5); }
  };
  // plough blades bite into the soil behind
  for (const x of [-92, -74, -56]) shape(ramp(x, 0, x + 14, 40, '#c9ced4', '#5d656e'), () => { ctx.moveTo(x, -8); ctx.quadraticCurveTo(x + 20, 14, x + 4, 40); ctx.quadraticCurveTo(x - 6, 18, x - 8, -4); });
  line([[-96, -12], [-30, -26]], '#3a3f45', 6);
  shape(ramp(0, -74, 0, -20, '#e2492b', '#8f2212'), () => { ctx.moveTo(-42, -26); ctx.lineTo(-42, -50); ctx.lineTo(8, -54); ctx.lineTo(56, -48); ctx.lineTo(60, -22); ctx.lineTo(-30, -20); });
  line([[-34, -52], [-30, -96], [6, -96], [12, -54]], '#2a211c', 4.5); box(-36, -102, 50, 7, 3, '#b8301a');
  shape('rgba(190,220,235,.45)', () => { ctx.moveTo(-28, -92); ctx.lineTo(4, -92); ctx.lineTo(8, -58); ctx.lineTo(-30, -56); });
  disc(-12, -72, 7, '#8a5a3a'); box(-20, -65, 16, 13, 4, '#d9e2ea'); box(-19, -82, 15, 6, 3, '#e07b1f');
  line([[30, -52], [30, -84]], '#2a2622', 6);
  for (let i = 0; i < 4; i++) { const p = (t * 1.4 + i / 4) % 1; disc(30 - p * 34, -86 - p * 34, 4 + p * 10, `rgba(90,84,78,${0.5 * (1 - p)})`); }
  box(52, -44, 9, 9, 2, '#ffe7a0');
  wheel(-24, -18, 30); wheel(46, -8, 17);
  ctx.restore();
}
function drawRat(t) {
  const r = season.rat;
  if (!r) return;
  ctx.save(); ctx.translate(r.x, r.y); ctx.scale(r.dir < 0 ? -1 : 1, 1);
  const run = still ? 0 : Math.sin(t * 18);
  curve(-18, 2, -34, 8 + run * 4, -44, -2, '#b9827a', 2.6);
  for (const [x, k] of [[-9, 1], [9, -1]]) line([[x, 6], [x + run * 5 * k, 12]], '#c99088', 3);
  oval(-3, 0, 19, 10, 0, '#4f443e'); oval(-5, -2.5, 15, 6, 0, '#6b5d54');
  oval(16, -2, 10, 7.5, 0.15, '#5c5049'); disc(12, -9, 4.5, '#5c5049'); disc(12, -9, 2.4, '#c58f86');
  disc(20, -4, 1.8, '#140806'); disc(20.6, -4.6, 0.6, '#ff8a70'); disc(26, 0, 1.8, '#d69a92');
  for (const k of [-4, 0, 4]) line([[24, 0], [33, k]], 'rgba(235,225,215,.7)', 0.7);
  ctx.restore();
  if (mode === 'play') pill(r.x, r.y - 26, 'RAT', '#8a2b1c');
}
function drawFireflies(t) {
  if (mode !== 'play') return;
  const night = nightness();
  if (night < 0.2) return;
  const r = rng(91);
  for (let i = 0; i < 26; i++) {
    const x = r() * WW + Math.sin(t * 0.7 + i) * 28, y = GROUND - 24 - r() * 110 + Math.cos(t * 1.1 + i * 2) * 14, glow = night * (0.5 + 0.5 * Math.sin(t * 3 + i * 5));
    if (glow <= 0) continue;
    disc(x, y, 6, `rgba(220,255,120,${glow * 0.2})`); disc(x, y, 1.8, `rgba(240,255,170,${glow})`);
  }
}

// ---------- Night and rain ----------
function drawNight(t) {
  if (mode !== 'play') return;
  const night = nightness();
  if (!night) return;
  const left = Math.min(panes[0].x, 0) - 10, width = WW + 2 * Math.abs(left) + 20, top = Math.min(view.y, 0);
  ctx.fillStyle = `rgba(8,18,56,${0.56 * night})`; ctx.fillRect(left, top, width, GROUND - top);
  ctx.fillStyle = `rgba(8,18,56,${0.24 * night})`; ctx.fillRect(left, GROUND, width, WH - GROUND);
  const star = rng(5);
  for (let i = 0; i < 60; i++) disc(star() * WW, star() * 120, 0.8 + star(), `rgba(235,240,255,${night * (0.35 + 0.4 * Math.abs(Math.sin(t * 2 + i)))})`);
  disc(WW - 190, 66, 24, `rgba(238,240,220,${night})`); disc(WW - 180, 60, 21, `rgba(30,42,84,${night * 0.85})`);
}

// ---------- Frame ----------
function draw(t) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1d1009'; ctx.fillRect(0, 0, VW, VH);
  layout();
  for (const p of panes) {
    view.x = p.x; view.y = p.y; view.z = p.z;
    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.beginPath(); ctx.rect(0, p.top, VW, p.h); ctx.clip();
    const z = p.z * DPR, jolt = mode === 'play' && !still ? season.shake * 14 : 0;
    ctx.setTransform(z, 0, 0, z, -p.x * z + (Math.random() - 0.5) * jolt * z, p.top * DPR - p.y * z + (Math.random() - 0.5) * jolt * z);
    drawScene(t);
    ctx.restore();
  }
  if (mode === 'play' && season.flash > 0) { // the screen reddens at the edges when the worm is caught
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.3, VW / 2, VH / 2, Math.hypot(VW, VH) / 2);
    g.addColorStop(0, 'rgba(200,30,10,0)'); g.addColorStop(1, `rgba(200,30,10,${season.flash})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  }
  if (panes.length > 1) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#f7ecd0'; ctx.fillRect(0, panes[1].top - 2, VW, 4);
  }
}
function drawScene(t) {
  drawSky();
  const rich = mode === 'ending' && farm.grown;
  if (IMG.hut && IMG.house && IMG.well) {
    shadow(95, rich ? 92 : 72);
    stand(rich ? IMG.house : IMG.hut, 95, GROUND + 2, { w: rich ? 172 : 136 });
    if (rich) { shadow(232, 40); stand(IMG.well, 232, GROUND + 2, { w: 78 }); }
  } else {
    drawHouse(rich ? 30 : 46, rich);
    if (rich) drawWell(294);
  }
  if (!rich) drawProsperity(growthLevel());
  drawFieldLife(t);
  ctx.drawImage(backCanvas, 0, 0);
  ctx.drawImage(soilCanvas, 0, 0);
  drawDamp(t);
  drawWater(t);
  ctx.drawImage(rockCanvas, 0, 0);
  drawSurface(t);
  drawPuddles(t);
  drawPit(season.pit * T + 8);
  if (farm.owned.has('scarecrow')) drawScarecrow(WW - 70);
  for (const c of crops) { drawRoots(c, t); drawCastings(c); }
  for (const c of crops) drawCrop(c, t);
  for (const c of crops) if (c.straw || farm.owned.has('mulch')) for (let i = -14; i <= 14; i++) line([[c.px + i * 2.6, GROUND + 1], [c.px + i * 2.6 + (i % 3) * 5, GROUND - 4 - (i % 2) * 2]], i % 2 ? '#e8c96c' : '#b89338', 1.2);
  for (const p of season.toxic) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 22);
    g.addColorStop(0, 'rgba(190,240,50,.85)'); g.addColorStop(1, 'rgba(120,170,20,0)');
    disc(p.x, p.y, 22, g);
    for (let i = 0; i < 3; i++) disc(p.x - 6 + i * 6, p.y + (still ? 0 : Math.sin(t * 3 + i * 2) * 4), 2.6, '#d8fa6a');
  }
  for (const f of foods) drawFood(f, t);
  if (mole) drawMole();
  drawWorm(t);
  drawFarmer(farmer.x, t, farmer.dir, farmer.step, mode === 'harvest' || mode === 'ending');
  if (bird) drawBird();
  drawTractor(t);
  drawRat(t);
  drawRain(t);
  drawNight(t);
  drawFireflies(t);
  for (const p of particles) disc(p.x, p.y, 1.7, p.color);
  if (mode === 'play') {
    for (const c of crops) { drawTag(c); drawStars(c); drawDrowning(c); }
    drawGuides(t);
    // the farmer speaks when there is something new to say, then falls quiet
    if (farmer.say !== farmer.last) { farmer.last = farmer.say; farmer.at = season.t; }
    if (season.intro > 2.6 && season.t - farmer.at < 3.5 && !coach() && season.role === 'worm') bubble(farmer.x, GROUND - 210, farmer.say);
  }
  // what was just picked flies into the basket, with a sparkle where it lands
  for (let i = fliers.length - 1; i >= 0; i--) {
    const f = fliers[i], k = (performance.now() - f.at) / 650;
    if (k > 1.4 || mode !== 'play') { fliers.splice(i, 1); continue; }
    if (k < 0) continue;
    const to = [farmer.x - farmer.dir * 24, GROUND - 92];
    if (k <= 1) { ctx.save(); ctx.translate(lerp(f.x, to[0], k), lerp(f.y, to[1], k) - Math.sin(k * Math.PI) * 80); ctx.scale(1.4, 1.4); vegetable(0, 0); ctx.restore(); }
    else for (let a = 0; a < 6; a++) disc(to[0] + Math.cos(a * 1.05) * (k - 1) * 60, to[1] + Math.sin(a * 1.05) * (k - 1) * 60, 2.6 * (1.4 - k) / 0.4, '#ffe27a');
  }
  for (const f of floaters) {
    ctx.globalAlpha = clamp(f.life * 2, 0, 1);
    ctx.font = '700 17px "Barlow Condensed", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2b1a0f'; ctx.lineJoin = 'round';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = '#ffe39a'; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

// ---------- The opening story: three short shots ----------
const STORY = [[0, 'One poor farmer. Hard, dead soil.'], [3.6, 'He works all day. Nothing grows.'], [7.2, 'Then one small earthworm arrives.']], STORY_END = 11.6;
function drawStory(el, s) {
  const g = el.getContext('2d'), main = ctx, top = GROUND - 250;
  ctx = g; g.setTransform(2, 0, 0, 2, 0, -top * 2);
  const shot = s < STORY[1][0] ? 0 : s < STORY[2][0] ? 1 : 2, life = clamp((s - 8.6) / 2, 0, 1), dry = 1 - life;
  g.drawImage(IMG.sky, 0, top, 640, 250, 0, top, 640, 250);
  g.drawImage(IMG.soil, 0, 0, 640, 110, 0, GROUND, 640, 110);
  g.fillStyle = `rgba(214,148,70,${0.4 * dry})`; g.fillRect(0, top, 640, 250);
  g.fillStyle = `rgba(206,178,132,${0.5 * dry})`; g.fillRect(0, GROUND, 640, 110);
  const crack = rng(8);
  for (let i = 0; i < 30; i++) { let x = crack() * 640, y = GROUND + 5 + crack() * 70; line([[x, y], [x += crack() * 26 - 13, y += 11], [x + crack() * 26 - 13, y + 10]], `rgba(30,16,8,${0.75 * dry})`, 1.5); }
  box(0, GROUND - 4, 640, 8, 2, life > 0.4 ? '#6a9426' : '#8c7048');
  shadow(90, 72); stand(IMG.hut, 90, GROUND + 2, { w: 136 });
  for (let i = 0; i < 7; i++) curve(430, GROUND + 40, 430 + (i - 3) * 7, GROUND + 46, 430 + (i - 3) * 11, GROUND + 62, '#ecd8af', 1.4);
  line([[430, GROUND], [430, GROUND + 40]], '#ecd8af', 2.6);
  if (shot < 2) stand(tinted('tomato0', 'dry'), 430, GROUND + 2, { h: 36, lean: shot ? 0.3 : 0.1 });
  else stand(life > 0.7 ? IMG.tomato2 : life > 0.25 ? IMG.tomato1 : tinted('tomato0', life ? '' : 'dry'), 430, GROUND + 2, { h: 36 + life * 110 });
  if (shot === 0) { const x = 610 - s * 55; drawFarmer(x, s, -1, (610 - x) * 0.11, false); }
  else drawFarmer(shot === 1 ? 372 : 310, s - STORY[shot][0], 1, 0, life > 0.8);
  if (shot === 2) {
    const head = lerp(-10, 396, clamp((s - 7.2) / 2.2, 0, 1)), depth = x => GROUND + 68 + Math.sin(x / 46) * 13;
    const path = []; for (let x = -30; x < head; x += 8) path.push([x, depth(x)]);
    path.push([head, depth(head)]);
    line(path, 'rgba(15,6,2,.9)', 27);
    drawBody(0, 120, 11.5, 0, Array.from({ length: 140 }, (_, i) => ({ x: head - i * 1.2, y: depth(head - i * 1.2) })), true);
  }
  // fade to black between the shots
  const fade = Math.min(...[...STORY.map(([at]) => at), STORY_END].map(at => Math.abs(s - at)));
  if (fade < 0.3) { g.fillStyle = `rgba(0,0,0,${1 - fade / 0.3})`; g.fillRect(0, top, 640, 360); }
  ctx = main;
}

// ---------- Illustrated "how it works" panels ----------
function drawHowTo(el, step) {
  const g = el.getContext('2d'), main = ctx;
  const W0 = 220, H0 = 130;
  el.width = W0 * 2; el.height = H0 * 2;
  ctx = g; g.setTransform(2, 0, 0, 2, 0, 0);
  if (IMG.soil) g.drawImage(IMG.soil, 200, 60, 440, 260, 0, 0, W0, H0); else { g.fillStyle = '#6b4630'; g.fillRect(0, 0, W0, H0); }
  const tunnel = pts => { line(pts, 'rgba(15,6,2,.9)', 22); };
  const root = (x, y) => { for (let i = 0; i < 7; i++) curve(x, y, x + (i - 3) * 6, y + 6, x + (i - 3) * 9, y + 20, '#ecd8af', 1.4); line([[x, 0], [x, y]], '#ecd8af', 2.4); };
  const flow = pts => line(pts, 'rgba(150,126,92,.95)', 13);
  const miniWorm = (x, y, a) => {
    for (let i = 14; i >= 0; i--) {
      const px = x - Math.cos(a) * i * 3, py = y - Math.sin(a) * i * 3, r = 6.5 - Math.max(0, i - 8) * 0.5;
      disc(px, py, r + 1.2, '#3a1712'); disc(px, py, r, i === 5 || i === 4 ? '#c98870' : '#a6605a'); disc(px - 1, py - 1.5, r * 0.55, '#c27d72');
    }
  };
  const soilTop = () => { g.fillStyle = '#6fa3cc'; g.fillRect(0, 0, W0, 34); g.fillStyle = '#5f7a2c'; g.fillRect(0, 32, W0, 5); };
  const plant = (x, growth, look) => stand(IMG.tomato1 ? tinted('tomato' + (growth > 0.5 ? 2 : 0), look) : canvas, x, 35, { h: growth > 0.5 ? 34 : 17 });
  if (step === 0) { // without a worm
    soilTop();
    g.fillStyle = 'rgba(196,168,138,.5)'; g.fillRect(0, 37, W0, H0 - 37);
    const crack = rng(8);
    for (let i = 0; i < 16; i++) { let x = crack() * W0, y = 40 + crack() * 60; line([[x, y], [x += crack() * 24 - 12, y += 10], [x + crack() * 24 - 12, y + 9]], 'rgba(30,16,8,.8)', 1.4); }
    oval(62, 34, 42, 4, 0, '#b9b09a'); plant(165, 0.1, 'dry'); line([[165, 37], [165, 52]], '#ecd8af', 2);
    blade(30, 33, 20, 8, -0.2, '#d99a3c', '#a4611d');
    pill(110, 114, 'no worm: a poor crop', '#75533c');
  } else if (step === 1) { // opens the soil
    soilTop(); plant(165, 0.1, ''); root(165, 66); tunnel([[20, 60], [90, 92], [150, 74], [200, 88]]); miniWorm(150, 75, -0.3);
    pill(110, 114, '1. opens hard soil', '#75533c');
  } else if (step === 2) { // brings water
    soilTop(); oval(48, 34, 36, 4, 0, '#b9b09a'); plant(170, 0.8, ''); root(170, 72);
    flow([[50, 36], [62, 62], [100, 86], [150, 84], [170, 80]]); miniWorm(150, 84, -0.1);
    pill(110, 114, '2. lets rain soak down', '#1f6fae');
  } else { // makes food
    soilTop(); plant(160, 0.8, ''); root(160, 70); tunnel([[20, 78], [80, 90], [140, 76]]); miniWorm(120, 81, -0.2);
    blade(14, 76, 22, 9, -0.3, '#d99a3c', '#a4611d');
    for (const [x, y] of [[150, 80], [158, 86], [168, 78], [163, 92]]) disc(x, y, 4, '#2c1a0c');
    pill(110, 114, '3. leaves become food', '#8a5a08');
  }
  ctx = main;
}
