// The eight looks. The rules for building each one are in co-driver/guides/look.md.
// "place" says where the pot stands: from the left, from the top, and its height, as parts of the screen.
window.LOOKS = [
  {
    id: 'quiet', name: 'Quiet premium', colour: '#b3261e', drawing: 'drawLines',
    fits: 'Fine shops, studios, lawyers, doctors. People should feel calm and sure.',
    wide: [0.74, 0.44, 0.62], tall: [0.72, 0.2, 0.26],
  },
  {
    id: 'living', name: 'Living colour', colour: '#0b6e5f', drawing: null,
    fits: 'Food, drinks, beauty, music, events. One feeling fills the screen.',
    wide: [0.5, 0.5, 0.5], tall: [0.5, 0.5, 0.5],
  },
  {
    id: 'bold', name: 'Bold blocks', colour: '#ffcf24', drawing: 'drawStripes',
    fits: 'Delivery, sport, students, launches. Loud, quick and easy to read outside.',
    wide: [0.77, 0.45, 0.78], tall: [0.72, 0.16, 0.25],
  },
  {
    id: 'glass', name: 'Glass and light', colour: '#ff6a3d', drawing: 'drawThroughGlass',
    fits: 'Travel, weather, music, photos. Controls float over something beautiful.',
    wide: [0.72, 0.45, 0.6], tall: [0.6, 0.2, 0.3],
  },
  {
    id: 'object', name: 'Real objects', colour: '#2563c9', drawing: 'drawClay',
    fits: 'Products, food, tools, craft. The thing itself is the star, and you can turn it.',
    wide: [0.72, 0.44, 0.7], tall: [0.68, 0.2, 0.3],
  },
  {
    id: 'playful', name: 'Playful', colour: '#ff5fa2', drawing: 'drawFriend',
    fits: 'Learning, families, habits, communities. A character reacts to what you do.',
    wide: [0.74, 0.5, 0.6], tall: [0.68, 0.21, 0.28],
  },
  {
    id: 'magazine', name: 'Magazine', colour: '#1f4fd8', drawing: 'drawEngraving',
    fits: 'Stories, travel, fashion, restaurants, schools. Words and one strong picture lead.',
    wide: [0.76, 0.45, 0.7], tall: [0.7, 0.18, 0.27],
  },
  {
    id: 'instrument', name: 'Instrument', colour: '#3ddc97', drawing: 'drawDots',
    fits: 'Dashboards, stock, money, machines. Live numbers that you understand at one look.',
    wide: [0.7, 0.45, 0.68], tall: [0.7, 0.2, 0.3],
  },
];
