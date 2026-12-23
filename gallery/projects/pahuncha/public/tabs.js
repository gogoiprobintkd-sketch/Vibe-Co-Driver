// The menu of the shop page. The address decides which part is open: /shop#riders shows the riders.

const FIRST_TAB = 'deliveries';
const pages = [...document.querySelectorAll('.tab-page')];
const links = [...document.querySelectorAll('.tabs a')];

function showChosenTab() {
  const wanted = window.location.hash.slice(1);
  const chosen = pages.some((page) => page.dataset.tab === wanted) ? wanted : FIRST_TAB;
  for (const page of pages) {
    page.hidden = page.dataset.tab !== chosen;
  }
  for (const link of links) {
    if (link.getAttribute('href') === `#${chosen}`) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
  window.scrollTo(0, 0);
}

export function startTabs() {
  window.addEventListener('hashchange', showChosenTab);
  showChosenTab();
}
