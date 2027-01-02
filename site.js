// Numbers from the paper: Figure 1b, Tables 2 and 10 and Section 4.5 (GPU-hours), Section 4.2 (savings).
const hours = [
  { task: 'PickCube', saving: 42, sac: 0.632, spare: 0.366 },
  { task: 'StackCube', saving: 83, sac: 1.859, spare: 0.319 },
  { task: 'Push-T', saving: 71, sac: 0.979, spare: 0.280 },
  { task: 'PegInsertion', saving: 60, sac: 0.743, spare: 0.296 },
  { task: 'LiftPegUpright', saving: 50, sac: 0.748, spare: 0.374 },
  { task: 'PullCube', saving: 33, sac: 0.161, spare: 0.109 },
  { task: 'PullCubeTool', saving: 25, sac: 1.196, spare: 0.894 },
  { task: 'AnymalC-Reach', saving: 58, sac: 1.352, spare: 0.567 },
  { task: 'UnitreeGo2-Reach', saving: 69, sac: 2.177, spare: 0.670 },
];
// Seconds per training iteration (16,384 steps), means of five seeds. The first three: Figure 6 of the paper; the others:
// from the GPU-hours and steps of the runs in Figures 7 and 8. faster = the ratio before rounding.
const iterations = [
  { task: 'PickCube', sac: 25.9, spare: 5.6, faster: 4.6 },
  { task: 'StackCube', sac: 16.8, spare: 3.4, faster: 4.9 },
  { task: 'Push-T', sac: 16.0, spare: 3.5, faster: 4.6 },
  { task: 'PegInsertion', sac: 11.8, spare: 4.5, faster: 2.6 },
  { task: 'LiftPegUpright', sac: 9.8, spare: 3.5, faster: 2.9 },
  { task: 'PullCube', sac: 11.4, spare: 3.4, faster: 3.4 },
  { task: 'PullCubeTool', sac: 10.6, spare: 3.5, faster: 3.0 },
  { task: 'AnymalC-Reach', sac: 6.0, spare: 1.8, faster: 3.3 },
  { task: 'UnitreeGo2-Reach', sac: 6.5, spare: 1.7, faster: 3.9 },
  { task: 'PokeCube', sac: 9.2, spare: 3.4, faster: 2.7 },
  { task: 'PlaceSphere', sac: 10.3, spare: 3.5, faster: 2.9 },
  { task: 'RollBall', sac: 11.3, spare: 3.4, faster: 3.3 },
];

// Bars leave room on the right for their number.
const width = (v, max, room) => `calc((100% - ${room}px) * ${v / max})`;

document.getElementById('hours').innerHTML = hours.map(h => {
  const bar = (name, v, cls) =>
    `<div class="bar ${cls}"><span>${name}</span><div><i style="width:${width(v, 2.177, 84)}"></i><b>${v.toFixed(3)}</b></div></div>`;
  return `<div><h3>${h.task}</h3><strong>${h.saving}%</strong><p>fewer GPU-hours</p>${bar('SAC', h.sac, 'sac')}${bar('SPARE', h.spare, 'us')}</div>`;
}).join('');

document.getElementById('iter').innerHTML = iterations.map(t => {
  const bar = (name, v, cls) =>
    `<div class="bar ${cls}"><span>${name}</span><div><i style="width:${width(v, 25.9, 88)}"></i><b>${v.toFixed(1)} s</b></div></div>`;
  return `<div><h3>${t.task}</h3><strong>${t.faster.toFixed(1)}×</strong><p>shorter</p>${bar('SAC', t.sac, 'sac')}${bar('SPARE', t.spare, 'us')}</div>`;
}).join('');

// Learning curves, drawn at the width of their column.
const allCurves = { ...curves, ...moreCurves };
const ticks = { StackCube: [0, 1, 2], PullCube: [0, 0.1, 0.2], 'AnymalC-Reach': [0, 1, 2], 'UnitreeGo2-Reach': [0, 1, 2, 3] }; // the others: 0, 0.5, 1
function drawCurve(svg) {
  const c = allCurves[svg.dataset.task], W = svg.clientWidth, H = svg.clientHeight, L = 46, R = 12, T = 14, B = 72;
  const x = v => L + (W - L - R) * v / c.max, y = v => H - B - (H - B - T) * v / 100;
  const path = (pts, k) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
  const series = name => {
    if (c[name + 'Seeds']) return c[name + 'Seeds'].map(p => `<path class="one ${name}" d="${path(p, 1)}"/>`).join('') + `<path class="med ${name}" d="${path(c[name], 1)}"/>`;
    const pts = c[name], cut = pts.findIndex(p => p[0] > c[name + 'Pale']), n = cut < 0 ? pts.length : cut;
    return `<path class="band ${name}" d="${path(pts, 3)}${path([...pts].reverse(), 2).replace('M', 'L')}Z"/>` +
      `<path class="med ${name}" d="${path(pts.slice(0, n), 1)}"/><path class="med pale ${name}" d="${path(pts.slice(Math.max(n - 1, 0)), 1)}"/>`;
  };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML =
    `<line class="goal" x1="${L}" x2="${W - R}" y1="${y(95)}" y2="${y(95)}"/>` + series('sac') + series('spare') +
    `<path class="axis" d="M${L},${T}V${H - B}H${W - R}"/>` +
    [0, 50, 95].map(v => `<text x="${L - 7}" y="${y(v) + 8}" text-anchor="end">${v}</text>`).join('') +
    (ticks[svg.dataset.task] || [0, 0.5, 1]).map(v => `<text x="${x(v)}" y="${H - B + 29}" text-anchor="middle">${v}</text>`).join('') +
    `<text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">GPU-hours</text>`;
}
const others = ['PokeCube', 'PlaceSphere', 'RollBall'];
document.getElementById('curves').innerHTML = [...hours.map(h => h.task), ...others].map(t =>
  `<div><h3>${t}</h3><svg data-task="${t}" role="img" aria-label="Success over GPU-hours on ${t}"></svg></div>`).join('');

// Seven further tasks: one successful episode each.
const further = [
  { task: 'PullCube', clip: 'pull_cube', goal: 'Pull the cube onto the target.' },
  { task: 'PegInsertion', clip: 'peg_insertion', goal: 'Insert the peg into the hole.' },
  { task: 'LiftPegUpright', clip: 'lift_peg_upright', goal: 'Stand the peg upright.' },
  { task: 'PullCubeTool', clip: 'pull_cube_tool', goal: 'Pull a far cube closer with a tool.' },
  { task: 'PokeCube', clip: 'poke_cube', goal: 'Push the cube to the target with a peg.' },
  { task: 'PlaceSphere', clip: 'place_sphere', goal: 'Place the ball in the bin.' },
  { task: 'RollBall', clip: 'roll_ball', goal: 'Roll the ball to the target.' },
];
document.getElementById('further').innerHTML = further.map(t =>
  `<figure><video src="media/${t.clip}.mp4" poster="media/${t.clip}.jpg" width="768" height="768" autoplay muted loop playsinline aria-label="${t.task}: ${t.goal}"></video>` +
  `<figcaption><b>${t.task}</b>${t.goal}</figcaption></figure>`).join('');

const resize = new ResizeObserver(entries => entries.forEach(e => drawCurve(e.target)));
document.querySelectorAll('svg[data-task]').forEach(s => resize.observe(s));

// One hundred environments, ten of them rendered: two in each row of twenty, one in each row of ten.
const rendered = [3, 16, 28, 31, 45, 52, 67, 79, 80, 94];
document.getElementById('envs').innerHTML = Array.from({ length: 100 }, (_, i) => {
  const n = rendered.indexOf(i);
  return n < 0 ? '<div></div>' : `<video src="media/env${n}.mp4" autoplay muted loop playsinline></video>`;
}).join('');

if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
}

// The ten by ten environments in the method's diagram.
const renderedAt = [5, 0, 8, 2, 6, 9, 4, 1, 7, 3];
document.getElementById('mini').innerHTML = Array.from({ length: 100 }, (_, i) => `<i${renderedAt[Math.floor(i / 10)] === i % 10 ? ' class="on"' : ''}></i>`).join('');

// The video behind the page is fainter below the title, where the charts and texts are.
const dim = () => document.body.classList.toggle('reading', scrollY > innerHeight * 0.5);
addEventListener('scroll', dim, { passive: true });
dim();

// The button in the menu switches between bright and dark; the browser remembers the choice.
document.getElementById('theme').addEventListener('click', () => {
  const root = document.documentElement, theme = root.dataset.theme === 'dark' ? 'bright' : 'dark';
  root.dataset.theme = theme;
  try { localStorage.theme = theme; } catch {}
});
