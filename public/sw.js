// Self-unregistering cleanup worker so browsers stop requesting stale localhost service workers
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", async () => {
  try {
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: "window" });
    for (const client of clients) {
      client.navigate(client.url);
    }
  } catch {
    // ignore
  }
});
