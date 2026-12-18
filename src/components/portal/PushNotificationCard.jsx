import React from "react";
import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { usePushNotifications } from "../../hooks/usePushNotifications.js";

function formatTimestamp(iso) {
  if (!iso) return "Not registered yet";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(iso);
  }
}

function getPermissionLabel(permission) {
  if (permission === "granted") return "Allowed";
  if (permission === "denied") return "Blocked in Browser";
  if (permission === "unsupported") return "Unsupported Browser";
  return "Not Enabled Yet";
}

export default function PushNotificationCard({
  user,
  role = "client",
  compact = false,
  onPushEvent,
}) {
  const {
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
    enablePush,
    disablePush,
    sendTestPush,
    refreshStatus,
  } = usePushNotifications({
    authMode: "portal",
    portalRole: role,
    userId: user?.id || "",
    enabled: Boolean(user?.id),
  });

  const isDeviceActive =
    currentDeviceTokenPresent &&
    permission === "granted" &&
    activeDevicesCount > 0;

  const isDevMode = import.meta.env.DEV;
  const permissionLabel = getPermissionLabel(permission);

  const handleTestClick = async () => {
    const res = await sendTestPush({
      actionUrl: role === "client" ? "/client/notifications" : "/freelancer/notifications",
    });
    if (res && typeof onPushEvent === "function") {
      onPushEvent(res);
    }
  };

  return (
    <div
      className={`rounded-xl border border-[#e2d2ae] bg-white shadow-sm ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff8e9] text-[#8c5e0f]">
              <BellRing size={16} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#092754]">
                Browser &amp; Desktop Push Notifications
              </h3>
              <p className="text-xs text-[#455168]">
                Permission: <strong className="text-[#092754]">{permissionLabel}</strong>{" "}
                · Status: <strong className="text-[#092754]">{registrationStatusLabel}</strong>
              </p>
            </div>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
            isDeviceActive
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : permission === "denied"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-[#e2d2ae] bg-[#fff8e9] text-[#8c5e0f]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isDeviceActive
                ? "bg-emerald-500"
                : permission === "denied"
                  ? "bg-amber-500"
                  : "bg-[#c28b22]"
            }`}
          />
          {isDeviceActive ? "Connected" : "Inactive"}
        </span>
      </div>

      {!support.supported || !support.fcmWebReady ? (
        <div className="mt-3 rounded-lg border border-[#ede1c6] bg-[#fff8e9] p-3 text-xs text-[#455168]">
          {support.reason ||
            "Web Push is currently unavailable in this browser; in-app notifications continue via MongoDB."}
        </div>
      ) : permission === "denied" ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
          <p className="flex items-center gap-1.5 font-bold">
            <ShieldAlert size={14} /> Browser Notifications Are Blocked
          </p>
          <p className="mt-1">
            To enable desktop alerts in Chrome: click the site settings icon in
            the address bar, set <strong>Notifications</strong> to{" "}
            <strong>Allow</strong>, ensure Chrome is allowed in Windows
            Notifications settings, then reload this page.
          </p>
        </div>
      ) : !compact ? (
        <p className="mt-3 text-xs leading-relaxed text-[#455168]">
          Receive instant Windows/Chrome desktop alerts for account updates,
          enquiry progress, and future marketplace messages.
        </p>
      ) : null}

      <div className="mt-3 grid gap-2 rounded-lg border border-[#f0e6d2] bg-[#fffdf8] p-3 text-[11px] text-[#455168] sm:grid-cols-3">
        <div>
          <span className="block font-semibold uppercase tracking-wide text-[#8c5e0f]">
            Active Devices
          </span>
          <span className="mt-0.5 block font-bold text-[#092754]">
            {activeDevicesCount} registered
          </span>
        </div>
        <div>
          <span className="block font-semibold uppercase tracking-wide text-[#8c5e0f]">
            Last Registered
          </span>
          <span className="mt-0.5 block font-bold text-[#092754]">
            {formatTimestamp(lastRegisteredAt)}
          </span>
        </div>
        <div>
          <span className="block font-semibold uppercase tracking-wide text-[#8c5e0f]">
            Last Push Delivery
          </span>
          <span className="mt-0.5 block font-bold text-[#092754]">
            {lastSuccessfulDeliveryAt
              ? formatTimestamp(lastSuccessfulDeliveryAt)
              : "No push sent yet"}
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-[#f0b4b4] bg-[#fef2f2] p-2.5 text-xs text-[#991b1b]"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900"
        >
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {testResult && (
        <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-700">
          <span className="font-bold text-[#092754]">Last Test Result:</span>{" "}
          Push status <strong>{testResult.pushStatus}</strong> · Devices targeted:{" "}
          <strong>{testResult.activeDevicesCount}</strong> · Accepted:{" "}
          <strong>{testResult.pushSuccessCount}</strong>
          {testResult.errorReason ? ` · Error: ${testResult.errorReason}` : ""}
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={
            busy ||
            !support.supported ||
            !support.fcmWebReady ||
            permission === "denied"
          }
          onClick={enablePush}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#092754] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#10376e] disabled:opacity-50"
        >
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Bell size={14} />
          )}
          {isDeviceActive ? "Refresh Device Token" : "Enable Notifications"}
        </button>

        {(currentDeviceTokenPresent || preferences.pushNotifications) && (
          <button
            type="button"
            disabled={busy}
            onClick={disablePush}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#fff8e9] disabled:opacity-50"
          >
            <BellOff size={14} /> Disconnect Device
          </button>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={refreshStatus}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-semibold text-[#455168] transition hover:bg-[#fff8e9] disabled:opacity-50"
        >
          <RefreshCw size={13} /> Sync Status
        </button>

        {isDevMode && (
          <button
            type="button"
            disabled={testing || busy || !isDeviceActive}
            onClick={handleTestClick}
            title={
              isDeviceActive
                ? "Send an authenticated development test push to your active device"
                : "Enable notifications on this browser first"
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#c28b22] bg-[#fff8e9] px-3 py-2 text-xs font-bold text-[#8c5e0f] transition hover:bg-[#f6ead0] disabled:opacity-50"
          >
            {testing ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Send size={13} />
            )}
            Send Test Desktop Push
          </button>
        )}
      </div>
    </div>
  );
}
