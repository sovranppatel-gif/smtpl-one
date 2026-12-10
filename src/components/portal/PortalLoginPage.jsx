import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { PortalPublicShell } from "./PortalLayout.jsx";
import { loginPortalAccount } from "../../utils/portalAuthApi.js";
import { usePortalAuth } from "../../context/portalAuth.jsx";

export default function PortalLoginPage({ role = "freelancer" }) {
  const isFreelancer = role === "freelancer";
  const navigate = useNavigate();
  const { user, setAuthenticatedUser } = usePortalAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");

  useEffect(() => {
    if (!user) return;
    if (user.role === "freelancer") {
      navigate("/freelancer/dashboard", { replace: true });
    } else if (user.role === "client") {
      navigate("/client/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setLoading(true);
    setError("");
    setErrorCode("");
    try {
      const data = await loginPortalAccount({
        email: email.trim(),
        password,
        expectedRole: role,
        rememberMe,
      });
      setAuthenticatedUser(data.user);
      navigate(
        data.user?.role === "client"
          ? "/client/dashboard"
          : "/freelancer/dashboard",
        { replace: true }
      );
    } catch (err) {
      setErrorCode(err?.code || "");
      setError(err?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalPublicShell topRightLink={{ label: "Back to Home", to: "/" }}>
      <div className="mx-auto grid max-w-[1080px] items-center gap-10 lg:grid-cols-[1fr_450px]">
        <div className="space-y-4">
          <span className="inline-block border-b-[1.5px] border-[#c28b22] pb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#092754]">
            {isFreelancer ? "Freelancer Portal" : "Client Portal"}
          </span>
          <h1
            className="text-3xl font-extrabold leading-[1.06] text-[#092754] sm:text-4xl lg:text-[2.65rem]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            {isFreelancer ? "Freelancer" : "Client"}{" "}
            <span className="text-[#8c5e0f]">Sign In</span>
          </h1>
          <p className="max-w-lg text-[15px] leading-relaxed text-[#25334a]">
            {isFreelancer
              ? "Sign in to manage your freelancer profile, availability, and portfolio readiness with Scholars Mediatech."
              : "Sign in to access your client profile, explore our 15 services, and track your managed enquiries."}
          </p>

          <ul className="space-y-2 pt-2 text-sm font-medium text-[#111d36]">
            {(isFreelancer
              ? [
                  "Instant activation once your email is verified",
                  "Update skills, headline, and portfolio links anytime",
                  "Protected HttpOnly session authentication",
                ]
              : [
                  "Individual & Business client account support",
                  "Direct access to all 15 managed service categories",
                  "Protected HttpOnly session authentication",
                ]
            ).map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2
                  size={17}
                  className="shrink-0 text-[#8c5e0f]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 text-xs font-semibold text-[#455168]">
            {isFreelancer ? (
              <>
                Looking for Client access?{" "}
                <Link
                  to="/client/login"
                  className="font-bold text-[#092754] underline"
                >
                  Switch to Client Login
                </Link>
              </>
            ) : (
              <>
                Are you a Freelancer?{" "}
                <Link
                  to="/freelancer/login"
                  className="font-bold text-[#092754] underline"
                >
                  Switch to Freelancer Login
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="rounded-[22px] border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-6 shadow-[0_18px_40px_rgba(9,39,84,0.1)] sm:p-8">
          <h2
            className="text-2xl font-extrabold text-[#092754]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            {isFreelancer ? "Freelancer Login" : "Client Login"}
          </h2>
          <p className="mt-1 text-xs text-[#455168]">
            Enter your verified email and password.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
                {errorCode === "EMAIL_NOT_VERIFIED" && (
                  <Link
                    to={`/verify-email?email=${encodeURIComponent(email.trim())}`}
                    className="mt-2 inline-block font-bold text-[#092754] underline"
                  >
                    Go to Email Verification →
                  </Link>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="portal-login-email"
                className="mb-1.5 block text-xs font-bold text-[#092754]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#455168]"
                />
                <input
                  id="portal-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white pl-10 pr-3.5 text-sm text-[#111d36] outline-none focus:border-[#092754] focus:ring-2 focus:ring-[#c28b22]/30"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="portal-login-password"
                  className="text-xs font-bold text-[#092754]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-[#8c5e0f] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#455168]"
                />
                <input
                  id="portal-login-password"
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white pl-10 pr-11 text-sm text-[#111d36] outline-none focus:border-[#092754] focus:ring-2 focus:ring-[#c28b22]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#455168] hover:bg-[#fff8e9]"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#25334a]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 accent-[#092754]"
              />
              <span>Keep me signed in on this device (7 days)</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10376e] to-[#061c3d] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(9,39,84,0.22)] hover:opacity-95 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing In…
                </>
              ) : (
                <>
                  Sign In <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 border-t border-[#ede1c6] pt-4 text-center text-xs text-[#455168]">
            New to Scholars Mediatech?{" "}
            <Link
              to={isFreelancer ? "/register/freelancer" : "/register/client"}
              className="font-bold text-[#092754] underline"
            >
              {isFreelancer
                ? "Register as Freelancer"
                : "Register as Client"}
            </Link>
          </p>
        </div>
      </div>
    </PortalPublicShell>
  );
}
