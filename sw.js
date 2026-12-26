/* Retire the previous portfolio's offline worker on its next update.
   This site never registers a worker. Existing installations may still check this URL. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      await self.registration.unregister();
    })(),
  );
});
