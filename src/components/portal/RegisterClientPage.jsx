import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  UserRound,
} from "lucide-react";
import { PortalPublicShell } from "./PortalLayout.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import { indianStates } from "../community/CommunityJoinForm.jsx";
import { registerClient } from "../../utils/portalAuthApi.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function RegisterClientPage() {
  const navigate = useNavigate();
  const { categories: liveCategories } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
    clientType: "INDIVIDUAL",
    businessName: "",
    city: "",
    state: "",
    businessCategory: "",
    interestedServiceSlug: "",
  });

  const setField = (key) => (event) => {
    const val =
      event.target.type === "checkbox"
        ? event.target.checked
        : event.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    if (form.fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    const digits = form.mobile.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setError("Please enter a valid 10 to 15 digit mobile number.");
      return;
    }
    if (
      form.password.length < 8 ||
      !/[a-z]/.test(form.password) ||
      !/[A-Z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, and a number."
      );
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (form.clientType === "BUSINESS" && form.businessName.trim().length < 2) {
      setError("Please enter your business or organization name.");
      return;
    }
    if (!form.city.trim() || !form.state.trim()) {
      setError("City and State are required.");
      return;
    }
    if (!form.acceptTerms) {
      setError("Please accept the Terms & Privacy Policy to register.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const data = await registerClient({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        businessName: form.businessName.trim(),
        city: form.city.trim(),
        businessCategory: form.businessCategory.trim(),
      });
      const verifiedEmail = data.verification?.email || form.email.trim();
      try {
        sessionStorage.setItem(
          "smt_pending_verify",
          JSON.stringify({
            email: verifiedEmail,
            role: "client",
            message: data.message,
            resendCooldownSeconds: data.verification?.resendCooldownSeconds || 60,
            resendAvailableAt: data.verification?.resendAvailableAt || null,
            expiryMinutes: data.verification?.expiryMinutes || 5,
            emailSent: Boolean(data.verification?.emailSent),
          })
        );
      } catch {
        // ignore storage restrictions
      }
      navigate(
        `/verify-email?email=${encodeURIComponent(verifiedEmail)}&role=client`,
        {
        state: {
          email: verifiedEmail,
          role: "client",
          message: data.message,
          verification: data.verification,
        },
      });
    } catch (err) {
      setError(err?.message || "Unable to complete client registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 py-2.5 text-sm text-[#111d36] placeholder-[#7a8496] outline-none transition focus:border-[#092754] focus:ring-2 focus:ring-[#c28b22]/30";
  const labelClass = "mb-1.5 block text-xs font-bold text-[#092754]";

  return (
    <PortalPublicShell topRightLink={{ label: "Back to Home", to: "/" }}>
      <div className="mx-auto max-w-[780px]">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 border-b-[1.5px] border-[#c28b22] pb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#092754]">
            Client Registration
          </span>
          <h1
            className="mt-3 text-3xl font-extrabold text-[#092754] sm:text-4xl"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Create Your Client Account
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#455168]">
            Set up an Individual or Business client account to access your
            client dashboard and submit managed service enquiries.
          </p>
        </div>

        {result ? (
          <section
            role="status"
            aria-live="polite"
            className="rounded-md border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-4 text-center shadow-[0_18px_40px_rgba(9,39,84,0.09)] sm:p-9"
          >
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#fff8e9] text-[#8c5e0f] ring-1 ring-[#e2d2ae]">
              <MailCheck size={32} aria-hidden="true" />
            </div>
            <h2
              className="mt-4 text-2xl font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Verification Pending
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#25334a]">
              {result.message}
            </p>
            <div className="mx-auto mt-5 max-w-md rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3 text-left text-xs text-[#25334a]">
              <p>
                <strong>Registered Email:</strong> {result.verification?.email}
              </p>
              <p className="mt-1">
                <strong>Account Status:</strong>{" "}
                {result.verification?.accountStatus}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/verify-email?email=${encodeURIComponent(
                  result.verification?.email || ""
                )}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#10376e]"
              >
                Verify Email <ArrowRight size={16} />
              </Link>
              <Link
                to="/client/login"
                className="inline-flex min-h-[44px] items-center rounded-md border border-[#092754] bg-white px-3 py-2.5 text-sm font-bold text-[#092754] transition hover:bg-[#fff8e9]"
              >
                Go to Client Login
              </Link>
            </div>
          </section>
        ) : (
          <div className="rounded-md border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-3 shadow-[0_18px_40px_rgba(9,39,84,0.09)] sm:p-5">
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div>
                <h2 className="mb-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#8c5e0f]">
                  Account Details
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="cl-name" className={labelClass}>
                      Full Name *
                    </label>
                    <input
                      id="cl-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your full name"
                      value={form.fullName}
                      onChange={setField("fullName")}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cl-email" className={labelClass}>
                      Email Address *
                    </label>
                    <input
                      id="cl-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={setField("email")}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cl-mobile" className={labelClass}>
                      Mobile Number *
                    </label>
                    <input
                      id="cl-mobile"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="+91 98765 43210"
                      value={form.mobile}
                      onChange={setField("mobile")}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cl-password" className={labelClass}>
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        id="cl-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        placeholder="Min 8 chars, upper, lower, number"
                        value={form.password}
                        onChange={setField("password")}
                        className={`${inputClass} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#455168] hover:bg-[#fff8e9]"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cl-confirm" className={labelClass}>
                      Confirm Password *
                    </label>
                    <input
                      id="cl-confirm"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={setField("confirmPassword")}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#ede1c6] pt-3">
                <h2 className="mb-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#8c5e0f]">
                  Client Profile
                </h2>

                <div className="mb-4 grid grid-cols-2 gap-3">
                  {[
                    { value: "INDIVIDUAL", label: "Individual", icon: UserRound },
                    { value: "BUSINESS", label: "Business / Brand", icon: Building2 },
                  ].map(({ value, label, icon: Icon }) => {
                    const active = form.clientType === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, clientType: value }))
                        }
                        className={`flex min-h-[46px] items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                          active
                            ? "border-[#092754] bg-[#092754] text-white"
                            : "border-[#d5c5a3] bg-white text-[#092754] hover:bg-[#fff8e9]"
                        }`}
                      >
                        <Icon size={16} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {form.clientType === "BUSINESS" && (
                    <div className="sm:col-span-2">
                      <label htmlFor="cl-biz" className={labelClass}>
                        Business / Organization Name *
                      </label>
                      <input
                        id="cl-biz"
                        type="text"
                        required
                        placeholder="Registered business or brand name"
                        value={form.businessName}
                        onChange={setField("businessName")}
                        className={inputClass}
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="cl-city" className={labelClass}>
                      City *
                    </label>
                    <input
                      id="cl-city"
                      type="text"
                      required
                      placeholder="e.g. Raipur"
                      value={form.city}
                      onChange={setField("city")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="cl-state" className={labelClass}>
                      State *
                    </label>
                    <select
                      id="cl-state"
                      value={form.state}
                      onChange={setField("state")}
                      className={inputClass}
                    >
                      <option value="" disabled>
                        Select state
                      </option>
                      {indianStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="cl-biz-cat" className={labelClass}>
                      Business Category (Optional)
                    </label>
                    <input
                      id="cl-biz-cat"
                      type="text"
                      placeholder="e.g. Retail, EdTech, Media, Healthcare"
                      value={form.businessCategory}
                      onChange={setField("businessCategory")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="cl-service" className={labelClass}>
                      Interested Service Category (Optional)
                    </label>
                    <select
                      id="cl-service"
                      value={form.interestedServiceSlug}
                      onChange={setField("interestedServiceSlug")}
                      className={inputClass}
                    >
                      <option value="">Select later</option>
                      {liveCategories.map((service) => (
                        <option key={service.slug} value={service.slug}>
                          {service.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#ede1c6] bg-[#fff8e9]/70 p-3 text-xs leading-relaxed text-[#111d36]">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={setField("acceptTerms")}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#092754]"
                />
                <span>
                  I accept the Scholars Mediatech Terms &amp; Privacy policy and
                  consent to receive account verification communications. *
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ede1c6] pt-3">
                <Link
                  to="/client/login"
                  className="text-xs font-bold text-[#8c5e0f] hover:underline"
                >
                  Already have a client account? Client Login
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#b57d18] bg-gradient-to-r from-[#f6d56b] to-[#c28b22] px-4 py-2.5 text-sm font-extrabold text-[#092754] shadow-md disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating Account…
                    </>
                  ) : (
                    <>
                      Register Client Account <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PortalPublicShell>
  );
}
