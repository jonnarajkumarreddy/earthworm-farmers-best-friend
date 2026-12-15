// Screens, HUD, market, shortcuts, input and the main loop.
'use strict';

const $ = id => document.getElementById(id);
const SCREENS = ['title', 'guide', 'story', 'levels', 'keys', 'market', 'brief', 'harvest', 'ending', 'pause', 'lost'];

// ---------- Pictures on the buttons ----------
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  straw: icon('<path d="M4 20L10 4M9 20L13 3M14 20L15 4M19 20L17 6" stroke="#ffd45a" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M5 14h14" stroke="#b5651d" stroke-width="2.6"/>'),
  leaves: icon('<path d="M4 18C5 8 12 4 20 4c0 9-5 15-16 14z" fill="#8fd63f"/><path d="M5 18L17 7" stroke="#2f6614" stroke-width="1.6" fill="none"/>'),
  water: icon('<path d="M12 3c4 6 7 9 7 12a7 7 0 01-14 0c0-3 3-6 7-12z" fill="#43b4f5"/><path d="M8.5 15a3.5 3.5 0 003 3.4" stroke="#dff4ff" stroke-width="1.8" fill="none"/>'),
  stop: icon('<circle cx="8" cy="16" r="5" fill="#1d1712"/><circle cx="18" cy="18" r="3" fill="#1d1712"/><path d="M6 11V6h7l2 5h6v5h-8" fill="#e0452a"/><path d="M3 3l18 18" stroke="#fff" stroke-width="2.6"/>'),
  pick: icon('<circle cx="12" cy="14" r="7.5" fill="#ee4a2e"/><path d="M12 8c-1-3 1-5 4-5 0 3-1 4-4 5zM12 8c-2-2-4-2-6-1 1 2 3 3 6 1z" fill="#8fd63f"/>'),
  produce: icon('<circle cx="9" cy="9" r="3.6" fill="#ee4a2e"/><circle cx="15" cy="8.5" r="3.6" fill="#f2702a"/><path d="M3 11h18l-2.5 9h-13z" fill="#b5651d"/><path d="M4 14h16M5 17h14" stroke="#7a3d08" stroke-width="1.3"/>'),
  compost: icon('<path d="M6 7h12l2 13H4z" fill="#a86a2e"/><path d="M8 7l1-4h6l1 4" fill="#c8893f"/><path d="M8 15q2-3 4 0t4 0" stroke="#3a2008" stroke-width="2" fill="none"/>'),
  fill: icon('<path d="M3 20q9-14 18 0z" fill="#e0a85a"/><circle cx="12" cy="6" r="2" fill="#ffd28a"/><circle cx="8" cy="10" r="1.5" fill="#ffd28a"/><circle cx="16" cy="9" r="1.5" fill="#ffd28a"/>'),
  feed: icon('<path d="M12 21V9" stroke="#ecd8af" stroke-width="2"/><path d="M12 21l-5-4M12 17l5-3M12 14l-4-2" stroke="#ecd8af" stroke-width="1.6" fill="none"/><path d="M12 9C7 9 6 6 6 3c4 0 6 2 6 6zm0 0c5 0 6-3 6-6-4 0-6 2-6 6z" fill="#8fd63f"/>'),
  worm: icon('<path d="M3 16c3-9 6-9 9-4s6 4 9-4" stroke="#ffb0a0" stroke-width="4.6" fill="none" stroke-linecap="round"/><circle cx="21" cy="8" r="1" fill="#3a1712"/>'),
  farmer: icon('<circle cx="12" cy="11" r="4.5" fill="#b4764a"/><path d="M6.5 9q5.5-9 11 0z" fill="#ff8a1e"/><path d="M4 22q8-12 16 0z" fill="#8fc8ea"/>'),
  market: icon('<path d="M3 9l2-5h14l2 5z" fill="#e0452a"/><path d="M7 4L6 9M12 4v5M17 4l1 5" stroke="#fff" stroke-width="1.6"/><path d="M5 10h14v10H5z" fill="#7a4418"/><path d="M10 13h4v7h-4z" fill="#ffd479"/>'),
  view: icon('<path d="M2 12q10-11 20 0-10 11-20 0z" fill="#fff2cc"/><circle cx="12" cy="12" r="3.6" fill="#4a2a0e"/>'),
  soundOff: icon('<path d="M3 9h4l5-5v16l-5-5H3z" fill="#fff2cc"/><path d="M15 9l6 6M21 9l-6 6" stroke="#ff7a5a" stroke-width="2.4"/>'),
  soundOn: icon('<path d="M3 9h4l5-5v16l-5-5H3z" fill="#fff2cc"/><path d="M15 9q3 3 0 6M18 6q6 6 0 12" stroke="#fff2cc" stroke-width="2" fill="none"/>'),
  pause: icon('<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="#fff2cc"/>'),
  mulch: icon('<path d="M3 18h18M5 14l14 3M19 13L5 17M8 11l9 6" stroke="#b98a1e" stroke-width="2.4" stroke-linecap="round" fill="none"/>'),
  babies: icon('<path d="M3 9q5-6 9 0t9 0M3 17q5-6 9 0t9 0" stroke="#c9685c" stroke-width="3.4" fill="none" stroke-linecap="round"/>'),
  scarecrow: icon('<path d="M12 6v16M4 11h16" stroke="#5c3b20" stroke-width="2.5"/><circle cx="12" cy="6" r="3" fill="#b4683f"/><path d="M6 4h12l-6-3z" fill="#8a6b2e"/>'),
  chemical: icon('<path d="M9 3h6v4l4 12a2 2 0 01-2 3H7a2 2 0 01-2-3L9 7z" fill="#8fbf2a"/><path d="M9 3h6" stroke="#2a2018" stroke-width="2"/>')
};
// round game button: picture, name, its key and how many are in the bag
function orb(el, pic, label, key, count) {
  const html = `${ICONS[pic]}<span>${label}</span>${key ? `<kbd>${key}</kbd>` : ''}${count ? `<em>${count}</em>` : ''}`;
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  el.setAttribute('aria-label', label);
}
const FARM_JOBS = [['straw', 'Straw', 'item1'], ['leaves', 'Leaves', 'item2'], ['water', 'Water', 'item3'], ['stop', 'No plough', 'item4'], ['pick', 'Pick', 'action']];
$('farmActs').innerHTML = FARM_JOBS.map(([what]) => `<button class="orb" data-do="${what}"></button>`).join('');

// ---------- Screens ----------
let current = 'title', cameFrom = 'title';
function screen(name) {
  current = name;
  for (const s of SCREENS) $(s).hidden = s !== name;
  $('hud').hidden = !(mode === 'play' && !name);
  // no auto-focus after play ends: a held Space or Enter must not press a button by accident
  if (name && name !== 'harvest' && name !== 'lost') requestAnimationFrame(() => $(name).querySelector('button:not(:disabled)')?.focus({ preventScroll: true }));
  else document.activeElement?.blur();
}
function openPanel(name) {
  cameFrom = current;
  if (name === 'keys') renderKeys();
  if (name === 'levels') renderLevels();
  screen(name);
}



function start(level = 0) {
  sound.start(); newFarm();
  if (level) { farm.season = level; farm.colony = Math.min(3, level >> 1); farm.savings = 1000; } // jumping ahead
  openBrief();
}
// the opening story plays once each time PLAY is pressed
let storyAt = 0;
function tell() { sound.start(); storyAt = performance.now(); $('storyLine').textContent = STORY[0][1]; screen('story'); }
function storyFrame(now) {
  const s = (now - storyAt) / 1000;
  if (s >= STORY_END) return start();
  const line = STORY.filter(([at]) => s >= at).pop();
  if (line && $('storyLine').textContent !== line[1]) $('storyLine').textContent = line[1];
  drawStory($('storyFilm'), Math.max(0, s));
}
// coins that jump from one thing to another
function flyCoins(from, to, n = 8) {
  if (still || !from || !to) return;
  const b = to.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'fly'; c.textContent = '₹';
    c.style.left = from.left + from.width / 2 - 12 + 'px'; c.style.top = from.top + from.height / 2 - 12 + 'px';
    document.body.append(c);
    const dx = b.left + b.width / 2 - (from.left + from.width / 2), dy = b.top + b.height / 2 - (from.top + from.height / 2);
    c.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.4 + (i - n / 2) * 16}px, ${dy * 0.4 - 50}px) scale(1.25)` }, { transform: `translate(${dx}px, ${dy}px) scale(.6)` }],
      { duration: 700, delay: i * 45, easing: 'ease-in', fill: 'backwards' }).onfinish = () => c.remove();
  }
}
function mainMenu() { mode = 'title'; paused = false; newFarm(); loadSeason(0); screen('title'); }
// best stars per level, kept on this computer
function bestStars() { try { return JSON.parse(localStorage.getItem('earthworm-stars')) || {}; } catch (e) { return {}; } }
function keepStars(level, n) { const b = bestStars(); if (n > (b[level] || 0)) { b[level] = n; try { localStorage.setItem('earthworm-stars', JSON.stringify(b)); } catch (e) {} } }
const starRow = n => `<span class="rating" aria-label="${n} of 3 stars">${[0, 1, 2].map(k => `<i class="${k < n ? 'on' : ''}" style="--k:${k}">★</i>`).join('')}</span>`;
function renderLevels() {
  const best = bestStars();
  const at = [[8, 68], [25, 30], [42, 64], [58, 26], [75, 60], [92, 24]], next = SEASONS.findIndex((s, i) => !best[i]);
  $('levelList').innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M8 68C16 68 17 30 25 30S34 64 42 64S50 26 58 26S67 60 75 60S84 24 92 24"/></svg>' +
    SEASONS.map((s, i) => `<button class="node${i === next ? ' next' : ''}" data-level="${i}" style="left:${at[i][0]}%;top:${at[i][1]}%"><em>${i + 1}</em>${starRow(best[i] ? Math.max(1, Math.round(best[i] / s.crops.length)) : 0)}<b>${s.name}</b><small>${s.rank}</small></button>`).join('');
}

function showBrief() {
  $('briefSeason').textContent = `Level ${farm.season + 1} of ${SEASONS.length} · ${season.rank}`;
  $('briefCrop').textContent = season.name;
  const grown = growthLevel();
  $('briefText').textContent = season.brief + (grown ? ` Your work shows: the worm is longer (belly holds ${gutMax()}), the soil richer and the home bigger.` : farm.season && farm.poisoned ? ' The sprayed soil has stopped improving.' : '');
  $('briefPrice').innerHTML = [`Plants: ${season.crops.length}`, season.guided ? 'Safe lesson' : '♥ 1 life'].map(t => `<span>${t}</span>`).join('');
  const first = farm.season === 0;
  $('howto').hidden = !first;
  $('begin').textContent = first ? 'Show me how' : 'Sow the seeds';
  if (first) artReady.then(() => $('howto').querySelectorAll('canvas').forEach(drawHowTo));
  screen('brief');
}
let shownTip = '', tipTimer = 0;
function begin() { mode = 'play'; paused = false; lastHud = ''; shownTip = '';shownMoney = null; alarm = null; screen(null); hud(); }

function showLost(why) {
  $('lostWhy').textContent = why + '. You have one life, so this level starts again.';
  screen('lost');
}
function retry() { farm.savings = farm.snapshot; farm.bag = { ...farm.bagSnapshot }; openBrief(); }

function showHarvest(lines, early, total, work) {
  sound.quiet();
  $('work').textContent = `Your work: ${work.soil} clods of hard soil opened, roots freed on ${work.opened} of ${work.crops} plants, ${work.castings} castings left.`;
  $('alone').textContent = rupees(work.alone);
  $('helped').textContent = rupees(work.got);
  $('fact').textContent = work.fact;
  $('colony').textContent = (work.born ? 'A young worm hatched! ' : '') + (work.colony ? `Your colony: ${work.colony} young worm${work.colony > 1 ? 's' : ''}. ` : '') + 'Your burrows stay for the next level.' + (work.picked ? ` Sold at the market: ${rupees(work.picked)}.` : '');
  keepStars(farm.season, work.stars);
  $('coins').innerHTML = total ? Array.from({ length: Math.min(30, 6 + total / 300 | 0) }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * 0.9}s">₹</i>`).join('') : '';
  const last = farm.season === SEASONS.length - 1;
  const extra = [['Early harvest', early], ['Unsold baskets', work.unsold]].filter(([, money]) => money);
  $('ledger').innerHTML = lines.map((l, i) =>
    `<tr style="--d:${i * 90}ms"><th scope="row">${season.name} ${i + 1}</th><td class="stars" aria-label="${l.stars} of 3 stars">${'★'.repeat(l.stars)}<span>${'★'.repeat(3 - l.stars)}</span></td><td>${rupees(l.money)}</td></tr>`).join('') +
    extra.map(([what, money]) => `<tr style="--d:${lines.length * 90}ms"><th scope="row">${what}</th><td></td><td>${rupees(money)}</td></tr>`).join('');
  $('bigStars').innerHTML = starRow(Math.min(3, Math.round(work.stars / lines.length)));
  countUp($('harvestTotal'), total);
  $('boost').textContent = work.got > work.alone ? (work.alone > 0 ? `${(work.got / work.alone).toFixed(1)}× more with the worm` : 'Only possible with the worm') : '';
  $('next').hidden = !last;
  $('shop').hidden = last;
  if (!last) renderShop();
  screen('harvest');
}
function countUp(el, to) {
  const from = performance.now();
  const tick = now => { const k = Math.min(1, (now - from) / 1100); el.textContent = rupees(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  setTimeout(() => el.textContent = rupees(to), 1200);
}
function renderShop() {
  $('purse').textContent = `${rupees(farm.savings)} saved.`;
  $('items').innerHTML = shopItems().map(s =>
    `<button class="deal${s.harm ? ' harm' : ''}" data-id="${s.id}" ${farm.savings < s.cost ? 'disabled' : ''}>
       ${ICONS[s.id]}<span class="what">${s.name}<span>${s.give}</span></span><span class="do gold">${rupees(s.cost)}</span></button>`).join('');
}

function showEnding() {
  mode = 'ending';
  const won = farm.grown;
  $('endTitle').textContent = !won ? 'Not enough, yet' : farm.poisoned ? 'Tired soil' : 'Best friends';
  $('endText').textContent = !won
    ? 'Too few plants grew well for the new well and home. The worm is still here, ready for another year.'
    : farm.poisoned
      ? 'The well is dug and the house is built. But the soil is bitter now, and the worm cannot stay for long.'
      : 'A new well, a new house, and soil full of worms. The farmer knows who helped.';
  const best = Math.max(Number(store()) || 0, farm.savings);
  store(best);
  $('endStats').textContent = `Savings ${rupees(farm.savings)} · Earned ${rupees(farm.earned)} · Best ${rupees(best)}`;
  screen('ending');
}
function store(v) {
  try { return v === undefined ? localStorage.getItem('earthworm-farm-best') : localStorage.setItem('earthworm-farm-best', v); }
  catch (e) { return null; }
}

// ---------- The market ----------
const GOODS = { produce: ['Vegetable baskets', 'Price moves through the day'], compost: ['Compost bags', 'Made from your castings'], straw: ['Straw', 'Keeps one plant moist'], leaves: ['Leaves', 'Food for the worm'], water: ['Water pot', 'Pour where you stand'] };
function openMarket() {
  if (mode !== 'play' || season.guided) return;
  if (season.role !== 'farmer') switchRole();
  paused = true; mouse.down = false; sound.quiet();
  renderMarket();
  screen('market');
}
function closeMarket() { paused = false; for (const k in keys) keys[k] = false; lastHud = ''; screen(null); hud(); }
function renderMarket() {
  $('marketPurse').textContent = `${rupees(farm.savings)} in your pocket`;
  const card = (item, note, action, label, price, off) =>
    `<div class="deal">${ICONS[item]}<span class="what">${GOODS[item][0]} × ${farm.bag[item]}<span>${note}</span></span><button class="do ${action === 'buy' ? '' : 'gold'}" data-${action}="${item}" ${off ? 'disabled' : ''}>${label} ${rupees(price)}</button></div>`;
  const usual = season.price * (farm.poisoned ? 1.4 : 1), now = basketPrice();
  $('sellList').innerHTML = ['produce', 'compost', 'straw', 'leaves', 'water'].filter(i => i === 'produce' || i === 'compost' || farm.bag[i])
    .map(i => card(i, i === 'produce' ? (now > usual * 1.12 ? '▲ High price today!' : now < usual * 0.88 ? '▼ Low price. Better wait.' : GOODS[i][1]) : GOODS[i][1], 'sell', 'Sell all', sellPrice(i) * Math.max(1, farm.bag[i]), !farm.bag[i])).join('');
  $('buyList').innerHTML = ['straw', 'leaves', 'water'].map(i => card(i, GOODS[i][1], 'buy', 'Buy', PRICES[i], farm.savings < PRICES[i])).join('');
}
$('sellList').onclick = e => { const b = e.target.closest('[data-sell]'); if (!b) return; const from = b.getBoundingClientRect(); if (marketSell(b.dataset.sell, true)) { sound.coins(); renderMarket(); flyCoins(from, $('marketPurse')); } };
$('buyList').onclick = e => { const b = e.target.closest('[data-buy]'); if (b && marketBuy(b.dataset.buy)) { sound.feed(); renderMarket(); } };
$('marketClose').onclick = closeMarket;

// ---------- Shortcut keys ----------
let waiting = null;
function renderKeys(message) {
  $('keyNote').textContent = message || 'Click a key, then press the new one.';
  $('keyList').innerHTML = ACTIONS.map(([id, label]) => `<div><dt>${label}</dt><dd><button data-key="${id}" class="${waiting === id ? 'waiting' : ''}">${waiting === id ? 'press…' : keyName(id)}</button></dd></div>`).join('');
}
function assign(code) {
  if (code === 'Escape') { waiting = null; renderKeys(); return; }
  if (RESERVED.test(code)) { renderKeys('That key belongs to the browser or to moving. Choose another.'); return; }
  const other = ACTIONS.find(([id]) => id !== waiting && BIND[id] === code);
  if (other) BIND[other[0]] = BIND[waiting]; // swap, so no key does two things
  BIND[waiting] = code;
  waiting = null; saveKeys(); lastHud = '';
  renderKeys(other ? `${other[1]} moved to ${keyName(other[0])}.` : 'Saved.');
  paintSound();
}
$('keyList').onclick = e => { const b = e.target.closest('[data-key]'); if (b) { waiting = b.dataset.key; renderKeys(); } };
$('keyReset').onclick = () => { resetKeys(); saveKeys(); waiting = null; lastHud = ''; renderKeys('Back to the usual keys.'); paintSound(); };

// ---------- Guidance and HUD ----------
function coach() {
  if (season.guided) return tutorial()[1];
  if (season.rat && season.rat.mode === 'burrow') return `A rat is in your burrow! Hold ${keyName('fill')} to fill it behind you.`;
  if (season.role === 'farmer') return crops.some(c => c.growth >= 0.95) ? `A crop is ripe. Walk to it and press ${keyName('action')}.`
    : farm.bag.produce ? `You have ${farm.bag.produce} baskets. Sell them in the market (${keyName('market')}).` : 'Walk to a plant to lay straw, leaves or water.';
  if (crops.some(c => c.rotting)) return `Roots are drowning. Hold ${keyName('fill')} in the tunnel beside them.`;
  if (season.rainNow && crops.some(c => c.wet > 1.5)) return `Rain is pouring down your burrow. Hold ${keyName('fill')} or the roots will drown.`;
  if (!season.rainNow && puddle.every(p => p < 1) && crops.some(c => c.air >= 1 && c.moisture < 30)) return 'The ground is dry. Wait for the next shower.';
  if (crops.some(c => c.air < 1) && season.t < 30) return 'Hard soil: dig through every root circle to let in air.';
  if (crops.some(c => c.moisture < 15 && c.air >= 1) && season.t > 30) return 'A crop is dry and has stopped growing.';
  return '';
}
// one card for each plant: what it still needs, at a glance
function goalCard(c, i) {
  const need = (ok, name, level) => `<span class="${ok ? 'ok' : ''}">${name}<u style="--p:${Math.round(level * 100)}%"></u></span>`;
  return `<div class="goal${c.rotting ? ' bad' : stars(c) === 3 ? ' done' : ''}"><em>${i + 1}</em>${need(c.air >= 1, 'Air', c.air)}${need(c.moisture >= 40, 'Water', c.moisture / 100)}${need(c.food >= FOOD_FULL, 'Food', c.food / FOOD_FULL)}${starRow(stars(c))}</div>`;
}
// the loud warning, with a red edge round the screen
let alarm = '';
function danger() {
  const tr = season.tractor, rat = season.rat, away = season.role === 'farmer' ? ` Press ${keyName('switch')} to move the worm.` : '';
  let text = '';
  if (tr && tr.state !== 'away') text = (tr.state === 'warn' ? 'Tractor coming! Dive below the red line.' : 'Ploughing! Stay deep.') + (worm.y < GROUND + PLOUGH * T ? away : '');
  else if (bird) text = 'Bird! Dive down!';
  else if (rat && (rat.mode === 'burrow' || (rat.mode === 'surface' && worm.y < GROUND + 5 * T && Math.abs(rat.x - worm.x) < 220))) text = rat.mode === 'burrow' ? `Rat in your burrow! Hold ${keyName('fill')} to shut it out.` : 'A rat is hunting. Stay deep and fill your burrow.';
  else if (mole && mole.flee <= 0 && season.t > 12 && season.role === 'worm' && dist(mole.x, mole.y, worm.x, worm.y) < 8 * T) text = 'Mole close! Swim away.';
  if (text === alarm) return;
  alarm = text;
  $('alert').textContent = text; $('alert').hidden = !text;
  $('hud').classList.toggle('danger', !!text);
}
let shownMoney = null;
function moneyPop() {
  const gain = shownMoney === null ? 0 : farm.savings - shownMoney;
  shownMoney = farm.savings;
  if (!gain) return;
  $('hMoney').classList.remove('bump'); void $('hMoney').offsetWidth; $('hMoney').classList.add('bump');
  const el = document.createElement('b');
  el.className = 'gain' + (gain < 0 ? ' spent' : '');
  el.textContent = (gain > 0 ? '+' : '-') + rupees(Math.abs(gain));
  $('hud').append(el);
  setTimeout(() => el.remove(), 1300);
}
let lastHud = '';
function hud() {
  const left = Math.max(0, Math.ceil(season.time - season.t));
  const night = nightness() > 0.5, step = season.guided ? tutorial()[0] : -1, farming = season.role === 'farmer';
  danger();
  const data = [crops.map(c => [c.air >= 1, c.moisture / 12 | 0, c.food, stars(c), c.rotting]).join(), farm.season, left, farm.savings, worm.gut, coach(), gutMax(), dayNumber(), night, step, season.role, season.lives, season.tractor ? season.tractor.state : '', Object.values(farm.bag).join()];
  const key = data.join('|');
  if (key === lastHud) return;
  lastHud = key;
  $('hLevel').textContent = farm.season + 1;
  $('hSeason').textContent = season.name;
  $('hTime').style.setProperty('--p', Math.min(100, season.t / season.time * 100) + '%');
  $('goals').innerHTML = season.guided ? '' : crops.map(goalCard).join('');
  $('hTime').textContent = `${night ? '☾' : '☀'} Day ${Math.min(dayNumber(), dayCount())}/${dayCount()}` + (season.guided ? '' : `  ${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`);
  $('hTime').classList.toggle('low', left <= 20);
  moneyPop();
  $('hMoney').hidden = !farm.earned; // no money is shown until the first crop has grown
  $('hMoney').innerHTML = `<em>₹</em><b>${rupees(farm.savings)}</b>`;
  $('belly').innerHTML = Array.from({ length: gutMax() }, (_, i) => `<i class="${i < worm.gut ? 'full' : ''}"></i>`).join('');
  $('belly').setAttribute('aria-label', `Belly: ${worm.gut} of ${gutMax()}`);
  const tip = coach();
  $('coach').textContent = tip;
  $('coach').hidden = !tip;
  if (tip !== shownTip) { // on a phone each new hint fades after a few seconds, to leave the field clear
    shownTip = tip;
    clearTimeout(tipTimer);
    $('coach').classList.remove('faded');
    if (TOUCH) tipTimer = setTimeout(() => $('coach').classList.add('faded'), 4000);
  }
  $('stepper').hidden = !season.guided;
  [...$('stepper').children].forEach((li, i) => li.classList.toggle('on', i === step));
  $('lives').innerHTML = season.guided ? '' : '<i class="on">♥</i><small>1 LIFE</small>';
  $('lives').setAttribute('aria-label', 'One life');
  $('roleBtn').hidden = $('marketBtn').hidden = !!season.guided;
  $('wormActs').hidden = farming;
  $('farmActs').hidden = !farming;
  $('viewBtn').hidden = farming; // the farmer always sees the whole field
  orb($('roleBtn'), farming ? 'worm' : 'farmer', farming ? 'Worm' : 'Farmer', keyName('switch'));
  orb($('closeBtn'), 'fill', 'Fill soil', keyName('fill'));
  orb($('feedBtn'), 'feed', 'Feed', keyName('action'), worm.gut);
  orb($('marketBtn'), 'market', 'Market', keyName('market'), farm.bag.produce);
  orb($('viewBtn'), 'view', 'View', keyName('view'));
  orb($('pauseBtn'), 'pause', 'Pause', keyName('pause'));
  for (const b of $('farmActs').children) {
    const what = b.dataset.do, [, label, bind] = FARM_JOBS.find(j => j[0] === what);
    orb(b, what, PRICES[what] && !farm.bag[what] && farm.earned ? `${label} ₹${PRICES[what]}` : label, keyName(bind), farm.bag[what]);
    b.classList.toggle('poor', !!PRICES[what] && !farm.bag[what] && farm.savings < PRICES[what]);
  }
}

// ---------- Actions ----------
let soundOff = true;
function paintSound() {
  for (const b of document.querySelectorAll('[data-sound]')) {
    if (b.classList.contains('orb')) orb(b, soundOff ? 'soundOff' : 'soundOn', soundOff ? 'Sound off' : 'Sound on', keyName('sound'));
    else b.textContent = soundOff ? 'Sound: Off' : 'Sound: On';
    b.setAttribute('aria-pressed', String(!soundOff));
  }
}
function mute() { sound.start(); soundOff = sound.toggle(); paintSound(); }
function setPause(on) {
  if (mode !== 'play') return;
  paused = on;
  if (on) sound.quiet();
  for (const k in keys) keys[k] = false;
  mouse.down = false;
  if (!on) lastHud = '';
  screen(on ? 'pause' : null);
}
function restartSeason() { if (mode === 'play') retry(); }
function act(fn) { if (mode === 'play' && !paused && !demo) fn(); }
function nextView() { viewMode = (viewMode + 1) % VIEWS.length; mouse.down = false; }
const press = (id, fn) => $(id).addEventListener('click', () => { fn(); $(id).blur(); });

press('start', () => showGuide());
press('storySkip', () => start());
press('roleBtn', () => act(switchRole));
press('closeBtn', () => act(() => plug()));
press('feedBtn', () => act(feed));
press('marketBtn', openMarket);
press('viewBtn', () => act(nextView));
press('pauseBtn', () => setPause(true));
press('resume', () => setPause(false));
press('restart', () => retry());
press('retry', retry);
press('quit', mainMenu);
press('home', mainMenu);
$('farmActs').onclick = e => { const b = e.target.closest('[data-do]'); if (b) { act(() => farmerDo(b.dataset.do)); b.blur(); } };
$('levelList').onclick = e => { const b = e.target.closest('[data-level]'); if (b) start(+b.dataset.level); };
$('begin').onclick = begin;
$('items').onclick = e => { const b = e.target.closest('[data-id]'); if (b) buy(b.dataset.id); };
$('skip').onclick = () => buy(null);
$('next').onclick = showEnding;
$('again').onclick = () => start();
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => openPanel(b.dataset.open);
for (const b of document.querySelectorAll('.back')) b.onclick = () => { waiting = null; screen(cameFrom); };
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => { mute(); b.blur(); };

window.addEventListener('keydown', e => {
  if (waiting) { e.preventDefault(); assign(e.code); return; }
  const is = id => e.code === BIND[id];
  // stop the browser using a game key to scroll, tab away or press a focused button
  if (mode === 'play' && !paused && (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow'))) e.preventDefault();
  if (is('sound') && !e.repeat) mute();
  if (demo) { e.preventDefault(); if (!e.repeat) { if (e.code === 'Escape') stopDemo(); else if (e.code === 'ArrowRight') nextPart(); } return; }
  if (current === 'guide') { if (e.code === 'Escape') screen('title'); return; }
  if (current === 'story') { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) start(); } return; }
  if (current === 'market') { if (!e.repeat && (is('market') || e.code === 'Escape')) closeMarket(); return; }
  if (current === 'lost' && e.code === 'Enter' && !e.repeat) { e.preventDefault(); retry(); return; }
  if (current === 'keys' || current === 'levels') { if (e.code === 'Escape') screen(cameFrom); return; }
  if (mode !== 'play') return;
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Escape' || is('pause')) { setPause(!paused); return; }
  if (is('switch')) act(switchRole);
  if (is('market')) { openMarket(); return; }
  if (is('action')) act(season.role === 'worm' ? feed : () => farmerDo('pick'));
  const job = FARM_JOBS.find(([what, , bind]) => what !== 'pick' && is(bind));
  if (job) act(() => farmerDo(job[0]));
  if (is('view')) act(nextView);
  if (is('restart')) restartSeason();
});
window.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
// right click switches between the worm and the farmer; holding the left button moves
document.addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });
canvas.addEventListener('pointerdown', e => { if (e.button === 2) { act(switchRole); return; } if (e.button) return; mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerup', () => mouse.down = false);
canvas.addEventListener('pointercancel', () => mouse.down = false);
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && !demo) setPause(true); });

// ---------- The living title screen: the worm digs and the farmer strolls behind the menu ----------
function attract(dt, t) {
  season.t += dt; season.intro += dt;
  const x = WW * 0.5 + Math.sin(t * 0.23) * 520, y = GROUND + 320 + Math.sin(t * 0.61) * 120;
  worm.x = x; worm.y = y; worm.moving = true;
  const head = worm.trail[0], gap = Math.hypot(head.x - x, head.y - y);
  if (gap > 40) worm.trail = Array.from({ length: 320 }, () => ({ x, y }));
  else if (gap > 1.2) { worm.trail.unshift({ x, y }); worm.trail.length = 320; }
  dig(x, y, 13, false);
  const fx = WW * 0.5 + Math.sin(t * 0.13) * 430, moved = fx - farmer.x;
  if (Math.abs(moved) < 30) farmer.step += Math.abs(moved) * 0.11;
  farmer.dir = moved < 0 ? -1 : 1; farmer.x = fx;
}

artReady.then(() => { // the pictures are painted first, behind the loading screen
  newFarm();
  loadSeason(0);
  screen('title');
  last = performance.now();
  requestAnimationFrame(frame);
  $('loading').remove();
});
document.fonts?.load('700 20px "Barlow Condensed"'); // the labels drawn on the field use it too
paintSound();

let last = performance.now(), slow = 0, pace = 16, trial = null, settled = false;
function frame(now) {
  // If frames stay slow while playing, draw a little less finely. If that does not help, the computer is
  // only limiting the frame rate (battery saver does this), so go back to the sharp picture.
  if (mode === 'play' && !paused && !demo && now - last < 200) {
    pace += (now - last - pace) * 0.05;
    slow = pace > 24 ? slow + 1 : 0;
    if (trial && ++trial.frames > 120) {
      if (pace > trial.pace * 0.85) { sharpness = trial.sharpness; settled = true; resize(); }
      trial = null;
    } else if (!trial && !settled && slow > 90 && sharpness > 0.6) { trial = { frames: 0, pace, sharpness }; sharpness -= 0.15; slow = 0; resize(); }
  }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (demo) demoFrame(dt, now / 1000);
  else {
    if (mode === 'play' && !paused) { update(dt); if (mode === 'play') hud(); }
    else if (mode === 'title') attract(dt, now / 1000);
    if (current === 'story') storyFrame(now); else draw(now / 1000);
  }
  requestAnimationFrame(frame);
}
