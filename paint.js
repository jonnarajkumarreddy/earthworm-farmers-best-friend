// One art style for the whole game, the same as the earthworm: a dark outline, soft shading from the
// top left and a small wet or sunny highlight. Everything is painted by this code; there are no picture files.
'use strict';

const INK = '#2b140b';

function sprite(w, h, paint) {
  const o = document.createElement('canvas'); o.width = w; o.height = h;
  const g = o.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  paint(g, w, h, rng(w * 31 + h));
  return o;
}
// a shaded, outlined shape
function solid(g, path, light, dark, box, edge = 4) {
  const p = new Path2D(); path(p);
  const [x0, y0, x1, y1] = box;
  if (edge) { g.strokeStyle = INK; g.lineWidth = edge; g.stroke(p); }
  const fill = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.6, y1);
  fill.addColorStop(0, light); fill.addColorStop(1, dark);
  g.fillStyle = fill; g.fill(p);
  return p;
}
function gloss(g, x, y, rx, ry, rot = -0.5, a = 0.45) {
  g.fillStyle = `rgba(255,244,214,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
}
function stroke(g, pts, color, width) {
  g.strokeStyle = color; g.lineWidth = width; g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
}
function leaf(g, x, y, len, wid, a, light, dark) {
  g.save(); g.translate(x, y); g.rotate(a);
  solid(g, p => { p.moveTo(0, 0); p.bezierCurveTo(len * 0.2, -wid, len * 0.75, -wid * 0.85, len, 0); p.bezierCurveTo(len * 0.75, wid * 0.85, len * 0.2, wid, 0, 0); }, light, dark, [0, -wid, len, wid], 2.5);
  stroke(g, [[2, 0], [len * 0.82, 0]], 'rgba(235,250,190,.55)', 1.4);
  g.restore();
}
function ball(g, x, y, r, light, mid, dark) {
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
  const fill = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r);
  fill.addColorStop(0, light); fill.addColorStop(0.5, mid); fill.addColorStop(1, dark);
  g.fillStyle = fill; g.fill();
  gloss(g, x - r * 0.35, y - r * 0.45, r * 0.24, r * 0.14);
}

// ---------- Crops ----------
function paintCrop(kind, stage) {
  const w = [150, 210, 260][stage], h = [130, 250, 320][stage];
  return sprite(w, h, (g, W1, H1, r) => {
    const cx = W1 / 2, base = H1 - 6, top = 26;
    if (kind === 'paddy') {
      const blades = [16, 34, 46][stage];
      for (let i = 0; i < blades; i++) {
        const x = cx + (r() - 0.5) * 50, tall = (base - top) * (0.62 + r() * 0.38), lean = (r() - 0.5) * W1 * 0.62;
        solid(g, p => { p.moveTo(x - 4, base); p.quadraticCurveTo(x + lean * 0.15 - 3, base - tall * 0.9, x + lean, base - tall); p.quadraticCurveTo(x + lean * 0.3 + 5, base - tall * 0.8, x + 4, base); },
          i % 2 ? '#b6e260' : '#8cc63c', '#3d6b1c', [x - 20, base - tall, x + 20, base], 2);
      }
      if (stage === 2) for (let i = 0; i < 11; i++) {
        const x = cx + (r() - 0.5) * 120, y = 55 + r() * 90, side = x < cx ? -1 : 1;
        stroke(g, [[cx + (r() - 0.5) * 30, base - 90], [x, y], [x + side * 20, y + 18]], '#8a7a24', 2.5);
        for (let k = 0; k < 8; k++) { g.save(); g.translate(x + side * k * 3.4 + (k % 2 ? 5 : -5), y + k * 3.8); g.rotate(side * -0.5);
          solid(g, p => p.ellipse(0, 0, 3.6, 7, 0, 0, TAU), '#ffe27a', '#c2871a', [-4, -7, 4, 7], 1.6); g.restore(); }
      }
      return;
    }
    const chilli = kind === 'chilli';
    const stems = stage === 0 ? [0] : [0, -W1 * 0.24, W1 * 0.24];
    for (const dx of stems) {
      const tip = [cx + dx, top + Math.abs(dx) * 0.5 + 14];
      g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, base); g.quadraticCurveTo(cx + dx * 0.15, base - (base - top) * 0.6, ...tip); g.stroke();
      g.strokeStyle = '#6f9a34'; g.lineWidth = 5; g.stroke();
    }
    const leaves = [7, 30, 46][stage];
    for (let i = 0; i < leaves; i++) {
      const dx = stems[i % stems.length], u = 0.22 + r() * 0.78, side = r() < 0.5 ? -1 : 1;
      const x = cx + dx * u * u, y = base - (base - top - Math.abs(dx) * 0.5 - 14) * u;
      const len = (chilli ? 30 : 34) + r() * 20;
      leaf(g, x, y, len, len * (chilli ? 0.24 : 0.36), side > 0 ? -0.45 + r() * 0.8 : Math.PI + 0.45 - r() * 0.8, i % 3 ? '#9fd84c' : '#c2ea6a', '#2f611a');
    }
    if (stage === 1) for (let i = 0; i < 6; i++) {
      const x = cx + (r() - 0.5) * W1 * 0.6, y = top + 30 + r() * (base - top) * 0.45;
      for (let k = 0; k < 5; k++) solid(g, p => p.ellipse(x + Math.cos(k * 1.26) * 6, y + Math.sin(k * 1.26) * 6, 5, 3, k * 1.26, 0, TAU), chilli ? '#ffffff' : '#ffe766', chilli ? '#d8d8c8' : '#e8a81c', [x - 8, y - 8, x + 8, y + 8], 1.5);
    }
    if (stage === 2) for (let i = 0; i < (chilli ? 13 : 9); i++) {
      const x = cx + (r() - 0.5) * W1 * 0.66, y = 70 + r() * (base - 130);
      if (chilli) {
        const len = 34 + r() * 20, bend = (r() - 0.5) * 24;
        solid(g, p => { p.moveTo(x - 6, y); p.quadraticCurveTo(x - 9 + bend * 0.3, y + len * 0.65, x + bend, y + len); p.quadraticCurveTo(x + 11 + bend * 0.3, y + len * 0.5, x + 6, y); p.closePath(); }, '#ff6b44', '#9a1208', [x - 8, y, x + 8, y + len], 3);
        stroke(g, [[x, y], [x - 3, y - 9]], '#3f6420', 4);
        gloss(g, x - 2, y + len * 0.3, 2, len * 0.18, -0.15);
      } else {
        const rad = 14 + r() * 5;
        ball(g, x, y, rad, '#ffb08a', '#e2371f', '#85150a');
        for (let k = 0; k < 5; k++) stroke(g, [[x, y - rad + 2], [x + Math.cos(k * 1.26 - 1.57) * 9, y - rad + 2 + Math.sin(k * 1.26) * 4]], '#3f6a20', 3);
      }
    }
  });
}

// ---------- Boulders, homes, animals ----------
function paintRock(n) {
  const [w, h] = [[360, 150], [240, 210], [260, 180]][n];
  return sprite(w, h, (g, W1, H1, r) => {
    const cx = W1 / 2, cy = H1 / 2, pts = [];
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, k = 0.86 + r() * 0.14; pts.push([cx + Math.cos(a) * (cx - 8) * k, cy + Math.sin(a) * (cy - 8) * k]); }
    const shape = p => {
      pts.forEach(([x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; if (!i) p.moveTo((x + nx) / 2, (y + ny) / 2); const [mx, my] = pts[(i + 2) % pts.length]; p.quadraticCurveTo(nx, ny, (nx + mx) / 2, (ny + my) / 2); });
      p.closePath();
    };
    const path = solid(g, shape, '#d8c3a4', '#5d4634', [0, 0, W1, H1], 9);
    g.save(); g.clip(path);
    for (let i = 0; i < 150; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,45,28,.35)' : 'rgba(255,235,205,.28)'; g.beginPath(); g.arc(r() * W1, r() * H1, 1 + r() * 4, 0, TAU); g.fill(); }
    for (let i = 0; i < 4; i++) { const x = r() * W1, y = r() * H1 * 0.7; stroke(g, [[x, y], [x + r() * 30 - 15, y + 24], [x + r() * 40 - 20, y + 42]], 'rgba(50,30,18,.5)', 3); }
    g.restore();
    gloss(g, cx - W1 * 0.18, cy - H1 * 0.24, W1 * 0.17, H1 * 0.08, -0.35, 0.3);
  });
}
function paintHouse(grand) {
  const w = grand ? 340 : 270, h = grand ? 260 : 230;
  return sprite(w, h, (g, W1, H1, r) => {
    const base = H1 - 6;
    if (grand) {
      solid(g, p => p.rect(34, base - 130, W1 - 68, 130), '#fff0d2', '#c9a878', [34, base - 130, W1 - 34, base], 7);
      solid(g, p => { p.moveTo(10, base - 124); p.lineTo(68, base - 222); p.lineTo(W1 - 68, base - 222); p.lineTo(W1 - 10, base - 124); p.closePath(); }, '#ee7a4a', '#90301a', [10, base - 222, W1, base - 124], 7);
      for (let y = base - 206; y < base - 128; y += 17) stroke(g, [[68 - (y - base + 222) * 0.55, y], [W1 - 68 + (y - base + 222) * 0.55, y]], 'rgba(80,20,8,.55)', 3);
    } else {
      solid(g, p => p.rect(40, base - 100, W1 - 80, 100), '#d9a56c', '#8a5a30', [40, base - 100, W1 - 40, base], 7);
      for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(70,38,15,.28)'; g.beginPath(); g.arc(46 + r() * (W1 - 92), base - 94 + r() * 90, 1 + r() * 3, 0, TAU); g.fill(); }
      solid(g, p => { p.moveTo(8, base - 86); p.quadraticCurveTo(70, base - 130, W1 / 2, base - 212); p.quadraticCurveTo(W1 - 70, base - 130, W1 - 8, base - 86); p.quadraticCurveTo(W1 / 2, base - 108, 8, base - 86); }, '#f2d27c', '#8d6524', [8, base - 212, W1, base - 86], 7);
      for (let i = 0; i < 190; i++) {
        const u = r(), v = r(), x = lerp(W1 / 2, 14 + u * (W1 - 28), v), y = lerp(base - 208, base - 96, v);
        stroke(g, [[x, y], [x + (x - W1 / 2) * 0.07, y + 9 + r() * 8]], r() < 0.5 ? 'rgba(110,76,24,.7)' : 'rgba(255,233,160,.7)', 2);
      }
    }
    const door = grand ? 56 : 52;
    solid(g, p => p.roundRect(W1 / 2 - door / 2, base - 76, door, 76, [22, 22, 0, 0]), grand ? '#8a4a26' : '#4a2a14', '#1d0d05', [W1 / 2 - door / 2, base - 76, W1 / 2 + door / 2, base], 6);
    for (const x of grand ? [62, W1 - 106] : [60]) {
      solid(g, p => p.roundRect(x, base - 92 + (grand ? 0 : 20), grand ? 44 : 34, grand ? 46 : 34, 6), '#7fd4d0', '#1d5a60', [x, base - 92, x + 44, base - 46], 6);
      stroke(g, [[x + (grand ? 22 : 17), base - 92 + (grand ? 0 : 20)], [x + (grand ? 22 : 17), base - 92 + (grand ? 46 : 54)]], INK, 4);
    }
  });
}
function paintWell() {
  return sprite(180, 210, (g, W1, H1, r) => {
    const base = H1 - 6;
    for (const x of [36, 144]) solid(g, p => p.roundRect(x - 7, 40, 14, base - 90, 5), '#b9824a', '#5c3618', [x - 7, 40, x + 7, base], 5);
    solid(g, p => p.roundRect(16, 30, 148, 18, 8), '#c99258', '#6a421e', [16, 30, 164, 48], 5);
    ball(g, 90, 62, 13, '#d8b07a', '#8a5a2e', '#4a2c14');
    stroke(g, [[90, 74], [90, 108]], '#d9bd84', 4);
    solid(g, p => { p.moveTo(70, 104); p.lineTo(110, 104); p.lineTo(104, 134); p.lineTo(76, 134); p.closePath(); }, '#c98a4a', '#6a3a16', [70, 104, 110, 134], 5);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++)
      solid(g, p => p.roundRect(10 + i * 31 + (row % 2) * 8, base - 26 - row * 24, 30, 23, 7), `hsl(28,18%,${66 + r() * 10}%)`, '#5f4c3c', [10, base - 90, 170, base], 4);
    solid(g, p => p.roundRect(6, base - 88, 170, 18, 8), '#e2d2bc', '#8a7662', [6, base - 88, 176, base - 70], 5);
  });
}
function paintMole() {
  return sprite(200, 120, g => {
    solid(g, p => { p.moveTo(16, 66); p.bezierCurveTo(20, 8, 130, 4, 160, 48); p.quadraticCurveTo(184, 58, 190, 66); p.quadraticCurveTo(176, 82, 156, 82); p.bezierCurveTo(130, 112, 22, 110, 16, 66); }, '#9a7f86', '#32232b', [16, 8, 190, 110], 7);
    ball(g, 186, 66, 11, '#ffc4bc', '#e08a86', '#9a4a50');
    ball(g, 140, 46, 6, '#6a5a60', '#1a1014', '#000');
    for (const [x, y] of [[124, 96], [52, 100]]) {
      solid(g, p => p.ellipse(x, y, 22, 14, 0.25, 0, TAU), '#ffc9b8', '#b86a66', [x - 22, y - 14, x + 22, y + 14], 5);
      for (let k = 0; k < 4; k++) stroke(g, [[x + 2 + k * 5, y + 7], [x + 8 + k * 6, y + 17]], '#fff0dc', 3.5);
    }
    for (let k = -1; k < 2; k++) stroke(g, [[172, 70 + k * 5], [196, 72 + k * 16]], 'rgba(255,240,225,.75)', 2);
    gloss(g, 76, 30, 34, 10, -0.25, 0.22);
  });
}
function paintCrow() {
  return sprite(160, 164, g => {
    for (const s of [-1, 1]) {
      g.save(); g.translate(80, 74); g.scale(s, 1);
      solid(g, p => { p.moveTo(6, -6); p.quadraticCurveTo(46, -66, 76, -48); p.lineTo(62, -38); p.lineTo(70, -26); p.lineTo(52, -20); p.lineTo(56, -6); p.quadraticCurveTo(32, 8, 8, 16); p.closePath(); }, '#5a5a72', '#14131c', [0, -60, 76, 16], 5);
      g.restore();
    }
    solid(g, p => p.ellipse(80, 88, 24, 40, 0, 0, TAU), '#55556e', '#121119', [56, 48, 104, 128], 5);
    solid(g, p => { p.moveTo(68, 120); p.lineTo(58, 156); p.lineTo(80, 142); p.lineTo(102, 156); p.lineTo(92, 120); p.closePath(); }, '#3a3a4c', '#111018', [58, 120, 102, 156], 5);
    ball(g, 80, 50, 22, '#6a6a86', '#2a2938', '#0e0d14');
    ball(g, 71, 46, 6, '#fff', '#ffd23a', '#a86a00'); ball(g, 89, 46, 6, '#fff', '#ffd23a', '#a86a00');
    solid(g, p => { p.moveTo(72, 56); p.lineTo(80, 80); p.lineTo(88, 56); p.closePath(); }, '#ffb43a', '#a85a08', [72, 56, 88, 80], 4);
  });
}

// ---------- The land ----------
// one crown of leaves: a single outline, a dark heart, then many small leaves lit from the top left
function canopy(g, x, y, s, r) {
  const blobs = [[-27, 4, 22], [27, 2, 21], [-12, -18, 25], [15, -17, 24], [0, 6, 28], [1, -30, 18]];
  const clumps = () => blobs.map(([dx, dy, rad]) => { const p = new Path2D(); p.arc(x + dx * s, y + dy * s, rad * s, 0, TAU); return p; });
  g.strokeStyle = INK; g.lineWidth = 6 * Math.min(1, s); clumps().forEach(p => g.stroke(p));
  g.fillStyle = '#2f5a1c'; clumps().forEach(p => g.fill(p));
  for (let i = 0; i < 150; i++) {
    const [dx, dy, rad] = blobs[i % blobs.length], a = r() * TAU, d = Math.sqrt(r()) * rad * 0.88;
    const lx = x + (dx + Math.cos(a) * d) * s, ly = y + (dy + Math.sin(a) * d) * s;
    const lit = clamp(0.55 - (lx - x) / (110 * s) - (ly - y) / (75 * s) + (r() - 0.5) * 0.4, 0, 1);
    g.fillStyle = `hsl(${84 + lit * 8 + r() * 8},${48 + lit * 14}%,${19 + lit * 40}%)`;
    g.beginPath(); g.ellipse(lx, ly, (3.4 + r() * 3.4) * s, (2 + r() * 1.8) * s, r() * 3, 0, TAU); g.fill();
  }
}
function paintSky() {
  return sprite(WW, GROUND, (g, W1, H1, r) => {
    const sky = g.createLinearGradient(0, 0, 0, H1);
    sky.addColorStop(0, '#3f8fd6'); sky.addColorStop(0.55, '#9fd3ec'); sky.addColorStop(1, '#ffe6b4');
    g.fillStyle = sky; g.fillRect(0, 0, W1, H1);
    const sun = g.createRadialGradient(W1 - 180, 92, 4, W1 - 180, 92, 130);
    sun.addColorStop(0, 'rgba(255,250,215,1)'); sun.addColorStop(0.22, 'rgba(255,222,125,.95)'); sun.addColorStop(0.25, 'rgba(255,210,115,.38)'); sun.addColorStop(1, 'rgba(255,200,110,0)');
    g.fillStyle = sun; g.fillRect(W1 - 320, 0, 280, 240);
    // ridges, each nearer one warmer and darker, with haze between them
    const ridge = (base, tall, top, bottom, rough) => {
      const pts = [];
      for (let x = -60; x <= W1 + 60; x += 30) pts.push([x, base - tall * (0.35 + 0.33 * Math.sin(x / rough) + 0.22 * Math.sin(x / (rough * 0.43) + 2) + 0.1 * r())]);
      g.beginPath(); g.moveTo(-60, H1); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W1 + 60, H1); g.closePath();
      const fill = g.createLinearGradient(0, base - tall, 0, base + 20); fill.addColorStop(0, top); fill.addColorStop(1, bottom);
      g.fillStyle = fill; g.fill();
      return pts;
    };
    const far = ridge(206, 112, '#8b93bd', '#c3cbd6', 190);
    // the piled granite boulders of the Deccan
    for (const i of [9, 27, 44]) {
      const [x, y] = far[i] || [0, 0];
      for (const [dx, dy, rx, ry] of [[-13, 8, 17, 12], [13, 9, 15, 11], [0, -5, 14, 12], [6, -20, 8, 7]])
        solid(g, p => p.ellipse(x + dx, y + dy, rx, ry, dx * 0.02, 0, TAU), '#b3a9b8', '#77708f', [x + dx - rx, y + dy - ry, x + dx + rx, y + dy + ry], 0);
    }
    ridge(214, 66, '#6f9268', '#b9cf9c', 140);
    for (let x = 0; x < W1; x += 26) { g.fillStyle = r() < 0.5 ? '#557a45' : '#64894c'; g.beginPath(); g.ellipse(x + r() * 20, 204 + r() * 10, 9 + r() * 12, 6 + r() * 7, 0, 0, TAU); g.fill(); }
    // farmland running away to the horizon
    const land = g.createLinearGradient(0, 208, 0, H1);
    land.addColorStop(0, '#b9d27a'); land.addColorStop(1, '#5d8a24');
    g.fillStyle = land; g.fillRect(0, 210, W1, H1 - 210);
    const fields = ['#a9c957', '#d8c160', '#7fae3a', '#b9853f', '#93bd45'];
    for (let i = 0; i < 16; i++) {
      const x = i * 110 - 80;
      g.fillStyle = fields[i % fields.length]; g.beginPath(); g.moveTo(x, 214); g.lineTo(x + 92, 214);
      g.lineTo(W1 / 2 + (x + 110 - W1 / 2) * 1.5, H1); g.lineTo(W1 / 2 + (x - W1 / 2) * 1.5, H1); g.closePath(); g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
      for (let k = 1; k < 5; k++) stroke(g, [[x + k * 19, 214], [W1 / 2 + (x + k * 22 - W1 / 2) * 1.5, H1]], 'rgba(60,70,15,.28)', 1.5);
    }
    const haze = g.createLinearGradient(0, 196, 0, 246); haze.addColorStop(0, 'rgba(240,238,200,.55)'); haze.addColorStop(1, 'rgba(240,238,200,0)');
    g.fillStyle = haze; g.fillRect(0, 196, W1, 50);
    // a few village huts and haystacks far off
    for (const [x, y] of [[330, 222], [362, 226], [1010, 220]]) {
      solid(g, p => p.rect(x - 14, y - 14, 28, 16), '#e8c79a', '#a5784c', [x - 14, y - 14, x + 14, y + 2], 2);
      solid(g, p => { p.moveTo(x - 19, y - 13); p.lineTo(x, y - 31); p.lineTo(x + 19, y - 13); p.closePath(); }, '#d9a94e', '#8a5f22', [x - 19, y - 31, x + 19, y - 13], 2);
    }
    for (const x of [760, 790]) solid(g, p => { p.moveTo(x - 17, 232); p.quadraticCurveTo(x, 190, x + 17, 232); p.closePath(); }, '#f0d27a', '#a57c2a', [x - 17, 200, x + 17, 232], 2);
    // palms and trees, standing on their shadows
    const shade = (x, y, w) => { g.fillStyle = 'rgba(30,50,10,.3)'; g.beginPath(); g.ellipse(x, y, w, w * 0.16, 0, 0, TAU); g.fill(); };
    const palm = (x, y, tall) => {
      shade(x + 10, y, 30);
      const trunk = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 9, y - tall * 0.55, x + 6, y - tall); };
      trunk(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#8a5a30'; g.lineWidth = 5; g.stroke();
      for (let k = 1; k < 9; k++) stroke(g, [[x - 6 + k * 0.5, y - tall * k / 9], [x + 1 + k * 0.5, y - tall * k / 9 - 2]], '#5a3418', 1.5);
      for (let i = 0; i < 9; i++) leaf(g, x + 6, y - tall, tall * (0.46 + r() * 0.1), tall * 0.075, -Math.PI * 1.08 + i * 0.4, i % 2 ? '#8cc43e' : '#6aa32e', '#2c5a1a');
      for (const dx of [-4, 5, 1]) ball(g, x + 6 + dx, y - tall + 8, 4.5, '#d0a860', '#8a6a2a', '#4a3410');
    };
    const tree = (x, y, s) => {
      shade(x + 12 * s, y, 56 * s);
      solid(g, p => { p.moveTo(x - 7 * s, y); p.quadraticCurveTo(x - 3 * s, y - 24 * s, x - 5 * s, y - 46 * s); p.lineTo(x + 5 * s, y - 46 * s); p.quadraticCurveTo(x + 3 * s, y - 24 * s, x + 8 * s, y); p.closePath(); }, '#a8743c', '#4a2c14', [x - 7 * s, y - 46 * s, x + 8 * s, y], 3);
      canopy(g, x, y - 62 * s, s, r);
    };
    palm(420, 240, 100); palm(470, 232, 72); palm(1070, 236, 86); palm(1430, 244, 104);
    tree(600, 246, 0.85); tree(890, 232, 0.55); tree(1260, 252, 0.95); tree(30, 268, 1.85);
    // a rail fence along the front field
    for (let x = 180; x < 560; x += 38) solid(g, p => p.roundRect(x, 248, 7, 26, 2), '#c99a60', '#6a421e', [x, 248, x + 7, 274], 2);
    for (const y of [254, 264]) stroke(g, [[180, y], [552, y + 1]], '#8a5c2e', 3.5);
  });
}
function paintSoil() {
  const h = WH - GROUND;
  return sprite(WW, h, (g, W1, H1, r) => {
    const earth = g.createLinearGradient(0, 0, 0, H1);
    earth.addColorStop(0, '#8a5230'); earth.addColorStop(0.45, '#633c28'); earth.addColorStop(1, '#3c2620');
    g.fillStyle = earth; g.fillRect(0, 0, W1, H1);
    for (let i = 0; i < 260; i++) { const x = r() * W1, y = r() * H1, rad = 20 + r() * 50, soft = g.createRadialGradient(x, y, 2, x, y, rad);
      soft.addColorStop(0, r() < 0.5 ? 'rgba(40,18,8,.3)' : 'rgba(230,150,90,.18)'); soft.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = soft; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    for (let i = 0; i < 620; i++) { // crumbs and pebbles, each lit from above, kept quiet so the worm stands out
      const x = r() * W1, y = r() * H1, rad = 1.4 + r() * r() * 6.5, tilt = r() * 3;
      g.fillStyle = 'rgba(30,12,4,.45)'; g.beginPath(); g.ellipse(x + 1, y + 2, rad, rad * 0.72, tilt, 0, TAU); g.fill();
      g.fillStyle = `hsl(${20 + r() * 12},${28 + r() * 18}%,${27 + r() * 15}%)`; g.beginPath(); g.ellipse(x, y, rad, rad * 0.72, tilt, 0, TAU); g.fill();
      if (rad > 4) gloss(g, x - rad * 0.3, y - rad * 0.3, rad * 0.35, rad * 0.18, tilt, 0.3);
    }
    for (let i = 0; i < 46; i++) { // fine old roots
      let x = r() * W1, y = r() * H1 * 0.8;
      for (let k = 0; k < 5; k++) { const nx = x + r() * 30 - 15, ny = y + 8 + r() * 16; stroke(g, [[x, y], [nx, ny]], 'rgba(236,205,155,.3)', 2.4 - k * 0.4); x = nx; y = ny; }
    }
  });
}

// one picture at a time, with a breath between them, so a slow phone can show the loading bar moving
const PICTURES = [
  ['sky', paintSky], ['soil', paintSoil], ['rock0', () => paintRock(0)], ['rock1', () => paintRock(1)], ['rock2', () => paintRock(2)],
  ['hut', () => paintHouse(false)], ['house', () => paintHouse(true)], ['well', paintWell], ['mole', paintMole], ['crow', paintCrow]
];
for (const kind of ['tomato', 'paddy', 'chilli']) for (let s = 0; s < 3; s++) PICTURES.push([kind + s, () => paintCrop(kind, s)]);
artReady = new Promise(done => {
  let n = 0;
  const next = () => {
    const [name, paint] = PICTURES[n++];
    IMG[name] = paint();
    document.querySelector('#loading b').style.width = `${n / PICTURES.length * 100}%`;
    if (n < PICTURES.length) setTimeout(next, 0); else done();
  };
  setTimeout(next, 50);
});

// ---------- The farmer: a jointed figure, so that he can really walk, bend, pick and pour ----------
const SKIN = ['#d9985f', '#9a5a30'], SHIRT = ['#7ec3ee', '#2f6f9e'], CLOTH = ['#fffaf0', '#cdbf9e'];
const ACT_TIME = { pick: 1.4, water: 1.4, straw: 1.2, leaves: 1.2, stop: 1, weed: 2.2 };
let gait = 0, lastStep = 0, lastSeen = 0;

// a limb drawn the way the worm is drawn: outline, body, then a soft shine; thick at the top, thin at the end
function capsule(a, b, ra, rb, fill) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  ctx.beginPath(); ctx.arc(a[0], a[1], ra, an + Math.PI / 2, an - Math.PI / 2); ctx.arc(b[0], b[1], rb, an - Math.PI / 2, an + Math.PI / 2); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function limb(pts, radii, colour) {
  const each = draw => { for (let i = 1; i < pts.length; i++) draw(pts[i - 1], pts[i], radii[i - 1], radii[i]); };
  each((a, b, ra, rb) => capsule(a, b, ra + 1.8, rb + 1.8, INK));
  each((a, b, ra, rb) => capsule(a, b, ra, rb, colour[1]));
  const lit = p => [p[0] - 1.3, p[1] - 1];
  each((a, b, ra, rb) => capsule(lit(a), lit(b), ra * 0.55, rb * 0.55, colour[0]));
}
const reach = (from, angle, len) => [from[0] + Math.sin(angle) * len, from[1] + Math.cos(angle) * len];
function part(path, colour, box) {
  ctx.beginPath(); path(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = ramp(box[0], box[1], box[2], box[3], colour[0], colour[1]); ctx.fill();
}
function vegetable(x, y) {
  disc(x, y, 6.5, INK); disc(x, y, 5, season.crop === 'paddy' ? '#e8b02c' : '#e2371f'); disc(x - 1.6, y - 1.8, 1.6, '#ffd9c2');
  if (season.crop !== 'paddy') line([[x, y - 5], [x + 2, y - 8]], '#3f6a20', 2);
}

function drawFarmer(x, t, dir, step, cheering) {
  const playing = mode === 'play';
  gait += ((Math.abs(step - lastStep) > 0.004 ? 1 : 0) - gait) * Math.min(1, Math.max(0, t - lastSeen) * 9);
  lastStep = step; lastSeen = t;
  const walk = still ? 0 : gait, phase = step * 0.62;
  // what is he doing? his own order first, and left alone he weeds now and then
  let act = '', k = 0;
  const since = farmer.act === undefined ? 99 : season.t - farmer.act;
  if (since >= 0 && since < (ACT_TIME[farmer.what] || 0)) { act = farmer.what; k = since / ACT_TIME[act]; }
  const raining = playing && season.rainNow;
  if (!act && !cheering && !raining && walk < 0.2 && !still) {
    const idle = (t % 9) / 2.2;
    if (idle < 1 && (mode === 'title' || season.role === 'worm')) { act = 'weed'; k = idle; }
  }
  const dip = Math.min(1, Math.sin(k * Math.PI) * 1.6); // down and up again
  const squat = act === 'pick' ? dip * 26 : act === 'weed' ? dip * 20 : act === 'straw' || act === 'leaves' ? dip * 8 : 0;
  const lean = act === 'pick' ? dip * 0.95 : act === 'weed' ? dip * 0.85 : act === 'water' ? dip * 0.28 : act === 'straw' || act === 'leaves' ? dip * 0.35 : walk * 0.1;
  const hop = cheering && !still ? Math.abs(Math.sin(t * 6)) * 9 : 0;
  const bob = Math.abs(Math.cos(phase)) * 3.5 * walk + (still ? 0 : Math.sin(t * 2.2) * 0.8);

  oval(x, GROUND, 28, 5, 0, 'rgba(20,10,2,.4)');
  ctx.save(); ctx.translate(x, GROUND - 1 - hop); ctx.scale(dir < 0 ? -1.24 : 1.24, 1.24);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const hip = [-squat * 0.35, -60 + squat - bob];
  const shoulder = [hip[0] + Math.sin(lean) * 40, hip[1] - Math.cos(lean) * 40];
  const head = [shoulder[0] + Math.sin(lean * 0.6) * 20, shoulder[1] - Math.cos(lean * 0.6) * 20];

  // arms: angle of the upper arm and of the forearm, measured from hanging straight down
  const swing = Math.sin(phase) * 0.6 * walk, breathe = still ? 0 : Math.sin(t * 2.2) * 0.04;
  let near = [swing + breathe, swing + 0.25 + breathe], far = [-swing - breathe, -swing + 0.2 - breathe];
  if (act === 'pick') near = k < 0.62 ? [lerp(0.2, 0.75, dip), lerp(0.4, 0.35, dip)] : [lerp(0.75, -2.3, (k - 0.62) / 0.38), lerp(0.35, -3.5, (k - 0.62) / 0.38)];
  if (act === 'weed') { const tug = Math.sin(k * Math.PI * 7) * 0.3; near = [0.55 + tug, 0.3 + tug]; far = [0.35 - tug, 0.15]; }
  if (act === 'water') { near = [1.15 * dip + 0.1, 1.9 * dip + 0.2]; far = [0.8 * dip, 1.6 * dip]; }
  if (act === 'straw' || act === 'leaves') { const fling = Math.sin(k * Math.PI * 3); near = [0.7 + fling * 0.9, 1.3 + fling * 0.9]; }
  if (act === 'stop') near = [1.55 * dip, 2.7 * dip];
  if (cheering) { near = [2.4 + Math.sin(t * 9) * 0.25, 3]; far = [-2.4 - Math.sin(t * 9) * 0.25, -3]; }
  const umbrella = raining && !act;
  if (umbrella) far = [0.75, 2.75];
  const elbowF = reach(shoulder, far[0], 21), handF = reach(elbowF, far[1], 20);
  const elbow = reach(shoulder, near[0], 21), hand = reach(elbow, near[1], 20);

  const leg = (offset, colour) => {
    const a = Math.sin(phase + offset) * 0.55 * walk, bend = Math.max(0, Math.cos(phase + offset)) * 0.8 * walk;
    let knee = reach(hip, a + squat / 34, 31), foot = reach(knee, a - bend - squat / 30, 30);
    foot = [foot[0], Math.min(foot[1], -3 - Math.max(0, Math.cos(phase + offset)) * 6 * walk)];
    limb([hip, knee, foot], [7.6, 5.4, 3.8], colour);
    limb([[foot[0] - 1, foot[1]], [foot[0] + 9, foot[1] + 2]], [4, 3], colour);
    line([[foot[0] - 5, foot[1] + 5], [foot[0] + 13, foot[1] + 5.5]], INK, 3.2); // sandal
  };
  // far side first
  limb([shoulder, elbowF, handF], [5.6, 4.4, 3.2], ['#b47a48', '#764220']);
  leg(Math.PI, ['#b47a48', '#764220']);
  if (umbrella) {
    const top = [handF[0] + 2, head[1] - 34];
    line([handF, top], INK, 4.5); line([handF, top], '#b9b2a6', 2);
    part(() => { ctx.moveTo(top[0] - 40, top[1] + 12); ctx.quadraticCurveTo(top[0] - 34, top[1] - 22, top[0], top[1] - 24); ctx.quadraticCurveTo(top[0] + 34, top[1] - 22, top[0] + 40, top[1] + 12);
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(top[0] + 30 - i * 20, top[1] + 4, top[0] + 20 - i * 20, top[1] + 12); }, ['#565a6e', '#15161f'], [top[0] - 40, top[1] - 24, top[0] + 30, top[1] + 12]);
    for (const dx of [-20, 0, 20]) curve(top[0], top[1] - 23, top[0] + dx * 0.8, top[1] - 12, top[0] + dx, top[1] + 10, 'rgba(255,255,255,.18)', 1.2);
  }
  leg(0, SKIN);
  // dhoti tucked up to the knee
  part(() => { const [hx, hy] = hip; ctx.moveTo(hx - 13, hy - 8); ctx.lineTo(hx + 12, hy - 8); ctx.quadraticCurveTo(hx + 18, hy + 10, hx + 13 + Math.sin(phase) * 6 * walk + squat * 0.4, hy + 24);
    ctx.lineTo(hx + 1, hy + 18); ctx.quadraticCurveTo(hx - 3, hy + 6, hx - 6, hy + 26); ctx.lineTo(hx - 15 - Math.sin(phase) * 5 * walk, hy + 21); ctx.quadraticCurveTo(hx - 19, hy + 4, hx - 13, hy - 8); }, CLOTH, [hip[0] - 16, hip[1] - 8, hip[0] + 14, hip[1] + 26]);
  curve(hip[0] - 6, hip[1] - 5, hip[0] - 9, hip[1] + 8, hip[0] - 10, hip[1] + 19, 'rgba(120,100,60,.5)', 1.4);
  // basket of produce on his back
  if (playing && farm.bag.produce) {
    const bx = shoulder[0] - 17 - Math.sin(lean) * 6, by = shoulder[1] + 15;
    for (let i = 0; i < Math.min(4, Math.ceil(farm.bag.produce / 3) + 1); i++) vegetable(bx - 9 + i * 6, by - 13 - (i % 2) * 4);
    part(() => { ctx.moveTo(bx - 14, by - 11); ctx.lineTo(bx + 11, by - 11); ctx.lineTo(bx + 6, by + 16); ctx.lineTo(bx - 9, by + 16); ctx.closePath(); }, ['#d9a152', '#7d4a1c'], [bx - 14, by - 11, bx + 8, by + 16]);
    for (const dy of [-3, 5]) line([[bx - 12, by + dy], [bx + 8, by + dy]], 'rgba(70,35,8,.6)', 1.5);
  }
  // shirt
  part(() => { const nx = Math.cos(lean), ny = Math.sin(lean);
    ctx.moveTo(hip[0] - nx * 11, hip[1] - ny * 11 - 6);
    ctx.quadraticCurveTo(shoulder[0] - nx * 18, shoulder[1] - ny * 18 + 12, shoulder[0] - nx * 10, shoulder[1] - ny * 10 - 3);
    ctx.quadraticCurveTo(shoulder[0], shoulder[1] - 10, shoulder[0] + nx * 10, shoulder[1] + ny * 10 - 3);
    ctx.quadraticCurveTo(shoulder[0] + nx * 17, shoulder[1] + ny * 17 + 14, hip[0] + nx * 11, hip[1] + ny * 11 - 6);
    ctx.closePath(); }, SHIRT, [shoulder[0] - 12, shoulder[1] - 6, hip[0] + 8, hip[1]]);
  line([[shoulder[0] + 2, shoulder[1] - 4], [hip[0] + 3, hip[1] - 9]], 'rgba(15,50,80,.45)', 1.5);
  // head
  const [hx, hy] = head;
  limb([shoulder, [hx, hy + 6]], [5.5, 5], SKIN);
  ctx.save(); ctx.translate(hx, hy - 2); ctx.scale(1.18, 1.18); ctx.translate(-hx, -hy);
  const glad = cheering || act === 'pick', worried = !glad && playing && season.role === 'farmer' && crops.some(c => c.air < 0.35 || c.moisture < 20);
  part(() => ctx.ellipse(hx, hy, 12, 13.5, lean * 0.4, 0, TAU), SKIN, [hx - 12, hy - 13, hx + 8, hy + 13]);
  part(() => { ctx.moveTo(hx + 10, hy - 3); ctx.quadraticCurveTo(hx + 19, hy + 2, hx + 10, hy + 4); }, SKIN, [hx + 8, hy - 3, hx + 18, hy + 4]);
  disc(hx - 4, hy + 1, 3.4, '#8a4e2a'); disc(hx - 4, hy + 1, 1.8, '#c4824e');
  oval(hx + 6, hy + 5, 3.4, 2.2, 0, 'rgba(225,80,50,.35)');
  const blink = t % 3.7 < 0.12;
  if (cheering) curve(hx + 3, hy - 1, hx + 6, hy - 6, hx + 9, hy - 1, INK, 1.8);
  else if (blink) line([[hx + 3, hy - 2], [hx + 9, hy - 2]], INK, 1.6);
  else { disc(hx + 6, hy - 2, 3.3, '#fff'); disc(hx + 7, hy - 1.8, 2, INK); disc(hx + 6.4, hy - 2.6, 0.7, '#fff'); }
  line(worried ? [[hx + 2, hy - 6], [hx + 10, hy - 9]] : [[hx + 2, hy - 7], [hx + 10, hy - 6]], '#f2efe8', 2.4); // white brows and moustache
  curve(hx + 3, hy + 6, hx + 10, hy + 2, hx + 15, hy + 8, '#f2efe8', 3.6);
  if (glad) shape('#5a1a10', () => { ctx.moveTo(hx + 4, hy + 8); ctx.quadraticCurveTo(hx + 8, hy + 16, hx + 12, hy + 8); });
  else if (worried) curve(hx + 5, hy + 12, hx + 8, hy + 9, hx + 11, hy + 12, INK, 1.5);
  part(() => { ctx.moveTo(hx - 14, hy - 4); ctx.quadraticCurveTo(hx - 18, hy - 24, hx + 1, hy - 24); ctx.quadraticCurveTo(hx + 19, hy - 22, hx + 13, hy - 7); ctx.quadraticCurveTo(hx, hy - 12, hx - 14, hy - 4); }, ['#ffc046', '#d0650f'], [hx - 14, hy - 24, hx + 8, hy - 4]);
  curve(hx - 12, hy - 11, hx, hy - 20, hx + 13, hy - 13, 'rgba(130,55,5,.65)', 1.6);
  curve(hx - 13, hy - 7, hx - 1, hy - 15, hx + 12, hy - 8, 'rgba(255,226,140,.8)', 1.6);
  curve(hx - 12, hy - 7, hx - 24, hy - 2 + Math.sin(t * 3) * 2, hx - 22 - walk * 6, hy + 10, '#e88a1c', 5);
  ctx.restore();
  // near arm, with the shirt sleeve over it
  limb([shoulder, elbow, hand], [6, 4.8, 3.5], SKIN);
  limb([shoulder, reach(shoulder, near[0], 12)], [7.4, 5.8], SHIRT);
  disc(hand[0], hand[1], 5.6, INK); disc(hand[0], hand[1], 4, SKIN[0]);

  if (act === 'pick' && k > 0.45) vegetable(hand[0] + 3, hand[1] + 2);
  if (act === 'weed') { line([hand, [hand[0] + 9, hand[1] + 12]], INK, 5); line([hand, [hand[0] + 9, hand[1] + 12]], '#a5713c', 2.5); shape('#9aa4ad', () => { ctx.moveTo(hand[0] + 6, hand[1] + 10); ctx.lineTo(hand[0] + 16, hand[1] + 14); ctx.lineTo(hand[0] + 9, hand[1] + 18); }); }
  if (act === 'water') {
    const [px, py] = [hand[0] + 3, hand[1] - 2];
    ctx.save(); ctx.translate(px, py); ctx.rotate(dip * 1.3);
    part(() => ctx.ellipse(0, 3, 12, 11, 0, 0, TAU), ['#e0a06a', '#8a4a22'], [-12, -8, 12, 14]);
    part(() => ctx.ellipse(0, -9, 7, 3, 0, 0, TAU), ['#d98e58', '#7a3f1c'], [-7, -12, 7, -6]);
    ctx.restore();
    if (dip > 0.6 && !still) for (let i = 0; i < 12; i++) { const p = (t * 2.4 + i / 12) % 1; disc(px + 14 + p * 24, py - 2 + p * p * (-py - 4), 2.4 - p, '#8fd8ff'); }
  }
  if ((act === 'straw' || act === 'leaves') && !still) for (let i = 0; i < 9; i++) {
    const p = (k * 2 + i / 9) % 1, px = hand[0] + p * (34 + i * 4), py = hand[1] - Math.sin(p * Math.PI) * 22 + p * p * (-hand[1] - 4);
    if (act === 'straw') line([[px, py], [px + 8, py - 4 + (i % 3) * 3]], '#f2cf6a', 2); else oval(px, py, 5, 2.6, i + p * 6, i % 2 ? '#e0a02e' : '#8fc23c');
  }
  ctx.restore();
}
