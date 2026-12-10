/* Undefined Athletics: notification delivery when the PWA is not open. */
self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const title = typeof payload.title === "string" ? payload.title.slice(0, 160) : "Undefined Athletics";
  const body = typeof payload.body === "string" ? payload.body.slice(0, 240) : "Yeni bildirimin var.";
  const tab = typeof payload.url === "string" && /^\/dashboard#(overview|athletes|training|nutrition|formcheck|progress|game|messages|notifications|coaching|appointments|shop|profile)$/.test(payload.url)
    ? payload.url : "/dashboard#notifications";
  const tag = typeof payload.tag === "string" ? payload.tag : "undefined-notification";
  event.waitUntil(self.registration.showNotification(title, {
    body, icon:"/icon.svg", badge:"/icon.svg", tag, data:{url:tab}, renotify:false
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const dest = new URL(event.notification.data?.url || "/dashboard#notifications", self.location.origin).href;
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for (const client of clientsList) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.navigate(dest);
        return client.focus();
      }
    }
    return self.clients.openWindow(dest);
  })());
});
