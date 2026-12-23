// Drawings of the desk items: organizer, sticky notes, stapler and lamp.
import { STEEL, THREAD_RED, darken, lighten, roundFill, roundShine, withShadow } from './drawingColors.js';

function compartment(x, y, width, height, color) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${darken(color, 0.38)}"/>
  <path d="M${x + 6} ${y + height - 14} V${y + 12} Q${x + 6} ${y + 6} ${x + 12} ${y + 6} H${x + width - 14}"
    fill="none" stroke="#000" stroke-opacity=".28" stroke-width="12" stroke-linecap="round"/>`;
}

function trayPen(x, y, height, color) {
  return `<rect x="${x}" y="${y}" width="20" height="${height}" rx="8" fill="${roundFill(color)}"/>`;
}

const TRAY_PEN_COLORS = ['#1f4fd1', '#10182b', THREAD_RED];

// The things that lie in the tray: three pens, two note pads, three paper clips and a ruler.
function thingsInTheTray() {
  const [firstPen, secondPen, thirdPen] = TRAY_PEN_COLORS;
  const pens = trayPen(40, 44, 258, firstPen) + trayPen(73, 60, 242, secondPen) + trayPen(106, 38, 262, thirdPen);
  const notes = `<rect x="182" y="150" width="88" height="88" fill="#ffd84d"/>
    <rect x="190" y="230" width="88" height="88" fill="#7fd6b4" transform="rotate(4 230 270)"/>`;
  const clips = [320, 352, 384].map(paperClip).join('');
  return pens + notes + clips + ruler();
}

function paperClip(x) {
  const wire = `M${x} 180 v84 a10 10 0 0 0 20 0 v-96 a7 7 0 0 0 -14 0 v88`;
  return `<path d="${wire}" fill="none" stroke="${STEEL}" stroke-width="4"/>`;
}

function ruler() {
  let marks = '';
  for (let mark = 0; mark < 19; mark++) {
    const length = mark % 5 === 0 ? 20 : 11;
    marks += `M${190 + mark * 11.5} 38 v${length}`;
  }
  return `<rect x="180" y="38" width="228" height="46" rx="4" fill="#f4e3b8"/>
    <path d="${marks}" stroke="#7a6332" stroke-width="2"/>`;
}

// Seen from above: a tray with four places, already in use.
export function drawDeskOrganizer(color) {
  const tray = `<rect width="440" height="350" rx="26" fill="${color}"/>
    <rect width="440" height="350" rx="26" fill="url(#sheen)"/>`;
  const places = compartment(18, 18, 130, 314, color)
    + compartment(166, 18, 256, 90, color)
    + compartment(166, 126, 120, 206, color)
    + compartment(304, 126, 118, 206, color);
  return `<defs>${TRAY_PEN_COLORS.map(roundShine).join('')}</defs>
  <g transform="translate(80 125)">${withShadow(tray)}${places}${withShadow(thingsInTheTray())}</g>`;
}

export function drawStickyNotes(color) {
  const pads = [
    { x: 90, y: 92, turn: -6, padColor: '#ff8fa8' },
    { x: 318, y: 82, turn: 5, padColor: '#7fd6b4' },
    { x: 96, y: 312, turn: 4, padColor: '#8dc3ff' },
    { x: 322, y: 306, turn: -5, padColor: '#ffab5e' },
    { x: 200, y: 192, turn: -2, padColor: color },
  ];
  return pads.map(({ x, y, turn, padColor }) => {
    const sheetsBelow = `<rect x="3" y="4" width="196" height="196" fill="${darken(padColor, 0.25)}"/>`;
    // The free corner of the top sheet lifts a little.
    const topSheet = `<path d="M0 0 H196 V176 Q192 190 174 196 H0Z" fill="${padColor}"/>
      <path d="M196 176 Q184 172 170 178 Q176 188 174 196 Q192 190 196 176Z" fill="${lighten(padColor, 0.55)}"/>
      <rect width="196" height="196" fill="url(#sheen)" opacity=".5"/>`;
    return withShadow(`<g transform="translate(${x} ${y}) rotate(${turn} 98 98)">${sheetsBelow}${topSheet}</g>`);
  }).join('');
}

// Seen from the side, slightly open.
export function drawStapler(color) {
  const base = `<path fill="#232936"
      d="M0 206 Q0 194 14 194 H446 Q462 194 462 206 V214 Q462 222 452 222 H12 Q0 222 0 214Z"/>
    <path d="M14 194 H446" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
    <rect x="392" y="188" width="46" height="8" rx="3" fill="${STEEL}"/>`;
  const steelRail = `<path d="M60 146 L444 104 L447 128 L62 172Z" fill="${STEEL}"/>
    <path d="M60 146 L444 104 L444.6 109 L60 151Z" fill="#fff" opacity=".7"/>`;
  const arm = `<path d="M18 176 C8 118 40 74 104 70 L398 58 C440 56 462 76 456 104 L58 148 L70 194 H34 Q20 194 18 176Z"
      fill="${color}"/>
    <path d="M44 112 C58 88 80 82 106 81 L396 69 C420 68 438 74 444 86" fill="none"
      stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/>
    <path d="M18 176 C16 160 18 146 22 134 L456 98 L456 104 L58 148 L70 194 H34 Q20 194 18 176Z"
      fill="#000" opacity=".16"/>`;
  return `<g transform="translate(70 160) rotate(-3 230 120)">${withShadow(base + steelRail + arm)}
    <circle cx="48" cy="168" r="9" fill="${STEEL}"/><circle cx="46" cy="166" r="3.5" fill="#fff"/></g>`;
}

export function drawDeskLamp(color) {
  const arm = `<path d="M210 470 L170 300 L330 160"
      fill="none" stroke="#232936" stroke-width="15" stroke-linejoin="round"/>
    <path d="M206 468 L166 298 L327 157" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3"/>`;
  const base = `<ellipse cx="214" cy="488" rx="104" ry="25" fill="${darken(color, 0.4)}"/>
    <ellipse cx="214" cy="478" rx="104" ry="25" fill="${color}"/>
    <ellipse cx="190" cy="472" rx="58" ry="10" fill="#fff" opacity=".22"/>`;
  const head = `<g transform="translate(322 156) rotate(-38)">
      <path d="M-34 -22 Q-34 -52 0 -52 Q34 -52 34 -22 L104 104 H-104Z" fill="${roundFill(color)}"/>
      <ellipse cy="104" rx="104" ry="23" fill="${darken(color, 0.5)}"/>
      <ellipse cy="107" rx="88" ry="17" fill="#fff7d6"/>
    </g>`;
  return `<defs>${roundShine(color)}</defs>
  ${withShadow(base + arm + head)}
  <circle cx="170" cy="300" r="14" fill="${STEEL}"/><circle cx="167" cy="297" r="5" fill="#fff"/>`;
}
