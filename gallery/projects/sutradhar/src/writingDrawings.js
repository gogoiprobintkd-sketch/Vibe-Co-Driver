// Drawings of pens and pencils, laid out in neat rows and seen from above.
import { GOLD, STEEL, THREAD_RED, darken, lighten, roundFill, roundShine, withShadow } from './drawingColors.js';

function inARow(items, firstX, gap, drawOne) {
  const placed = items.map((item, index) => {
    const x = firstX + index * gap;
    return `<g transform="translate(${x} 0)">${drawOne(item)}</g>`;
  });
  return placed.join('');
}

// A ball pen of 26 by 440, with its point at the bottom.
function ballPen(color, capColor) {
  return `<path d="M8 402 L18 402 L14.5 440 L11.5 440Z" fill="${roundFill(STEEL)}"/>
  <path d="M0 100 H26 V372 L19 408 H7 L0 372Z" fill="${roundFill(color)}"/>
  <rect y="300" width="26" height="66" fill="#10182b" opacity=".35"/>
  <rect width="26" height="150" rx="9" fill="${roundFill(capColor)}"/>
  <rect x="10" y="14" width="7" height="118" rx="3.5" fill="${lighten(capColor, 0.25)}"/>
  <rect x="10" y="14" width="2.5" height="118" rx="1.2" fill="#fff" opacity=".6"/>`;
}

export function drawBallPens(color) {
  const capColor = darken(color, 0.35);
  const tenPens = Array(10).fill(color);
  return `<defs>${roundShine(color)}${roundShine(capColor)}${roundShine(STEEL)}</defs>
  <g transform="translate(0 80)">${withShadow(inARow(tenPens, 92, 43.3, penColor => ballPen(penColor, capColor)))}</g>`;
}

// A clear gel pen of 36 by 440. The ink shows through the barrel.
function gelPen(ink) {
  return `<path d="M12 398 L24 398 L19.5 440 L16.5 440Z" fill="${roundFill(STEEL)}"/>
  <path d="M0 120 H36 V360 L27 404 H9 L0 360Z" fill="#fff" stroke="#c9d0dc"/>
  <rect x="11" y="120" width="14" height="272" rx="5" fill="${roundFill(ink)}"/>
  <path d="M0 296 H36 V360 L27 404 H9 L0 360Z" fill="${ink}" opacity=".55"/>
  <rect x="5" y="126" width="3" height="230" rx="1.5" fill="#fff"/>
  <rect width="36" height="160" rx="10" fill="${roundFill(ink)}"/>
  <rect x="14" y="14" width="9" height="122" rx="4.5" fill="${lighten(ink, 0.4)}"/>`;
}

export function drawGelPens(color) {
  const inks = [color, '#ff7a1a', '#ffc21f', '#12a46b', '#1f6bff', '#7a3ff0'];
  return `<defs>${inks.map(roundShine).join('')}${roundShine(STEEL)}</defs>
  <g transform="translate(0 80)">${withShadow(inARow(inks, 97, 74, gelPen))}</g>`;
}

export function drawFountainPen(color) {
  const nib = `<path d="M5 92 C2 58 12 30 18 0 C24 30 34 58 31 92Z" fill="${roundFill(GOLD)}"/>
    <path d="M18 4 V58" stroke="#5e430c" stroke-width="1.6"/>
    <circle cx="18" cy="61" r="3.6" fill="#5e430c"/>`;
  const barrel = `<path d="M4 88 H32 L36 176 H0Z" fill="${roundFill(darken(color, 0.3))}"/>
    <rect x="-2" y="174" width="40" height="12" rx="3" fill="${roundFill(GOLD)}"/>
    <path d="M0 186 H36 L32 430 Q18 446 4 430Z" fill="${roundFill(color)}"/>`;
  const cap = `<rect width="44" height="196" rx="12" fill="${roundFill(color)}"/>
    <rect y="172" width="44" height="13" fill="${roundFill(GOLD)}"/>
    <rect x="17" y="10" width="9" height="128" rx="4.5" fill="${roundFill(GOLD)}"/>
    <circle cx="21.5" cy="138" r="7" fill="${roundFill(GOLD)}"/>`;
  return `<defs>${roundShine(color)}${roundShine(darken(color, 0.3))}${roundShine(GOLD)}</defs>
  ${withShadow(`<g transform="translate(270 80) rotate(38 18 220)">${nib}${barrel}</g>
    <g transform="translate(400 300) rotate(38 22 98)">${cap}</g>`)}`;
}

// A six-sided pencil of 30 by 440, with its point at the top. We see three of its sides.
function pencil(color) {
  return `<path d="M0 74 L12.5 12 H17.5 L30 74Z" fill="#f0cf9f"/>
  <path d="M19 12 L30 74 H20Z" fill="#c99c61"/>
  <path d="M12 14 L15 0 L18 14Z" fill="#2a2f3a"/>
  <path d="M0 74 Q5 60 10 74 Q15 58 20 74 Q25 60 30 74 V392 H0Z" fill="${color}"/>
  <path d="M0 74 Q5 60 10 74 V392 H0Z" fill="#fff" opacity=".38"/>
  <path d="M20 74 Q25 60 30 74 V392 H20Z" fill="#000" opacity=".2"/>
  <rect y="390" width="30" height="28" fill="${roundFill(STEEL)}"/>
  <path d="M0 397 H30 M0 404 H30 M0 411 H30" stroke="#5c6675" stroke-width="1.5"/>
  <path d="M2 418 H28 V432 Q28 440 20 440 H10 Q2 440 2 432Z" fill="${THREAD_RED}"/>`;
}

export function drawPencils(color) {
  const twelvePencils = Array(12).fill(color);
  return `<defs>${roundShine(STEEL)}</defs>
  <g transform="translate(0 80)">${withShadow(inARow(twelvePencils, 87, 36, pencil))}</g>`;
}
