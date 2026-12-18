import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../utils/portalAuthApi.js";
import { usePushNotifications } from "../../hooks/usePushNotifications.js";

function formatWhen(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(iso);
  }
}

export default function NotificationsPage({ role = "freelancer" }) {
  const { user, logout } = usePortalAuth(role);
  const isFreelancer = role === "freelancer";
  const roleLabel = isFreelancer ? "Freelancer Portal" : "Client Portal";

  const {
    support,
    permission,
    preferences,
    activeDevicesCount,
    currentDeviceTokenPresent,
    lastRegisteredAt,
    registrationStatusLabel,
    busy: pushBusy,
    testing: pushTesting,
    error: pushError,
    notice: pushNotice,
    testResult,
    enablePush,
    disablePush,
    savePreferences,
    sendTestPush,
  } = usePushNotifications({
    authMode: "portal",
    portalRole: role,
    userId: user?.id || "",
    enabled: Boolean(user?.id),
  });

  const [rows, setRows] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getNotifications({
        page,
        limit: 10,
        unreadOnly,
      });
      setRows(Array.isArray(data.rows) ? data.rows : []);
      setUnreadCount(data.unreadCount || 0);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err?.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handlePush = () => {
      loadNotifications();
    };
    window.addEventListener("smt:push-received", handlePush);
    return () => window.removeEventListener("smt:push-received", handlePush);
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    setBusyId(id);
    try {
      await markNotificationRead(id);
      await loadNotifications();
    } catch (err) {
      setError(err?.message || "Unable to mark notification as read.");
    } finally {
      setBusyId("");
    }
  };

  const handleMarkAll = async () => {
    setBusyId("all");
    try {
      await markAllNotificationsRead();
      await loadNotifications();
    } catch (err) {
      setError(err?.message || "Unable to mark all as read.");
    } finally {
      setBusyId("");
    }
  };

  const isSafeActionPath = (path) => {
    if (!path || typeof path !== "string") return false;
    return isFreelancer
      ? path.startsWith("/freelancer/")
      : path.startsWith("/client/");
  };

  const permissionLabel =
    permission === "granted"
      ? "Allowed"
      : permission === "denied"
        ? "Blocked in Browser"
        : permission === "unsupported"
          ? "Unsupported Browser"
          : "Not Enabled Yet";

  return (
    <PortalDashboardShell
      roleLabel={roleLabel}
      user={user}
      activeSection="Notifications"
      unreadCountOverride={unreadCount}
      onLogout={logout}
    >
      <section className="mx-auto max-w-[960px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
          <div>
            <h1
              className="text-2xl font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Notifications &amp; Preferences
            </h1>
            <p className="mt-1 text-xs text-[#455168]">
              {unreadCount} unread notification{unreadCount === 1 ? "" : "s"} ·{" "}
              {activeDevicesCount} active push device
              {activeDevicesCount === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-3 py-1.5 text-xs font-bold text-[#092754]">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => {
                  setUnreadOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#092754]"
              />
              Unread only
            </label>
            <button
              type="button"
              onClick={loadNotifications}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-white px-3 py-1.5 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={busyId === "all"}
                onClick={handleMarkAll}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#092754] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Browser Push & Preferences Panel */}
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#092754]">
                  <BellRing size={16} className="text-[#8c5e0f]" />
                  Browser Push Notifications
                </h2>
                <p className="mt-1 text-xs text-[#455168]">
                  Permission Status:{" "}
                  <strong className="text-[#092754]">{permissionLabel}</strong>{" "}
                  · Registration:{" "}
                  <strong className="text-[#092754]">{registrationStatusLabel}</strong>
                </p>
                {lastRegisteredAt && (
                  <p className="mt-0.5 text-[11px] text-[#455168]">
                    Last synced: {formatWhen(lastRegisteredAt)}
                  </p>
                )}
              </div>
              <span
                className={`rounded-md border px-2.5 py-0.5 text-[10px] font-bold ${
                  currentDeviceTokenPresent && permission === "granted" && activeDevicesCount > 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-[#e2d2ae] bg-[#fff8e9] text-[#8c5e0f]"
                }`}
              >
                {currentDeviceTokenPresent && permission === "granted" && activeDevicesCount > 0
                  ? "Device Active"
                  : "Inactive"}
              </span>
            </div>

            {!support.supported || !support.fcmWebReady ? (
              <div className="mt-3 rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3 text-xs text-[#455168]">
                {support.reason ||
                  "Web Push is currently unavailable; in-app notifications continue via MongoDB."}
              </div>
            ) : permission === "denied" ? (
              <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                <p className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert size={14} /> Notifications are blocked in your browser
                </p>
                <p className="mt-1">
                  To re-enable: click the lock/tune icon in your browser address bar,
                  set <strong>Notifications</strong> to <strong>Allow</strong>, then
                  reload and click <strong>Enable Push Notifications</strong>.
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-[#455168]">
                Receive instant browser alerts for account verification, profile
                updates, and future enquiry responses. You can disable this anytime.
              </p>
            )}

            {pushError && (
              <p className="mt-3 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-2.5 text-xs text-[#991b1b]">
                {pushError}
              </p>
            )}
            {pushNotice && (
              <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                {pushNotice}
              </p>
            )}
            {testResult && (
              <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-700">
                FCM status: <strong>{testResult.pushStatus}</strong> (accepted{" "}
                {testResult.pushSuccessCount}/{testResult.activeDevicesCount})
                {testResult.errorReason ? ` · ${testResult.errorReason}` : ""}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  pushBusy ||
                  !support.supported ||
                  !support.fcmWebReady ||
                  permission === "denied"
                }
                onClick={enablePush}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white hover:bg-[#10376e] disabled:opacity-50"
              >
                <Bell size={14} />
                {currentDeviceTokenPresent && permission === "granted" && activeDevicesCount > 0
                  ? "Refresh Push Registration"
                  : "Enable Push Notifications"}
              </button>
              {(currentDeviceTokenPresent || preferences.pushNotifications) && (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={disablePush}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-white px-3.5 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9] disabled:opacity-50"
                >
                  <BellOff size={14} /> Disable Push Notifications
                </button>
              )}
              {import.meta.env.DEV && (
                <button
                  type="button"
                  disabled={
                    pushTesting ||
                    pushBusy ||
                    !(currentDeviceTokenPresent && permission === "granted" && activeDevicesCount > 0)
                  }
                  onClick={async () => {
                    await sendTestPush({
                      actionUrl: isFreelancer
                        ? "/freelancer/notifications"
                        : "/client/notifications",
                    });
                    await loadNotifications();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#c28b22] bg-[#fff8e9] px-3 py-2 text-xs font-bold text-[#8c5e0f] hover:bg-[#f6ead0] disabled:opacity-50"
                >
                  Send Test Push
                </button>
              )}
            </div>
          </article>

          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#092754]">
              <SlidersHorizontal size={16} className="text-[#8c5e0f]" />
              Notification Preferences
            </h2>
            <p className="mt-1 text-xs text-[#455168]">
              Choose which notification channels stay active on your account.
            </p>

            <div className="mt-3 space-y-2.5 text-xs">
              {[
                {
                  key: "inAppNotifications",
                  label: "In-App Dashboard Notifications",
                },
                {
                  key: "emailNotifications",
                  label: "Email Updates & Verification Alerts",
                },
                {
                  key: "pushNotifications",
                  label: "Browser Push Notifications (FCM)",
                },
                {
                  key: "securityAlerts",
                  label: "Security & Password Change Alerts",
                },
              ].map((pref) => (
                <label
                  key={pref.key}
                  className="flex cursor-pointer items-center justify-between rounded-md border border-[#ede1c6] bg-[#fff8e9]/60 px-3 py-2.5 font-semibold text-[#092754]"
                >
                  <span>{pref.label}</span>
                  <input
                    type="checkbox"
                    disabled={pushBusy}
                    checked={Boolean(preferences[pref.key])}
                    onChange={(e) =>
                      savePreferences({ [pref.key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#092754]"
                  />
                </label>
              ))}
            </div>
          </article>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="overflow-hidden rounded-md border border-[#e2d2ae] bg-[#fffdf8]">
          {loading ? (
            <p className="p-5 text-center text-sm text-[#455168]">
              Loading notifications…
            </p>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center">
              <Bell
                size={28}
                className="mx-auto text-[#8c5e0f]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-bold text-[#092754]">
                No notifications yet
              </p>
              <p className="mt-1 text-xs text-[#455168]">
                Account, profile, and enquiry activity will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#ede1c6]">
              {rows.map((item) => {
                const isUnread = !item.readAt;
                const targetUrl = item.actionUrl || item.actionPath;
                return (
                  <li
                    key={item._id}
                    className={`flex flex-wrap items-start justify-between gap-3 p-3 sm:p-3 ${
                      isUnread ? "bg-[#fff8e9]/75" : "bg-[#fffdf8]"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {isUnread ? (
                          <span className="h-2.5 w-2.5 rounded-full bg-[#c28b22]" />
                        ) : (
                          <CheckCircle2
                            size={14}
                            className="text-emerald-600"
                          />
                        )}
                        <p className="text-sm font-extrabold text-[#092754]">
                          {item.title}
                        </p>
                        <span className="rounded-md border border-[#e2d2ae] bg-white px-2 py-0.5 text-[10px] font-bold text-[#8c5e0f]">
                          {item.type}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#25334a]">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-[#455168]">
                        {formatWhen(item.createdAt)}
                        {item.resourceRef ? ` · Ref: ${item.resourceRef}` : ""}
                        {item.deliveryStatus?.push &&
                        item.deliveryStatus.push !== "NOT_APPLICABLE"
                          ? ` · Push: ${item.deliveryStatus.push}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isSafeActionPath(targetUrl) && (
                        <Link
                          to={targetUrl}
                          className="inline-flex min-h-[36px] items-center rounded-md border border-[#e2d2ae] bg-white px-3 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
                        >
                          Open
                        </Link>
                      )}
                      {isUnread && (
                        <button
                          type="button"
                          disabled={busyId === item._id}
                          onClick={() => handleMarkRead(item._id)}
                          className="inline-flex min-h-[36px] items-center rounded-md bg-[#092754] px-3 text-xs font-bold text-white hover:bg-[#10376e] disabled:opacity-50"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-[#ede1c6] bg-[#fff8e9] px-3 py-3 text-xs text-[#455168]">
            <span>
              Page {pagination.page} of {pagination.totalPages} (
              {pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </PortalDashboardShell>
  );
}
