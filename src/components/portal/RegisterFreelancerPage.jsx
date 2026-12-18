import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Sparkles,
} from "lucide-react";
import { PortalPublicShell } from "./PortalLayout.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import {
  experienceLevels,
  indianStates,
} from "../community/CommunityJoinForm.jsx";
import { registerFreelancer } from "../../utils/portalAuthApi.js";

const AVAILABILITY_CHOICES = [
  { value: "FULL_TIME", label: "Full-time Availability" },
  { value: "PART_TIME", label: "Part-time Availability" },
  { value: "PROJECT_BASED", label: "Project-based" },
  { value: "UNAVAILABLE", label: "Currently Unavailable" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function RegisterFreelancerPage() {
  const navigate = useNavigate();
  const {
    categories: liveCategories,
    loading: loadingCatalog,
  } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  const [step, setStep] = useState(1);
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
    primaryServiceSlug: "",
    skills: "",
    experienceLevel: "",
    city: "",
    state: "",
    headline: "",
    bio: "",
    portfolioWebsite: "",
    behanceUrl: "",
    dribbbleUrl: "",
    githubUrl: "",
    linkedinUrl: "",
    pricingModel: "",
    availability: "PROJECT_BASED",
  });

  useEffect(() => {
    if (!form.primaryServiceSlug && liveCategories.length > 0) {
      setForm((prev) => ({
        ...prev,
        primaryServiceSlug: liveCategories[0].slug,
      }));
    }
  }, [liveCategories, form.primaryServiceSlug]);

  const setField = (key) => (event) => {
    const val =
      event.target.type === "checkbox"
        ? event.target.checked
        : event.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
    if (error) setError("");
  };

  const validateStep1 = () => {
    if (form.fullName.trim().length < 2) {
      return "Please enter your full name (at least 2 characters).";
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }
    const digits = form.mobile.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return "Please enter a valid 10 to 15 digit mobile number.";
    }
    if (
      form.password.length < 8 ||
      !/[a-z]/.test(form.password) ||
      !/[A-Z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      return "Password must be at least 8 characters and include uppercase, lowercase, and a number.";
    }
    if (form.password !== form.confirmPassword) {
      return "Passwords do not match.";
    }
    if (!form.acceptTerms) {
      return "Please accept the Terms & Privacy Policy to continue.";
    }
    return "";
  };

  const validateStep2 = () => {
    if (!form.primaryServiceSlug) {
      return "Please select your primary service category.";
    }
    if (!form.experienceLevel) {
      return "Please select your experience level.";
    }
    if (!form.city.trim() || !form.state.trim()) {
      return "Please enter both your City and State.";
    }
    if (form.headline.trim().length < 5) {
      return "Please enter a professional headline (at least 5 characters).";
    }
    if (form.bio.trim().length < 20) {
      return "Please write a short introduction (at least 20 characters).";
    }
    return "";
  };

  const handleNext = () => {
    const msg = step === 1 ? validateStep1() : step === 2 ? validateStep2() : "";
    if (msg) {
      setError(msg);
      return;
    }
    setError("");
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const msg1 = validateStep1();
    if (msg1) {
      setStep(1);
      setError(msg1);
      return;
    }
    const msg2 = validateStep2();
    if (msg2) {
      setStep(2);
      setError(msg2);
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const data = await registerFreelancer({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        city: form.city.trim(),
        headline: form.headline.trim(),
        bio: form.bio.trim(),
        pricingModel: form.pricingModel.trim(),
      });
      const verifiedEmail = data.verification?.email || form.email.trim();
      try {
        sessionStorage.setItem(
          "smt_pending_verify",
          JSON.stringify({
            email: verifiedEmail,
            role: "freelancer",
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
        `/verify-email?email=${encodeURIComponent(verifiedEmail)}&role=freelancer`,
        {
        state: {
          email: verifiedEmail,
          role: "freelancer",
          message: data.message,
          verification: data.verification,
        },
      });
    } catch (err) {
      setError(err?.message || "Unable to complete registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 py-2.5 text-sm text-[#111d36] placeholder-[#7a8496] outline-none transition focus:border-[#092754] focus:ring-2 focus:ring-[#c28b22]/30";
  const labelClass = "mb-1.5 block text-xs font-bold text-[#092754]";

  return (
    <PortalPublicShell topRightLink={{ label: "Back to Home", to: "/" }}>
      <div className="mx-auto max-w-[820px]">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 border-b-[1.5px] border-[#c28b22] pb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#092754]">
            <Sparkles size={14} className="text-[#8c5e0f]" aria-hidden="true" />
            Freelancer Onboarding
          </span>
          <h1
            className="mt-3 text-3xl font-extrabold text-[#092754] sm:text-4xl"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Create Your Freelancer Account
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#455168]">
            Register with your skills and portfolio. Once your email is verified,
            your freelancer account activates immediately.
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
              Verify Your Email to Activate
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
              <p className="mt-1">
                <strong>Verification Delivery:</strong>{" "}
                {result.verification?.emailSent
                  ? "Verification email dispatched via Firebase."
                  : "Pending email provider configuration (.env)."}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/verify-email?email=${encodeURIComponent(
                  result.verification?.email || ""
                )}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#10376e]"
              >
                Open Verification Page <ArrowRight size={16} />
              </Link>
              <Link
                to="/freelancer/login"
                className="inline-flex min-h-[44px] items-center rounded-md border border-[#092754] bg-white px-3 py-2.5 text-sm font-bold text-[#092754] transition hover:bg-[#fff8e9]"
              >
                Go to Freelancer Login
              </Link>
            </div>
          </section>
        ) : (
          <div className="rounded-md border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] p-3 shadow-[0_18px_40px_rgba(9,39,84,0.09)] sm:p-5">
            {/* 3-Step Indicator */}
            <ol
              aria-label="Registration steps"
              className="mb-6 grid grid-cols-3 gap-2 border-b border-[#ede1c6] pb-3"
            >
              {[
                { num: 1, label: "Account Info" },
                { num: 2, label: "Professional Info" },
                { num: 3, label: "Portfolio" },
              ].map((item) => {
                const active = step === item.num;
                const done = step > item.num;
                return (
                  <li
                    key={item.num}
                    className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-bold ${
                      active
                        ? "border-[#092754] bg-[#092754] text-white"
                        : done
                          ? "border-[#c28b22] bg-[#fff8e9] text-[#092754]"
                          : "border-[#ede1c6] bg-white text-[#455168]"
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                        active
                          ? "bg-[#c28b22] text-[#092754]"
                          : done
                            ? "bg-[#092754] text-white"
                            : "bg-[#fff8e9] text-[#092754]"
                      }`}
                    >
                      {done ? <CheckCircle2 size={14} /> : item.num}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </li>
                );
              })}
            </ol>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="fl-fullname" className={labelClass}>
                      Full Name *
                    </label>
                    <input
                      id="fl-fullname"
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
                    <label htmlFor="fl-email" className={labelClass}>
                      Email Address *
                    </label>
                    <input
                      id="fl-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@gmail.com"
                      value={form.email}
                      onChange={setField("email")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-mobile" className={labelClass}>
                      Mobile Number *
                    </label>
                    <input
                      id="fl-mobile"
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
                    <label htmlFor="fl-password" className={labelClass}>
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        id="fl-password"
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
                    <label htmlFor="fl-confirm-pwd" className={labelClass}>
                      Confirm Password *
                    </label>
                    <input
                      id="fl-confirm-pwd"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={setField("confirmPassword")}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#ede1c6] bg-[#fff8e9]/70 p-3 text-xs leading-relaxed text-[#111d36]">
                      <input
                        type="checkbox"
                        checked={form.acceptTerms}
                        onChange={setField("acceptTerms")}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#092754]"
                      />
                      <span>
                        I confirm that the details provided are accurate and I
                        accept the Scholars Mediatech Terms &amp; Privacy
                        guidelines for account verification. *
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fl-service" className={labelClass}>
                      Primary Service Category *
                    </label>
                    <select
                      id="fl-service"
                      value={form.primaryServiceSlug}
                      onChange={setField("primaryServiceSlug")}
                      disabled={loadingCatalog && liveCategories.length === 0}
                      className={inputClass}
                    >
                      {liveCategories.length === 0 ? (
                        <option value="">
                          {loadingCatalog
                            ? "Loading active service categories..."
                            : "No active service categories available"}
                        </option>
                      ) : (
                        liveCategories.map((service) => (
                          <option key={service.slug} value={service.slug}>
                            {service.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="fl-exp" className={labelClass}>
                      Experience Level *
                    </label>
                    <select
                      id="fl-exp"
                      value={form.experienceLevel}
                      onChange={setField("experienceLevel")}
                      className={inputClass}
                    >
                      <option value="" disabled>
                        Select experience level
                      </option>
                      {experienceLevels.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="fl-city" className={labelClass}>
                      City *
                    </label>
                    <input
                      id="fl-city"
                      type="text"
                      required
                      placeholder="e.g. Raipur"
                      value={form.city}
                      onChange={setField("city")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-state" className={labelClass}>
                      State *
                    </label>
                    <select
                      id="fl-state"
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

                  <div className="sm:col-span-2">
                    <label htmlFor="fl-skills" className={labelClass}>
                      Additional Skills (Comma-separated)
                    </label>
                    <input
                      id="fl-skills"
                      type="text"
                      placeholder="e.g. Premiere Pro, After Effects, Motion Graphics, Color Grading"
                      value={form.skills}
                      onChange={setField("skills")}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="fl-headline" className={labelClass}>
                      Professional Headline *
                    </label>
                    <input
                      id="fl-headline"
                      type="text"
                      required
                      maxLength={160}
                      placeholder="e.g. Commercial Video Editor & Motion Designer"
                      value={form.headline}
                      onChange={setField("headline")}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="fl-bio" className={labelClass}>
                      Short Introduction *
                    </label>
                    <textarea
                      id="fl-bio"
                      rows={4}
                      required
                      maxLength={2000}
                      placeholder="Describe your experience, tools you work with, and the type of projects you enjoy."
                      value={form.bio}
                      onChange={setField("bio")}
                      className={`${inputClass} min-h-[104px] resize-y`}
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <p className="rounded-md border border-[#ede1c6] bg-[#fff8e9] px-3.5 py-2.5 text-xs text-[#25334a]">
                      Portfolio links are optional during initial registration
                      and can be updated anytime from your Freelancer Profile.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="fl-website" className={labelClass}>
                      Portfolio Website (Optional)
                    </label>
                    <input
                      id="fl-website"
                      type="url"
                      placeholder="https://yourportfolio.com"
                      value={form.portfolioWebsite}
                      onChange={setField("portfolioWebsite")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-linkedin" className={labelClass}>
                      LinkedIn URL (Optional)
                    </label>
                    <input
                      id="fl-linkedin"
                      type="url"
                      placeholder="https://linkedin.com/in/..."
                      value={form.linkedinUrl}
                      onChange={setField("linkedinUrl")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-behance" className={labelClass}>
                      Behance URL (Optional)
                    </label>
                    <input
                      id="fl-behance"
                      type="url"
                      placeholder="https://behance.net/..."
                      value={form.behanceUrl}
                      onChange={setField("behanceUrl")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-dribbble" className={labelClass}>
                      Dribbble URL (Optional)
                    </label>
                    <input
                      id="fl-dribbble"
                      type="url"
                      placeholder="https://dribbble.com/..."
                      value={form.dribbbleUrl}
                      onChange={setField("dribbbleUrl")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-github" className={labelClass}>
                      GitHub URL (Optional)
                    </label>
                    <input
                      id="fl-github"
                      type="url"
                      placeholder="https://github.com/..."
                      value={form.githubUrl}
                      onChange={setField("githubUrl")}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="fl-pricing" className={labelClass}>
                      Estimated Pricing Model (Optional)
                    </label>
                    <input
                      id="fl-pricing"
                      type="text"
                      placeholder="e.g. Per project / Per hour / Retainer"
                      value={form.pricingModel}
                      onChange={setField("pricingModel")}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="fl-availability" className={labelClass}>
                      Availability
                    </label>
                    <select
                      id="fl-availability"
                      value={form.availability}
                      onChange={setField("availability")}
                      className={inputClass}
                    >
                      {AVAILABILITY_CHOICES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ede1c6] pt-3">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep((s) => Math.max(1, s - 1));
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#092754] bg-white px-3 py-2.5 text-sm font-bold text-[#092754] hover:bg-[#fff8e9]"
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                ) : (
                  <Link
                    to="/freelancer/login"
                    className="text-xs font-bold text-[#8c5e0f] hover:underline"
                  >
                    Already registered? Freelancer Login
                  </Link>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#10376e]"
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                ) : (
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
                        Complete Registration <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </PortalPublicShell>
  );
}
