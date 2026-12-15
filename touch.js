// Phone controls: a thumb stick to move, and the Fill button works by holding it.
'use strict';

if (TOUCH) {
  document.body.classList.add('touch');
  const stick = $('stick'), knob = stick.firstElementChild;
  let finger = null;
  const push = (x, y) => {
    for (const [id, on] of [['left', x < -0.35], ['right', x > 0.35], ['up', y < -0.35], ['down', y > 0.35]]) keys[BIND[id]] = on;
  };
  const move = e => {
    if (e.pointerId !== finger) return;
    const r = stick.getBoundingClientRect(), max = r.width / 2;
    let x = (e.clientX - r.left - max) / max, y = (e.clientY - r.top - max) / max;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    knob.style.transform = `translate(${x * max * 0.55}px, ${y * max * 0.55}px)`;
    push(x, y);
  };
  const lift = e => { if (e.pointerId !== finger) return; finger = null; knob.style.transform = ''; push(0, 0); };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); finger = e.pointerId; stick.setPointerCapture(finger); move(e); });
  stick.addEventListener('pointermove', move);
  stick.addEventListener('pointerup', lift);
  stick.addEventListener('pointercancel', lift);

  const fill = $('closeBtn');
  fill.addEventListener('pointerdown', e => { fill.setPointerCapture(e.pointerId); keys[BIND.fill] = true; });
  for (const type of ['pointerup', 'pointercancel']) fill.addEventListener(type, () => keys[BIND.fill] = false);

  // sound and pause go up to the top corner, away from the thumbs and the field
  const tools = document.createElement('div');
  tools.id = 'tools';
  tools.append($('soundBtn'), $('pauseBtn'));
  $('hud').append(tools);

  // held upright, ask for the phone to be turned, and hold the game while asking
  let upright = false;
  $('upright').addEventListener('click', () => upright = true);
  setInterval(() => {
    const ask = !upright && !demo && innerHeight > innerWidth && (mode === 'play' || current === 'brief');
    $('rotate').hidden = !ask;
    if (ask && mode === 'play' && !paused) setPause(true);
  }, 200);

  // the stick is only there while the field is being played
  setInterval(() => { const on = mode === 'play' && !paused && !current && !demo; if (stick.hidden === on) { stick.hidden = !on; finger = null; knob.style.transform = ''; } }, 150);
  // fill the screen when the game starts, where the phone allows it
  $('guideStart').addEventListener('click', () => document.documentElement.requestFullscreen?.().catch(() => {}));
}
