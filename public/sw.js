self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : { title: "Buddy Business", body: "새 알림" };
  const title = data.title || "Buddy Business";
  const options = {
    body: data.body || "오늘 미션이 열렸습니다.",
    icon: "/branding/logo.svg",
    badge: "/branding/logo.svg"
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/"));
});
