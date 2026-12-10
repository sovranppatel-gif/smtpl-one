import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";
import { PortalPublicShell } from "./PortalLayout.jsx";
import OtpCodeInput from "./OtpCodeInput.jsx";
import {
  requestPasswordReset,
  resetPortalPassword,
  verifyResetOtp,
} from "../../utils/portalAuthApi.js";

const PENDING_RESET_KEY = "smt_pending_reset_email";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || loading) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const data = await requestPasswordReset(cleanEmail);
      const msg =
        data.message ||
        "If an account exists for that email address, a 6-digit password reset OTP has been prepared.";
      setNotice(msg);
      try {
        sessionStorage.setItem(PENDING_RESET_KEY, cleanEmail);
      } catch {
        // ignore
      }
      navigate(`/reset-password?email=${encodeURIComponent(cleanEmail)}`, {
        state: {
          email: cleanEmail,
          notice: msg,
          resendCooldownSeconds: data.resendCooldownSeconds || 60,
        },
      });
    } catch (err) {
      setError(err?.message || "Unable to request password reset.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalPublicShell topRightLink={{ label: "Back to Home", to: "/" }}>
      <div className="mx-auto max-w-[480px] rounded-[22px] border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-6 shadow-[0_18px_40px_rgba(9,39,84,0.09)] sm:p-8">
        <span className="inline-flex items-center gap-1.5 border-b-[1.5px] border-[#c28b22] pb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#092754]">
          <KeyRound size={14} className="text-[#8c5e0f]" />
          Account Recovery
        </span>
        <h1
          className="mt-3 text-2xl font-extrabold text-[#092754]"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Forgot Password
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#455168]">
          Enter your registered Freelancer or Client email address to receive a
          6-digit password reset OTP.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
            >
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="fp-email"
              className="mb-1.5 block text-xs font-bold text-[#092754]"
            >
              Registered Email
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#455168]"
              />
              <input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white pl-10 pr-3.5 text-sm text-[#111d36] outline-none focus:border-[#092754]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#092754] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
          >
            {loading ? "Sending OTP…" : "Send Reset OTP"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="mt-5 flex justify-between border-t border-[#ede1c6] pt-4 text-xs font-bold text-[#092754]">
          <Link to="/freelancer/login" className="hover:underline">
            Freelancer Login
          </Link>
          <Link to="/client/login" className="hover:underline">
            Client Login
          </Link>
        </div>
      </div>
    </PortalPublicShell>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const tokenParam = searchParams.get("token") || "";
  const emailParam = searchParams.get("email") || "";

  let fallbackEmail = "";
  try {
    fallbackEmail = sessionStorage.getItem(PENDING_RESET_KEY) || "";
  } catch {
    fallbackEmail = "";
  }

  const initialEmail = emailParam || location.state?.email || fallbackEmail;

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState(tokenParam);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [cooldown, setCooldown] = useState(location.state?.resendCooldownSeconds || 0);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [error, setError] = useState("");
  const [doneRole, setDoneRole] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleVerifyResetOtp = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }
    if (otp.replace(/\D/g, "").length < 6) {
      setError("Please enter the 6-digit password reset OTP.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await verifyResetOtp({
        email: cleanEmail,
        otp: otp.trim(),
      });
      setResetToken(res.resetToken);
      setNotice(res.message || "OTP verified. Choose your new password below.");
    } catch (err) {
      setError(err?.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || resendLoading || cooldown > 0) return;
    setResendLoading(true);
    setError("");
    try {
      const res = await requestPasswordReset(cleanEmail);
      setNotice(
        res.message || "If an account exists, a fresh reset OTP has been sent."
      );
      setCooldown(res.resendCooldownSeconds || 60);
    } catch (err) {
      setError(err?.message || "Unable to resend OTP.");
    } finally {
      setResendLoading(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!resetToken.trim()) {
      setError("Verify your 6-digit OTP first before setting a new password.");
      return;
    }
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, and a number."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await resetPortalPassword({
        resetToken: resetToken.trim(),
        password,
        confirmPassword,
      });
      setDoneRole(data.role || "freelancer");
      setDoneMsg(data.message || "Password updated successfully.");
      try {
        sessionStorage.removeItem(PENDING_RESET_KEY);
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err?.message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalPublicShell topRightLink={{ label: "Back to Home", to: "/" }}>
      <div className="mx-auto max-w-[490px] rounded-[22px] border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-6 shadow-[0_18px_40px_rgba(9,39,84,0.09)] sm:p-8">
        <span className="inline-flex items-center gap-1.5 border-b-[1.5px] border-[#c28b22] pb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#092754]">
          <KeyRound size={14} className="text-[#8c5e0f]" />
          {resetToken ? "Set New Password" : "Verify Reset OTP"}
        </span>
        <h1
          className="mt-3 text-2xl font-extrabold text-[#092754]"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Reset Password
        </h1>

        {doneMsg ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center"
          >
            <CheckCircle2 size={32} className="mx-auto text-emerald-700" />
            <p className="mt-3 text-sm font-bold text-emerald-950">{doneMsg}</p>
            <Link
              to={
                doneRole === "client" ? "/client/login" : "/freelancer/login"
              }
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#092754] px-5 py-2.5 text-sm font-bold text-white"
            >
              Sign In Now <ArrowRight size={16} />
            </Link>
          </div>
        ) : !resetToken ? (
          <form onSubmit={handleVerifyResetOtp} noValidate className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && !error && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-[#ede1c6] bg-[#fff8e9] p-3 text-xs text-[#092754]"
              >
                {notice}
              </div>
            )}

            <div>
              <label
                htmlFor="rp-email"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                Registered Email
              </label>
              <input
                id="rp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white px-3.5 text-sm text-[#111d36]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-[#092754]">
                Enter 6-Digit Reset OTP
              </label>
              <OtpCodeInput
                value={otp}
                onChange={setOtp}
                disabled={loading}
                idPrefix="reset-otp"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length < 6}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#092754] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Verifying OTP…
                </>
              ) : (
                <>
                  Verify Reset OTP <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="flex items-center justify-between border-t border-[#ede1c6] pt-3 text-xs">
              <button
                type="button"
                disabled={resendLoading || cooldown > 0}
                onClick={handleResendResetOtp}
                className="inline-flex items-center gap-1.5 font-bold text-[#092754] hover:text-[#8c5e0f] disabled:opacity-55"
              >
                <RefreshCw size={13} className={resendLoading ? "animate-spin" : ""} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Reset OTP"}
              </button>
              <Link to="/forgot-password" className="font-semibold text-[#8c5e0f] hover:underline">
                Change Email
              </Link>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && !error && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900"
              >
                {notice}
              </div>
            )}

            <div>
              <label
                htmlFor="rp-password"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="rp-password"
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, upper, lower, number"
                  className="min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white px-3.5 pr-11 text-sm"
                />
                <button
                  type="button"
                  aria-label={showPass ? "Hide password" : "Show password"}
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#455168]"
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="rp-confirm"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                Confirm Password
              </label>
              <input
                id="rp-confirm"
                type={showPass ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white px-3.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#092754] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
            >
              {loading ? "Updating Password…" : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </PortalPublicShell>
  );
}
