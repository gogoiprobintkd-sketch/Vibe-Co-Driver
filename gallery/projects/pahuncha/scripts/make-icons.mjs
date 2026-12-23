// Draws the app icon (a lime letter p on violet) and saves it as two PNG files.
// Run it only if you want to change the icon:  node scripts/make-icons.mjs

import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const VIOLET = [90, 45, 255];
const LIME = [201, 255, 59];

// The letter "p" is a ring with a straight leg. Numbers are parts of the icon's size.
const RING = { centerX: 0.53, centerY: 0.42, outside: 0.215, inside: 0.1 };
const LEG = { left: 0.315, right: 0.43, top: 0.42, bottom: 0.82 };
const TINY_STEPS = 4; // Each dot is checked in 4 by 4 places, so that round edges look smooth.

function isInsideLetter(across, down) {
  const distance = Math.hypot(across - RING.centerX, down - RING.centerY);
  const isInRing = distance <= RING.outside && distance >= RING.inside;
  const isInLeg = across >= LEG.left && across <= LEG.right && down >= LEG.top && down <= LEG.bottom;
  return isInRing || isInLeg;
}

function pixelColor(x, y, size) {
  let placesInside = 0;
  for (let stepDown = 0; stepDown < TINY_STEPS; stepDown++) {
    for (let stepAcross = 0; stepAcross < TINY_STEPS; stepAcross++) {
      const across = (x + stepAcross / TINY_STEPS) / size;
      const down = (y + stepDown / TINY_STEPS) / size;
      placesInside += isInsideLetter(across, down) ? 1 : 0;
    }
  }
  const share = placesInside / (TINY_STEPS * TINY_STEPS);
  return VIOLET.map((violet, index) => Math.round(violet + (LIME[index] - violet) * share));
}

function makeChunk(type, data) {
  const typeAndData = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
}

function makePng(size) {
  const rowBytes = size * 3 + 1;
  const raw = Buffer.alloc(rowBytes * size);
  for (let y = 0; y < size; y++) {
    raw[y * rowBytes] = 0;
    for (let x = 0; x < size; x++) {
      const [red, green, blue] = pixelColor(x, y, size);
      const offset = y * rowBytes + 1 + x * 3;
      raw[offset] = red;
      raw[offset + 1] = green;
      raw[offset + 2] = blue;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits per color
  header[9] = 2; // full color, no transparency
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', header),
    makeChunk('IDAT', deflateSync(raw)),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync('public/icon-192.png', makePng(192));
writeFileSync('public/icon-512.png', makePng(512));
console.log('Icons saved in the public folder.');
