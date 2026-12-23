// Shows the big painted face behind the page. The pictures come from a real video of Probin, who made this repo.
// The face talks slowly by itself, moves on when you scroll, and gets a new painting in every chapter.
const FACE_SHAPE = 552 / 448; // Width divided by height.
const PICTURES_PER_SECOND = 9;
const STYLES = ['flat', 'dots', 'looks', 'blocks', 'lines', 'echoes'];
const FIRST_PICTURE = 32; // A smile.
const SHARPEST = 1.5; // More dots than this cost battery and nobody sees them.

const wantsStillness = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector('#face');
const graphics = canvas.getContext('webgl2', { antialias: false });
const pictures = window.FACE_FRAMES.map(loadPicture);
const state = { chapter: 0, rolled: 0, travel: 0, chosenLook: -1, joltedAt: -10, shownPicture: null, isHidden: false };
state.wordsHeight = 0.5; // How much of a phone screen the words cover.
state.floor = 0.5; // Follows wordsHeight slowly, so that the face glides to its new size.

if (graphics) startPainting();
else canvas.classList.add('is-still'); // A browser without this kind of graphics gets one finished picture.

function loadPicture(address) {
  const picture = new Image();
  picture.src = address;
  return picture;
}

function startPainting() {
  const program = buildProgram();
  graphics.useProgram(program);
  graphics.bindBuffer(graphics.ARRAY_BUFFER, graphics.createBuffer());
  graphics.bufferData(graphics.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), graphics.STATIC_DRAW);
  graphics.enableVertexAttribArray(0);
  graphics.vertexAttribPointer(0, 2, graphics.FLOAT, false, 0, 0);
  prepareTexture();
  const find = name => graphics.getUniformLocation(program, name);
  graphics.uniform3fv(find('lookColours'), LOOK_COLOURS.flat().flatMap(toLight));
  requestAnimationFrame(function next(time) {
    if (!state.isHidden) paintOnce(find, time / 1000);
    requestAnimationFrame(next);
  });
}

function buildProgram() {
  const program = graphics.createProgram();
  addPart(program, graphics.VERTEX_SHADER, `#version 300 es
    layout(location = 0) in vec2 corner;
    void main() { gl_Position = vec4(corner, 0.0, 1.0); }`);
  addPart(program, graphics.FRAGMENT_SHADER, PAINTING);
  graphics.linkProgram(program);
  return program;
}

function addPart(program, kind, text) {
  const part = graphics.createShader(kind);
  graphics.shaderSource(part, text);
  graphics.compileShader(part);
  const problem = graphics.getShaderInfoLog(part);
  if (problem) console.error(problem);
  graphics.attachShader(program, part);
}

function prepareTexture() {
  graphics.bindTexture(graphics.TEXTURE_2D, graphics.createTexture());
  for (const side of [graphics.TEXTURE_WRAP_S, graphics.TEXTURE_WRAP_T]) {
    graphics.texParameteri(graphics.TEXTURE_2D, side, graphics.CLAMP_TO_EDGE);
  }
  graphics.texParameteri(graphics.TEXTURE_2D, graphics.TEXTURE_MIN_FILTER, graphics.LINEAR);
}

function paintOnce(find, time) {
  const seconds = wantsStillness.matches ? 0 : time;
  fitCanvas();
  showPicture(seconds);
  const next = Math.min(state.chapter + 1, PAINTINGS.length - 1);
  sendPainting(find, 'old', PAINTINGS[state.chapter]);
  sendPainting(find, 'new', PAINTINGS[next]);
  const { corner, size } = placeFace(canvas.width / canvas.height);
  graphics.uniform2f(find('screenSize'), canvas.width, canvas.height);
  graphics.uniform2f(find('faceCorner'), ...corner);
  graphics.uniform2f(find('faceSize'), ...size);
  graphics.uniform1f(find('rolled'), state.rolled);
  graphics.uniform1f(find('travel'), state.travel);
  graphics.uniform1f(find('seconds'), seconds % 1000);
  graphics.uniform1f(find('jolt'), Math.max(0, 1 - (time - state.joltedAt) * 2.5));
  graphics.uniform1i(find('chosenLook'), state.chosenLook);
  graphics.drawArrays(graphics.TRIANGLES, 0, 3);
}

function sendPainting(find, name, { style, colours }) {
  graphics.uniform3fv(find(`${name}Colours`), colours.flatMap(toLight));
  graphics.uniform1i(find(`${name}Style`), STYLES.indexOf(style));
}

// "#ff0000" becomes 1, 0, 0.
function toLight(colour) {
  return [1, 3, 5].map(start => parseInt(colour.slice(start, start + 2), 16) / 255);
}

// On a wide screen the face stands on the right. On a phone it fills the part above the words.
function placeFace(screenShape) {
  if (screenShape > 1) {
    const height = 0.99;
    const width = height * FACE_SHAPE;
    const middle = Math.max(screenShape * 0.71, screenShape - width * 0.47);
    return { corner: [middle - width / 2, -0.01], size: [width, height] };
  }
  state.floor += (state.wordsHeight - state.floor) * (wantsStillness.matches ? 1 : 0.12);
  const floor = state.floor - 0.01;
  const height = Math.min(0.96 - floor, (screenShape * 1.42) / FACE_SHAPE);
  const width = height * FACE_SHAPE;
  return { corner: [screenShape * 0.53 - width / 2, floor], size: [width, height] };
}

function fitCanvas() {
  const sharpness = Math.min(devicePixelRatio, SHARPEST);
  const width = Math.round(canvas.clientWidth * sharpness);
  const height = Math.round(canvas.clientHeight * sharpness);
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
  graphics.viewport(0, 0, width, height);
}

// Plays the pictures forwards and then backwards, so that there is never a jump.
function showPicture(seconds) {
  const last = pictures.length - 1;
  const steps = Math.floor(seconds * PICTURES_PER_SECOND + state.travel * 14 + FIRST_PICTURE) % (last * 2);
  const picture = pictures[steps > last ? last * 2 - steps : steps];
  const isReady = picture.complete && picture.naturalWidth > 0;
  if (!isReady || picture === state.shownPicture) return;
  graphics.texImage2D(graphics.TEXTURE_2D, 0, graphics.RGB, graphics.RGB, graphics.UNSIGNED_BYTE, picture);
  state.shownPicture = picture;
}

// These three are for the page.
function moveFace({ chapter, rolled, travel, isHidden, wordsHeight }) {
  Object.assign(state, { chapter, rolled, travel, isHidden, wordsHeight });
}

function showLookOnFace(number) {
  state.chosenLook = number;
}

function shakeFace() {
  if (!wantsStillness.matches) state.joltedAt = performance.now() / 1000;
}
