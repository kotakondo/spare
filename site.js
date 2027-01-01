// Numbers from the paper: Figure 1b, Tables 2 and 10 and Section 4.5 (GPU-hours), Section 4.2 (savings), Figure 6 and the study's data (time per iteration).
const hours = [
  { task: 'PickCube', saving: 42, ci: '[30, 70]', sac: 0.632, spare: 0.366 },
  { task: 'StackCube', saving: 83, ci: '[72, 87]', sac: 1.859, spare: 0.319 },
  { task: 'Push-T', saving: 71, ci: '[68, 75]', sac: 0.979, spare: 0.280 },
  { task: 'PegInsertion', saving: 60, ci: '[54, 81]', sac: 0.743, spare: 0.296 },
  { task: 'LiftPegUpright', saving: 50, ci: '[47, 76]', sac: 0.748, spare: 0.374 },
  { task: 'PullCube', saving: 33, ci: '[28, 37]', sac: 0.161, spare: 0.109 },
  { task: 'PullCubeTool', saving: 25, ci: '[−120, 56], level', sac: 1.196, spare: 0.894 },
  { task: 'AnymalC-Reach', saving: 58, ci: '[20, 78]', sac: 1.352, spare: 0.567 },
];
// see = rendering + encoding, all = the whole iteration, label = the paper's rounding where it differs
const iterations = [
  { task: 'PickCube',  sac: { see: 22.86, all: 25.89 }, spare: { see: 1.82, all: 5.65, label: '5.6 s' } },
  { task: 'StackCube', sac: { see: 14.99, all: 16.78 }, spare: { see: 1.18, all: 3.41 } },
  { task: 'Push-T',    sac: { see: 14.10, all: 15.96 }, spare: { see: 1.18, all: 3.50 } },
];

// Bars leave room on the right for their number.
const width = (v, max, room) => `calc((100% - ${room}px) * ${v / max})`;

document.getElementById('hours').innerHTML = hours.map(h => {
  const bar = (name, v, cls) =>
    `<div class="bar ${cls}"><span>${name}</span><div><i style="width:${width(v, 1.859, 62)}"></i><b>${v.toFixed(3)}</b></div></div>`;
  return `<div><h3>${h.task}</h3><strong>${h.saving}%</strong><p>fewer GPU-hours<br>${h.ci}</p>${bar('SAC', h.sac, 'sac')}${bar('SPARE', h.spare, 'us')}</div>`;
}).join('');

// Locomotion: Section 4.5.
document.getElementById('walk').innerHTML =
  `<strong>58%</strong><p>fewer GPU-hours<br>[20, 78]</p>` +
  [['SAC', 1.352, 'sac'], ['SPARE', 0.567, 'us']].map(([name, v, cls]) =>
    `<div class="bar ${cls}"><span>${name}</span><div><i style="width:${width(v, 1.352, 62)}"></i><b>${v.toFixed(3)}</b></div></div>`).join('');

document.getElementById('iter').innerHTML = iterations.map(t => {
  const bar = (name, v, cls) =>
    `<div class="bar ${cls}"><span>${name}</span><div><i style="width:${width(v.see, 25.89, 66)}"></i><i class="rest" style="width:${width(v.all - v.see, 25.89, 66)}"></i><b>${v.label || v.all.toFixed(1) + ' s'}</b></div></div>`;
  return `<h3>${t.task}</h3>${bar('SAC', t.sac, 'sac')}${bar('SPARE', t.spare, 'us')}`;
}).join('');

// Learning curves, drawn at the width of their column.
const allCurves = { ...curves, ...moreCurves };
const ticks = { StackCube: [0, 1, 2], PullCube: [0, 0.1, 0.2], 'AnymalC-Reach': [0, 1, 2] }; // the others: 0, 0.5, 1
function drawCurve(svg) {
  const c = allCurves[svg.dataset.task], W = svg.clientWidth, H = svg.clientHeight, L = 34, R = 6, T = 10, B = 46;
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
    [0, 50, 95].map(v => `<text x="${L - 7}" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('') +
    (ticks[svg.dataset.task] || [0, 0.5, 1]).map(v => `<text x="${x(v)}" y="${H - B + 19}" text-anchor="middle">${v}</text>`).join('') +
    `<text x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">GPU-hours</text>`;
}
document.getElementById('curves').innerHTML = Object.keys(curves).map(t =>
  `<div><h3>${t}</h3><p class="axisname">Success (%)</p><svg data-task="${t}" role="img" aria-label="Success over GPU-hours on ${t}. SPARE rises to 95% well before SAC."></svg></div>`).join('');

// Seven further tasks: Table 10 of the paper. failed = what happened when a seed of a shown number failed.
const further = [
  { task: 'PullCube', clip: 'pull_cube', goal: 'Pull the cube onto the target.', text: '<b>33% fewer</b> <span class="nb">GPU-hours</span><br>[28, 37]' },
  { task: 'PegInsertion', clip: 'peg_insertion', goal: 'Insert the peg into the hole.', text: '<b>60% fewer</b> <span class="nb">GPU-hours</span><br>[54, 81]', failed: 'SAC: 1 of 5 seeds failed' },
  { task: 'LiftPegUpright', clip: 'lift_peg_upright', goal: 'Stand the peg upright.', text: '<b>50% fewer</b> <span class="nb">GPU-hours</span><br>[47, 76]', failed: 'SAC: 1 of 5 seeds failed' },
  { task: 'PullCubeTool', clip: 'pull_cube_tool', goal: 'Pull a far cube closer with a tool.', text: '<b>Level</b>, 25% fewer<br>[−120, 56]', failed: 'Both: 1 of 5 seeds failed' },
  { task: 'PokeCube', clip: 'poke_cube', goal: 'Push the cube to the target with a peg.', text: '<b>Not reliable yet</b>', failed: 'Seeds at 95%: SAC 0, SPARE 1' },
  { task: 'PlaceSphere', clip: 'place_sphere', goal: 'Place the ball in the bin.', text: '<b>Not reliable yet</b>', failed: 'Seeds at 95%: SAC 0, SPARE 0' },
  { task: 'RollBall', clip: 'roll_ball', goal: 'Roll the ball to the target.', text: '<b>Not reliable yet</b>', failed: 'Seeds at 95%: SAC 0, SPARE 0' },
];
document.getElementById('further').innerHTML = further.map(t =>
  `<div><video src="media/${t.clip}.mp4" poster="media/${t.clip}.jpg" width="768" height="768" autoplay muted loop playsinline aria-label="${t.task}: ${t.goal}"></video><h3>${t.task}</h3><p class="goal-text">${t.goal}</p><p>${t.text}</p><p class="failed">${t.failed || ''}</p><svg data-task="${t.task}" role="img" aria-label="Success over GPU-hours on ${t.task}"></svg></div>`).join('');

// Every seed: end-to-end GPU-hours. open = never reached 95%, fell = reached it and fell again.
const seeds = [
  { task: 'PickCube', max: 1.35, ticks: [0, 0.5, 1], median: {"SAC": 0.632, "Echo": 0.311, "SPARE": 0.366}, seeds: {"SAC": [[0.632, "ok"], [0.818, "ok"], [0.563, "ok"], [0.631, "ok"], [1.217, "ok"]], "Echo": [[0.311, "ok"], [0.377, "ok"], [0.259, "ok"], [0.273, "ok"], [0.325, "ok"]], "SPARE": [[0.378, "ok"], [0.442, "ok"], [0.297, "ok"], [0.366, "ok"], [0.324, "ok"]]} },
  { task: 'StackCube', max: 2.55, ticks: [0, 1, 2], median: {"SAC": 1.859, "Echo": 0.563, "SPARE": 0.319}, seeds: {"SAC": [[2.289, "ok"], [1.119, "ok"], [1.741, "ok"], [1.859, "ok"], [2.311, "open"]], "Echo": [[0.563, "open"], [0.564, "open"], [0.402, "fell"], [0.394, "fell"], [0.562, "open"]], "SPARE": [[0.328, "ok"], [0.319, "ok"], [0.311, "ok"], [0.303, "ok"], [0.343, "ok"]]} },
  { task: 'Push-T', max: 1.25, ticks: [0, 0.5, 1], median: {"SAC": 0.979, "Echo": 0.534, "SPARE": 0.28}, seeds: {"SAC": [[1.021, "ok"], [0.934, "ok"], [0.979, "ok"], [0.939, "ok"], [1.112, "ok"]], "Echo": [[0.534, "open"], [0.534, "open"], [0.534, "open"], [0.534, "open"], [0.534, "open"]], "SPARE": [[0.282, "ok"], [0.28, "ok"], [0.273, "ok"], [0.311, "ok"], [0.272, "ok"]]} },
];
function drawSeeds(svg) {
  const s = seeds.find(t => t.task === svg.dataset.seeds), W = svg.clientWidth, L = 54, R = 10, H = 226;
  const x = v => L + (W - L - R) * v / s.max;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = ['SAC', 'Echo', 'SPARE'].map((name, row) => {
    const y = 32 + row * 58, placed = [];
    const marks = [...s.seeds[name]].sort((a, b) => a[0] - b[0]).map(([v, kind]) => {
      const cx = x(v), slot = [0, -1, 1, -2, 2].find(k => !placed.some(p => p[1] === k && Math.abs(p[0] - cx) < 10));
      placed.push([cx, slot]);
      const cy = y + slot * 10;
      return kind === 'fell' ? `<path class="fell" d="M${cx - 4},${cy - 4}l8,8m0,-8l-8,8"/>` : `<circle class="${kind}" cx="${cx}" cy="${cy}" r="${kind === 'open' ? 3.5 : 4.5}"/>`;
    }).join('');
    const m = x(s.median[name]);
    return `<g class="${name}"><text x="0" y="${y + 5}">${name}</text><line class="median" x1="${m}" x2="${m}" y1="${y - 27}" y2="${y + 27}"/>${marks}</g>`;
  }).join('') + `<path class="axis" d="M${L},${H - 44}H${W - R}"/>` +
    s.ticks.map(v => `<text x="${x(v)}" y="${H - 26}" text-anchor="middle">${v}</text>`).join('') +
    `<text x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">GPU-hours</text>`;
}
document.getElementById('seeds').innerHTML = seeds.map(t =>
  `<div><h3>${t.task}</h3><svg data-seeds="${t.task}" role="img" aria-label="GPU-hours to 95% success of every seed on ${t.task}"></svg></div>`).join('');
const resize = new ResizeObserver(entries => entries.forEach(e => (e.target.dataset.task ? drawCurve : drawSeeds)(e.target)));
document.querySelectorAll('svg[data-task], #seeds svg').forEach(s => resize.observe(s));

// One hundred environments, ten of them rendered: two in each row of twenty, one in each row of ten.
const rendered = [3, 16, 28, 31, 45, 52, 67, 79, 80, 94];
document.getElementById('envs').innerHTML = Array.from({ length: 100 }, (_, i) => {
  const n = rendered.indexOf(i);
  return n < 0 ? '<div></div>' : `<video src="media/env${n}.mp4" autoplay muted loop playsinline></video>`;
}).join('');

if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
}
