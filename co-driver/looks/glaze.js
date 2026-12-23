// Living colour: glaze that flows over the whole screen and follows the pointer.
// The graphics card paints it. If there is none, the page keeps a plain colour.
const PAINT_EVERY_POINT = `
precision highp float;
uniform vec2 size;
uniform vec2 pointer;
uniform float time;
uniform float joy;
uniform vec3 colour;

float random(vec2 place) { return fract(sin(dot(place, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 place) {
  vec2 cell = floor(place);
  vec2 part = fract(place);
  part = part * part * (3.0 - 2.0 * part);
  float top = mix(random(cell), random(cell + vec2(1.0, 0.0)), part.x);
  float bottom = mix(random(cell + vec2(0.0, 1.0)), random(cell + vec2(1.0, 1.0)), part.x);
  return mix(top, bottom, part.y);
}

float layers(vec2 place) {
  float sum = 0.0;
  float strength = 0.5;
  for (int layer = 0; layer < 5; layer++) {
    sum += noise(place) * strength;
    place = mat2(1.6, 1.2, -1.2, 1.6) * place;
    strength *= 0.5;
  }
  return sum;
}

float glazeHeight(vec2 place) {
  vec2 toPointer = place - pointer;
  float push = exp(-dot(toPointer, toPointer) * 5.0);
  place += toPointer * push * (0.7 + joy * 2.0);
  vec2 flow = vec2(layers(place * 1.5 + time * 0.05), layers(place * 1.5 + vec2(5.2, 1.3) - time * 0.04));
  return layers(place * 1.3 + flow * 2.4 + vec2(0.0, time * 0.06));
}

void main() {
  vec2 place = gl_FragCoord.xy / size.y;
  float height = glazeHeight(place);
  float step = 0.004;
  float right = glazeHeight(place + vec2(step, 0.0));
  float above = glazeHeight(place + vec2(0.0, step));
  vec2 slope = vec2(right - height, above - height) / step;
  vec3 facing = normalize(vec3(-slope * 0.55, 1.0));
  float shine = pow(max(dot(facing, normalize(vec3(0.4, 0.7, 0.75))), 0.0), 36.0);
  vec3 deep = colour * 0.24;
  vec3 paint = mix(deep, colour, smoothstep(0.25, 0.62, height));
  paint = mix(paint, colour * 0.5 + vec3(0.5, 0.47, 0.32), smoothstep(0.6, 0.86, height));
  gl_FragColor = vec4(paint * (0.72 + facing.y * 0.4) + shine * 0.42, 1.0);
}`;

const COVER_THE_SCREEN = 'attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }';

window.startGlaze = function startGlaze(canvas) {
  const graphics = canvas.getContext('webgl', { antialias: false });
  if (!graphics) return () => {};
  const program = graphics.createProgram();
  addShader(graphics, program, graphics.VERTEX_SHADER, COVER_THE_SCREEN);
  addShader(graphics, program, graphics.FRAGMENT_SHADER, PAINT_EVERY_POINT);
  graphics.linkProgram(program);
  graphics.useProgram(program);
  graphics.bindBuffer(graphics.ARRAY_BUFFER, graphics.createBuffer());
  graphics.bufferData(graphics.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), graphics.STATIC_DRAW);
  graphics.enableVertexAttribArray(0);
  graphics.vertexAttribPointer(0, 2, graphics.FLOAT, false, 0, 0);
  const setting = name => graphics.getUniformLocation(program, name);

  return function paintGlaze({ size, colour, turn, light, joy }) {
    const SHARPNESS = 0.6; // Fewer points than the screen has. The glaze is soft, so nobody sees it.
    canvas.width = Math.round(size.width * SHARPNESS);
    canvas.height = Math.round(size.height * SHARPNESS);
    graphics.viewport(0, 0, canvas.width, canvas.height);
    const shape = size.width / size.height;
    graphics.uniform2f(setting('size'), canvas.width, canvas.height);
    graphics.uniform2f(setting('pointer'), (light.x + 1) / 2 * shape, (1 - light.y) / 2);
    graphics.uniform1f(setting('time'), turn * 2.4);
    graphics.uniform1f(setting('joy'), joy);
    const redGreenBlue = [1, 3, 5].map(start => parseInt(colour.slice(start, start + 2), 16) / 255);
    graphics.uniform3f(setting('colour'), ...redGreenBlue);
    graphics.drawArrays(graphics.TRIANGLES, 0, 3);
  };
};

function addShader(graphics, program, kind, text) {
  const shader = graphics.createShader(kind);
  graphics.shaderSource(shader, text);
  graphics.compileShader(shader);
  graphics.attachShader(program, shader);
}
