// Service Worker for offline functionality
const CACHE_NAME = "jimpitan-app-v1.0";
const urlsToCache = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./db.js",
  "./manifest.json",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
  "https://cdn.tailwindcss.com",
];

// Install event - cache resources
self.addEventListener("install", (event) => {
  console.log("🔄 Service Worker installing...");
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("✅ Opened cache");
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log("✅ All resources cached");
        return self.skipWaiting();
      })
      .catch((error) => {
        console.log("❌ Cache installation failed:", error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener("activate", (event) => {
  console.log("🔄 Service Worker activating...");
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log("🗑️ Deleting old cache:", cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log("✅ Service Worker activated");
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener("fetch", (event) => {
  // Skip non-GET requests and external resources
  if (
    event.request.method !== "GET" ||
    event.request.url.startsWith("chrome-extension://") ||
    event.request.url.includes("extension")
  ) {
    return;
  }

  event.respondWith(
    caches
      .match(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        return response || fetch(event.request);
      })
      .catch((error) => {
        console.log("❌ Fetch failed:", error);
        // Fallback untuk halaman utama
        if (event.request.destination === "document") {
          return caches.match("./index.html");
        }
      })
  );
});
