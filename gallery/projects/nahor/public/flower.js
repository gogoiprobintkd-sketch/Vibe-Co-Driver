// Draws the nahor flower: red young leaves, four white petals and a golden heart.
// openFlower(0) is a closed bud, openFlower(1) is fully open.
const DRAWING = 'http://www.w3.org/2000/svg';
const PETAL = 'M0 0 C-30 -28 -86 -62 -78 -122 C-72 -164 -34 -170 -10 -156 C8 -174 66 -170 74 -124 C84 -66 32 -30 0 0Z';
const PETAL_FOLDS = [
  'M-4 -26 C-18 -66 -38 -92 -40 -128',
  'M2 -30 C4 -70 -2 -104 2 -138',
  'M8 -26 C24 -62 42 -88 44 -122',
];
const LEAF = 'M0 -30 C-34 -80 -30 -150 0 -200 C30 -150 34 -80 0 -30Z';
const GOLDEN_THREADS = 90;
const GOLDEN_ANGLE = 137.5; // Sunflowers place their seeds with this angle. It fills a circle evenly.

export function makeFlower(picture) {
  picture.append(makeShading());
  const leaves = [20, 118, 200, 292].map(angle => {
    const vein = draw('path', { d: 'M0 -34 V-188', stroke: '#ff8a5c', 'stroke-width': 1.5 });
    return { angle, shape: draw('g', {}, draw('path', { d: LEAF, fill: 'url(#leaf-red)' }), vein) };
  });
  const petals = [0, 90, 180, 270].map(angle => {
    const folds = PETAL_FOLDS.map(line => {
      return draw('path', { d: line, fill: 'none', stroke: '#e3c9cf', 'stroke-width': 1.6 });
    });
    return { angle, shape: draw('g', {}, draw('path', { d: PETAL, fill: 'url(#petal-white)' }), ...folds) };
  });
  const heart = draw('g', {}, ...makeGoldenThreads());
  picture.append(...leaves.map(leaf => leaf.shape), ...petals.map(petal => petal.shape), heart);

  return function openFlower(amount) {
    for (const { angle, shape } of leaves) place(shape, angle - 40 * (1 - amount), 0.55 + 0.45 * amount);
    petals.forEach(({ angle, shape }, index) => {
      const delay = index * 0.07;
      const own = Math.min(Math.max((amount - delay) / (1 - 0.21), 0), 1);
      place(shape, angle * own + 45 + 60 * (1 - own), 0.4 + 0.6 * own);
    });
    place(heart, 60 * amount, 0.35 + 0.65 * amount);
  };
}

function place(shape, angle, size) {
  shape.setAttribute('transform', `rotate(${angle.toFixed(2)}) scale(${size.toFixed(3)})`);
}

function makeGoldenThreads() {
  return Array.from({ length: GOLDEN_THREADS }, (_, index) => {
    const distance = 5.6 * Math.sqrt(index);
    const angle = index * GOLDEN_ANGLE * Math.PI / 180;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const thread = draw('line', { x1: x * 0.4, y1: y * 0.4, x2: x, y2: y, stroke: '#e88b00', 'stroke-width': 1.4 });
    const tip = draw('ellipse', { cx: x, cy: y, rx: 3.4, ry: 2.5, fill: index % 3 === 0 ? '#ffdf5a' : '#ffb70f' });
    return draw('g', {}, thread, tip);
  });
}

function makeShading() {
  const petal = draw('radialGradient', { id: 'petal-white', gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 175 },
    draw('stop', { offset: 0, 'stop-color': '#f3cfc4' }),
    draw('stop', { offset: 0.45, 'stop-color': '#fff6f4' }),
    draw('stop', { offset: 1, 'stop-color': '#ffffff' }));
  const leaf = draw('linearGradient', { id: 'leaf-red', x1: 0, y1: 1, x2: 1, y2: 0 },
    draw('stop', { offset: 0, 'stop-color': '#7d0b12' }),
    draw('stop', { offset: 1, 'stop-color': '#f2432b' }));
  return draw('defs', {}, petal, leaf);
}

function draw(tag, details, ...children) {
  const shape = document.createElementNS(DRAWING, tag);
  for (const [name, value] of Object.entries(details)) shape.setAttribute(name, value);
  shape.append(...children);
  return shape;
}
