// Fills the front page with its examples, answers the buttons, and tells the face where you are.
const HARD_WORDS = {
  'Rate limit': 'After a few wrong passwords, you have to wait. So nobody can keep guessing.',
  'Webhook': 'The payment company calls your app and says: the money is here.',
  'Backup': 'A second copy of your orders, for the day the first one breaks.',
  'Environment variable': 'A locked drawer for passwords, outside the code.',
};

// These answers are the brake's own words. test/gallery.test.mjs asks the real brake the same questions.
const COMMANDS = [
  {
    wish: 'Delete the src folder',
    command: 'rm -rf src',
    stop: 'This deletes a whole folder. It may not be possible to get it back.',
  },
  {
    wish: 'Start the database again, empty',
    command: 'npx prisma migrate reset',
    stop: 'This can wipe the database.',
  },
  {
    wish: 'Replace the saved versions online',
    command: 'git push --force',
    stop: 'This can overwrite saved versions online.',
  },
  { wish: 'Run the tests', command: 'npm test', stop: null },
];

const CODE = {
  readable: `// Big orders travel free.
function deliveryFeeFor(itemsTotal) {
  return itemsTotal >= FREE_DELIVERY_FROM_RUPEES
    ? 0
    : DELIVERY_FEE_IN_RUPEES;
}`,
  puzzle: 'const f=t=>+(t<F)*D',
};

const PICTURES = 'projects/pictures';
const WORKS = [
  {
    id: 'court', name: 'Badminton court', picture: 'court-wide-1',
    request: 'An app to book our court. Evening, floodlights, a little magic. My daughter should like it.',
    result: 'Pick a time and the shuttle flies over the net. Built by the AI alone with these rules.',
    words: 'A badminton court at night under four lamps, with yellow boxes for free hours',
  },
  {
    id: 'nahor', name: 'Nahor', picture: 'nahor-wide-1', link: true,
    request: 'A very fancy, modern website for a tea brand.',
    result: 'The page is a cup of chai you can stir.', words: 'The word Nahor over moving red chai',
  },
  {
    id: 'sutradhar', name: 'Sutradhar', picture: 'sutradhar-wide-1', link: true,
    request: 'A simple, professional online shop.',
    result: 'Prices come from the shop, never from the buyer.', words: 'A white shop page with notebooks and pens',
  },
  {
    id: 'pahuncha', name: 'Pahuncha', picture: 'pahuncha-wide-1', link: true,
    request: 'An app to follow deliveries.',
    result: 'The owner, the rider and the customer each see only their part.', words: 'Deliveries in three columns',
  },
  {
    id: 'godaam', name: 'Godaam', picture: 'godaam-wide-1', link: true,
    request: 'An app for the stock of a shop.',
    result: 'Your shelves as a picture. Empty places are easy to see.', words: 'Stock drawn as boxes on shelves',
  },
];
const LOOKS = [
  'Quiet premium', 'Living colour', 'Bold blocks', 'Glass and light',
  'Real objects', 'Playful', 'Magazine', 'Instrument',
];

const find = selector => document.querySelector(selector);
const chapters = [...document.querySelectorAll('.chapter')];

addHardWords();
addLooks();
addCommands();
addCodeSwitch();
addWorks();
addEventListener('scroll', followScroll, { passive: true });
addEventListener('resize', fitPanels);
fitPanels();
document.fonts.ready.then(fitPanels);

function addHardWords() {
  const names = Object.keys(HARD_WORDS);
  const show = name => { find('#word-answer').textContent = HARD_WORDS[name]; };
  addChoices('#words', names, show);
  find('#words button').click();
}

function addLooks() {
  addChoices('#look-names', ['All eight', ...LOOKS], (name, number) => showLookOnFace(number - 1));
  find('#look-names button').setAttribute('aria-pressed', 'true');
}

function addCommands() {
  const names = COMMANDS.map(command => command.wish);
  addChoices('#commands', names, (name, number) => {
    const { command, stop } = COMMANDS[number];
    const answer = find('#brake-answer');
    answer.className = stop ? 'answer stop' : 'answer go';
    const reason = stop ?? 'Nothing can be lost here.';
    answer.replaceChildren(make('strong', stop ? 'Stop.' : 'Go.'), ` ${reason} `, make('code', command));
    if (stop) shakeFace();
  });
}

function addCodeSwitch() {
  const buttons = [...document.querySelectorAll('[data-code]')];
  const show = chosen => {
    for (const button of buttons) button.setAttribute('aria-pressed', button === chosen);
    find('#code-text').textContent = CODE[chosen.dataset.code];
  };
  for (const button of buttons) button.addEventListener('click', () => show(button));
  show(buttons[0]);
}

// Makes one button for each name. Only the last one pressed stays pressed.
function addChoices(place, names, whenPressed) {
  const buttons = names.map((name, number) => {
    const button = make('button', name);
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', other === button);
      whenPressed(name, number);
    });
    return button;
  });
  find(place).append(...buttons);
}

function addWorks() {
  for (const work of WORKS) {
    const article = make('article');
    article.id = `work-${work.id}`;
    const picture = make('img');
    picture.loading = 'lazy';
    Object.assign(picture, { alt: work.words, width: 1280, height: 800, src: `${PICTURES}/${work.picture}.webp` });
    const text = make('div');
    text.append(make('blockquote', `“${work.request}”`), make('h3', work.name), make('p', work.result));
    if (work.link) {
      const link = make('a', `Look inside ${work.name}`);
      link.href = `workshop.html#${work.id}`;
      text.append(link);
    }
    article.append(text, picture);
    find('#works').append(article);
  }
}

function make(kind, words = '') {
  const element = document.createElement(kind);
  element.textContent = words;
  return element;
}

// On a phone the words stick to the lower edge, so the page needs to know how tall they are.
function fitPanels() {
  for (const panel of document.querySelectorAll('.panel')) panel.style.setProperty('--tall', `${panel.offsetHeight}px`);
  followScroll();
}

// Each chapter is taller than the screen. In its last part, the road rolls in and brings the next painting.
function followScroll() {
  const height = innerHeight;
  const places = chapters.map(chapter => chapter.getBoundingClientRect());
  let chapter = 0;
  places.forEach((place, number) => { if (place.top <= 0) chapter = number; });
  const isLast = chapter === chapters.length - 1;
  const left = places[chapter].bottom / height; // 1 when the next chapter reaches the lower edge.
  const rolled = isLast ? 0 : Math.min(1, Math.max(0, 1 - left));
  const isCovered = !isLast && chapter === chapters.length - 2 && places[chapter].bottom <= 0;
  const nextWords = chapters[rolled > 0.5 ? chapter + 1 : chapter].querySelector('.panel');
  moveFace({
    chapter,
    rolled,
    travel: scrollY / height,
    isHidden: isCovered && places.at(-1).top >= height,
    wordsHeight: Math.min(0.8, nextWords.offsetHeight / height),
  });
}
