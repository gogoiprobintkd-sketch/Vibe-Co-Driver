// The shape of the pot. Every look draws this same shape in its own way.
// "level" goes from 0 (the top edge) to 1 (the foot). The answer is how wide the pot is there.
const WIDTH_AT_LEVELS = [0.5, 0.42, 0.44, 0.66, 0.9, 1, 0.98, 0.86, 0.68, 0.52, 0.46];

function widthAt(level) {
  const place = Math.min(Math.max(level, 0), 1) * (WIDTH_AT_LEVELS.length - 1);
  const index = Math.min(Math.floor(place), WIDTH_AT_LEVELS.length - 2);
  const part = place - index;
  const before = WIDTH_AT_LEVELS[Math.max(index - 1, 0)];
  const start = WIDTH_AT_LEVELS[index];
  const end = WIDTH_AT_LEVELS[index + 1];
  const after = WIDTH_AT_LEVELS[Math.min(index + 2, WIDTH_AT_LEVELS.length - 1)];
  // A soft curve through the four nearest widths.
  const bend = (end - before) * part
    + (2 * before - 5 * start + 4 * end - after) * part ** 2
    + (3 * start - before - 3 * end + after) * part ** 3;
  return start + bend / 2;
}

// Turns a place on the pot (level and angle) into a place on the screen.
function pointOnPot(pot, level, angle) {
  const halfWidth = widthAt(level) * pot.height * 0.42;
  return {
    x: pot.x + Math.sin(angle) * halfWidth,
    y: pot.top + level * pot.height + Math.cos(angle) * halfWidth * pot.tilt,
    isInFront: Math.cos(angle) > 0,
  };
}

// Draws the outside edge, so that it can be filled or used as a window.
function tracePot(context, pot) {
  const STEPS = 60;
  const rim = widthAt(0) * pot.height * 0.42;
  const foot = widthAt(1) * pot.height * 0.42;
  context.beginPath();
  context.ellipse(pot.x, pot.top, rim, rim * pot.tilt, 0, Math.PI, 0);
  for (let step = 0; step <= STEPS; step++) {
    const level = step / STEPS;
    context.lineTo(pot.x + widthAt(level) * pot.height * 0.42, pot.top + level * pot.height);
  }
  context.ellipse(pot.x, pot.top + pot.height, foot, foot * pot.tilt, 0, 0, Math.PI);
  for (let step = STEPS; step >= 0; step--) {
    const level = step / STEPS;
    context.lineTo(pot.x - widthAt(level) * pot.height * 0.42, pot.top + level * pot.height);
  }
  context.closePath();
}

function traceOpening(context, pot, size = 1) {
  const rim = widthAt(0) * pot.height * 0.42 * size;
  context.beginPath();
  context.ellipse(pot.x, pot.top, rim, rim * pot.tilt, 0, 0, Math.PI * 2);
}
