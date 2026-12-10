import { useCallback, useEffect, useState } from "react";
import {
  checkPushMessagingSupport,
  getBrowserNotificationPermission,
  getFirebaseWebConfig,
  getStoredFcmToken,
  requestPermissionAndFetchFcmToken,
  revokeLocalFcmToken,
  subscribeForegroundPushMessages,
} from "../utils/firebaseClient.js";
import {
  getNotificationPreferences,
  registerNotificationDevice,
  unregisterCurrentNotificationDevice,
  updateNotificationPreferences,
} from "../utils/portalAuthApi.js";

/**
 * Reusable hook to inspect browser push compatibility, request explicit notification
 * permission after authentication, manage device token registration, and sync preferences.
 */
export function usePushNotifications({ authMode = "portal", enabled = true } = {}) {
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
  const [activeDevicesCount, setActiveDevicesCount] = useState(0);
  const [currentDeviceTokenPresent, setCurrentDeviceTokenPresent] = useState(() =>
    Boolean(getStoredFcmToken())
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastForegroundMessage, setLastForegroundMessage] = useState(null);

  const webConfig = getFirebaseWebConfig();
  const isAdmin = authMode === "master-admin";

  const refreshStatus = useCallback(async () => {
    const sup = await checkPushMessagingSupport();
    setSupport(sup);
    setPermission(getBrowserNotificationPermission());
    setCurrentDeviceTokenPresent(Boolean(getStoredFcmToken()));

    if (!enabled) return;
    try {
      const data = await getNotificationPreferences({ useMasterAdmin: isAdmin });
      if (data?.preferences) setPreferences(data.preferences);
      setActiveDevicesCount(data?.activeDevicesCount || 0);
    } catch {
      // ignore initial preference fetch failures while offline
    }
  }, [enabled, isAdmin]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    if (!enabled || permission !== "granted") return undefined;
    let unsubscribe = () => {};
    let mounted = true;
    subscribeForegroundPushMessages((payload) => {
      if (!mounted) return;
      setLastForegroundMessage({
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
      });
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
  }, [enabled, permission]);

  const enablePush = useCallback(async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const deviceInfo = await requestPermissionAndFetchFcmToken();
      await registerNotificationDevice(deviceInfo, { useMasterAdmin: isAdmin });
      setPermission("granted");
      setCurrentDeviceTokenPresent(true);
      await refreshStatus();
      setNotice("Push notifications are enabled for this browser.");
      return true;
    } catch (err) {
      setPermission(getBrowserNotificationPermission());
      setError(err?.message || "Unable to enable push notifications.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [isAdmin, refreshStatus]);

  const disablePush = useCallback(async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const token = await revokeLocalFcmToken();
      if (token) {
        await unregisterCurrentNotificationDevice(
          { token },
          { useMasterAdmin: isAdmin }
        ).catch(() => {});
      }
      await updateNotificationPreferences(
        { pushNotifications: false },
        { useMasterAdmin: isAdmin }
      ).catch(() => {});
      setCurrentDeviceTokenPresent(false);
      await refreshStatus();
      setNotice("Push notifications disabled on this device.");
      return true;
    } catch (err) {
      setError(err?.message || "Unable to disable push notifications.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [isAdmin, refreshStatus]);

  const savePreferences = useCallback(
    async (partialPrefs) => {
      setBusy(true);
      setError("");
      setNotice("");
      try {
        const res = await updateNotificationPreferences(partialPrefs, {
          useMasterAdmin: isAdmin,
        });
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
    [isAdmin]
  );

  return {
    webConfig,
    support,
    permission,
    preferences,
    activeDevicesCount,
    currentDeviceTokenPresent,
    busy,
    error,
    notice,
    lastForegroundMessage,
    enablePush,
    disablePush,
    savePreferences,
    refreshStatus,
    clearMessages: () => {
      setError("");
      setNotice("");
    },
  };
}
