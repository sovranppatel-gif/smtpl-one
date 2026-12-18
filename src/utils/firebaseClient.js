import { getApp, getApps, initializeApp } from "firebase/app";
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
  onMessage,
} from "firebase/messaging";

const DEVICE_ID_STORAGE_KEY = "smt_notification_device_id";
const FCM_TOKEN_STORAGE_KEY = "smt_notification_fcm_token";

export function getFirebaseWebConfig() {
  const pushFlagRaw = import.meta.env.VITE_ENABLE_PUSH_NOTIFICATIONS;
  const pushEnabled =
    pushFlagRaw === undefined
      ? true
      : String(pushFlagRaw).trim().toLowerCase() !== "false";

  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || "",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || "",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || "",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || "",
    messagingSenderId:
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
    appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || "",
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || "",
  };

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim() || "";

  const configured = Boolean(
    config.apiKey &&
      config.projectId &&
      config.messagingSenderId &&
      config.appId
  );

  return {
    config,
    vapidKey,
    pushEnabled,
    configured,
    fcmWebReady: Boolean(pushEnabled && configured && vapidKey),
  };
}

export function getBrowserNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return window.Notification.permission || "default";
}

export async function checkPushMessagingSupport() {
  const webCfg = getFirebaseWebConfig();
  if (!webCfg.pushEnabled) {
    return {
      supported: false,
      configured: webCfg.configured,
      fcmWebReady: false,
      reason: "Push notifications are disabled by configuration.",
    };
  }
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    return {
      supported: false,
      configured: webCfg.configured,
      fcmWebReady: webCfg.fcmWebReady,
      reason: "This browser does not support Web Push / Service Worker notifications.",
    };
  }
  if (!window.isSecureContext && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
    return {
      supported: false,
      configured: webCfg.configured,
      fcmWebReady: webCfg.fcmWebReady,
      reason: "Push notifications require HTTPS (or localhost during development).",
    };
  }
  try {
    const firebaseOk = await isMessagingSupported();
    if (!firebaseOk) {
      return {
        supported: false,
        configured: webCfg.configured,
        fcmWebReady: webCfg.fcmWebReady,
        reason: "Firebase Messaging is not supported in this browser environment.",
      };
    }
  } catch {
    return {
      supported: false,
      configured: webCfg.configured,
      fcmWebReady: webCfg.fcmWebReady,
      reason: "Unable to verify Firebase Messaging compatibility.",
    };
  }

  return {
    supported: true,
    configured: webCfg.configured,
    fcmWebReady: webCfg.fcmWebReady,
    reason: webCfg.fcmWebReady
      ? ""
      : "Firebase Web configuration or VAPID key is missing in frontend environment variables.",
  };
}

export function getOrInitFirebaseApp() {
  const { config, configured } = getFirebaseWebConfig();
  if (!configured) return null;
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(config);
}

export async function getFirebaseMessagingInstance() {
  const support = await checkPushMessagingSupport();
  if (!support.supported || !support.fcmWebReady) return null;
  const app = getOrInitFirebaseApp();
  if (!app) return null;
  try {
    return getMessaging(app);
  } catch {
    return null;
  }
}

export function getOrCreateDeviceId() {
  if (typeof window === "undefined") return "";
  try {
    let existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (!existing) {
      existing =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return "";
  }
}

export function getStoredFcmToken() {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(FCM_TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredFcmToken(token) {
  if (typeof window === "undefined") return;
  try {
    if (token) localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function detectBrowserMetadata() {
  if (typeof navigator === "undefined") {
    return { deviceType: "web", browser: "Unknown", platform: "Unknown" };
  }
  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("Chrome/")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome")) browser = "Safari";

  const platform = navigator.platform || "Web";
  const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
  const deviceType = /Android/i.test(ua)
    ? "android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "ios"
      : isMobile
        ? "unknown"
        : "web";

  return { deviceType, browser, platform };
}

async function waitForServiceWorkerReady(registration, timeoutMs = 8000) {
  if (!registration) {
    throw new Error("Push service worker registration failed.");
  }
  if (registration.active && registration.active.state === "activated") {
    return registration;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, res) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (err) reject(err);
      else resolve(res);
    };

    const timer = window.setTimeout(() => {
      finish(
        new Error(
          "Push service worker took too long to activate. Reload the page and verify service workers are allowed."
        )
      );
    }, timeoutMs);

    const watchWorker = (worker) => {
      if (!worker) return;
      if (worker.state === "activated") {
        finish(null, registration);
        return;
      }
      if (worker.state === "redundant") {
        finish(
          new Error(
            "Push service worker failed to install cleanly. Clear site data or check browser console."
          )
        );
        return;
      }
      worker.addEventListener("statechange", () => {
        if (worker.state === "activated" || registration.active?.state === "activated") {
          finish(null, registration);
        } else if (worker.state === "redundant") {
          finish(
            new Error(
              "Push service worker became redundant during activation."
            )
          );
        }
      });
    };

    watchWorker(registration.installing || registration.waiting || registration.active);

    navigator.serviceWorker.ready
      .then((readyReg) => {
        if (readyReg?.active) finish(null, readyReg);
      })
      .catch((err) => finish(err));
  });
}

function normalizeFirebasePushError(err) {
  const code = String(err?.code || "").trim();
  const msg = String(err?.message || "Unable to enable push notifications.");
  if (code === "messaging/permission-blocked") {
    return new Error(
      "Notifications are blocked by your browser. Click the site settings icon beside the URL bar, set Notifications to Allow, and reload."
    );
  }
  if (
    code === "messaging/invalid-vapid-key" ||
    /applicationServerKey|vapid/i.test(msg)
  ) {
    return new Error(
      "Invalid Web Push VAPID public key configuration. Verify VITE_FIREBASE_VAPID_KEY matches Firebase Cloud Messaging Web Push certificates."
    );
  }
  if (code === "messaging/token-subscribe-failed" || /push service error|registration failed|push service not available/i.test(msg)) {
    return new Error(
      "Browser push subscription failed. Web Push is unavailable in Incognito/Guest windows; open in a regular Chrome profile and ensure fcm.googleapis.com & Chrome Windows notifications are allowed."
    );
  }
  if (code === "messaging/failed-service-worker-registration") {
    return new Error(
      "Could not register /firebase-messaging-sw.js. Ensure the site is served on HTTPS or localhost and service workers are enabled."
    );
  }
  return new Error(msg);
}

export async function registerPushServiceWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    throw new Error("Service workers are not supported in this browser.");
  }
  let registration;
  try {
    registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
      { scope: "/" }
    );
  } catch (err) {
    throw new Error(
      err?.message || "Failed to register Firebase push service worker."
    );
  }
  registration.update().catch(() => {});
  return waitForServiceWorkerReady(registration);
}

async function fetchRegisteredDeviceToken() {
  const registration = await registerPushServiceWorker();
  const messaging = await getFirebaseMessagingInstance();
  if (!messaging) {
    throw new Error("Unable to initialize Firebase Messaging.");
  }

  const { vapidKey } = getFirebaseWebConfig();
  let fcmToken = "";
  let timeoutId;
  try {
    const tokenPromise = getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = window.setTimeout(() => {
        reject(
          new Error(
            "Timed out waiting for Chrome Push Service (fcm.googleapis.com / GCM). Make sure you are in a regular (non-Incognito) Chrome window with internet access and browser notifications enabled."
          )
        );
      }, 15000);
    });
    fcmToken = await Promise.race([tokenPromise, timeoutPromise]);
  } catch (err) {
    throw normalizeFirebasePushError(err);
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!fcmToken) {
    throw new Error("Firebase did not return a push token for this browser.");
  }

  setStoredFcmToken(fcmToken);
  return {
    token: fcmToken,
    deviceId: getOrCreateDeviceId(),
    ...detectBrowserMetadata(),
  };
}

export async function syncGrantedFcmToken() {
  const support = await checkPushMessagingSupport();
  if (!support.supported || !support.fcmWebReady) return null;
  if (getBrowserNotificationPermission() !== "granted") return null;
  return fetchRegisteredDeviceToken();
}

export async function requestPermissionAndFetchFcmToken() {
  const support = await checkPushMessagingSupport();
  if (!support.supported) {
    throw new Error(support.reason || "Push notifications are not supported on this browser.");
  }
  if (!support.fcmWebReady) {
    throw new Error(
      "Firebase Web Messaging is not configured yet (add VITE_FIREBASE_* and VITE_FIREBASE_VAPID_KEY)."
    );
  }

  let permission = window.Notification.permission;
  if (permission !== "granted") {
    permission = await window.Notification.requestPermission();
  }
  if (permission === "denied") {
    throw new Error(
      "Notifications are blocked by your browser. Open site settings beside the URL bar, set Notifications to Allow, and reload."
    );
  }
  if (permission !== "granted") {
    throw new Error("Notification permission was dismissed.");
  }

  return fetchRegisteredDeviceToken();
}

export async function revokeLocalFcmToken() {
  const token = getStoredFcmToken();
  try {
    const messaging = await getFirebaseMessagingInstance();
    if (messaging) {
      await deleteToken(messaging).catch(() => {});
    }
  } finally {
    setStoredFcmToken("");
  }
  return token;
}

export async function subscribeForegroundPushMessages(handler) {
  const messaging = await getFirebaseMessagingInstance();
  if (!messaging || typeof handler !== "function") {
    return () => {};
  }
  return onMessage(messaging, (payload) => {
    handler(payload);
  });
}
