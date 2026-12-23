// Draws the moving chai that fills the screen. It runs on the graphics chip, so it stays smooth.
// makeLiquid() returns three things you can do with it: change the colours, stir it, and dim it.

// This small program runs once for every dot on the screen and decides its colour.
const DOT_PROGRAM = `#version 300 es
precision highp float;
uniform vec2 screenSize;
uniform vec2 spoon;       // Where the finger or mouse is.
uniform float stirring;   // How fast it moves.
uniform float seconds;
uniform float brightness;
uniform vec3 deepColour;
uniform vec3 mainColour;
uniform vec3 brightColour;
out vec4 dotColour;

float randomAt(vec2 place) {
  return fract(sin(dot(place, vec2(127.1, 311.7))) * 43758.5453);
}

// Soft random hills, without hard edges.
float softNoise(vec2 place) {
  vec2 corner = floor(place);
  vec2 inside = fract(place);
  vec2 smoothInside = inside * inside * (3.0 - 2.0 * inside);
  float bottom = mix(randomAt(corner), randomAt(corner + vec2(1, 0)), smoothInside.x);
  float top = mix(randomAt(corner + vec2(0, 1)), randomAt(corner + vec2(1, 1)), smoothInside.x);
  return mix(bottom, top, smoothInside.y);
}

// Large hills with smaller hills on top of them look like a cloud.
float cloud(vec2 place) {
  float height = 0.0;
  float size = 0.5;
  for (int layer = 0; layer < 4; layer++) {
    height += size * softNoise(place);
    place = mat2(1.6, 1.2, -1.2, 1.6) * place;
    size *= 0.5;
  }
  return height;
}

// Turns the chai around the spoon. Close to it turns most.
vec2 stir(vec2 place) {
  vec2 fromSpoon = place - spoon;
  float turn = stirring * exp(-dot(fromSpoon, fromSpoon) * 5.0);
  mat2 rotation = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  return spoon + rotation * fromSpoon;
}

void main() {
  vec2 place = stir((gl_FragCoord.xy - 0.5 * screenSize) / min(screenSize.x, screenSize.y)) * 1.25;

  // A cloud, pushed around by a second cloud, pushed around by a third. That makes it flow.
  vec2 firstPush = vec2(cloud(place + seconds * 0.05), cloud(place + vec2(5.2, 1.3) - seconds * 0.04));
  vec2 secondPush = vec2(
    cloud(place + 3.2 * firstPush + vec2(1.7, 9.2) + seconds * 0.07),
    cloud(place + 3.2 * firstPush + vec2(8.3, 2.8) - seconds * 0.05)
  );
  float height = cloud(place + 3.4 * secondPush);

  vec3 colour = mix(deepColour, mainColour, smoothstep(0.28, 0.66, height));
  colour = mix(colour, brightColour, smoothstep(0.52, 0.86, height * 0.75 + secondPush.y * 0.45));
  colour = mix(colour, deepColour, smoothstep(0.62, 0.3, firstPush.x) * 0.55);

  // Light from the top left makes the surface look wet.
  vec3 slope = normalize(vec3(-dFdx(height), -dFdy(height), 4.6 / min(screenSize.x, screenSize.y)));
  float shine = pow(max(dot(slope, normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 18.0);
  colour += brightColour * shine * 0.2;

  dotColour = vec4(colour * brightness, 1.0);
}`;

// Two triangles that cover the whole screen.
const CORNER_PROGRAM = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0, 1); }`;
const SCREEN_CORNERS = [-1, -1, 1, -1, -1, 1, 1, 1];

const MOST_DOTS = 620_000; // Fewer dots than the screen has. The chai is soft, so nobody sees it.
const STRONGEST_STIR = 2.6;

// Returns null when this browser cannot draw it. The page then keeps its plain colours.
export function makeLiquid(canvas, colours, isCalm) {
  const graphics = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  const program = graphics && buildProgram(graphics);
  if (!program) {
    canvas.hidden = true;
    return null;
  }
  const settingPlaces = findSettings(graphics, program);
  const now = { ...copyColours(colours), brightness: 1, stirring: 0, spoon: [0.3, 0.2] };
  const wanted = { ...copyColours(colours), brightness: 1 };
  let lastFrame = 0;
  let seconds = 40;

  fitToScreen();
  window.addEventListener('resize', fitToScreen);
  if (!isCalm) requestAnimationFrame(drawNextFrame);

  return {
    setColours(newColours) {
      Object.assign(wanted, copyColours(newColours));
      if (isCalm) drawAtOnce();
    },
    setBrightness(brightness) {
      wanted.brightness = brightness;
      if (isCalm) drawAtOnce();
    },
    stir(across, down, speed) {
      const shortSide = Math.min(window.innerWidth, window.innerHeight);
      now.spoon = [(across - window.innerWidth / 2) / shortSide, (window.innerHeight / 2 - down) / shortSide];
      now.stirring = Math.min(now.stirring + speed, STRONGEST_STIR);
    },
  };

  function drawNextFrame(time) {
    const passed = Math.min((time - lastFrame) / 1000, 0.05);
    lastFrame = time;
    seconds += passed;
    now.stirring *= Math.exp(-passed * 1.1); // The chai slowly comes to rest.
    moveTowardsWanted(1 - Math.exp(-passed * 2.4));
    draw();
    requestAnimationFrame(drawNextFrame);
  }

  function drawAtOnce() {
    moveTowardsWanted(1);
    draw();
  }

  function moveTowardsWanted(share) {
    const between = (from, to) => from + (to - from) * share;
    now.brightness = between(now.brightness, wanted.brightness);
    for (const name of ['deep', 'main', 'bright']) {
      now[name] = now[name].map((value, index) => between(value, wanted[name][index]));
    }
  }

  function draw() {
    graphics.uniform2f(settingPlaces.screenSize, canvas.width, canvas.height);
    graphics.uniform2f(settingPlaces.spoon, ...now.spoon);
    graphics.uniform1f(settingPlaces.stirring, now.stirring);
    graphics.uniform1f(settingPlaces.seconds, seconds);
    graphics.uniform1f(settingPlaces.brightness, now.brightness);
    graphics.uniform3f(settingPlaces.deepColour, ...now.deep);
    graphics.uniform3f(settingPlaces.mainColour, ...now.main);
    graphics.uniform3f(settingPlaces.brightColour, ...now.bright);
    graphics.drawArrays(graphics.TRIANGLE_STRIP, 0, 4);
  }

  function fitToScreen() {
    const { innerWidth, innerHeight } = window;
    const scale = Math.min(1, Math.sqrt(MOST_DOTS / (innerWidth * innerHeight)));
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    graphics.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }
}

// The graphics chip counts colours from 0 to 1.
function copyColours({ deep, main, bright }) {
  const toShare = colour => colour.map(value => value / 255);
  return { deep: toShare(deep), main: toShare(main), bright: toShare(bright) };
}

function buildProgram(graphics) {
  const program = graphics.createProgram();
  for (const [kind, source] of [[graphics.VERTEX_SHADER, CORNER_PROGRAM], [graphics.FRAGMENT_SHADER, DOT_PROGRAM]]) {
    const shader = graphics.createShader(kind);
    graphics.shaderSource(shader, source);
    graphics.compileShader(shader);
    graphics.attachShader(program, shader);
  }
  graphics.linkProgram(program);
  if (!graphics.getProgramParameter(program, graphics.LINK_STATUS)) return null;
  graphics.useProgram(program);
  graphics.bindBuffer(graphics.ARRAY_BUFFER, graphics.createBuffer());
  graphics.bufferData(graphics.ARRAY_BUFFER, new Float32Array(SCREEN_CORNERS), graphics.STATIC_DRAW);
  const cornerPlace = graphics.getAttribLocation(program, 'corner');
  graphics.enableVertexAttribArray(cornerPlace);
  graphics.vertexAttribPointer(cornerPlace, 2, graphics.FLOAT, false, 0, 0);
  return program;
}

function findSettings(graphics, program) {
  const names = [
    'screenSize', 'spoon', 'stirring', 'seconds', 'brightness', 'deepColour', 'mainColour', 'brightColour',
  ];
  return Object.fromEntries(names.map(name => [name, graphics.getUniformLocation(program, name)]));
}
