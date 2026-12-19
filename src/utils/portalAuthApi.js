import { API_URL } from "./api.js";
import { getMasterAdminToken } from "./masterAdminAuth.js";
import { getStoredFcmToken, setStoredFcmToken } from "./firebaseClient.js";
import { fetchInFlightGet } from "./inFlightGet.js";

function authUrl(path) {
  return `${API_URL}/api/auth${path}`;
}

function profileUrl(path) {
  return `${API_URL}/api/profile${path}`;
}

function adminAccountsUrl(path = "") {
  return `${API_URL}/api/master-admin/accounts${path}`;
}

function inferPortalRoleFromPath() {
  if (typeof window === "undefined") return "";
  const pathname = window.location?.pathname || "";
  if (pathname === "/freelancer" || pathname.startsWith("/freelancer/")) return "freelancer";
  if (pathname === "/client" || pathname.startsWith("/client/")) return "client";
  return "";
}

async function portalFetch(url, options = {}) {
  const { portalRole: explicitRole, ...fetchOptions } = options;
  const resolvedRole = explicitRole || inferPortalRoleFromPath();
  const headers = {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...(resolvedRole ? { "X-Portal-Role": resolvedRole } : {}),
    ...(fetchOptions.headers || {}),
  };

  const response = await fetchInFlightGet(url, {
    credentials: "include",
    ...fetchOptions,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    const err = new Error(data.message || "Request failed.");
    err.status = response.status;
    err.code = data.code || "";
    err.errors = Array.isArray(data.errors) ? data.errors : [];
    throw err;
  }
  return data;
}

export async function getEmailProviderStatus() {
  return portalFetch(authUrl("/provider-status"), { method: "GET" });
}

export async function registerFreelancer(payload) {
  return portalFetch(authUrl("/register/freelancer"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerClient(payload) {
  return portalFetch(authUrl("/register/client"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyEmailToken(token) {
  return portalFetch(authUrl("/verify-email"), {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function verifyFirebaseEmail(payload) {
  return portalFetch(authUrl("/verify-firebase-email"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resendVerificationEmail(email) {
  return portalFetch(authUrl("/resend-verification-otp"), {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function sendVerificationOtp(email) {
  return portalFetch(authUrl("/send-verification-otp"), {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function verifyEmailOtp({ email, otp, challengeId = "" }) {
  return portalFetch(authUrl("/verify-email-otp"), {
    method: "POST",
    body: JSON.stringify({ email, otp, challengeId }),
  });
}

export async function resendVerificationOtp(email) {
  return portalFetch(authUrl("/resend-verification-otp"), {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function verifyResetOtp({ email, otp, challengeId = "" }) {
  return portalFetch(authUrl("/verify-reset-otp"), {
    method: "POST",
    body: JSON.stringify({ email, otp, challengeId }),
  });
}

export async function loginPortalAccount(payload) {
  return portalFetch(authUrl("/login"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutPortalAccount(role = "") {
  const resolvedRole = role || inferPortalRoleFromPath();
  const deviceToken = getStoredFcmToken();
  try {
    return await portalFetch(authUrl("/logout"), {
      method: "POST",
      portalRole: resolvedRole,
      body: JSON.stringify({
        ...(resolvedRole ? { role: resolvedRole } : {}),
        ...(deviceToken ? { deviceToken } : {}),
      }),
    });
  } finally {
    setStoredFcmToken("");
  }
}

export async function getPortalSessions() {
  return portalFetch(authUrl("/sessions"), { method: "GET" });
}

export async function getPortalMe(role = "") {
  const resolvedRole = role || inferPortalRoleFromPath();
  const qs = resolvedRole ? `?role=${encodeURIComponent(resolvedRole)}` : "";
  return portalFetch(authUrl(`/me${qs}`), {
    method: "GET",
    portalRole: resolvedRole,
  });
}

export async function requestPasswordReset(email) {
  return portalFetch(authUrl("/forgot-password"), {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPortalPassword(payload) {
  return portalFetch(authUrl("/reset-password"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getFreelancerProfile() {
  return portalFetch(profileUrl("/freelancer"), {
    method: "GET",
    portalRole: "freelancer",
  });
}

export async function updateFreelancerProfile(payload) {
  return portalFetch(profileUrl("/freelancer"), {
    method: "PUT",
    portalRole: "freelancer",
    body: JSON.stringify(payload),
  });
}

export async function getClientProfile() {
  return portalFetch(profileUrl("/client"), {
    method: "GET",
    portalRole: "client",
  });
}

export async function updateClientProfile(payload) {
  return portalFetch(profileUrl("/client"), {
    method: "PUT",
    portalRole: "client",
    body: JSON.stringify(payload),
  });
}

export async function uploadPortalAvatar(file, role = "") {
  const resolvedRole = role || inferPortalRoleFromPath();
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(profileUrl("/avatar"), {
    method: "POST",
    credentials: "include",
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      ...(resolvedRole ? { "X-Portal-Role": resolvedRole } : {}),
    },
    body: formData,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to upload profile photo.");
  }
  return data;
}

export async function removePortalAvatar(role = "") {
  const resolvedRole = role || inferPortalRoleFromPath();
  return portalFetch(profileUrl("/avatar"), {
    method: "DELETE",
    portalRole: resolvedRole,
  });
}

function masterAdminHeaders() {
  const token = getMasterAdminToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function getMasterAdminAccounts({
  role = "",
  status = "",
  approval = "",
  origin = "",
  serviceSlug = "",
  q = "",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (role) params.set("role", role);
  if (status) params.set("status", status);
  if (approval) params.set("approval", approval);
  if (origin) params.set("origin", origin);
  if (serviceSlug) params.set("serviceSlug", serviceSlug);
  if (q.trim()) params.set("q", q.trim());

  const response = await fetchInFlightGet(`${adminAccountsUrl()}?${params.toString()}`, {
    method: "GET",
    headers: masterAdminHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load accounts.");
  }
  return data;
}

export async function updateMasterAdminAccountStatus(id, payload) {
  const response = await fetch(
    adminAccountsUrl(`/${encodeURIComponent(id)}/status`),
    {
      method: "PATCH",
      headers: masterAdminHeaders(),
      body: JSON.stringify(payload),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update account status.");
  }
  return data;
}

export async function reviewMasterAdminFreelancerApproval(id, payload) {
  const response = await fetch(
    adminAccountsUrl(`/${encodeURIComponent(id)}/approval`),
    {
      method: "POST",
      headers: masterAdminHeaders(),
      body: JSON.stringify(payload),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update approval status.");
  }
  return data;
}

export async function reviewMasterAdminFreelancerServiceApproval(
  id,
  serviceId,
  payload
) {
  const response = await fetch(
    adminAccountsUrl(
      `/${encodeURIComponent(id)}/services/${encodeURIComponent(serviceId)}/approval`
    ),
    {
      method: "POST",
      headers: masterAdminHeaders(),
      body: JSON.stringify(payload),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update service category approval.");
  }
  return data;
}

export async function getMasterAdminAccountDetail(id) {
  const response = await fetch(
    adminAccountsUrl(`/${encodeURIComponent(id)}`),
    {
      method: "GET",
      headers: masterAdminHeaders(),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load account detail.");
  }
  return data.account;
}

/* ---------- Phase 3B: Freelancer Workspace APIs ---------- */

function freelancerUrl(path = "") {
  return `${API_URL}/api/freelancer${path}`;
}

export async function getFreelancerDashboard() {
  return portalFetch(freelancerUrl("/dashboard"), {
    method: "GET",
    portalRole: "freelancer",
  });
}

export async function resubmitFreelancerApproval() {
  return portalFetch(freelancerUrl("/resubmit-approval"), {
    method: "POST",
    portalRole: "freelancer",
  });
}

export async function updateFreelancerAvailability(availability) {
  return portalFetch(freelancerUrl("/availability"), {
    method: "PATCH",
    portalRole: "freelancer",
    body: JSON.stringify({ availability }),
  });
}

export async function getFreelancerServices({
  q = "",
  isActive = "",
  page = 1,
  limit = 20,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (q.trim()) params.set("q", q.trim());
  if (isActive !== "") params.set("isActive", String(isActive));
  return portalFetch(freelancerUrl(`/services?${params.toString()}`), {
    method: "GET",
    portalRole: "freelancer",
  });
}

export async function createFreelancerService(payload) {
  return portalFetch(freelancerUrl("/services"), {
    method: "POST",
    portalRole: "freelancer",
    body: JSON.stringify(payload),
  });
}

export async function updateFreelancerService(id, payload) {
  return portalFetch(freelancerUrl(`/services/${encodeURIComponent(id)}`), {
    method: "PATCH",
    portalRole: "freelancer",
    body: JSON.stringify(payload),
  });
}

export async function setPrimaryFreelancerService(id) {
  return portalFetch(freelancerUrl(`/services/${encodeURIComponent(id)}/primary`), {
    method: "PATCH",
    portalRole: "freelancer",
  });
}

export async function deleteFreelancerService(id) {
  return portalFetch(freelancerUrl(`/services/${encodeURIComponent(id)}`), {
    method: "DELETE",
    portalRole: "freelancer",
  });
}

export async function getFreelancerPortfolio({
  q = "",
  serviceSlug = "",
  status = "",
  sort = "newest",
  page = 1,
  limit = 20,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (q.trim()) params.set("q", q.trim());
  if (serviceSlug) params.set("serviceSlug", serviceSlug);
  if (status) params.set("status", status);
  if (sort) params.set("sort", sort);
  return portalFetch(freelancerUrl(`/portfolio?${params.toString()}`), {
    method: "GET",
  });
}

export async function getFreelancerPortfolioQuota() {
  return portalFetch(freelancerUrl("/portfolio/quota"), { method: "GET" });
}

export async function reconcileFreelancerPortfolioStorage() {
  return portalFetch(freelancerUrl("/portfolio/reconcile-storage"), {
    method: "POST",
  });
}

export async function getFreelancerPortfolioById(id) {
  return portalFetch(freelancerUrl(`/portfolio/${encodeURIComponent(id)}`), {
    method: "GET",
  });
}

export async function createFreelancerPortfolio(payload) {
  return portalFetch(freelancerUrl("/portfolio"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateFreelancerPortfolio(id, payload) {
  return portalFetch(freelancerUrl(`/portfolio/${encodeURIComponent(id)}`), {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteFreelancerPortfolio(id) {
  return portalFetch(freelancerUrl(`/portfolio/${encodeURIComponent(id)}`), {
    method: "DELETE",
  });
}

function xhrPortfolioUpload({ url, method = "POST", file, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");
    xhr.setRequestHeader("X-Portal-Role", "freelancer");

    if (typeof onProgress === "function") {
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      };
    }

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.success) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(data);
      } else {
        const err = new Error(data.message || "Media upload failed.");
        err.status = xhr.status;
        err.quota = data.quota || null;
        reject(err);
      }
    };

    xhr.onerror = () => {
      const err = new Error("Network error occurred during media upload.");
      err.status = 0;
      reject(err);
    };

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}

export function uploadFreelancerPortfolioImage(
  projectId,
  file,
  { onProgress, replaceImageId = "" } = {}
) {
  const path = replaceImageId
    ? `/portfolio/${encodeURIComponent(projectId)}/images/${encodeURIComponent(replaceImageId)}`
    : `/portfolio/${encodeURIComponent(projectId)}/images`;
  return xhrPortfolioUpload({
    url: freelancerUrl(path),
    method: replaceImageId ? "PUT" : "POST",
    file,
    onProgress,
  });
}

export async function deleteFreelancerPortfolioImage(projectId, imageId) {
  return portalFetch(
    freelancerUrl(
      `/portfolio/${encodeURIComponent(projectId)}/images/${encodeURIComponent(imageId)}`
    ),
    { method: "DELETE" }
  );
}

export async function setFreelancerPortfolioThumbnail(projectId, imageId) {
  return portalFetch(
    freelancerUrl(
      `/portfolio/${encodeURIComponent(projectId)}/images/${encodeURIComponent(imageId)}/thumbnail`
    ),
    { method: "PATCH" }
  );
}

export function uploadFreelancerPortfolioVideo(
  projectId,
  file,
  { onProgress, replace = false } = {}
) {
  return xhrPortfolioUpload({
    url: freelancerUrl(`/portfolio/${encodeURIComponent(projectId)}/video`),
    method: replace ? "PUT" : "POST",
    file,
    onProgress,
  });
}

export async function deleteFreelancerPortfolioVideo(projectId) {
  return portalFetch(
    freelancerUrl(`/portfolio/${encodeURIComponent(projectId)}/video`),
    { method: "DELETE" }
  );
}

/* ---------- Phase 3B: Client Workspace APIs ---------- */

function clientUrl(path = "") {
  return `${API_URL}/api/client${path}`;
}

export async function getClientDashboard() {
  return portalFetch(clientUrl("/dashboard"), {
    method: "GET",
    portalRole: "client",
  });
}

export async function getClientEnquiries({
  page = 1,
  limit = 10,
  q = "",
  status = "",
  serviceSlug = "",
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (q.trim()) params.set("q", q.trim());
  if (status) params.set("status", status);
  if (serviceSlug) params.set("serviceSlug", serviceSlug);
  return portalFetch(clientUrl(`/enquiries?${params.toString()}`), {
    method: "GET",
    portalRole: "client",
  });
}

export async function getClientEnquiryById(id) {
  return portalFetch(clientUrl(`/enquiries/${encodeURIComponent(id)}`), {
    method: "GET",
    portalRole: "client",
  });
}

/* ---------- Phase 3B: Shared Notifications & Password Settings ---------- */

function portalApiUrl(path = "") {
  return `${API_URL}/api/portal${path}`;
}

export async function getPortalNotifications({
  page = 1,
  limit = 10,
  unreadOnly = false,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (unreadOnly) params.set("unreadOnly", "true");
  return portalFetch(portalApiUrl(`/notifications?${params.toString()}`), {
    method: "GET",
  });
}

export async function markPortalNotificationRead(id) {
  return portalFetch(
    portalApiUrl(`/notifications/${encodeURIComponent(id)}/read`),
    { method: "PATCH", body: JSON.stringify({}) }
  );
}

export async function markAllPortalNotificationsRead() {
  return portalFetch(portalApiUrl("/notifications/read-all"), {
    method: "PATCH",
    body: JSON.stringify({}),
  });
}

export async function changePortalPassword(payload) {
  return portalFetch(portalApiUrl("/change-password"), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* ---------- Step 01: Notifications, Devices & Preferences ---------- */

function notificationsUrl(path = "") {
  return `${API_URL}/api/notifications${path}`;
}

function authModeFetch(
  url,
  options = {},
  { useMasterAdmin = false, portalRole = "" } = {}
) {
  if (useMasterAdmin) {
    return portalFetch(url, {
      ...options,
      headers: {
        ...masterAdminHeaders(),
        ...(options.headers || {}),
      },
    });
  }
  return portalFetch(url, {
    ...options,
    ...(portalRole ? { portalRole } : {}),
  });
}

export async function sendDevTestPushNotification(payload = {}, opts = {}) {
  return authModeFetch(
    notificationsUrl("/dev/test-push"),
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    opts
  );
}

export async function registerNotificationDevice(payload, opts = {}) {
  return authModeFetch(
    notificationsUrl("/devices/register"),
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    opts
  );
}

export async function unregisterCurrentNotificationDevice(payload = {}, opts = {}) {
  return authModeFetch(
    notificationsUrl("/devices/current"),
    {
      method: "DELETE",
      body: JSON.stringify(payload),
    },
    opts
  );
}

export async function getNotifications(
  { page = 1, limit = 10, unreadOnly = false, type = "" } = {},
  opts = {}
) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (unreadOnly) params.set("unreadOnly", "true");
  if (type) params.set("type", type);
  return authModeFetch(
    notificationsUrl(`/?${params.toString()}`),
    { method: "GET" },
    opts
  );
}

export async function getNotificationsUnreadCount(opts = {}) {
  return authModeFetch(
    notificationsUrl("/unread-count"),
    { method: "GET" },
    opts
  );
}

export async function markNotificationRead(id, opts = {}) {
  return authModeFetch(
    notificationsUrl(`/${encodeURIComponent(id)}/read`),
    { method: "PATCH", body: JSON.stringify({}) },
    opts
  );
}

export async function markAllNotificationsRead(opts = {}) {
  return authModeFetch(
    notificationsUrl("/read-all"),
    { method: "PATCH", body: JSON.stringify({}) },
    opts
  );
}

export async function getNotificationPreferences(opts = {}) {
  return authModeFetch(
    notificationsUrl("/preferences"),
    { method: "GET" },
    opts
  );
}

export async function updateNotificationPreferences(preferences, opts = {}) {
  return authModeFetch(
    notificationsUrl("/preferences"),
    { method: "PATCH", body: JSON.stringify(preferences) },
    opts
  );
}

/* ---------- Step 01: Master Admin Integrations & Logs ---------- */

function adminIntegrationsUrl(path = "") {
  return `${API_URL}/api/master-admin${path}`;
}

async function adminFetch(path, options = {}) {
  const response = await fetch(adminIntegrationsUrl(path), {
    ...options,
    headers: {
      ...masterAdminHeaders(),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    const err = new Error(data.message || "Admin request failed.");
    err.status = response.status;
    err.errorReason = data.errorReason || "";
    throw err;
  }
  return data;
}

export async function getMasterAdminIntegrationsStatus() {
  return adminFetch("/integrations/status", { method: "GET" });
}

export async function verifyMasterAdminSmtp() {
  return adminFetch("/integrations/verify-smtp", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function sendMasterAdminTestEmail(payload) {
  return adminFetch("/integrations/test-email", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMasterAdminNotificationRecipients({
  role = "",
  q = "",
} = {}) {
  const params = new URLSearchParams();
  if (role) params.set("role", role);
  if (q.trim()) params.set("q", q.trim());
  return adminFetch(`/integrations/recipients?${params.toString()}`, {
    method: "GET",
  });
}

export async function sendMasterAdminTestNotification(payload) {
  return adminFetch("/integrations/test-notification", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMasterAdminDeliveryLogs({
  page = 1,
  limit = 15,
  channel = "",
  status = "",
  type = "",
  q = "",
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (channel) params.set("channel", channel);
  if (status) params.set("status", status);
  if (type) params.set("type", type);
  if (q.trim()) params.set("q", q.trim());
  return adminFetch(`/notifications/delivery-logs?${params.toString()}`, {
    method: "GET",
  });
}

export async function getMasterAdminDeviceStats() {
  return adminFetch("/notifications/device-stats", { method: "GET" });
}
