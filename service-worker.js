const CACHE_NAME = "rage-ctrl-generator-v31";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js?v=31",
  "./manifest.webmanifest",
  "./assets/postare-rage-template.png",
  "./assets/fonts/GeistMono-Bold.ttf",
  "./assets/fonts/BebasNeue-Regular.ttf",
  "./icons/icon.svg",
  "./icons/apple-touch-icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
