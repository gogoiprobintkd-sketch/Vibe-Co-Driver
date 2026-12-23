// Draws the food of Dabba, seen from above: steel bowls, rice and roti. No photos needed.
import { draw } from '../../shared/screen-tools.js';

const FOOD = {
  dal: { colour: '#f0ab1c', bits: '#7c2d12', isInBowl: true },
  paneer: { colour: '#e2571e', bits: '#fff3da', isInBowl: true },
  bhindi: { colour: '#3f7d2c', bits: '#b9d46a', isInBowl: true },
  kheer: { colour: '#fff6df', bits: '#c98a3b', isInBowl: true },
  rice: { colour: '#ffffff', bits: '#d8b25a', isInBowl: false },
  roti: { colour: '#e9bd7c', bits: '#a5682a', isInBowl: false },
};
const PLACES_FOR_BITS = [[-14, -8], [6, -17], [16, 3], [-3, 6], [-17, 11], [9, 17], [-6, -21], [1, -5]];

// Where each bowl stands on the plate, around the middle.
const PLACES_ON_THALI = [[-72, -34], [0, -82], [72, -34], [48, 52], [-48, 52], [0, -8]];

export function drawDish(dishId) {
  return draw('svg', { viewBox: '-44 -44 88 88', class: 'dish-picture', 'aria-hidden': 'true' }, drawFood(dishId));
}

// The thali fills up while you choose. That is the cart.
export function drawThali(dishIds) {
  const plate = [
    draw('circle', { r: 138, fill: '#aeb9c2' }),
    draw('circle', { r: 132, fill: '#e8edf1' }),
    draw('circle', { r: 122, fill: '#d3dbe1' }),
  ];
  const dishes = dishIds.map((dishId, index) => {
    const [x, y] = PLACES_ON_THALI[index];
    return draw('g', { transform: `translate(${x} ${y})` }, draw('g', { class: 'landing' }, drawFood(dishId)));
  });
  return draw('svg', { viewBox: '-140 -140 280 280', class: 'thali', 'aria-hidden': 'true' }, plate, dishes);
}

function drawFood(dishId) {
  const { colour, bits, isInBowl } = FOOD[dishId];
  const bowl = [
    draw('circle', { r: 40, fill: '#8d9aa5' }),
    draw('circle', { r: 37, fill: '#f7f9fb' }),
    draw('circle', { r: 33, fill: '#a7b3bd' }),
  ];
  const food = draw('circle', { r: isInBowl ? 31 : 36, fill: colour });
  const smallBits = PLACES_FOR_BITS.map(([x, y]) => draw('circle', { cx: x, cy: y, r: 3, fill: bits }));
  return draw('g', {}, isInBowl ? bowl : [], food, smallBits);
}
