// Instructions for the graphics chip. For every dot on the screen they answer one question: which colour?
// First comes the ground with a road on it, then the face. When you scroll, a road rolls over the old painting
// and leaves the next one behind.
const PAINTING = `#version 300 es
precision highp float;

uniform sampler2D face;        // Three grey maps side by side: light, person, clothes.
uniform vec2 screenSize;
uniform vec2 faceCorner;       // Lower left corner, measured in screen heights.
uniform vec2 faceSize;
uniform vec3 oldColours[8];
uniform vec3 newColours[8];
uniform vec3 lookColours[40];
uniform int oldStyle;
uniform int newStyle;
uniform int chosenLook;        // -1 shows all eight.
uniform float rolled;          // 0 is the old painting, 1 the new one.
uniform float travel;          // Grows while you scroll.
uniform float seconds;
uniform float jolt;            // The shake after braking.
out vec4 colour;

const int GROUND = 0, BAND = 1, BAND_TWO = 2, DARK = 3, SHADOW = 4, MIDDLE = 5, LIGHT = 6, CLOTHES = 7;
const int COPY_COLOURS[4] = int[4](CLOTHES, BAND, BAND_TWO, SHADOW); // From near to far.

float edge(float limit, float value) {
  float soft = fwidth(value) * 0.75 + 0.0001;
  return smoothstep(limit - soft, limit + soft, value);
}

float random(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// x is light, y is person, z is clothes.
vec3 readFace(vec2 place) {
  vec2 spot = vec2(clamp(place.x, 0.004, 0.996), clamp(1.0 - place.y, 0.004, 0.99));
  float light = texture(face, vec2(spot.x / 3.0, spot.y)).r;
  float person = texture(face, vec2((spot.x + 1.0) / 3.0, spot.y)).r;
  float clothes = texture(face, vec2((spot.x + 2.0) / 3.0, spot.y)).r;
  float isInside = step(0.0, place.x) * step(place.x, 1.0) * step(place.y, 1.0);
  return vec3(light, person * isInside, clothes);
}

vec3 paintFlat(vec3 map, vec3 dark, vec3 shadow, vec3 middle, vec3 light, vec3 clothes) {
  vec3 skin = mix(dark, shadow, edge(0.17, map.x));
  skin = mix(skin, middle, edge(0.42, map.x));
  skin = mix(skin, light, edge(0.70, map.x));
  vec3 cloth = mix(dark, mix(clothes, dark, 0.35), edge(0.24, map.x));
  cloth = mix(cloth, clothes, edge(0.52, map.x));
  return mix(skin, cloth, edge(0.5, map.z));
}

// A road with a broken line in the middle, bent around a centre. "far" is how far a dot is from its inner edge.
vec3 paintRoad(vec3 under, float far, float along, vec3 c[8]) {
  float width = 0.34;
  vec3 road = mix(c[BAND], c[DARK], edge(0.07, far));
  float isDash = edge(0.158, far) * (1.0 - edge(0.182, far)) * step(0.5, fract(along));
  road = mix(road, c[LIGHT], isDash);
  road = mix(road, c[BAND_TWO], edge(0.27, far));
  return mix(under, road, edge(0.0, far) * (1.0 - edge(width, far)));
}

vec3 paintGround(vec2 point, vec3 c[8], float size) {
  vec2 centre = vec2(screenSize.x / screenSize.y + 0.12, faceCorner.y + faceSize.y * 0.04);
  vec2 away = point - centre;
  float along = atan(away.y, away.x) * 9.0 - travel * 2.0 - seconds * 0.25;
  return paintRoad(c[GROUND], length(away) - size, along, c);
}

vec3 paintDots(vec2 point, vec3 map, vec3 c[8]) {
  float cells = 74.0;
  mat2 turn = mat2(0.7071, 0.7071, -0.7071, 0.7071);
  vec2 cell = fract(turn * point * cells) - 0.5;
  float darkness = 1.0 - map.x;
  float isDot = 1.0 - edge(darkness * 0.86, length(cell));
  vec3 paper = mix(c[LIGHT], c[CLOTHES], edge(0.5, map.z));
  vec3 ink = mix(c[SHADOW], c[DARK], edge(0.5, map.z));
  return mix(mix(paper, ink, isDot), c[DARK], 1.0 - edge(0.13, map.x));
}

vec3 paintLines(vec2 point, vec3 map, vec3 c[8]) {
  float wave = abs(fract(point.y * 78.0) - 0.5) * 2.0;
  float isLine = 1.0 - edge(0.10 + map.x * 0.86, wave);
  vec3 ink = mix(mix(c[MIDDLE], c[LIGHT], edge(0.6, map.x)), c[CLOTHES], edge(0.5, map.z));
  return mix(c[DARK], ink, isLine);
}

// Eight strips, one for each look.
vec3 paintLooks(vec2 point) {
  float across = clamp((point.x - faceCorner.x) / faceSize.x, 0.0, 0.999);
  int strip = chosenLook >= 0 ? chosenLook : int(across * 8.0);
  float slide = chosenLook >= 0 ? 0.0 : sin(seconds * 0.9 + float(strip) * 1.7) * 0.018;
  vec3 map = readFace((point - faceCorner) / faceSize + vec2(0.0, slide));
  int first = strip * 5;
  vec3 painted = paintFlat(map, vec3(0.05, 0.05, 0.11), lookColours[first + 1], lookColours[first + 2],
    lookColours[first + 3], lookColours[first + 4]);
  return mix(lookColours[first], painted, edge(0.5, map.y));
}

// The face breaks into blocks, as a check that looks at every part on its own.
vec3 paintBlocks(vec2 point, vec3 c[8]) {
  vec2 grid = floor((point - faceCorner) / faceSize.y * 6.0);
  float tick = floor(seconds * 0.8 + random(grid) * 4.0);
  float isLoose = step(0.62, random(grid + tick));
  vec2 push = (vec2(random(grid + 3.0), random(grid + 9.0)) - 0.5) * 0.16 * isLoose;
  vec3 map = readFace((point - faceCorner) / faceSize + push);
  vec3 painted = paintFlat(map, c[DARK], c[SHADOW], c[MIDDLE], c[LIGHT], c[CLOTHES]);
  vec3 swapped = paintFlat(map, c[SHADOW], c[BAND], c[BAND], c[LIGHT], c[BAND]);
  painted = mix(painted, swapped, isLoose * step(0.5, random(grid + 5.0)));
  return mix(paintGround(point, c, 0.62), painted, edge(0.5, map.y));
}

// Copies of the same person behind them: it stays with you.
vec3 paintEchoes(vec2 point, vec3 c[8]) {
  vec2 place = (point - faceCorner) / faceSize;
  vec3 result = c[GROUND];
  for (int copy = 4; copy >= 1; copy--) {
    float shift = float(copy) * (0.085 + 0.012 * sin(seconds * 0.8));
    float person = readFace(place + vec2(shift, -shift * 0.22)).y;
    result = mix(result, c[COPY_COLOURS[copy - 1]], edge(0.5, person));
  }
  vec3 map = readFace(place);
  vec3 painted = paintFlat(map, c[DARK], c[SHADOW], c[MIDDLE], c[LIGHT], c[CLOTHES]);
  return mix(result, painted, edge(0.5, map.y));
}

vec3 paint(int style, vec2 point, vec3 c[8]) {
  if (style == 2) return paintLooks(point);
  if (style == 3) return paintBlocks(point, c);
  if (style == 5) return paintEchoes(point, c);
  vec3 map = readFace((point - faceCorner) / faceSize);
  vec3 painted = paintFlat(map, c[DARK], c[SHADOW], c[MIDDLE], c[LIGHT], c[CLOTHES]);
  if (style == 1) painted = paintDots(point, map, c);
  if (style == 4) painted = paintLines(point, map, c);
  return mix(paintGround(point, c, 0.55), painted, edge(0.5, map.y));
}

void main() {
  vec2 point = gl_FragCoord.xy / screenSize.y;
  point.x += jolt * 0.03 * sin(point.y * 40.0 + seconds * 60.0);
  float widest = length(vec2(screenSize.x / screenSize.y, 1.0)) + 0.4;
  vec2 away = point - vec2(screenSize.x / screenSize.y, 0.0);
  float far = length(away) - rolled * widest + 0.34;
  vec3 result = far < 0.0 ? paint(newStyle, point, newColours) : paint(oldStyle, point, oldColours);
  if (rolled > 0.0 && rolled < 1.0) {
    result = paintRoad(result, far, atan(away.y, away.x) * 14.0 + travel * 5.0, newColours);
  }
  colour = vec4(result, 1.0);
}`;
