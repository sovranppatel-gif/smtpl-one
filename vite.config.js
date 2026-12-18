import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function buildFirebaseMessagingSwSource(env) {
  const pushEnabled =
    String(env.VITE_ENABLE_PUSH_NOTIFICATIONS ?? "true").toLowerCase() !== "false";

  const firebaseWebConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY || "",
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "",
    projectId: env.VITE_FIREBASE_PROJECT_ID || "",
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: env.VITE_FIREBASE_APP_ID || "",
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || "",
  };

  const isConfigured = Boolean(
    pushEnabled &&
      firebaseWebConfig.apiKey &&
      firebaseWebConfig.projectId &&
      firebaseWebConfig.messagingSenderId &&
      firebaseWebConfig.appId
  );

  return `/* Generated at build/dev time by vite.config.js — contains public Firebase Web SDK configuration only */
const SMT_PUSH_CONFIG = ${JSON.stringify(firebaseWebConfig)};
const SMT_PUSH_ENABLED = ${JSON.stringify(isConfigured)};

const ALLOWED_NOTIFICATION_PREFIXES = [
  "/freelancer/",
  "/client/",
  "/master-admin",
  "/notifications",
  "/services/",
];

function sanitizeTargetRoute(rawUrl) {
  const candidate = String(rawUrl || "").trim();
  if (!candidate || candidate.startsWith("//") || /^[a-z]+:/i.test(candidate)) {
    return "/";
  }
  const normalized = candidate.startsWith("/") ? candidate : "/" + candidate;
  const ok = ALLOWED_NOTIFICATION_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(prefix)
  );
  return ok ? normalized : "/";
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

if (SMT_PUSH_ENABLED) {
  importScripts("https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js");

  if (typeof firebase !== "undefined" && !firebase.apps.length) {
    firebase.initializeApp(SMT_PUSH_CONFIG);
  }

  if (typeof firebase !== "undefined" && firebase.messaging) {
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      // If FCM SDK already auto-displayed a top-level notification payload, skip duplicate display.
      if (payload && payload.notification && payload.notification.title) {
        return undefined;
      }

      const data = payload && payload.data ? payload.data : {};
      const title = data.title || "Scholars Mediatech";
      const body =
        data.body || "Open your dashboard to view this update.";
      const actionUrl = sanitizeTargetRoute(data.actionUrl || "/client/notifications");
      const tag = data.notificationId || data.type || "smt-push-notification";

      return self.registration.showNotification(title, {
        body,
        icon: "/favicon.png",
        badge: "/favicon.png",
        tag,
        renotify: true,
        data: { actionUrl, recipientRole: data.recipientRole || "" },
      });
    });
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawData = (event.notification && event.notification.data) || {};
  const fallbackFcmUrl =
    rawData.FCM_MSG && rawData.FCM_MSG.data && rawData.FCM_MSG.data.actionUrl;
  const targetPath = sanitizeTargetRoute(rawData.actionUrl || fallbackFcmUrl || "/");
  const fullUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.startsWith(self.location.origin) && "focus" in client) {
            return client.focus().then((focused) => {
              if (focused && "postMessage" in focused) {
                try {
                  focused.postMessage({
                    type: "SMT_NOTIFICATION_CLICK",
                    actionUrl: targetPath,
                  });
                } catch {
                  // ignore postMessage errors
                }
              }
              if (focused && "navigate" in focused) {
                return focused.navigate(fullUrl).catch(() => focused);
              }
              return focused;
            });
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(fullUrl);
        }
        return null;
      })
  );
});
`;
}

function firebaseMessagingSwPlugin() {
  let resolvedEnv = {};
  return {
    name: "smt-firebase-messaging-sw",
    configResolved(config) {
      resolvedEnv = loadEnv(config.mode, config.root, "VITE_");
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const reqPath = String(req.url || "").split("?")[0];
        if (reqPath === "/firebase-messaging-sw.js") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.setHeader("Service-Worker-Allowed", "/");
          res.setHeader("Cache-Control", "no-store");
          res.end(buildFirebaseMessagingSwSource(resolvedEnv));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "firebase-messaging-sw.js",
        source: buildFirebaseMessagingSwSource(resolvedEnv),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), firebaseMessagingSwPlugin()],
  server: {
    host: true,
    port: 5500,
    strictPort: false,
  },
});
