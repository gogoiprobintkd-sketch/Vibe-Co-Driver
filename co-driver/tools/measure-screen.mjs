// Runs inside the page and lists what a visitor on this screen would trip over.
// The browser gets only this one function, so everything it needs is inside it.
export function measureScreen(isPhone) {
  const SMALLEST_BUTTON = 40;
  const SMALLEST_TEXT = 13;
  const MOST_EXAMPLES = 5;
  const width = window.innerWidth;
  const problems = [];

  const isTooWide = document.documentElement.scrollWidth > width + 1;
  if (isTooWide) problems.push('The page moves sideways. Something is too wide.');
  addProblem('Text touches the edge or is cut off', findCutText());
  if (isPhone) addProblem('Hard to press, under 40px high', findSmallButtons());
  addProblem('Text under 13px', findSmallText());
  addProblem('Picture did not load', findBrokenPictures());
  addProblem('Nothing visible happens when you press', findStillButtons());
  if (isStillPage()) problems.push('Nothing on this page moves or answers. See co-driver/guides/look.md.');
  return { problems, pageHeight: document.documentElement.scrollHeight };

  function addProblem(title, examples) {
    const different = [...new Set(examples)].slice(0, MOST_EXAMPLES);
    if (different.length > 0) problems.push(`${title}: ${different.join(', ')}`);
  }

  function findCutText() {
    return visibleTexts()
      .filter(({ element, box }) => {
        const isOnScreen = box.right > 0 && box.left < width;
        const touchesEdge = box.right > width - 3 || box.left < 3;
        return isOnScreen && touchesEdge && !isMeantToMove(element);
      })
      .map(({ text }) => quote(text));
  }

  // Rows you can swipe and moving ribbons go past the edge on purpose.
  function isMeantToMove(element) {
    for (let parent = element; parent; parent = parent.parentElement) {
      const isSwiped = ['auto', 'scroll'].includes(getComputedStyle(parent).overflowX);
      if (parent !== document.documentElement && isSwiped) return true;
      if (parent.getAttribute('aria-hidden') === 'true') return true;
    }
    return false;
  }

  function findSmallButtons() {
    const typingBoxes = 'input:not([type=checkbox], [type=radio], [type=hidden])';
    return [...document.querySelectorAll('button, select, ' + typingBoxes)]
      .filter(isVisible)
      .filter(element => element.getBoundingClientRect().height < SMALLEST_BUTTON)
      .map(element => quote(element.innerText || element.ariaLabel || element.name || element.type));
  }

  function findSmallText() {
    return visibleTexts()
      .filter(({ element }) => parseFloat(getComputedStyle(element).fontSize) < SMALLEST_TEXT)
      .map(({ text }) => quote(text));
  }

  // A button that changes when pressed almost always has a transition.
  function findStillButtons() {
    return [...document.querySelectorAll('button')]
      .filter(isVisible)
      .filter(element => !hasTransition(element) && ![...element.children].some(hasTransition))
      .map(element => quote(element.innerText || element.ariaLabel || 'button'));
  }

  function hasTransition(element) {
    const { transitionDuration, animationName } = getComputedStyle(element);
    return parseFloat(transitionDuration) > 0 || animationName !== 'none';
  }

  function isStillPage() {
    const pressable = [...document.querySelectorAll('a, button, summary, input')].filter(isVisible);
    const hasDrawing = document.querySelector('canvas, video') !== null;
    const isMoving = hasDrawing || document.getAnimations().length > 0;
    return pressable.length > 0 && !isMoving && !pressable.some(hasTransition);
  }

  function findBrokenPictures() {
    return [...document.images]
      .filter(image => image.complete && image.naturalWidth === 0)
      .map(image => image.getAttribute('src'));
  }

  function visibleTexts() {
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent.trim();
      const element = walker.currentNode.parentElement;
      if (text === '' || !isVisible(element)) continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      texts.push({ text, element, box: range.getBoundingClientRect() });
    }
    return texts;
  }

  function isVisible(element) {
    const box = element.getBoundingClientRect();
    const isDrawn = element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return isDrawn && box.width > 1 && box.height > 1;
  }

  function quote(text) {
    return `"${text.replace(/\s+/g, ' ').slice(0, 40)}"`;
  }
}
