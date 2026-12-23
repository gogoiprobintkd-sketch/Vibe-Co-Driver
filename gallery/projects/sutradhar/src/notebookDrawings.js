// Drawings of the four notebooks, seen from above. Each one is bound with the shop's red thread.
import { THREAD_RED, darken, lighten, withShadow } from './drawingColors.js';

// Repeats one small shape along a line, for rings, stitches, ruled lines and dots.
function repeat(howMany, drawOne) {
  return Array.from({ length: howMany }, (_, index) => drawOne(index)).join('');
}

function redStitches(x, top, bottom) {
  const line = `x1="${x}" x2="${x}" y1="${top}" y2="${bottom}" stroke-dasharray="20 14" stroke-linecap="round"`;
  return `<line ${line} transform="translate(1.5 2.5)" stroke="#000" stroke-opacity=".3" stroke-width="5"/>
  <line ${line} stroke="${THREAD_RED}" stroke-width="5"/>
  <line ${line} transform="translate(-1 0)" stroke="#fff" stroke-opacity=".4" stroke-width="1.2"/>`;
}

// A closed notebook of 320 by 430: paper edges below, the cover on top, and a fold near the spine.
function closedNotebook(color, corner) {
  return `<rect x="7" y="8" width="320" height="430" rx="${corner}" fill="${darken(color, 0.4)}"/>
  <rect x="4" y="5" width="320" height="430" rx="${corner}" fill="#f7f4ec"/>
  <rect width="320" height="430" rx="${corner}" fill="${color}"/>
  <rect width="320" height="430" rx="${corner}" fill="url(#sheen)"/>
  <rect x="42" width="3" height="430" fill="#000" opacity=".2"/>
  <rect x="45" width="2" height="430" fill="#fff" opacity=".2"/>`;
}

export function drawRuledNotebook(color) {
  const labelLines = repeat(3, index => {
    const y = 122 + index * 22;
    return `<line x1="112" x2="258" y1="${y}" y2="${y}" stroke="${lighten(color, 0.55)}" stroke-width="2"/>`;
  });
  return `<g transform="translate(150 72) rotate(-5 160 215)">${withShadow(closedNotebook(color, 8))}
    <rect x="92" y="78" width="186" height="112" rx="3" fill="#fff"/>
    ${labelLines}
    ${redStitches(21, 26, 410)}
  </g>`;
}

export function drawHardcoverJournal(color) {
  const ribbon = `<path d="M168 420 L168 484 L176 474 L184 484 L184 420Z" fill="${THREAD_RED}"/>`;
  return `<g transform="translate(140 66) rotate(6 160 215)">
    ${withShadow(ribbon + closedNotebook(color, 14))}
    <rect x="270" width="15" height="430" fill="${darken(color, 0.5)}"/>
    <rect x="270" width="4" height="430" fill="#fff" opacity=".16"/>
    ${redStitches(21, 30, 404)}
  </g>`;
}

export function drawSpiralNotebook(color) {
  const rings = repeat(17, index => {
    const y = 22 + index * 24;
    return `<circle cx="22" cy="${y + 4}" r="6" fill="${darken(color, 0.55)}"/>
    <path d="M22 ${y + 4} C22 ${y - 8} -18 ${y - 8} -18 ${y + 4}" fill="none" stroke="#252b36" stroke-width="5"/>
    <path d="M19 ${y} C17 ${y - 6} -12 ${y - 7} -15 ${y + 1}" fill="none" stroke="#fff" stroke-opacity=".5"/>`;
  });
  const cover = `<rect x="7" y="8" width="320" height="430" rx="14" fill="${darken(color, 0.4)}"/>
    <rect x="4" y="5" width="320" height="430" rx="14" fill="#f7f4ec"/>
    <rect width="320" height="430" rx="14" fill="${color}"/>
    <rect width="320" height="430" rx="14" fill="url(#sheen)"/>`;
  return `<g transform="translate(150 80) rotate(-7 160 215)">
    ${withShadow(cover)}
    <circle cx="190" cy="215" r="74" fill="${lighten(color, 0.85)}"/>
    ${rings}
  </g>`;
}

export function drawDottedNotebook(color) {
  const dots = repeat(238, index => {
    const column = index % 14;
    const row = Math.floor(index / 14);
    const middleGap = column > 6 ? 38 : 0;
    return `<circle cx="${32 + column * 29 + middleGap}" cy="${34 + row * 21}" r="1.7" fill="#8b92a5"/>`;
  });
  const openBook = `<rect x="-8" y="-8" width="496" height="420" rx="10" fill="${color}"/>
    <path d="M0 0 H232 Q240 0 240 8 Q240 0 248 0 H480 V404 H248 Q240 404 240 410 Q240 404 232 404 H0Z" fill="#fff"/>`;
  return `<defs><linearGradient id="fold">
      <stop offset="0" stop-color="#14203a" stop-opacity="0"/>
      <stop offset=".5" stop-color="#14203a" stop-opacity=".26"/>
      <stop offset="1" stop-color="#14203a" stop-opacity="0"/>
    </linearGradient></defs>
  <g transform="translate(60 98) rotate(-4 240 202)">
    ${withShadow(openBook)}
    ${dots}
    <rect x="200" width="80" height="404" fill="url(#fold)"/>
    ${redStitches(240, 40, 370)}
  </g>`;
}
