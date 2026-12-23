// Seven ways to draw the same pot. Each one gets the canvas and the "scene":
// pot, colour, turn (how far it has turned), light (where the pointer is, -1 to 1) and joy (1 right after booking).
const FULL_TURN = Math.PI * 2;
const INK = '#14110f';

window.POT_DRAWINGS = {
  drawLines, drawStripes, drawThroughGlass, drawClay, drawFriend, drawEngraving, drawDots,
};

// Quiet premium: thin lines, and one line in colour that travels down the pot.
function drawLines(context, { pot, colour, turn, joy }) {
  const LINES = 26;
  const colouredLine = ((turn * 0.6) % FULL_TURN) / FULL_TURN * LINES;
  for (let line = 0; line <= LINES; line++) {
    const distance = Math.abs(line - colouredLine);
    const isColoured = distance < 0.5 + joy * 12;
    context.strokeStyle = isColoured ? colour : 'rgba(20, 24, 31, 0.32)';
    context.lineWidth = isColoured ? 2.5 : 1;
    traceRing(context, pot, line / LINES);
    context.stroke();
  }
}

function traceRing(context, pot, level) {
  const halfWidth = widthAt(level) * pot.height * 0.42;
  const start = level === 0 ? -Math.PI : 0; // Only the top ring shows its back.
  context.beginPath();
  context.ellipse(pot.x, pot.top + level * pot.height, halfWidth, halfWidth * pot.tilt, 0, start, Math.PI);
}

// Bold blocks: flat stripes that turn with the pot.
function drawStripes(context, { pot, turn }) {
  const STRIPES = 14;
  context.fillStyle = '#ffffff';
  tracePot(context, pot);
  context.fill();
  context.save();
  context.clip();
  context.fillStyle = INK;
  for (let stripe = 0; stripe < STRIPES; stripe += 2) {
    const from = stripe / STRIPES * FULL_TURN + turn;
    fillStripe(context, pot, from, from + FULL_TURN / STRIPES);
  }
  context.restore();
  context.fillStyle = '#e5341d';
  traceOpening(context, pot);
  context.fill();
}

function fillStripe(context, pot, from, to) {
  const STEPS = 40;
  const middle = (from + to) / 2;
  if (Math.cos(middle) < -0.25) return; // It is on the back.
  context.beginPath();
  for (let step = 0; step <= STEPS; step++) {
    const { x, y } = pointOnPot(pot, step / STEPS, keepInFront(from + step / STEPS * 0.9));
    context.lineTo(x, y);
  }
  for (let step = STEPS; step >= 0; step--) {
    const { x, y } = pointOnPot(pot, step / STEPS, keepInFront(to + step / STEPS * 0.9));
    context.lineTo(x, y);
  }
  context.fill();
}

// A stripe that goes around the side stops exactly at the edge.
function keepInFront(angle) {
  const turned = Math.atan2(Math.sin(angle), Math.cos(angle));
  return Math.min(Math.max(turned, -Math.PI / 2), Math.PI / 2);
}

// Real objects: clay with light from the pointer, and glaze that runs down the side.
function drawClay(context, scene) {
  const { pot, colour, turn, light } = scene;
  drawShadow(context, pot);
  fillWithLight(context, pot, light, ['#7b4a2f', '#d99b6c', '#f3cba4', '#5d3421']);
  context.save();
  traceGlaze(context, pot, turn);
  context.clip();
  const glaze = [mix(colour, INK, 0.45), colour, mix(colour, '#ffffff', 0.72), mix(colour, INK, 0.62)];
  fillWithLight(context, pot, light, glaze);
  context.restore();
  const inside = context.createLinearGradient(0, pot.top - 40, 0, pot.top + 40);
  inside.addColorStop(0, mix(colour, INK, 0.85));
  inside.addColorStop(1, mix(colour, INK, 0.3));
  context.fillStyle = mix(colour, '#ffffff', 0.35);
  traceOpening(context, pot, 1.02);
  context.fill();
  context.fillStyle = inside;
  traceOpening(context, pot, 0.9);
  context.fill();
}

function drawShadow(context, pot) {
  context.save();
  context.filter = `blur(${pot.height * 0.035}px)`;
  context.fillStyle = 'rgba(20, 17, 15, 0.34)';
  context.beginPath();
  context.ellipse(pot.x, pot.top + pot.height * 1.02, pot.height * 0.34, pot.height * 0.05, 0, 0, FULL_TURN);
  context.fill();
  context.restore();
}

// Row by row, because the pot is wider in the middle, and the light bends with it.
function fillWithLight(context, pot, light, [dark, middle, bright, edge]) {
  const shine = 0.34 + light.x * 0.2;
  const levels = Math.ceil(pot.height * 1.12);
  context.save();
  const isInsidePot = new Path2D();
  isInsidePot.rect(pot.x - pot.height, pot.top - pot.height, pot.height * 2, pot.height * 3);
  context.clip(isInsidePot);
  tracePot(context, pot);
  context.clip();
  const top = Math.round(pot.top);
  for (let row = -Math.round(pot.height * 0.08); row < levels; row++) {
    const halfWidth = Math.max(widthAt(row / pot.height), 0.1) * pot.height * 0.42;
    const colours = context.createLinearGradient(pot.x - halfWidth, 0, pot.x + halfWidth, 0);
    colours.addColorStop(0, dark);
    colours.addColorStop(Math.max(shine - 0.16, 0.05), middle);
    colours.addColorStop(shine, bright);
    colours.addColorStop(Math.min(shine + 0.13, 0.9), middle);
    colours.addColorStop(1, edge);
    context.fillStyle = colours;
    context.fillRect(pot.x - halfWidth - 1, top + row, halfWidth * 2 + 2, 1);
  }
  context.restore();
}

function traceGlaze(context, pot, turn) {
  const STEPS = 80;
  context.beginPath();
  context.moveTo(pot.x - pot.height, pot.top - pot.height * 0.2);
  for (let step = 0; step <= STEPS; step++) {
    const angle = (step / STEPS - 0.5) * Math.PI;
    const around = angle - turn;
    const drip = Math.sin(around * 5) * 0.045 + Math.sin(around * 3 + 1) * 0.07 + Math.sin(around * 11) * 0.018;
    const { x, y } = pointOnPot(pot, 0.56 + drip, angle);
    context.lineTo(x, y);
  }
  context.lineTo(pot.x + pot.height, pot.top - pot.height * 0.2);
  context.closePath();
}

// Glass and light: soft light behind, and a pot you can almost see through.
function drawThroughGlass(context, scene) {
  const { pot, colour, turn, light, size } = scene;
  const glow = [colour, mix(colour, '#ffd9a0', 0.7), mix(colour, '#3a2bd6', 0.8), mix(colour, '#ffffff', 0.5)];
  glow.forEach((paint, index) => {
    const angle = turn * 0.35 + index * FULL_TURN / glow.length;
    const x = size.width * (0.6 + Math.cos(angle) * 0.34 + light.x * 0.04);
    const y = size.height * (0.45 + Math.sin(angle * 1.3) * 0.36);
    const radius = Math.max(size.width, size.height) * 0.42;
    const spot = context.createRadialGradient(x, y, 0, x, y, radius);
    spot.addColorStop(0, paint);
    spot.addColorStop(1, 'transparent');
    context.fillStyle = spot;
    context.fillRect(0, 0, size.width, size.height);
  });
  context.save();
  context.globalAlpha = 0.86;
  const white = 'rgba(255, 255, 255, 0.95)';
  const clear = ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0.16)', white, 'rgba(255,255,255,0.6)'];
  fillWithLight(context, pot, light, clear);
  context.strokeStyle = white;
  context.lineWidth = 3;
  traceOpening(context, pot);
  context.stroke();
  context.restore();
}

// Playful: the pot has a face, looks at your pointer, and jumps when you book.
function drawFriend(context, { pot, colour, turn, light, joy }) {
  const jump = Math.abs(Math.sin(joy * Math.PI * 3)) * joy;
  const breath = Math.sin(turn * 2.4) * 0.012;
  const stretch = 1 + breath + jump * 0.12;
  drawShadow(context, pot);
  context.save();
  context.translate(pot.x, pot.top + pot.height - jump * pot.height * 0.24);
  context.rotate(Math.sin(turn * 1.2) * 0.025 + light.x * 0.04);
  context.scale(1 / stretch, stretch);
  context.translate(-pot.x, -pot.top - pot.height);
  context.fillStyle = colour;
  tracePot(context, pot);
  context.fill();
  context.fillStyle = mix(colour, INK, 0.45);
  traceOpening(context, pot);
  context.fill();
  drawFace(context, pot, light, joy);
  context.restore();
}

function drawFace(context, pot, light, joy) {
  const unit = pot.height;
  const eyeHeight = pot.top + unit * 0.47;
  for (const side of [-1, 1]) {
    const eyeX = pot.x + side * unit * 0.15;
    fillCircle(context, eyeX, eyeHeight, unit * 0.082, '#ffffff');
    fillCircle(context, eyeX + light.x * unit * 0.03, eyeHeight + light.y * unit * 0.03, unit * 0.042, INK);
    fillCircle(context, pot.x + side * unit * 0.27, eyeHeight + unit * 0.12, unit * 0.045, 'rgba(255, 255, 255, 0.4)');
  }
  context.strokeStyle = INK;
  context.fillStyle = INK;
  context.lineWidth = unit * 0.018;
  context.lineCap = 'round';
  context.beginPath();
  context.arc(pot.x, eyeHeight + unit * 0.09, unit * (0.06 + joy * 0.03), 0.15, Math.PI - 0.15);
  if (joy > 0.05) context.fill();
  context.stroke();
}

function fillCircle(context, x, y, radius, paint) {
  context.fillStyle = paint;
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_TURN);
  context.fill();
}

// Magazine: printed lines that get thicker where the pot is dark.
function drawEngraving(context, { pot, light }) {
  const GAP = Math.max(pot.height / 95, 4);
  const PARTS = 44;
  context.fillStyle = '#ffffff';
  tracePot(context, pot);
  context.fill();
  context.strokeStyle = INK;
  for (let down = 0; down <= pot.height; down += GAP) {
    for (let part = 0; part < PARTS; part++) {
      const from = (part / PARTS - 0.5) * Math.PI;
      const to = ((part + 1.15) / PARTS - 0.5) * Math.PI;
      const darkness = 0.5 + 0.5 * Math.sin(from - light.x * 0.7 - 0.35);
      const start = pointOnPot(pot, down / pot.height, from);
      const end = pointOnPot(pot, down / pot.height, to);
      context.lineWidth = GAP * (0.08 + darkness ** 1.6 * 0.86);
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
    }
  }
  context.fillStyle = INK;
  traceOpening(context, pot, 0.94);
  context.fill();
}

// Instrument: measured points that turn, with a scan line going down.
function drawDots(context, { pot, colour, turn, joy }) {
  const ROWS = 34;
  const AROUND = 46;
  const scan = (turn * 0.16) % 1;
  for (let row = 0; row <= ROWS; row++) {
    const level = row / ROWS;
    const isScanned = Math.abs(level - scan) < 0.03 || joy > 1 - level;
    for (let step = 0; step < AROUND; step++) {
      const angle = step / AROUND * FULL_TURN + turn * 0.5;
      const { x, y, isInFront } = pointOnPot(pot, level, angle);
      context.globalAlpha = isInFront ? 1 : 0.22;
      const size = isScanned ? 3.4 : 1.9;
      context.fillStyle = isScanned ? colour : '#c8d6d2';
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
  context.globalAlpha = 1;
}

// mix('#ff0000', '#ffffff', 0.5) is halfway between red and white.
function mix(first, second, amount) {
  const read = colour => [1, 3, 5].map(start => parseInt(colour.slice(start, start + 2), 16));
  const target = read(second);
  const parts = read(first).map((value, index) => Math.round(value + (target[index] - value) * amount));
  return '#' + parts.map(value => value.toString(16).padStart(2, '0')).join('');
}
