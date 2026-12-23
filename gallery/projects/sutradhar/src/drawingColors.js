// Tools for the product drawings: lighter and darker colours, shine, and the shadow under each product.
// Light always comes from the top left, so every product looks photographed in the same room.

export const PAPER_GREY = '#eff1f5';
export const THREAD_RED = '#e0283f';
export const STEEL = '#aeb6c2';
export const GOLD = '#d9a83c';

function hexToRgb(hexColor) {
  const number = parseInt(hexColor.slice(1), 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

function rgbToHex(red, green, blue) {
  const toTwoDigits = value => Math.round(value).toString(16).padStart(2, '0');
  return `#${toTwoDigits(red)}${toTwoDigits(green)}${toTwoDigits(blue)}`;
}

// amount 0 = same colour, 1 = white
export function lighten(hexColor, amount) {
  const [red, green, blue] = hexToRgb(hexColor);
  return rgbToHex(red + (255 - red) * amount, green + (255 - green) * amount, blue + (255 - blue) * amount);
}

// amount 0 = same colour, 1 = black
export function darken(hexColor, amount) {
  const [red, green, blue] = hexToRgb(hexColor);
  return rgbToHex(red * (1 - amount), green * (1 - amount), blue * (1 - amount));
}

// The name under which a colour's round shine is stored in the picture, like "round-1d3f8f".
export function roundFill(hexColor) {
  return `url(#round-${hexColor.slice(1)})`;
}

// Makes a flat shape look like a tube: dark edge, bright stripe, main colour, dark edge.
export function roundShine(hexColor) {
  return `<linearGradient id="round-${hexColor.slice(1)}">
    <stop offset="0" stop-color="${darken(hexColor, 0.3)}"/>
    <stop offset=".28" stop-color="${lighten(hexColor, 0.5)}"/>
    <stop offset=".45" stop-color="${hexColor}"/>
    <stop offset="1" stop-color="${darken(hexColor, 0.45)}"/>
  </linearGradient>`;
}

// Puts a shadow under one or more shapes.
export function withShadow(shapes) {
  return `<g filter="url(#shadow)">${shapes}</g>`;
}

// Shadows and light that every drawing can use.
export const SHARED_LIGHT = `<filter id="shadow" x="-30%" y="-30%" width="170%" height="170%">
    <feDropShadow dx="2" dy="3" stdDeviation="2" flood-color="#14203a" flood-opacity=".3"/>
    <feDropShadow dx="12" dy="18" stdDeviation="14" flood-color="#14203a" flood-opacity=".22"/>
  </filter>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".22"/>
    <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".16"/>
  </linearGradient>`;

export function wrapInPicture(insideShapes) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>${SHARED_LIGHT}</defs>
  <rect width="600" height="600" fill="${PAPER_GREY}"/>
  ${insideShapes}
</svg>`;
}
