// Lets the phone open the app's pages even with a weak connection.
// Pages and styles: try the internet first, and use the saved copy only if it fails.
// Anything under /api/ is never saved, so people never see old parcel information.

const CACHE_NAME = 'pahuncha-shell-v3';
const FILES_TO_KEEP = [
  '/', '/shop', '/rider', '/track.html', '/styles.css', '/common.js',
  '/login.js', '/shop.js', '/shop-cards.js', '/shop-staff.js',
  '/rider.js', '/track.js', '/street.js', '/tabs.js', '/dialog.js',
  '/icon-192.png', '/fonts/google-sans-flex.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_KEEP)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))),
    ),
  );
  self.clients.claim();
});

async function answerWithInternetFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const freshAnswer = await fetch(request);
    if (freshAnswer.ok) {
      cache.put(request, freshAnswer.clone());
    }
    return freshAnswer;
  } catch {
    const savedAnswer = await cache.match(request);
    if (savedAnswer) {
      return savedAnswer;
    }
    // A customer's tracking link uses the same page for every parcel.
    if (new URL(request.url).pathname.startsWith('/t/')) {
      return cache.match('/track.html');
    }
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const isOurFile = url.origin === self.location.origin && !url.pathname.startsWith('/api/');
  if (event.request.method === 'GET' && isOurFile) {
    event.respondWith(answerWithInternetFirst(event.request));
  }
});
