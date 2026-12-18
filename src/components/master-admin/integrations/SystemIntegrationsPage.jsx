import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Flame,
  KeyRound,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  getMasterAdminDeliveryLogs,
  getMasterAdminDeviceStats,
  getMasterAdminIntegrationsStatus,
  getMasterAdminNotificationRecipients,
  sendMasterAdminTestEmail,
  sendMasterAdminTestNotification,
  verifyMasterAdminSmtp,
} from "../../../utils/portalAuthApi.js";
import { getFirebaseWebConfig } from "../../../utils/firebaseClient.js";
import { usePushNotifications } from "../../../hooks/usePushNotifications.js";
import { BRAND_NAME } from "../../../config/brand.js";

const STATUS_BADGE = {
  Verified: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Configured: "border-sky-200 bg-sky-50 text-sky-800",
  "Not Configured": "border-amber-200 bg-amber-50 text-amber-800",
  Error: "border-rose-200 bg-rose-50 text-rose-800",
  Disabled: "border-slate-200 bg-slate-100 text-slate-700",
};

const TABS = [
  { key: "overview", label: "Integrations" },
  { key: "email", label: "Email & OTP" },
  { key: "push", label: "Notification Center" },
  { key: "logs", label: "Delivery Logs" },
];

function formatDateTime(iso) {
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

export default function SystemIntegrationsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusData, setStatusData] = useState(null);
  const [deviceStats, setDeviceStats] = useState(null);

  // Test email state
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [testTemplateType, setTestTemplateType] = useState("GENERAL_TEST");
  const [testingEmail, setTestingEmail] = useState(false);
  const [verifyingSmtp, setVerifyingSmtp] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState(null);

  // Test notification state
  const [recipientRoleFilter, setRecipientRoleFilter] = useState("");
  const [recipients, setRecipients] = useState([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState("");
  const [pushTitle, setPushTitle] = useState("Scholars Mediatech System Alert");
  const [pushMessage, setPushMessage] = useState(
    "This is an authorized administrative test notification."
  );
  const [sendingPush, setSendingPush] = useState(false);
  const [pushFeedback, setPushFeedback] = useState(null);

  // Delivery logs state
  const [logs, setLogs] = useState([]);
  const [logsPage, setLogsPage] = useState(1);
  const [logsPagination, setLogsPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [logChannel, setLogChannel] = useState("");
  const [logStatus, setLogStatus] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [logsLoading, setLogsLoading] = useState(false);

  const webFirebaseCfg = getFirebaseWebConfig();
  const {
    support: adminPushSupport,
    permission: adminPushPerm,
    currentDeviceTokenPresent: adminPushRegistered,
    busy: adminPushBusy,
    error: adminPushErr,
    notice: adminPushNotice,
    enablePush: enableAdminPush,
    disablePush: disableAdminPush,
  } = usePushNotifications({ authMode: "master-admin", enabled: true });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statusRes, statsRes] = await Promise.all([
        getMasterAdminIntegrationsStatus(),
        getMasterAdminDeviceStats(),
      ]);
      setStatusData(statusRes.integrations || null);
      setDeviceStats(statsRes.stats || null);
    } catch (err) {
      setError(err?.message || "Failed to load system integrations.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRecipients = useCallback(async () => {
    try {
      const res = await getMasterAdminNotificationRecipients({
        role: recipientRoleFilter,
      });
      const list = Array.isArray(res.recipients) ? res.recipients : [];
      setRecipients(list);
      if (list.length > 0 && !list.some((r) => r.id === selectedRecipientId)) {
        setSelectedRecipientId(list[0].id);
      }
    } catch {
      setRecipients([]);
    }
  }, [recipientRoleFilter, selectedRecipientId]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await getMasterAdminDeliveryLogs({
        page: logsPage,
        limit: 15,
        channel: logChannel,
        status: logStatus,
        q: logSearch,
      });
      setLogs(Array.isArray(res.rows) ? res.rows : []);
      if (res.pagination) setLogsPagination(res.pagination);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }, [logsPage, logChannel, logStatus, logSearch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === "push") {
      loadRecipients();
    } else if (activeTab === "logs") {
      loadLogs();
    }
  }, [activeTab, loadRecipients, loadLogs]);

  const handleVerifySmtp = async () => {
    setVerifyingSmtp(true);
    setEmailFeedback(null);
    try {
      const res = await verifyMasterAdminSmtp();
      setEmailFeedback({
        ok: Boolean(res.verified),
        message: res.message,
      });
      await loadOverview();
    } catch (err) {
      setEmailFeedback({
        ok: false,
        message: err?.message || "SMTP verification failed.",
      });
    } finally {
      setVerifyingSmtp(false);
    }
  };

  const handleSendTestEmail = async (event) => {
    event.preventDefault();
    if (!testEmailAddress.trim() || testingEmail) return;
    setTestingEmail(true);
    setEmailFeedback(null);
    try {
      const res = await sendMasterAdminTestEmail({
        recipientEmail: testEmailAddress.trim(),
        templateType: testTemplateType,
      });
      setEmailFeedback({
        ok: true,
        message: res.message || "Test email dispatched via SMTP.",
      });
      await loadOverview();
    } catch (err) {
      setEmailFeedback({
        ok: false,
        message: err?.message || "Failed to dispatch test email.",
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleSendTestPush = async (event) => {
    event.preventDefault();
    if (!selectedRecipientId || sendingPush) return;
    setSendingPush(true);
    setPushFeedback(null);
    try {
      const res = await sendMasterAdminTestNotification({
        recipientId: selectedRecipientId,
        title: pushTitle.trim(),
        message: pushMessage.trim(),
      });
      setPushFeedback({
        ok: res.pushStatus !== "FAILED",
        message: res.message,
        errorReason: res.errorReason || "",
      });
      await loadOverview();
    } catch (err) {
      setPushFeedback({
        ok: false,
        message: err?.message || "Failed to send test notification.",
      });
    } finally {
      setSendingPush(false);
    }
  };

  const firebaseWebStatus = !webFirebaseCfg.pushEnabled
    ? "Disabled"
    : webFirebaseCfg.fcmWebReady
      ? "Configured"
      : "Not Configured";

  const cards = [
    {
      title: "Firebase Web SDK",
      status: firebaseWebStatus,
      detail: webFirebaseCfg.fcmWebReady
        ? `Project: ${webFirebaseCfg.config.projectId} · VAPID present`
        : "Set VITE_FIREBASE_* & VITE_FIREBASE_VAPID_KEY in frontend env",
      Icon: Flame,
    },
    {
      title: "Firebase Admin SDK",
      status: statusData?.firebaseAdmin?.status || "Not Configured",
      detail: statusData?.firebaseAdmin?.configured
        ? `Project: ${statusData.firebaseAdmin.projectId || "configured"}`
        : "Set FIREBASE_PROJECT_ID, CLIENT_EMAIL & PRIVATE_KEY on server",
      Icon: ShieldCheck,
    },
    {
      title: "FCM Push Delivery",
      status: statusData?.fcm?.status || "Not Configured",
      detail:
        statusData?.fcm?.lastError ||
        (statusData?.fcm?.lastVerifiedAt
          ? `Last accepted: ${formatDateTime(statusData.fcm.lastVerifiedAt)}`
          : `Active registered devices: ${statusData?.fcm?.activeDevicesCount ?? 0}`),
      Icon: BellRing,
    },
    {
      title: "SMTP Email Service",
      status: statusData?.smtp?.status || "Not Configured",
      detail:
        statusData?.smtp?.lastError ||
        (statusData?.smtp?.configured
          ? `Port ${statusData.smtp.port} · ${statusData.smtp.secure ? "TLS" : "STARTTLS"} · ${statusData.smtp.maskedSenderEmail || "Sender configured"}`
          : "Add SMTP_HOST, SMTP_USER & SMTP_PASS in server/.env"),
      Icon: Mail,
    },
    {
      title: "MongoDB Primary DB",
      status: statusData?.mongodb?.status || "Error",
      detail: statusData?.mongodb?.connected
        ? "Connected and handling primary persistence"
        : "Database connection unavailable",
      Icon: Database,
    },
    {
      title: "Email OTP System",
      status: statusData?.emailOtp?.status || "Not Configured",
      detail: statusData?.emailOtp
        ? `${statusData.emailOtp.otpLength}-digit OTP · ${statusData.emailOtp.expiryMinutes}m TTL · ${statusData.emailOtp.maxAttempts} attempts max`
        : "6-digit HMAC hashed OTP",
      Icon: KeyRound,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-md px-3.5 py-2 text-xs font-bold transition ${
                activeTab === tab.key
                  ? "bg-[#092754] text-white shadow-sm"
                  : "border border-[#e2d2ae] bg-white text-[#092754] hover:bg-[#fff8e9]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            loadOverview();
            if (activeTab === "logs") loadLogs();
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
        >
          <RefreshCw size={14} /> Refresh Status
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-3 text-xs text-rose-800">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ title, status, detail, Icon }) => (
              <article
                key={title}
                className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#092754]">
                    <Icon size={17} className="text-[#8c5e0f]" />
                    <span>{title}</span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2.5 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[status] || STATUS_BADGE["Not Configured"]
                    }`}
                  >
                    {loading ? "Loading..." : status}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#455168]">
                  {detail}
                </p>
              </article>
            ))}
          </div>

          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <h2
              className="text-base font-bold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Registered Push Device Statistics
            </h2>
            <div className="mt-3 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ["Total Devices", deviceStats?.totalDevices ?? 0],
                ["Active Devices", deviceStats?.activeDevices ?? 0],
                ["Freelancer Devices", deviceStats?.freelancerDevices ?? 0],
                ["Client Devices", deviceStats?.clientDevices ?? 0],
                ["Admin Devices", deviceStats?.adminDevices ?? 0],
                ["Inactive Devices", deviceStats?.inactiveDevices ?? 0],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3"
                >
                  <p className="text-[11px] font-semibold text-[#455168]">
                    {label}
                  </p>
                  <p className="mt-1 text-xl font-extrabold tabular-nums text-[#092754]">
                    {val}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </div>
      )}

      {activeTab === "email" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-base font-bold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Email &amp; OTP Configuration (Read-Only)
              </h2>
              <button
                type="button"
                disabled={verifyingSmtp}
                onClick={handleVerifySmtp}
                className="rounded-md border border-[#092754] bg-white px-3 py-1.5 text-xs font-bold text-[#092754] hover:bg-[#fff8e9] disabled:opacity-50"
              >
                {verifyingSmtp ? "Verifying…" : "Verify SMTP Handshake"}
              </button>
            </div>
            <p className="mt-1 text-xs text-[#455168]">
              Secrets (SMTP password, private keys, OTP hash secrets) stay locked
              on the server and are never exposed in the browser.
            </p>

            <dl className="mt-4 divide-y divide-[#ede1c6] text-xs">
              {[
                ["Email Provider", statusData?.smtp?.provider || "NOT_CONFIGURED"],
                ["SMTP Status", statusData?.smtp?.status || "Not Configured"],
                ["Sender Name", statusData?.smtp?.senderName || BRAND_NAME],
                ["Masked Sender", statusData?.smtp?.maskedSenderEmail || "Not configured"],
                ["Verification Mode", statusData?.emailOtp?.mode || "otp"],
                ["OTP Length", `${statusData?.emailOtp?.otpLength || 6} digits`],
                ["OTP Validity", `${statusData?.emailOtp?.expiryMinutes || 5} minutes`],
                ["Resend Cooldown", `${statusData?.emailOtp?.resendCooldownSeconds || 60} seconds`],
                ["Max Attempts", `${statusData?.emailOtp?.maxAttempts || 5} attempts`],
                ["Hourly Send Cap", `${statusData?.emailOtp?.maxSendsPerHour || 5} / hour / email`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2.5">
                  <dt className="font-semibold text-[#455168]">{k}</dt>
                  <dd className="font-bold text-[#092754]">{v}</dd>
                </div>
              ))}
            </dl>
          </article>

          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <h2
              className="text-base font-bold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Send Authorized Test Email
            </h2>
            <p className="mt-1 text-xs text-[#455168]">
              Dispatches a live SMTP preview email without creating any real OTP
              or password reset challenge.
            </p>

            <form onSubmit={handleSendTestEmail} className="mt-4 space-y-3">
              <label className="block text-xs font-bold text-[#092754]">
                Recipient Email
                <input
                  type="email"
                  required
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="qa-tester@example.com"
                  className="mt-1 min-h-[42px] w-full rounded-md border border-[#d5c5a3] bg-white px-3 text-sm font-normal text-[#111d36]"
                />
              </label>

              <label className="block text-xs font-bold text-[#092754]">
                Template Type
                <select
                  value={testTemplateType}
                  onChange={(e) => setTestTemplateType(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-md border border-[#d5c5a3] bg-white px-3 text-sm font-normal text-[#111d36]"
                >
                  <option value="GENERAL_TEST">General Test Email</option>
                  <option value="VERIFICATION_TEMPLATE">
                    Verification Email Template (Preview)
                  </option>
                  <option value="WELCOME_TEMPLATE">Welcome Email</option>
                  <option value="PASSWORD_RESET_TEMPLATE">
                    Password Reset Email Template (Preview)
                  </option>
                </select>
              </label>

              {emailFeedback && (
                <div
                  role="status"
                  className={`rounded-md border p-3 text-xs ${
                    emailFeedback.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {emailFeedback.message}
                </div>
              )}

              <button
                type="submit"
                disabled={testingEmail}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
              >
                <Send size={14} />
                {testingEmail ? "Sending Test Email…" : "Send Test Email"}
              </button>
            </form>
          </article>
        </div>
      )}

      {activeTab === "push" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <h2
              className="text-base font-bold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Send Test Push Notification
            </h2>
            <p className="mt-1 text-xs text-[#455168]">
              Saves an in-app notification in MongoDB and triggers FCM delivery
              if the recipient has registered active devices.
            </p>

            <form onSubmit={handleSendTestPush} className="mt-4 space-y-3">
              <label className="block text-xs font-bold text-[#092754]">
                Filter Recipient Role
                <select
                  value={recipientRoleFilter}
                  onChange={(e) => setRecipientRoleFilter(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-md border border-[#d5c5a3] bg-white px-3 text-sm font-normal text-[#111d36]"
                >
                  <option value="">All Roles</option>
                  <option value="freelancer">Freelancer</option>
                  <option value="client">Client</option>
                  <option value="master-admin">Master Admin</option>
                </select>
              </label>

              <label className="block text-xs font-bold text-[#092754]">
                Authorized Recipient
                <select
                  value={selectedRecipientId}
                  onChange={(e) => setSelectedRecipientId(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-md border border-[#d5c5a3] bg-white px-3 text-sm font-normal text-[#111d36]"
                >
                  {recipients.length === 0 ? (
                    <option value="">No eligible recipients loaded</option>
                  ) : (
                    recipients.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.role} · {r.maskedEmail} · {r.activeDevicesCount} device
                        {r.activeDevicesCount === 1 ? "" : "s"})
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="block text-xs font-bold text-[#092754]">
                Notification Title
                <input
                  type="text"
                  required
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-md border border-[#d5c5a3] bg-white px-3 text-sm font-normal text-[#111d36]"
                />
              </label>

              <label className="block text-xs font-bold text-[#092754]">
                Notification Message
                <textarea
                  rows={3}
                  required
                  value={pushMessage}
                  onChange={(e) => setPushMessage(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d5c5a3] bg-white p-3 text-sm font-normal text-[#111d36]"
                />
              </label>

              {pushFeedback && (
                <div
                  role="status"
                  className={`rounded-md border p-3 text-xs ${
                    pushFeedback.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  <p className="font-semibold">{pushFeedback.message}</p>
                  {pushFeedback.errorReason ? (
                    <p className="mt-1 text-[11px]">{pushFeedback.errorReason}</p>
                  ) : null}
                </div>
              )}

              <button
                type="submit"
                disabled={sendingPush || !selectedRecipientId}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
              >
                <Bell size={14} />
                {sendingPush ? "Sending Notification…" : "Send Test Notification"}
              </button>
            </form>
          </article>

          <article className="space-y-4 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
            <h2
              className="flex items-center gap-2 text-base font-bold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              <Smartphone size={17} className="text-[#8c5e0f]" />
              This Admin Browser Device
            </h2>
            <p className="text-xs leading-relaxed text-[#455168]">
              Permission state:{" "}
              <strong className="text-[#092754]">{adminPushPerm}</strong>. Enable
              push notifications on this admin session to test real FCM web
              delivery end-to-end.
            </p>

            {(!adminPushSupport.supported || !adminPushSupport.fcmWebReady) && (
              <div className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3 text-xs text-[#455168]">
                {adminPushSupport.reason || "Firebase Web config missing."}
              </div>
            )}

            {adminPushErr && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {adminPushErr}
              </div>
            )}
            {adminPushNotice && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {adminPushNotice}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  adminPushBusy ||
                  !adminPushSupport.supported ||
                  !adminPushSupport.fcmWebReady ||
                  adminPushPerm === "denied"
                }
                onClick={enableAdminPush}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white hover:bg-[#10376e] disabled:opacity-50"
              >
                <BellRing size={14} /> Enable Push on Admin Device
              </button>
              {adminPushRegistered && (
                <button
                  type="button"
                  disabled={adminPushBusy}
                  onClick={disableAdminPush}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-white px-3.5 py-2 text-xs font-bold text-[#092754]"
                >
                  <BellOff size={14} /> Unregister Device
                </button>
              )}
            </div>
          </article>
        </div>
      )}

      {activeTab === "logs" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
              />
              <input
                type="search"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogsPage(1);
                }}
                placeholder="Search recipient, template, error..."
                className="w-full rounded-md border border-[#e2d2ae] bg-white py-2 pl-9 pr-3 text-xs text-[#092754]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={logChannel}
                onChange={(e) => {
                  setLogChannel(e.target.value);
                  setLogsPage(1);
                }}
                className="rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-semibold text-[#092754]"
              >
                <option value="">All Channels</option>
                <option value="SMTP">SMTP</option>
                <option value="FCM">FCM</option>
                <option value="ADMIN_AUDIT">Admin Audit</option>
              </select>

              <select
                value={logStatus}
                onChange={(e) => {
                  setLogStatus(e.target.value);
                  setLogsPage(1);
                }}
                className="rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-semibold text-[#092754]"
              >
                <option value="">All Statuses</option>
                <option value="SENT">SENT</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="FAILED">FAILED</option>
                <option value="SKIPPED">SKIPPED</option>
                <option value="RECORDED">RECORDED</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-md border border-[#e2d2ae] bg-[#fffdf8]">
            <table className="min-w-[780px] w-full text-left text-xs">
              <thead className="border-b border-[#ede1c6] bg-[#fff8e9] font-bold uppercase tracking-wider text-[#8c5e0f]">
                <tr>
                  <th className="px-3 py-3">Date &amp; Time</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Recipient</th>
                  <th className="px-3 py-3">Channel</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Details / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ede1c6]">
                {logsLoading ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-5 text-center text-[#455168]">
                      Loading delivery logs…
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-5 text-center text-[#455168]">
                      No delivery or audit logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((row) => (
                    <tr key={row._id}>
                      <td className="px-3 py-3 text-[#455168]">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="px-3 py-3 font-bold text-[#092754]">
                        {row.type}
                      </td>
                      <td className="px-3 py-3 text-[#25334a]">
                        {row.recipientLabel || row.actorEmail || "—"}
                        {row.recipientRole ? (
                          <span className="ml-1 text-[10px] text-[#8c5e0f]">
                            ({row.recipientRole})
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#092754]">
                        {row.channel}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            row.status === "SENT" || row.status === "ACCEPTED" || row.status === "RECORDED"
                              ? "bg-emerald-50 text-emerald-800"
                              : row.status === "FAILED"
                                ? "bg-rose-50 text-rose-800"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[#455168]">
                        {row.errorReason || row.templateOrCategory || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-[#ede1c6] bg-[#fff8e9] px-3 py-3 text-xs text-[#455168]">
              <span>
                Page {logsPagination.page} of {logsPagination.totalPages} (
                {logsPagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={logsPage <= 1}
                  onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  disabled={logsPage >= logsPagination.totalPages}
                  onClick={() => setLogsPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
