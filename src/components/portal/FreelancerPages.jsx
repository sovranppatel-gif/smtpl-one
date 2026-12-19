import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import ProfileAvatarField from "./ProfileAvatarField.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import {
  experienceLevels,
  indianStates,
} from "../community/CommunityJoinForm.jsx";
import {
  getFreelancerDashboard,
  getFreelancerProfile,
  getFreelancerServices,
  resubmitFreelancerApproval,
  updateFreelancerAvailability,
  updateFreelancerProfile,
} from "../../utils/portalAuthApi.js";

const AVAILABILITY_CHOICES = [
  { value: "AVAILABLE", label: "Available" },
  { value: "BUSY", label: "Busy" },
  { value: "UNAVAILABLE", label: "Unavailable" },
];

const AVAILABILITY_DISPLAY = {
  AVAILABLE: "Available",
  BUSY: "Busy",
  UNAVAILABLE: "Unavailable",
  FULL_TIME: "Available (Full-time)",
  PART_TIME: "Available (Part-time)",
  PROJECT_BASED: "Available (Project-based)",
};

function ApprovalStatusBanner({ account, onResubmitted, onError }) {
  const [busy, setBusy] = useState(false);
  const accountStatus = account?.accountStatus;
  const approval = account?.approvalStatus || "PENDING_APPROVAL";

  let tone = "border-[#f2d98a] bg-[#fff8e1] text-[#7a5a00]";
  let title = "Pending Approval";
  let body =
    "Your profile has been submitted successfully and is awaiting Master Admin approval.";

  if (accountStatus === "SUSPENDED" || accountStatus === "DISABLED") {
    tone = "border-[#f0b4b4] bg-[#fef2f2] text-[#991b1b]";
    title = accountStatus === "SUSPENDED" ? "Suspended" : "Disabled";
    body = account?.suspendedReason
      ? `Your account is hidden from public listings. Reason: ${account.suspendedReason}`
      : "Your account is hidden from public listings. Please contact support.";
  } else if (approval === "REJECTED") {
    tone = "border-[#f0b4b4] bg-[#fef2f2] text-[#991b1b]";
    title = "Rejected";
    body = `Your profile was not approved. Reason: ${account?.rejectionReason || "No reason provided."} Update your profile, services and portfolio, then resubmit for approval.`;
  } else if (approval === "APPROVED") {
    tone = "border-[#b7e4c7] bg-[#ecfdf3] text-[#14532d]";
    title = "Approved";
    body =
      "Your profile is approved and eligible to appear in public marketplace listings.";
  }

  const handleResubmit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await resubmitFreelancerApproval();
      await onResubmitted();
    } catch (err) {
      onError(err?.message || "Unable to resubmit profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="status"
      data-testid="approval-status-banner"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm ${tone}`}
    >
      <div className="min-w-0">
        <p className="text-xs font-extrabold uppercase tracking-wide">
          Approval status: {title}
        </p>
        <p className="mt-1">{body}</p>
      </div>
      {approval === "REJECTED" && accountStatus === "ACTIVE" ? (
        <div className="flex flex-wrap gap-2">
          <Link
            to="/freelancer/profile"
            className="rounded-md border border-current px-3 py-1.5 text-xs font-bold"
          >
            Edit Profile
          </Link>
          <button
            type="button"
            onClick={handleResubmit}
            disabled={busy}
            className="rounded-md bg-[#991b1b] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {busy ? "Submitting…" : "Resubmit for Approval"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function FreelancerDashboardPage() {
  const { user, logout, refreshSession } = usePortalAuth();
  const [dash, setDash] = useState(null);
  const [loading, setLoading] = useState(true);
  const [availBusy, setAvailBusy] = useState(false);
  const [error, setError] = useState("");

  const loadDash = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getFreelancerDashboard();
      setDash(res.dashboard || null);
    } catch (err) {
      setError(err?.message || "Unable to load freelancer dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDash();
  }, [loadDash]);

  const profile = dash?.profile || user?.profile || {};
  const stats = dash?.stats || {};
  const account = dash?.user || user || {};
  const completion = profile.profileCompletion || 0;
  const portfolioLinksCount = profile.portfolioLinks
    ? Object.values(profile.portfolioLinks).filter(Boolean).length
    : 0;
  const totalPortfolioItems =
    (stats.portfolioCount || 0) + portfolioLinksCount;

  const handleAvailabilityChange = async (nextVal) => {
    if (availBusy) return;
    setAvailBusy(true);
    try {
      await updateFreelancerAvailability(nextVal);
      await Promise.all([loadDash(), refreshSession()]);
    } catch (err) {
      setError(err?.message || "Unable to update availability.");
    } finally {
      setAvailBusy(false);
    }
  };

  const checklist = [
    { label: "Verify your email address", done: Boolean(account.emailVerified) },
    {
      label: "Select primary service category",
      done: Boolean(profile.primaryServiceSlug),
    },
    {
      label: "Add professional headline & bio",
      done: Boolean(profile.headline && profile.bio?.length >= 20),
    },
    {
      label: "List skills & experience level",
      done: Boolean(profile.skills?.length > 0 && profile.experienceLevel),
    },
    {
      label: "Add offered services",
      done: Boolean((stats.servicesCount || 0) > 0),
    },
    {
      label: "Add portfolio items or links",
      done: Boolean(totalPortfolioItems > 0),
    },
  ];

  return (
    <PortalDashboardShell
      roleLabel="Freelancer Portal"
      user={user}
      activeSection="Dashboard"
      unreadCountOverride={stats.unreadNotificationsCount}
      onLogout={logout}
    >
      <section className="space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Welcome Banner */}
        <ApprovalStatusBanner
          account={account}
          onResubmitted={loadDash}
          onError={setError}
        />
        <div className="rounded-md border border-[#e2d2ae] bg-gradient-to-br from-[#092754] via-[#10376e] to-[#061c3d] p-3 text-white shadow-sm sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#f3cf6d]">
                Freelancer Workspace
              </p>
              <h1
                className="mt-1.5 text-2xl font-extrabold sm:text-3xl"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Welcome, {profile.displayName || account.fullName}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-white/85">
                {profile.headline ||
                  "Complete your services and portfolio so our Admin team has accurate profile information."}
              </p>
            </div>

            <div className="rounded-md border border-white/20 bg-white/10 p-3 backdrop-blur">
              <label
                htmlFor="dash-avail-select"
                className="block text-[10px] font-bold uppercase tracking-wider text-[#f3cf6d]"
              >
                Availability Status
              </label>
              <select
                id="dash-avail-select"
                disabled={availBusy}
                value={
                  ["AVAILABLE", "BUSY", "UNAVAILABLE"].includes(
                    profile.availability
                  )
                    ? profile.availability
                    : "AVAILABLE"
                }
                onChange={(e) => handleAvailabilityChange(e.target.value)}
                className="mt-1.5 min-h-[38px] rounded-md border border-white/25 bg-[#061c3d] px-3 text-xs font-bold text-white outline-none"
              >
                {AVAILABILITY_CHOICES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <Link
              to="/freelancer/profile"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-gradient-to-r from-[#f6d56b] to-[#c28b22] px-3 py-2 text-xs font-extrabold text-[#092754]"
            >
              Edit Profile <ArrowRight size={14} />
            </Link>
            <Link
              to="/freelancer/services"
              className="inline-flex min-h-[40px] items-center rounded-md border border-white/30 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              Manage Services
            </Link>
            <Link
              to="/freelancer/portfolio"
              className="inline-flex min-h-[40px] items-center rounded-md border border-white/30 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              Add Portfolio Item
            </Link>
            <Link
              to="/freelancer/settings"
              className="inline-flex min-h-[40px] items-center rounded-md border border-white/30 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              Account Settings
            </Link>
          </div>
        </div>

        {/* Real Metrics Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Link
            to="/freelancer/profile"
            className="block rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 transition hover:border-[#092754] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754]"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <UserRound size={14} /> Completion
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading ? "—" : `${completion}%`}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f5e6c4]">
              <div
                className="h-full rounded-full bg-[#092754]"
                style={{ width: `${completion}%` }}
              />
            </div>
          </Link>

          <Link
            to="/freelancer/profile"
            className="block rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 transition hover:border-[#092754] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754]"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <Briefcase size={14} /> Primary Service
            </p>
            <p className="mt-2 text-sm font-extrabold text-[#092754]">
              {profile.primaryServiceName || "Not set"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#455168]">
              {stats.activeServicesCount ?? 0} active offering(s)
            </p>
          </Link>

          <Link
            to="/freelancer/profile"
            className="block rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 transition hover:border-[#092754] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754]"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <Sparkles size={14} /> Skills
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {profile.skills?.length ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[#455168]">Listed skills</p>
          </Link>

          <Link
            to="/freelancer/portfolio"
            className="block rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 transition hover:border-[#092754] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754]"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <FolderKanban size={14} /> Portfolio
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading ? "—" : stats.portfolioCount ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[#455168]">
              + {portfolioLinksCount} profile link(s)
            </p>
          </Link>

          <Link
            to={
              account.emailVerified
                ? "/freelancer/settings"
                : `/verify-email?email=${encodeURIComponent(account.email || "")}`
            }
            className="block rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 transition hover:border-[#092754] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754]"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <BadgeCheck size={14} /> Verification
            </p>
            <p className="mt-2 text-sm font-extrabold text-emerald-700">
              {account.emailVerified ? "Verified" : "Pending"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#455168]">
              Status: {account.accountStatus}
            </p>
          </Link>

          <Link
            to="/freelancer/profile"
            className="block rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 transition hover:border-[#092754] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754]"
          >
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <ShieldCheck size={14} /> Visibility
            </p>
            <p className="mt-2 text-sm font-extrabold text-[#092754]">
              {profile.visibilityStatus === "PUBLIC_READY"
                ? "Public Ready"
                : "Private Draft"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#455168]">
              {AVAILABILITY_DISPLAY[profile.availability] || "Available"}
            </p>
          </Link>
        </div>

        {/* Checklist & Recent Activity */}
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
            <h2
              className="text-lg font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Profile Completion Checklist
            </h2>
            <ul className="mt-3 space-y-2">
              {checklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-md border border-[#ede1c6] bg-white px-3.5 py-2.5 text-sm"
                >
                  <CheckCircle2
                    size={17}
                    className={
                      item.done ? "text-emerald-600" : "text-slate-300"
                    }
                  />
                  <span
                    className={
                      item.done
                        ? "font-semibold text-[#092754]"
                        : "text-[#455168]"
                    }
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-lg font-extrabold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Recent Activity
              </h2>
              <Link
                to="/freelancer/notifications"
                className="text-xs font-bold text-[#8c5e0f] hover:underline"
              >
                View all
              </Link>
            </div>
            {loading ? (
              <p className="mt-4 text-xs text-[#455168]">Loading activity…</p>
            ) : !dash?.recentNotifications?.length ? (
              <p className="mt-4 text-xs text-[#455168]">
                No recent activity notifications yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {dash.recentNotifications.map((n) => (
                  <li
                    key={n._id}
                    className="rounded-md border border-[#ede1c6] bg-white p-3 text-xs"
                  >
                    <p className="font-bold text-[#092754]">{n.title}</p>
                    <p className="mt-0.5 text-[#455168]">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </section>
    </PortalDashboardShell>
  );
}

export function FreelancerProfilePage() {
  const { user, refreshSession, logout } = usePortalAuth();
  const { categories: liveCategories } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [offeredServices, setOfferedServices] = useState([]);
  const [skillsDraft, setSkillsDraft] = useState("");

  const [form, setForm] = useState({
    displayName: "",
    mobile: "",
    headline: "",
    primaryServiceSlug: "",
    skills: [],
    languages: "",
    experienceLevel: "",
    city: "",
    state: "",
    bio: "",
    pricingModel: "",
    availability: "AVAILABLE",
    visibilityStatus: "PRIVATE_DRAFT",
    portfolioLinks: {
      website: "",
      behance: "",
      dribbble: "",
      github: "",
      linkedin: "",
    },
  });

  useEffect(() => {
    let active = true;
    Promise.all([getFreelancerProfile(), getFreelancerServices({ limit: 20 })])
      .then(([res, svcRes]) => {
        if (!active) return;
        setOfferedServices(Array.isArray(svcRes?.rows) ? svcRes.rows : []);
        const p = res.profile;
        if (!p) return;
        setForm({
          displayName: p.displayName || "",
          mobile: user?.mobile || "",
          headline: p.headline || "",
          primaryServiceSlug: p.primaryServiceSlug || liveCategories[0]?.slug || "",
          skills: Array.isArray(p.skills) ? p.skills : [],
          languages: Array.isArray(p.languages) ? p.languages.join(", ") : "",
          experienceLevel: p.experienceLevel || "",
          city: p.city || "",
          state: p.state || "",
          bio: p.bio || "",
          pricingModel: p.pricingModel || "",
          availability: p.availability || "AVAILABLE",
          visibilityStatus: p.visibilityStatus || "PRIVATE_DRAFT",
          portfolioLinks: {
            website: p.portfolioLinks?.website || "",
            behance: p.portfolioLinks?.behance || "",
            dribbble: p.portfolioLinks?.dribbble || "",
            github: p.portfolioLinks?.github || "",
            linkedin: p.portfolioLinks?.linkedin || "",
          },
        });
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.mobile]);

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setError("");
    setNotice("");
  };

  const addSkills = () => {
    const newSkills = skillsDraft
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
    if (!newSkills.length) return;

    const skills = [...form.skills];
    for (const skill of newSkills) {
      if (!skills.some((existing) => existing.toLowerCase() === skill.toLowerCase())) {
        skills.push(skill);
      }
    }
    if (skills.length > 20) {
      setError("You can add up to 20 skills.");
      return;
    }

    setForm((prev) => ({ ...prev, skills }));
    setSkillsDraft("");
    setError("");
    setNotice("");
  };

  const removeSkill = (skillToRemove) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((skill) => skill !== skillToRemove),
    }));
    setError("");
    setNotice("");
  };

  const setLinkField = (key) => (e) => {
    setForm((prev) => ({
      ...prev,
      portfolioLinks: { ...prev.portfolioLinks, [key]: e.target.value },
    }));
    setError("");
    setNotice("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateFreelancerProfile(form);
      await refreshSession();
      setNotice("Freelancer profile updated successfully.");
    } catch (err) {
      setError(err?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 py-2 text-sm text-[#111d36] outline-none focus:border-[#092754]";
  const labelClass = "mb-1.5 block text-xs font-bold text-[#092754]";

  return (
    <PortalDashboardShell
      roleLabel="Freelancer Portal"
      user={user}
      activeSection="My Profile"
      onLogout={logout}
    >
      <div className="mx-auto max-w-[920px] space-y-5">
        <div className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ede1c6] pb-3">
            <div>
              <h1
                className="text-2xl font-extrabold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                My Freelancer Profile
              </h1>
              <p className="mt-1 text-xs text-[#455168]">
                Verified email: <strong>{user?.email}</strong> · Completion:{" "}
                <strong>{user?.profile?.profileCompletion ?? 0}%</strong>
              </p>
            </div>
            <Link
              to="/freelancer/services"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-3.5 text-xs font-bold text-[#092754]"
            >
              Manage Offered Services ({offeredServices.length})
            </Link>
          </div>

          {loading ? (
            <p className="py-5 text-sm text-[#455168]">Loading profile…</p>
          ) : (
            <form onSubmit={handleSave} className="mt-5 space-y-5">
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

              <ProfileAvatarField
                user={user}
                role="freelancer"
                onUploaded={async () => {
                  setError("");
                  await refreshSession("freelancer");
                  setNotice("Profile photo updated.");
                }}
                onError={(msg) => setError(msg)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fp-displayName" className={labelClass}>
                    Display Name *
                  </label>
                  <input
                    id="fp-displayName"
                    required
                    value={form.displayName}
                    onChange={setField("displayName")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-mobile" className={labelClass}>
                    Mobile Number
                  </label>
                  <input
                    id="fp-mobile"
                    type="tel"
                    value={form.mobile}
                    onChange={setField("mobile")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-service" className={labelClass}>
                    Primary Service Category *
                  </label>
                  <select
                    id="fp-service"
                    value={form.primaryServiceSlug}
                    onChange={setField("primaryServiceSlug")}
                    className={inputClass}
                  >
                    {form.primaryServiceSlug &&
                    !liveCategories.some((c) => c.slug === form.primaryServiceSlug) ? (
                      <option value={form.primaryServiceSlug}>
                        {form.primaryServiceSlug} (Saved / Historical)
                      </option>
                    ) : null}
                    {liveCategories.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fp-exp" className={labelClass}>
                    Experience Level *
                  </label>
                  <select
                    id="fp-exp"
                    value={form.experienceLevel}
                    onChange={setField("experienceLevel")}
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select experience
                    </option>
                    {experienceLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fp-city" className={labelClass}>
                    City *
                  </label>
                  <input
                    id="fp-city"
                    required
                    value={form.city}
                    onChange={setField("city")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-state" className={labelClass}>
                    State *
                  </label>
                  <select
                    id="fp-state"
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
                  <label htmlFor="fp-headline" className={labelClass}>
                    Professional Headline *
                  </label>
                  <input
                    id="fp-headline"
                    required
                    value={form.headline}
                    onChange={setField("headline")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-skills" className={labelClass}>
                    Skills
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="fp-skills"
                      value={skillsDraft}
                      onChange={(event) => setSkillsDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          addSkills();
                        }
                      }}
                      placeholder="Type a skill and press Enter"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={addSkills}
                      aria-label="Add skill"
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-md bg-[#092754] px-3 text-xs font-bold text-white"
                    >
                      <Plus size={16} />
                      Add
                    </button>
                  </div>
                  {form.skills.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-2" aria-label="Added skills">
                      {form.skills.map((skill) => (
                        <li
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-full border border-[#d5c5a3] bg-[#fff8e9] py-1 pl-3 pr-1 text-xs font-medium text-[#092754]"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            aria-label={`Remove ${skill}`}
                            className="rounded-full p-1 hover:bg-[#ede1c6]"
                          >
                            <X size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-1 text-[11px] text-[#455168]">
                    Add up to 20 skills. Use commas to add several at once.
                  </p>
                </div>

                <div>
                  <label htmlFor="fp-languages" className={labelClass}>
                    Languages (Comma-separated)
                  </label>
                  <input
                    id="fp-languages"
                    placeholder="e.g. English, Hindi"
                    value={form.languages}
                    onChange={setField("languages")}
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="fp-bio" className={labelClass}>
                    Professional Bio *
                  </label>
                  <textarea
                    id="fp-bio"
                    rows={4}
                    required
                    value={form.bio}
                    onChange={setField("bio")}
                    className={`${inputClass} min-h-[104px] resize-y`}
                  />
                </div>

                <div>
                  <label htmlFor="fp-availability" className={labelClass}>
                    Availability Status
                  </label>
                  <select
                    id="fp-availability"
                    value={form.availability}
                    onChange={setField("availability")}
                    className={inputClass}
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="BUSY">Busy</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                    <option value="FULL_TIME">Full-time Availability</option>
                    <option value="PART_TIME">Part-time Availability</option>
                    <option value="PROJECT_BASED">Project-based</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="fp-visibility" className={labelClass}>
                    Profile Visibility
                  </label>
                  <select
                    id="fp-visibility"
                    value={form.visibilityStatus}
                    onChange={setField("visibilityStatus")}
                    className={inputClass}
                  >
                    <option value="PUBLIC_READY">Public Ready</option>
                    <option value="PRIVATE_DRAFT">Private Draft</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="fp-web" className={labelClass}>
                    Portfolio Website
                  </label>
                  <input
                    id="fp-web"
                    type="url"
                    value={form.portfolioLinks.website}
                    onChange={setLinkField("website")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-linkedin" className={labelClass}>
                    LinkedIn URL
                  </label>
                  <input
                    id="fp-linkedin"
                    type="url"
                    value={form.portfolioLinks.linkedin}
                    onChange={setLinkField("linkedin")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-behance" className={labelClass}>
                    Behance URL
                  </label>
                  <input
                    id="fp-behance"
                    type="url"
                    value={form.portfolioLinks.behance}
                    onChange={setLinkField("behance")}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fp-github" className={labelClass}>
                    GitHub URL
                  </label>
                  <input
                    id="fp-github"
                    type="url"
                    value={form.portfolioLinks.github}
                    onChange={setLinkField("github")}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-[#ede1c6] pt-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <Save size={16} /> Save Profile
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PortalDashboardShell>
  );
}
