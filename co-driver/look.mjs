#!/usr/bin/env node
// Takes pictures of your running app, as a phone and as a computer would show it. Uses no AI.
// It uses the Chrome or Edge you already have, in a fresh window that knows none of your logins.
//
//   node co-driver/look.mjs http://localhost:3000                                the first page
//   node co-driver/look.mjs http://localhost:3000 cart owner                     and two more pages
//   node co-driver/look.mjs http://localhost:3000 owner --cookie session=abc     signed in
//
// Write pages without the first slash. Some Windows terminals turn "/cart" into a folder name.
// For an address with # in it, write the whole address: http://localhost:3000/#/cart
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './tools/browser.mjs';
import { measureScreen } from './tools/measure-screen.mjs';

const SCREENS = [
  { name: 'phone', width: 375, height: 760, isPhone: true },
  { name: 'computer', width: 1280, height: 800, isPhone: false },
];
const TALLEST_PICTURE = 6000;
const TIME_FOR_ANIMATIONS = 1500;

const words = process.argv.slice(2);
const cookie = words.includes('--cookie') ? words[words.indexOf('--cookie') + 1] : null;
const addresses = words.filter(word => word !== '--cookie' && word !== cookie);
const pictureFolder = path.join(path.dirname(fileURLToPath(import.meta.url)), 'pictures');

await main();

async function main() {
  const website = addresses[0];
  if (!website?.startsWith('http')) {
    stop('Start your app, then give its address: node co-driver/look.mjs http://localhost:3000');
  }
  fs.mkdirSync(pictureFolder, { recursive: true });
  fs.writeFileSync(path.join(pictureFolder, '.gitignore'), '*\n'); // Pictures may show private data.

  const browser = await openBrowser();
  if (!browser) stop('No Chrome or Edge found. Ask the user for a screenshot instead.');
  try {
    for (const page of addresses) {
      const address = new URL(page, website).href;
      const results = await Promise.all(SCREENS.map(screen => lookAt(browser, address, screen)));
      for (const result of results) console.log(result);
    }
  } finally {
    await browser.close();
  }
  if (!hasLookFile()) console.log('\n🟡 There is no LOOK.md. Ask how it should look: co-driver/guides/look.md.');
  console.log('\nNow open the pictures and look at them. This list cannot see if a screen is ugly or confusing.');
}

// The choice of look is saved next to the co-driver folder, so that every new screen follows it.
function hasLookFile() {
  return fs.existsSync(path.join(pictureFolder, '..', '..', 'LOOK.md'));
}

async function lookAt(browser, address, screen) {
  const tab = await browser.openTab(screen);
  if (cookie) await tab.setCookie(address, cookie);
  const isOpen = await tab.goTo(address);
  if (!isOpen) return `\n${address} did not open. Is the app running?`;
  await tab.wait(TIME_FOR_ANIMATIONS);
  const found = await tab.run(measureScreen, screen.isPhone);
  const pictureName = namePicture(address, screen);
  savePicture(pictureName, await tab.takePicture());
  const height = Math.min(found.pageHeight, TALLEST_PICTURE);
  if (height > screen.height) {
    await tab.scrollThrough(found.pageHeight);
    await tab.run(hidePinnedBars);
    savePicture(pictureName + '-whole', await tab.takePicture(height));
  }
  await tab.close();
  const errors = tab.errors.map(error => 'Error in the page: ' + error);
  return describe(address, screen, pictureName, [...found.problems, ...errors]);
}

// Runs inside the page. A bar pinned to the screen would cover the middle of the long picture.
// The first picture still shows it.
function hidePinnedBars() {
  for (const element of document.body.querySelectorAll('*')) {
    const isPinned = getComputedStyle(element).position === 'fixed';
    const isBar = element.offsetHeight < window.innerHeight / 2;
    if (isPinned && isBar) element.style.visibility = 'hidden';
  }
}

// http://localhost:3000/shop/cart on a phone becomes "phone-shop-cart".
function namePicture(address, screen) {
  const { pathname, search, hash } = new URL(address);
  const page = (pathname + search + hash).split(/[^a-z0-9]+/i).filter(Boolean).join('-');
  return `${screen.name}-${page || 'home'}`;
}

function savePicture(name, picture) {
  fs.writeFileSync(path.join(pictureFolder, name + '.png'), picture);
}

function describe(address, screen, name, problems) {
  const title = `\n${address} on a ${screen.name}: co-driver/pictures/${name}.png`;
  const lines = problems.length > 0 ? problems.map(problem => '   🟡 ' + problem) : ['   Nothing sticks out.'];
  return [title, ...lines].join('\n');
}

function stop(message) {
  console.error(message);
  process.exit(1);
}
