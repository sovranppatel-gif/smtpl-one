import React, { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { PortalPublicShell } from "./PortalLayout.jsx";
import OtpCodeInput from "./OtpCodeInput.jsx";
import {
  getEmailProviderStatus,
  resendVerificationOtp,
  verifyEmailOtp,
  verifyEmailToken,
  verifyFirebaseEmail,
} from "../../utils/portalAuthApi.js";

const PENDING_STORAGE_KEY = "smt_pending_verify";

function loadPendingSession() {
  try {
    const raw = sessionStorage.getItem(PENDING_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const tokenParam = searchParams.get("token") || "";
  const modeParam = searchParams.get("mode") || "";
  const oobCodeParam = searchParams.get("oobCode") || "";
  const emailParam = searchParams.get("email") || "";
  const roleParam = searchParams.get("role") || "";

  const savedPending = loadPendingSession();
  const stateVerification = location.state?.verification || null;

  const initialEmail =
    emailParam ||
    location.state?.email ||
    stateVerification?.email ||
    savedPending?.email ||
    "";

  const [email, setEmail] = useState(initialEmail);
  const [editingEmail, setEditingEmail] = useState(!initialEmail);
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState(
    tokenParam || (modeParam === "firebase" && oobCodeParam && emailParam)
      ? "verifying"
      : "idle"
  );
  const [message, setMessage] = useState(
    location.state?.message || savedPending?.message || ""
  );
  const [verifiedRole, setVerifiedRole] = useState(
    location.state?.role || roleParam || savedPending?.role || ""
  );
  const [firebaseEmailConfirm, setFirebaseEmailConfirm] = useState(emailParam);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendNotice, setResendNotice] = useState("");
  const [cooldown, setCooldown] = useState(() => {
    const raw =
      stateVerification?.resendAvailableAt || savedPending?.resendAvailableAt;
    if (raw) {
      const ms = new Date(raw).getTime() - Date.now();
      return ms > 0 ? Math.ceil(ms / 1000) : 0;
    }
    return 0;
  });
  const [providerInfo, setProviderInfo] = useState(null);

  useEffect(() => {
    getEmailProviderStatus()
      .then((res) => setProviderInfo(res.emailProvider || null))
      .catch(() => setProviderInfo(null));
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  // Preserve compatibility for legacy token / Firebase verification links
  useEffect(() => {
    let active = true;
    async function runLegacyVerification() {
      if (tokenParam) {
        try {
          const data = await verifyEmailToken(tokenParam);
          if (!active) return;
          setStatus("verified");
          setVerifiedRole(data.role || "");
          setMessage(data.message || "Email verified successfully.");
          try {
            sessionStorage.removeItem(PENDING_STORAGE_KEY);
          } catch {
            // ignore
          }
        } catch (err) {
          if (!active) return;
          setStatus("error");
          setMessage(err?.message || "Verification failed.");
        }
        return;
      }

      if (modeParam === "firebase" && oobCodeParam && emailParam) {
        try {
          const data = await verifyFirebaseEmail({
            oobCode: oobCodeParam,
            email: emailParam,
          });
          if (!active) return;
          setStatus("verified");
          setVerifiedRole(data.role || "");
          setMessage(data.message || "Email verified via Firebase.");
        } catch (err) {
          if (!active) return;
          setStatus("error");
          setMessage(err?.message || "Firebase verification failed.");
        }
      }
    }

    runLegacyVerification();
    return () => {
      active = false;
    };
  }, [tokenParam, modeParam, oobCodeParam, emailParam]);

  const handleOtpSubmit = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setStatus("error");
      setMessage("Please enter your registered email address.");
      setEditingEmail(true);
      return;
    }
    if (otp.replace(/\D/g, "").length < 6) {
      setStatus("error");
      setMessage("Please enter all 6 digits of your verification OTP.");
      return;
    }

    setStatus("verifying");
    setMessage("");
    try {
      const data = await verifyEmailOtp({
        email: cleanEmail,
        otp: otp.trim(),
      });
      setStatus("verified");
      setVerifiedRole(data.role || verifiedRole || "");
      setMessage(data.message || "Email verified successfully. You can now sign in.");
      try {
        sessionStorage.removeItem(PENDING_STORAGE_KEY);
      } catch {
        // ignore
      }
    } catch (err) {
      setStatus("error");
      setMessage(err?.message || "Invalid or expired OTP.");
    }
  };

  const handleResendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setStatus("error");
      setMessage("Enter your registered email address first.");
      setEditingEmail(true);
      return;
    }
    if (resendLoading || cooldown > 0) return;

    setResendLoading(true);
    setResendNotice("");
    setStatus((prev) => (prev === "error" ? "idle" : prev));
    try {
      const data = await resendVerificationOtp(cleanEmail);
      setResendNotice(
        data.message ||
          "If an unverified account exists for that email, a new 6-digit OTP has been prepared."
      );
      const nextCooldown = data.resendCooldownSeconds || 60;
      const resendAvailableAt =
        data.resendAvailableAt ||
        new Date(Date.now() + nextCooldown * 1000).toISOString();
      setCooldown(nextCooldown);
      try {
        sessionStorage.setItem(
          PENDING_STORAGE_KEY,
          JSON.stringify({
            email: cleanEmail,
            role: verifiedRole,
            message: data.message,
            resendAvailableAt,
          })
        );
      } catch {
        // ignore
      }
    } catch (err) {
      setResendNotice(
        err?.message || "Unable to resend verification OTP right now."
      );
    } finally {
      setResendLoading(false);
    }
  };

  const handleFirebaseEmailComplete = async (event) => {
    event.preventDefault();
    if (!firebaseEmailConfirm.trim() || !oobCodeParam) return;
    setStatus("verifying");
    setMessage("");
    try {
      const data = await verifyFirebaseEmail({
        oobCode: oobCodeParam,
        email: firebaseEmailConfirm.trim(),
      });
      setStatus("verified");
      setVerifiedRole(data.role || "");
      setMessage(data.message || "Email verified via Firebase.");
    } catch (err) {
      setStatus("error");
      setMessage(err?.message || "Firebase verification failed.");
    }
  };

  const loginLink =
    verifiedRole === "client" ? "/client/login" : "/freelancer/login";

  return (
    <PortalPublicShell topRightLink={{ label: "Back to Home", to: "/" }}>
      <div className="mx-auto max-w-[540px]">
        <div className="rounded-md border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-4 shadow-[0_18px_40px_rgba(9,39,84,0.09)] sm:p-5">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 border-b-[1.5px] border-[#c28b22] pb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#092754]">
              <ShieldCheck size={14} className="text-[#8c5e0f]" />
              Email OTP Verification
            </span>
            <h1
              className="mt-3 text-2xl font-extrabold text-[#092754] sm:text-3xl"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Verify Your Email Address
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#455168]">
              Enter the 6-digit verification OTP sent to your registered email
              address. Codes expire after 5 minutes.
            </p>
          </div>

          {status === "verified" ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-center"
            >
              <CheckCircle2
                size={34}
                className="mx-auto text-emerald-700"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-bold text-emerald-950">{message}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  to={loginLink}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#10376e]"
                >
                  Continue to Login <ArrowRight size={16} />
                </Link>
                {verifiedRole !== "client" && verifiedRole !== "freelancer" && (
                  <Link
                    to="/client/login"
                    className="inline-flex min-h-[44px] items-center rounded-md border border-[#092754] bg-white px-3 py-2.5 text-sm font-bold text-[#092754]"
                  >
                    Client Login
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              {status === "error" && message && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3.5 text-xs text-[#991b1b]"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              {status !== "error" && message && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-5 rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-3.5 text-xs leading-relaxed text-[#092754]"
                >
                  {message}
                </div>
              )}

              {modeParam === "firebase" && oobCodeParam && !emailParam && (
                <form
                  onSubmit={handleFirebaseEmailComplete}
                  className="mt-5 space-y-3 rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3"
                >
                  <p className="text-xs font-semibold text-[#092754]">
                    Confirm the email address used for registration to complete
                    Firebase verification:
                  </p>
                  <input
                    type="email"
                    required
                    value={firebaseEmailConfirm}
                    onChange={(e) => setFirebaseEmailConfirm(e.target.value)}
                    placeholder="you@gmail.com"
                    className="min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-md bg-[#092754] px-3 py-2 text-sm font-bold text-white"
                  >
                    Complete Verification
                  </button>
                </form>
              )}

              <form onSubmit={handleOtpSubmit} className="mt-6 space-y-5" noValidate>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="verify-otp-email"
                      className="text-xs font-bold text-[#092754]"
                    >
                      Verification Email
                    </label>
                    {!editingEmail && email && (
                      <button
                        type="button"
                        onClick={() => setEditingEmail(true)}
                        className="text-xs font-bold text-[#8c5e0f] hover:underline"
                      >
                        Change email
                      </button>
                    )}
                  </div>

                  {editingEmail ? (
                    <div className="relative">
                      <Mail
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#455168]"
                      />
                      <input
                        id="verify-otp-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white pl-10 pr-3.5 text-sm text-[#111d36] outline-none focus:border-[#092754]"
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-[44px] items-center justify-between rounded-md border border-[#ede1c6] bg-[#fff8e9] px-3.5 text-sm font-semibold text-[#092754]">
                      <span className="truncate">{email}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-[#092754]">
                    Enter 6-Digit OTP
                  </label>
                  <OtpCodeInput
                    value={otp}
                    onChange={setOtp}
                    disabled={status === "verifying"}
                    idPrefix="verify-otp"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === "verifying" || otp.length < 6}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#092754] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#10376e] disabled:opacity-60"
                >
                  {status === "verifying" ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Verifying OTP…
                    </>
                  ) : (
                    <>
                      Verify &amp; Activate Account <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ede1c6] pt-3 text-xs">
                <button
                  type="button"
                  disabled={resendLoading || cooldown > 0}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1.5 font-bold text-[#092754] hover:text-[#8c5e0f] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <RefreshCw size={14} className={resendLoading ? "animate-spin" : ""} />
                  {cooldown > 0
                    ? `Resend OTP in ${cooldown}s`
                    : resendLoading
                      ? "Sending new OTP…"
                      : "Resend Verification OTP"}
                </button>
                <div className="flex gap-3 font-semibold text-[#455168]">
                  <Link to="/register/freelancer" className="hover:text-[#092754] hover:underline">
                    Freelancer Register
                  </Link>
                  <Link to="/register/client" className="hover:text-[#092754] hover:underline">
                    Client Register
                  </Link>
                </div>
              </div>

              {resendNotice && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-3 rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3 text-xs text-[#092754]"
                >
                  {resendNotice}
                </p>
              )}

              {providerInfo && !providerInfo.smtpConfigured && (
                <div className="mt-4 rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-3.5 text-xs leading-relaxed text-[#25334a]">
                  <strong>SMTP Status:</strong> Not configured on the server yet. Add{" "}
                  <code>SMTP_HOST</code>, <code>SMTP_USER</code>, and{" "}
                  <code>SMTP_PASS</code> in <code>server/.env</code> to send live OTP emails.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PortalPublicShell>
  );
}
