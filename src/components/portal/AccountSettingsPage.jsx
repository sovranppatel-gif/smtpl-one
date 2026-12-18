import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import PushNotificationCard from "./PushNotificationCard.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { changePortalPassword } from "../../utils/portalAuthApi.js";

export default function AccountSettingsPage({ role = "freelancer" }) {
  const { user, logout, setAuthenticatedUser } = usePortalAuth(role);
  const navigate = useNavigate();
  const isFreelancer = role === "freelancer";
  const roleLabel = isFreelancer ? "Freelancer Portal" : "Client Portal";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!currentPassword) {
      setError("Please enter your current password.");
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "New password must be at least 8 characters with uppercase, lowercase, and a number."
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await changePortalPassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setNotice(
        res.message ||
          "Password updated. Redirecting to sign in with your new password..."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      window.setTimeout(() => {
        setAuthenticatedUser(null);
        navigate(isFreelancer ? "/freelancer/login" : "/client/login", {
          replace: true,
        });
      }, 1500);
    } catch (err) {
      setError(err?.message || "Unable to change password.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate(isFreelancer ? "/freelancer/login" : "/client/login");
  };

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 py-2 text-sm text-[#111d36] outline-none focus:border-[#092754]";

  return (
    <PortalDashboardShell
      roleLabel={roleLabel}
      user={user}
      activeSection="Settings"
      onLogout={logout}
    >
      <div className="mx-auto max-w-[860px] space-y-5">
        <section className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-4">
          <h1
            className="text-2xl font-extrabold text-[#092754]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Account Settings &amp; Security
          </h1>
          <p className="mt-1 text-xs text-[#455168]">
            Verified email identity and security controls for your account.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                Account Name
              </p>
              <p className="mt-1 text-sm font-bold text-[#092754]">
                {user?.fullName || "—"}
              </p>
            </div>
            <div className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                Verified Email
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#092754]">
                <span>{user?.email}</span>
                {user?.emailVerified && (
                  <BadgeCheck size={16} className="text-emerald-700" />
                )}
              </p>
            </div>
            <div className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                Account Status
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#092754]">
                <ShieldCheck size={16} className="text-[#8c5e0f]" />
                {user?.accountStatus || "ACTIVE"}
              </p>
            </div>
            <div className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                Role
              </p>
              <p className="mt-1 text-sm font-bold uppercase text-[#092754]">
                {user?.role}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-4">
          <div className="flex items-center gap-2 border-b border-[#ede1c6] pb-3">
            <KeyRound size={18} className="text-[#8c5e0f]" />
            <h2
              className="text-lg font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Change Password
            </h2>
          </div>
          <p className="mt-2 text-xs text-[#455168]">
            For your security, updating your password revokes all active
            sessions and requires you to sign in again.
          </p>

          <form
            onSubmit={handleChangePassword}
            noValidate
            className="mt-4 max-w-md space-y-4"
          >
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
              >
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="sec-cur-pwd"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id="sec-cur-pwd"
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? "Hide passwords" : "Show passwords"}
                  className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#455168]"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-new-pwd"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                New Password
              </label>
              <input
                id="sec-new-pwd"
                type={showPass ? "text" : "password"}
                required
                autoComplete="new-password"
                placeholder="Min 8 chars, upper, lower, number"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="sec-cnf-pwd"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                Confirm New Password
              </label>
              <input
                id="sec-cnf-pwd"
                type={showPass ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Updating…
                </>
              ) : (
                "Update Password"
              )}
            </button>
          </form>
        </section>

        <PushNotificationCard user={user} role={role} />

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#092754]">
              Active Session Control
            </h2>
            <p className="text-xs text-[#455168]">
              Sign out from this browser and revoke your current HttpOnly session.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#092754] bg-white px-3 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </section>
      </div>
    </PortalDashboardShell>
  );
}
