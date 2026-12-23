// The Godaam web page. It decides which screen to show: the sign in screen, or the main screens with a menu.
// Each screen lives in its own file named after it.

import { html } from './dom.js';
import { getFromServer, sendToServer, onSessionEnded } from './api.js';
import { showLoginScreen } from './screen-login.js';
import { showTodayScreen } from './screen-today.js';
import { showStockScreen } from './screen-stock.js';
import { showMoveStockScreen } from './screen-move.js';
import { showDeliveriesScreen } from './screen-deliveries.js';
import { showAccountScreen } from './screen-account.js';

const appElement = document.getElementById('app');

const MENU = [
  { id: 'today', label: 'Today', show: showTodayScreen },
  { id: 'stock', label: 'Stock', show: showStockScreen },
  { id: 'move', label: 'In, out', show: showMoveStockScreen },
  { id: 'deliveries', label: 'Coming', show: showDeliveriesScreen },
  { id: 'account', label: 'Account', show: showAccountScreen },
];

const PRACTICE_DATA_WARNING = 'You are looking at practice data. It is not your real shop.';

let session = null;
let openScreenId = '';

function showSignedOut() {
  session = null;
  appElement.className = '';
  appElement.replaceChildren(showLoginScreen(startApp));
}

async function startApp() {
  try {
    session = await getFromServer('/api/me');
  } catch (error) {
    showSignedOut();
    return;
  }
  openScreen(location.hash.slice(1));
}

// details can hold a productId to show first, or a savedText to say that the last step worked.
function openScreen(screenId, details = {}) {
  const menuItem = MENU.find((item) => item.id === screenId) || MENU[0];
  openScreenId = menuItem.id;
  location.hash = menuItem.id;

  const savedNote = details.savedText ? html('p', { class: 'saved', role: 'status' }, details.savedText) : null;
  const screenArea = html('div', {}, html('p', { class: 'loading' }, 'Loading…'));
  const content = html('main', { class: 'content', id: 'content' }, savedNote, screenArea);

  appElement.className = 'shell';
  appElement.replaceChildren(buildTopBar());
  if (session.isDemo) {
    appElement.append(html('p', { class: 'demo-banner' }, PRACTICE_DATA_WARNING));
  }
  appElement.append(content, buildMenu(menuItem.id));
  window.scrollTo(0, 0);

  const refresh = (savedText) => openScreen(menuItem.id, { savedText });
  menuItem.show(screenArea, session.user, { goTo: openScreen, refresh, details });
}

function buildTopBar() {
  const signOut = async () => {
    await sendToServer('/api/logout').catch(() => {});
    showSignedOut();
  };
  const roleWord = session.user.role === 'owner' ? 'Owner' : 'Staff';
  const nameSaysRole = session.user.name.includes(roleWord);
  const whoText = nameSaysRole ? session.user.name : `${session.user.name}, ${roleWord.toLowerCase()}`;
  return html('header', { class: 'top-bar' },
    html('strong', { class: 'brand' }, 'Godaam'),
    html('span', { class: 'who' }, whoText),
    html('button', { class: 'sign-out', onclick: signOut }, 'Sign out'),
  );
}

function buildMenu(activeId) {
  const buttons = MENU.map((item) => html('button', {
    class: item.id === activeId ? 'menu-item active' : 'menu-item',
    'aria-current': item.id === activeId ? 'page' : false,
    onclick: () => openScreen(item.id),
  }, item.label));
  return html('nav', { class: 'menu', 'aria-label': 'Main menu' }, buttons);
}

// The Back button of the phone or browser goes to the screen before.
window.addEventListener('hashchange', () => {
  const wantedId = location.hash.slice(1);
  if (session && wantedId !== openScreenId) {
    openScreen(wantedId);
  }
});

onSessionEnded(showSignedOut);
startApp();
