const scene = document.querySelector('.scene');
const canvas = document.querySelector('#garden');
const context = canvas.getContext('2d');
const music = document.querySelector('#music');
const sound = document.querySelector('#sound');
const start = document.querySelector('#start');
const skip = document.querySelector('#skip');
const letter = document.querySelector('#letter');
const replay = document.querySelector('#replay');
const note = document.querySelector('#note');
const message = document.querySelector('#message');
const stages = [...document.querySelectorAll('.phases li')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#ffc7d2', '#f495b1', '#cb567c', '#9f3558', '#ffdfce'];
const blossoms = [
  [204, 197, 77], [279, 127, 58], [100, 172, 57], [313, 235, 72],
  [94, 330, 75], [252, 345, 49], [145, 247, 48], [363, 267, 40],
  [146, 92, 28], [238, 288, 24], [379, 188, 22], [119, 398, 24]
];

let seed = 163;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const motes = Array.from({ length: 100 }, () => ({
  x: random() * 400, y: random() * 600, speed: 12 + random() * 85, size: 0.5 + random() * 1.7
}));
const petals = blossoms.flatMap(([cx, cy, radius], bloom) => {
  const points = [];
  for (let ring = 1; ring <= 8; ring++) {
    const count = ring * 7;
    for (let point = 0; point < count; point++) {
      const angle = point * Math.PI * 2 / count + ring * .37;
      const edge = radius * ring / 8 * (.90 + .11 * Math.cos(angle * (6 + bloom % 3)) + random() * .12);
      points.push({
        x: cx + Math.cos(angle) * edge,
        y: cy + Math.sin(angle) * edge * .87,
        time: 6.0 + bloom * .21 + ring * .15 + random() * .8,
        color: (ring + bloom + Math.floor(random() * 3)) % colors.length,
        angle, glyph: '·*+✦'[Math.floor(random() * 4)]
      });
    }
  }
  return points;
});

let phase = 0;
let finaleAt = 0;
let started = null;
let frame = 0;
let light = 200;
let targetLight = 200;
const clamp = value => Math.max(0, Math.min(1, value));

function resize() {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  context.setTransform(canvas.width / 400, 0, 0, canvas.height / 600, 0, 0);
}
function setPhase(next) {
  if (phase === next) return;
  const focusLetter = next === 4 && document.activeElement === skip;
  phase = next;
  if (next === 4) finaleAt = performance.now() / 1000;
  scene.dataset.phase = next;
  for (const [index, stage] of stages.entries()) {
    stage.toggleAttribute('aria-current', index + 1 === next);
  }
  message.textContent = [
    music.hasAttribute('src') ? 'Put your headphones on, love.' : 'I made you a bouquet, love.',
    'First, a little rain.',
    'Something is growing.',
    'Here come your peonies.',
    'Your favorites, always.'
  ][next];
  start.hidden = next !== 0;
  skip.hidden = next === 0 || next === 4;
  letter.hidden = next !== 4;
  replay.hidden = next !== 4;
  if (focusLetter) letter.focus({ preventScroll: true });
}
function draw(time, elapsed) {
  context.clearRect(0, 0, 400, 600);
  light += (targetLight - light) * .035;

  for (const mote of motes) {
    const rain = phase === 1;
    const y = (mote.y + (rain ? elapsed * mote.speed * 4 : -time * mote.speed * .23)) % 600;
    const x = mote.x + Math.sin(time * .85 + mote.y) * 14;
    context.globalAlpha = rain ? .45 : .23 + .19 * Math.sin(time * 1.5 + mote.y);
    context.fillStyle = rain ? '#b9adb8' : colors[mote.speed > 50 ? 0 : 4];
    context.fillRect(x, (y + 600) % 600, mote.size, rain ? mote.size * 9 : mote.size);
  }

  if (phase === 2 || phase === 3) {
    for (const [index, [x, y]] of blossoms.entries()) {
      const growth = clamp((elapsed - 2.35 - index * .115) / 2.45);
      context.globalAlpha = .7 * (1 - clamp((elapsed - 9.7) / 2.6));
      context.fillStyle = index % 2 ? '#a9a478' : '#818b5b';
      for (let step = 0; step <= 45 * growth; step++) {
        const t = step / 45;
        const stemX = 193 + (x - 193) * t * t + Math.sin(t * Math.PI) * (index - 6) * 3;
        context.fillRect(stemX, 549 + (y - 549) * t, 1.7, 2.2);
        if (step > 11 && step < 38 && step % 9 < 4) {
          const side = index % 2 ? -1 : 1;
          context.fillRect(stemX + side * (step % 9) * 6, 542 + (y - 549) * t, 2.8, 1.7);
        }
      }
    }
  }

  if (phase === 3 || phase === 4) {
    context.font = '8px monospace';
    const dissolve = 1 - clamp((elapsed - 11.2) / 1.8);
    for (const petal of petals) {
      const progress = clamp((elapsed - petal.time) / 1.1);
      if (progress === 0 || dissolve === 0) continue;
      const drift = (1 - progress) ** 2 * 88;
      const shine = 1 - Math.min(.45, Math.abs(petal.x - light) / 620);
      context.globalAlpha = progress * dissolve * shine;
      context.fillStyle = colors[petal.color];
      context.fillText(petal.glyph, petal.x + Math.cos(petal.angle) * drift, petal.y + Math.sin(petal.angle) * drift);
    }
  }
  const burst = (time - finaleAt) / 3.4;
  if (phase === 4 && burst >= 0 && burst < 1) {
    for (const [index, mote] of motes.entries()) {
      const angle = index * 2.39996;
      const distance = mote.speed * 3.4 * (1 - (1 - burst) ** 2);
      const x = 202 + Math.cos(angle) * distance;
      const y = 218 + Math.sin(angle) * distance + burst ** 2 * 160;
      context.save();
      context.translate(x, y);
      context.rotate(angle + burst * 4);
      context.globalAlpha = Math.sin(Math.PI * burst) * .8;
      context.fillStyle = colors[index % colors.length];
      context.beginPath();
      context.ellipse(0, 0, mote.size * 2.6, mote.size, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }
  context.globalAlpha = 1;
}

function tick(now) {
  const elapsed = started === null ? 0 : (now - started) / 1000;
  if (started !== null) {
    const next = elapsed < 2.7 ? 1 : elapsed < 6 ? 2 : elapsed < 11.2 ? 3 : 4;
    setPhase(next);
  }
  draw(now / 1000, elapsed);
  frame = requestAnimationFrame(tick);
}
function syncSound() {
  const playing = !music.paused;
  sound.setAttribute('aria-pressed', String(playing));
  sound.querySelector('span').textContent = playing ? 'Pause music' : 'Play music';
}
function playMusic() {
  music.volume = .55;
  music.play().catch(syncSound);
}
function finish() {
  started = null;
  setPhase(4);
  if (motion.matches) context.clearRect(0, 0, 400, 600);
  letter.focus({ preventScroll: true });
}
function bloom() {
  started = performance.now();
  if (motion.matches) {
    finish();
  } else {
    setPhase(1);
    skip.focus({ preventScroll: true });
  }
}
music.addEventListener('play', syncSound);
music.addEventListener('pause', syncSound);
music.addEventListener('error', () => { sound.hidden = true; });
sound.addEventListener('click', () => {
  if (music.paused) playMusic();
  else music.pause();
});
start.addEventListener('click', () => {
  if (music.hasAttribute('src')) {
    sound.hidden = false;
    playMusic();
  }
  bloom();
});
skip.addEventListener('click', finish);
replay.addEventListener('click', bloom);
letter.addEventListener('click', () => note.showModal());
document.querySelector('#close').addEventListener('click', () => note.close());
note.addEventListener('click', event => {
  if (event.target === note) {
    const bounds = note.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) note.close();
  }
});
scene.addEventListener('pointermove', event => {
  const bounds = canvas.getBoundingClientRect();
  targetLight = clamp((event.clientX - bounds.left) / bounds.width) * 400;
});
new ResizeObserver(resize).observe(canvas);
function updateMotion() {
  cancelAnimationFrame(frame);
  if (motion.matches) {
    context.clearRect(0, 0, 400, 600);
    if (started !== null) finish();
  } else {
    frame = requestAnimationFrame(tick);
  }
}
motion.addEventListener('change', updateMotion);
resize();
updateMotion();
