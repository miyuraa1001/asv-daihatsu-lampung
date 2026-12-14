const CACHE_NAME = 'asv-daihatsu-shell-v10';
const APP_SHELL_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/style.css',
    './js/config.js',
    './js/utils.js',
    './js/dropdown.js',
    './js/auth.js',
    './js/api.js',
    './js/dashboard.js',
    './js/master-assets.js',
    './js/scanner.js',
    './js/opname.js',
    './js/history.js',
    './js/recap.js',
    './js/pwa.js',
    './js/app.js',
    './assets/icons/logo-app.png',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/apple-touch-icon.png',
    './assets/icons/favicon.png',
    './assets/bg-hero.png',
    './assets/ilustrasi-aset.png',
    './assets/bg-card-total.png',
    './assets/bg-card-verifikasi.png',
    './assets/bg-card-belum.png',
    './assets/icon-total-aset.png',
    './assets/icon-terverifikasi.png',
    './assets/icon-belum-scan.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL_ASSETS))
            .catch((err) => console.warn('SW precache warning:', err))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Jangan pernah cache endpoint API agar data opname selalu real-time
    if (url.pathname.startsWith('/api/')) return;

    // Hanya handle aset same-origin dengan strategi Network-First + Cache Fallback
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(req)
                .then((networkRes) => {
                    if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
                        const resClone = networkRes.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
                    }
                    return networkRes;
                })
                .catch(() => caches.match(req))
        );
    }
});
