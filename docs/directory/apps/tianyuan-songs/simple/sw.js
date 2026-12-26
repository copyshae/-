const CACHE = "tianyuan-songs-simple-v10";
const ASSETS = ["./", "./index.html", "./share.html", "../catalog.json", "../player.js"];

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

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("tianyuan-songs-simple-") && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const fileId = driveIdFromUrl(url);
  if (fileId) {
    e.respondWith(proxyDriveMedia(e.request, fileId).catch(() => fetch(e.request)));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request))
  );
});
