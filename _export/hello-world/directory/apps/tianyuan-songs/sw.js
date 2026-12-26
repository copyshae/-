/* 天圓文化歌曲 */
const CACHE = "tianyuan-songs-v10";
const ASSETS = [
  "./",
  "./index.html",
  "./share.html",
  "./manifest.json",
  "./catalog.json",
  "./player.js",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./desktop/index.html",
  "./simple/index.html"
];

function driveIdFromUrl(url) {
  const m = url.pathname.match(/\/drive-media\/([A-Za-z0-9_-]+)$/);
  return m ? m[1] : "";
}

async function proxyDriveMedia(req, fileId) {
  const headers = new Headers();
  const range = req.headers.get("Range");
  if (range) headers.set("Range", range);
  const upstream = await fetch(
    "https://drive.usercontent.google.com/download?id=" + fileId + "&export=download&confirm=t",
    { headers, redirect: "follow" }
  );
  const out = new Headers();
  ["content-type", "content-length", "content-range", "accept-ranges"].forEach((name) => {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  });
  if (!out.has("content-type")) out.set("content-type", "video/mp4");
  if (!out.has("accept-ranges")) out.set("accept-ranges", "bytes");
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("tianyuan-songs-") && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const fileId = driveIdFromUrl(url);
  if (fileId) {
    event.respondWith(proxyDriveMedia(req, fileId).catch(() => fetch(req)));
    return;
  }
  if (url.origin !== location.origin) return;
  if (/catalog\.json$/i.test(url.pathname) || /player\.js$/i.test(url.pathname) || /index\.html$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      const live = fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => cached);
      return cached || live;
    })
  );
});
