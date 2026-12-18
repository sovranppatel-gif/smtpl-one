import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkPushMessagingSupport,
  getBrowserNotificationPermission,
  getFirebaseWebConfig,
  getStoredFcmToken,
  requestPermissionAndFetchFcmToken,
  revokeLocalFcmToken,
  subscribeForegroundPushMessages,
  syncGrantedFcmToken,
} from "../utils/firebaseClient.js";
import {
  getNotificationPreferences,
  registerNotificationDevice,
  sendDevTestPushNotification,
  unregisterCurrentNotificationDevice,
  updateNotificationPreferences,
} from "../utils/portalAuthApi.js";

/**
 * Reusable hook to inspect browser push compatibility, request explicit notification
 * permission after authentication, manage device token registration, and sync preferences.
 */
export function usePushNotifications({
  authMode = "portal",
  portalRole = "",
  userId = "",
  enabled = true,
} = {}) {
  const [support, setSupport] = useState({
    supported: false,
    configured: false,
    fcmWebReady: false,
    reason: "",
  });
  const [permission, setPermission] = useState(getBrowserNotificationPermission());
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    inAppNotifications: true,
    pushNotifications: true,
    securityAlerts: true,
    marketingUpdates: false,
  });
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [activeDevicesCount, setActiveDevicesCount] = useState(0);
  const [lastRegisteredAt, setLastRegisteredAt] = useState(null);
  const [lastSuccessfulDeliveryAt, setLastSuccessfulDeliveryAt] = useState(null);
  const [currentDeviceTokenPresent, setCurrentDeviceTokenPresent] = useState(() =>
    Boolean(getStoredFcmToken())
  );
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [lastForegroundMessage, setLastForegroundMessage] = useState(null);
  const silentSyncKeyRef = useRef("");

  const webConfig = getFirebaseWebConfig();
  const isAdmin = authMode === "master-admin";
  const apiOpts = { useMasterAdmin: isAdmin, portalRole };

  const refreshStatus = useCallback(async () => {
    const sup = await checkPushMessagingSupport();
    setSupport(sup);
    setPermission(getBrowserNotificationPermission());
    setCurrentDeviceTokenPresent(Boolean(getStoredFcmToken()));

    if (!enabled) return;
    try {
      const data = await getNotificationPreferences(apiOpts);
      if (data?.preferences) setPreferences(data.preferences);
      setActiveDevicesCount(data?.activeDevicesCount || 0);
      setLastRegisteredAt(data?.lastRegisteredAt || null);
      setLastSuccessfulDeliveryAt(data?.lastSuccessfulDeliveryAt || null);
      setPrefsLoaded(true);
    } catch {
      // ignore initial preference fetch failures while offline
    }
  }, [enabled, isAdmin, portalRole]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Silently re-register browser token after refresh or re-login ONLY if permission was already granted and push pref is on
  useEffect(() => {
    if (
      !enabled ||
      !prefsLoaded ||
      !support.supported ||
      !support.fcmWebReady ||
      permission !== "granted" ||
      preferences.pushNotifications === false
    ) {
      return;
    }

    const syncKey = `${authMode}:${portalRole || "default"}:${userId || "anon"}`;
    const needsRegistration = !currentDeviceTokenPresent || activeDevicesCount === 0;
    if (!needsRegistration || silentSyncKeyRef.current === syncKey) {
      return;
    }

    silentSyncKeyRef.current = syncKey;
    let active = true;
    syncGrantedFcmToken()
      .then(async (deviceInfo) => {
        if (!active || !deviceInfo) return;
        const regRes = await registerNotificationDevice(deviceInfo, apiOpts);
        if (!active) return;
        setCurrentDeviceTokenPresent(true);
        setActiveDevicesCount((c) => Math.max(1, c));
        if (regRes?.device?.lastSeenAt) {
          setLastRegisteredAt(regRes.device.lastSeenAt);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Unable to synchronize browser push registration.");
        }
      });

    return () => {
      active = false;
    };
  }, [
    activeDevicesCount,
    authMode,
    currentDeviceTokenPresent,
    enabled,
    isAdmin,
    permission,
    portalRole,
    preferences.pushNotifications,
    prefsLoaded,
    support.fcmWebReady,
    support.supported,
    userId,
  ]);

  useEffect(() => {
    if (!enabled || permission !== "granted") return undefined;
    let unsubscribe = () => {};
    let mounted = true;
    subscribeForegroundPushMessages((payload) => {
      if (!mounted) return;
      const incomingRole = payload?.data?.recipientRole || "";
      if (!isAdmin && portalRole && incomingRole && incomingRole !== portalRole) {
        return;
      }
      const msg = {
        receivedAt: Date.now(),
        title:
          payload?.notification?.title ||
          payload?.data?.title ||
          "New Notification",
        body:
          payload?.notification?.body ||
          payload?.data?.body ||
          "Open notifications to view details.",
        actionUrl: payload?.data?.actionUrl || "",
        recipientRole: incomingRole,
      };
      setLastForegroundMessage(msg);
      try {
        window.dispatchEvent(new CustomEvent("smt:push-received", { detail: msg }));
      } catch {
        // ignore CustomEvent failures
      }
    })
      .then((unsub) => {
        if (mounted) unsubscribe = unsub;
        else if (typeof unsub === "function") unsub();
      })
      .catch(() => {});

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [enabled, isAdmin, permission, portalRole]);

  const enablePush = useCallback(async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const deviceInfo = await requestPermissionAndFetchFcmToken();
      await registerNotificationDevice(deviceInfo, apiOpts);
      setPermission("granted");
      setCurrentDeviceTokenPresent(true);
      await refreshStatus();
      setNotice("Browser & desktop push notifications are active for this account.");
      return true;
    } catch (err) {
      setPermission(getBrowserNotificationPermission());
      setError(err?.message || "Unable to enable push notifications.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [isAdmin, portalRole, refreshStatus]);

  const disablePush = useCallback(async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const token = await revokeLocalFcmToken();
      if (token) {
        await unregisterCurrentNotificationDevice({ token }, apiOpts).catch(
          () => {}
        );
      }
      await updateNotificationPreferences(
        { pushNotifications: false },
        apiOpts
      ).catch(() => {});
      setCurrentDeviceTokenPresent(false);
      await refreshStatus();
      setNotice("Push notifications disabled on this browser device.");
      return true;
    } catch (err) {
      setError(err?.message || "Unable to disable push notifications.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [isAdmin, portalRole, refreshStatus]);

  const savePreferences = useCallback(
    async (partialPrefs) => {
      setBusy(true);
      setError("");
      setNotice("");
      try {
        const res = await updateNotificationPreferences(partialPrefs, apiOpts);
        if (res?.preferences) setPreferences(res.preferences);
        setNotice("Notification preferences saved.");
        return true;
      } catch (err) {
        setError(err?.message || "Failed to update notification preferences.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [isAdmin, portalRole]
  );

  const sendTestPush = useCallback(
    async (payload = {}) => {
      setTesting(true);
      setError("");
      setNotice("");
      setTestResult(null);
      try {
        const res = await sendDevTestPushNotification(payload, apiOpts);
        setTestResult(res);
        if (res.pushStatus === "ACCEPTED") {
          setNotice(
            "Test notification delivered to Firebase FCM. Check your toast/notification banner."
          );
        } else {
          setNotice(res.message || "In-app notification recorded.");
        }
        await refreshStatus();
        return res;
      } catch (err) {
        setError(err?.message || "Failed to send test notification.");
        return null;
      } finally {
        setTesting(false);
      }
    },
    [isAdmin, portalRole, refreshStatus]
  );

  const registrationStatusLabel = !support.supported
    ? "Browser Unsupported"
    : !support.fcmWebReady
      ? "Firebase Config Missing"
      : permission === "denied"
        ? "Blocked in Browser"
        : currentDeviceTokenPresent && permission === "granted" && activeDevicesCount > 0
          ? "Registered & Active"
          : permission === "granted"
            ? "Permission Granted (Device Not Synced)"
            : "Not Enabled Yet";

  return {
    webConfig,
    support,
    permission,
    preferences,
    activeDevicesCount,
    currentDeviceTokenPresent,
    lastRegisteredAt,
    lastSuccessfulDeliveryAt,
    registrationStatusLabel,
    busy,
    testing,
    error,
    notice,
    testResult,
    lastForegroundMessage,
    enablePush,
    disablePush,
    savePreferences,
    sendTestPush,
    refreshStatus,
    clearMessages: () => {
      setError("");
      setNotice("");
      setTestResult(null);
    },
  };
}
