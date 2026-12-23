// The colours of every painting of the face. Each list is in the order that painting.js expects:
// ground, first band, second band, darkest, shadow, middle, light, clothes.
const PAINTINGS = [
  {
    style: 'flat',
    colours: ['#1433ff', '#ff9ccb', '#ffe100', '#0b0b2b', '#c4145a', '#ff9ccb', '#fff1f7', '#ff3d14'],
  },
  {
    style: 'dots',
    colours: ['#ffd900', '#ff9ccb', '#ffffff', '#141026', '#e8322b', '#ffb03b', '#fff8d8', '#1433ff'],
  },
  {
    style: 'looks',
    colours: ['#ffffff', '#1433ff', '#ff3d14', '#0b0b2b', '#ff3d14', '#ff9ccb', '#ffffff', '#1433ff'],
  },
  {
    style: 'blocks',
    colours: ['#ff2e1f', '#ffe100', '#ffffff', '#14060c', '#7a0028', '#ff9ccb', '#ffffff', '#2a0a1a'],
  },
  {
    style: 'lines',
    colours: ['#004d3a', '#c8ff5e', '#ff9ccb', '#00211a', '#0b8f66', '#8ff0c0', '#f6ffe9', '#ff9ccb'],
  },
  {
    style: 'echoes',
    colours: ['#ff9ccb', '#ffffff', '#1433ff', '#1b0f3b', '#e8322b', '#ffb03b', '#fff6e0', '#00704f'],
  },
  {
    style: 'flat',
    colours: ['#ff3d14', '#ffe100', '#ffffff', '#1a0730', '#1433ff', '#ff9ccb', '#fff4e8', '#1433ff'],
  },
];

// The eight looks of co-driver/looks: ground, shadow, middle, light, clothes.
const LOOK_COLOURS = [
  ['#ffffff', '#c9ced6', '#e9ecf0', '#ffffff', '#c21e2a'],
  ['#00594b', '#00a07c', '#7fe0c0', '#eafff7', '#013d35'],
  ['#ffd021', '#e5321f', '#ff9a3c', '#fff3c4', '#e5321f'],
  ['#3a1560', '#a13d7d', '#ff9a78', '#ffe9dc', '#6a35c9'],
  ['#dfe5ec', '#b26a3c', '#e2a273', '#fff0e2', '#1f5fc4'],
  ['#7cd9ff', '#ff5ba0', '#ffc0da', '#fff5cf', '#ffdf3f'],
  ['#1f4bdc', '#8fa6ff', '#d5ddff', '#ffffff', '#14120f'],
  ['#10211f', '#1b7a58', '#3fdf96', '#dcffee', '#0a4a38'],
];
