const key = "del-v1";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll([
          "/",
          "/manifest.json",
          "/hero.jpg",
          "/mark.svg",
          "/avatar.jpg",
          ...Array.from({ length: 4 }, (_, i) => "/a" + i + ".jpg"),
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        Promise.all(
          e.data
            .filter((x) => x.startsWith(location.origin + "/_next/static/"))
            .map((x) => c.add(x).catch(() => {})),
        ),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  let r = e.request;
  if (
    r.method !== "GET" ||
    !r.url.startsWith(location.origin + "/") ||
    r.url.includes("/api/")
  )
    return;
  e.respondWith(
    fetch(r)
      .then(async (res) => {
        if (res.ok && !r.url.includes("?")) {
          const c = await caches.open(key);
          await c.put(r, res.clone());
        }
        return res;
      })
      .catch(() => caches.match(r)),
  );
});
