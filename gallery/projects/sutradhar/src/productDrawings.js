// Chooses the right drawing for a product. Each product row stores the name of its drawing.
// The drawing name only ever comes from our own database, never from a visitor.
import { PAPER_GREY, SHARED_LIGHT, wrapInPicture } from './drawingColors.js';
import {
  drawRuledNotebook, drawHardcoverJournal, drawSpiralNotebook, drawDottedNotebook,
} from './notebookDrawings.js';
import { drawBallPens, drawGelPens, drawFountainPen, drawPencils } from './writingDrawings.js';
import { drawDeskOrganizer, drawStickyNotes, drawStapler, drawDeskLamp } from './deskDrawings.js';

const DRAWINGS_BY_NAME = {
  ruledNotebook: drawRuledNotebook,
  hardcoverJournal: drawHardcoverJournal,
  spiralNotebook: drawSpiralNotebook,
  dottedNotebook: drawDottedNotebook,
  ballPens: drawBallPens,
  gelPens: drawGelPens,
  fountainPen: drawFountainPen,
  pencils: drawPencils,
  deskOrganizer: drawDeskOrganizer,
  stickyNotes: drawStickyNotes,
  stapler: drawStapler,
  deskLamp: drawDeskLamp,
};

export function drawProduct(drawingName, mainColor) {
  const drawFunction = DRAWINGS_BY_NAME[drawingName] || drawRuledNotebook;
  return wrapInPicture(drawFunction(mainColor));
}

// The wide picture on the front page: a tidy desk, made from the same drawings.
export function drawDesk() {
  const item = (x, y, size, shapes) => `<g transform="translate(${x} ${y}) scale(${size})">${shapes}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800">
  <defs>${SHARED_LIGHT}</defs>
  <rect width="1000" height="800" fill="${PAPER_GREY}"/>
  ${item(20, 20, 1.2, drawDottedNotebook('#8d7be0'))}
  ${item(470, -60, 1.05, drawHardcoverJournal('#0d5c4a'))}
  ${item(560, 290, 0.95, drawStickyNotes('#ffd84d'))}
  ${item(200, 190, 1.05, drawFountainPen('#1b2a52'))}
</svg>`;
}
