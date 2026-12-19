import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Bell,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FolderCheck,
  FolderKanban,
  Loader2,
  Save,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import PushNotificationCard from "./PushNotificationCard.jsx";
import ProfileAvatarField from "./ProfileAvatarField.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import {
  SERVICES_CATALOG,
  findServiceBySlugOrName,
} from "../../data/servicesCatalog.js";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import { indianStates } from "../community/CommunityJoinForm.jsx";
import {
  getClientDashboard,
  getClientProfile,
  updateClientProfile,
} from "../../utils/portalAuthApi.js";
import { ServiceEnquiryModal } from "../Landingpage/ServiceModals.jsx";

function formatShortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
  } catch {
    return String(iso);
  }
}

export function ClientDashboardPage() {
  const { user, logout } = usePortalAuth("client");
  const [dash, setDash] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const loadDash = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getClientDashboard();
      setDash(res.dashboard || null);
    } catch (err) {
      setError(err?.message || "Unable to load client dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDash();
  }, [loadDash]);

  useEffect(() => {
    const handlePush = () => {
      loadDash();
    };
    window.addEventListener("smt:push-received", handlePush);
    return () => window.removeEventListener("smt:push-received", handlePush);
  }, [loadDash]);

  const profile = dash?.profile || user?.profile || {};
  const stats = dash?.stats || {};
  const readiness = dash?.moduleReadiness || {};
  const account = dash?.user || user || {};
  const missingFields = Array.isArray(dash?.profileMissingFields)
    ? dash.profileMissingFields
    : [];
  const completion = profile.profileCompletion || 0;
  const preferredService =
    findServiceBySlugOrName(profile.interestedServiceSlug) ||
    SERVICES_CATALOG[0];

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const kpiCards = [
    {
      label: "Total Enquiries",
      value: stats.totalEnquiries ?? 0,
      icon: ClipboardList,
      ready: true,
      hint: `${stats.newCount ?? 0} new · ${stats.quotedCount ?? 0} quoted`,
    },
    {
      label: "Active Projects",
      value: stats.activeProjectsCount ?? 0,
      icon: FolderKanban,
      ready: Boolean(readiness.projects),
      hint: "Project workspace",
    },
    {
      label: "Total Hires",
      value: stats.totalHiresCount ?? 0,
      icon: Briefcase,
      ready: Boolean(readiness.hires),
      hint: "Verified contracts",
    },
    {
      label: "Pending Quotations",
      value: stats.pendingQuotationsCount ?? 0,
      icon: FileSpreadsheet,
      ready: Boolean(readiness.quotations),
      hint: "Proposals awaiting review",
    },
    {
      label: "Completed Projects",
      value: stats.completedProjectsCount ?? 0,
      icon: FolderCheck,
      ready: Boolean(readiness.projects),
      hint: "Delivered engagements",
    },
    {
      label: "Pending Payments",
      value: stats.pendingPaymentsCount ?? 0,
      icon: CreditCard,
      ready: Boolean(readiness.payments),
      hint: "Milestone invoices",
    },
  ];

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="Dashboard"
      pageTitle="Client Dashboard"
      unreadCountOverride={stats.unreadNotificationsCount}
      onLogout={logout}
    >
      <section className="space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3.5 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* A. Welcome Section */}
        <div className="rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e9] px-2.5 py-0.5 text-[#8c5e0f] border border-[#e2d2ae]">
                  <Sparkles size={12} /> Client Workspace
                </span>
                <span className="inline-flex items-center gap-1 text-[#455168] font-medium">
                  <CalendarDays size={13} className="text-[#8c5e0f]" />
                  {todayFormatted}
                </span>
              </div>

              <h1
                className="text-2xl font-extrabold text-[#092754] sm:text-3xl"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Welcome back, {profile.contactName || account.fullName || "Client"}
              </h1>
              <p className="text-sm text-[#455168]">
                {profile.clientType === "BUSINESS" && profile.businessName
                  ? `${profile.businessName} · Business Client Account`
                  : "Individual Client Account"}{" "}
                · Manage enquiries, discover specialists, and track notifications.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3.5 py-2.5">
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8c5e0f]">
                  Profile Completion
                </p>
                <p className="text-lg font-extrabold text-[#092754]">
                  {loading ? "—" : `${completion}%`}
                </p>
              </div>
              <div className="h-9 w-1.5 overflow-hidden rounded-full bg-[#ede1c6]">
                <div
                  className="w-full rounded-full bg-[#c28b22] transition-all duration-500"
                  style={{ height: `${Math.min(100, Math.max(8, completion))}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#f0e6d2] pt-4">
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#092754] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#10376e]"
            >
              Submit Service Enquiry <ArrowRight size={14} />
            </button>
            <Link
              to="/client/find-freelancers"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#c28b22] bg-[#fff8e9] px-4 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#f6ead0]"
            >
              <Users size={14} className="text-[#8c5e0f]" /> Find Freelancers
            </Link>
            <Link
              to="/client/projects"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#e2d2ae] bg-white px-4 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#fff8e9]"
            >
              <FolderKanban size={14} className="text-[#8c5e0f]" /> View My Projects
            </Link>
          </div>
        </div>

        {/* B. 6 KPI Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="flex flex-col justify-between rounded-xl border border-[#e2d2ae] bg-white p-4 shadow-sm transition hover:border-[#c28b22]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff8e9] text-[#8c5e0f]">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  {!card.ready && (
                    <span className="rounded-full border border-[#e2d2ae] bg-[#fffdf8] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                      Coming Soon
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#455168]">
                    {card.label}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#092754]">
                    {loading ? "—" : card.value}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#455168]">
                    {card.hint}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* F. Quick Actions */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setEnquiryOpen(true)}
            className="flex items-center justify-between rounded-xl border border-[#e2d2ae] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#c28b22]"
          >
            <div>
              <p className="text-xs font-extrabold text-[#092754]">Submit Enquiry</p>
              <p className="mt-0.5 text-[11px] text-[#455168]">Request custom quotes</p>
            </div>
            <ArrowRight size={16} className="text-[#8c5e0f]" />
          </button>

          <Link
            to="/client/find-freelancers"
            className="flex items-center justify-between rounded-xl border border-[#e2d2ae] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c28b22]"
          >
            <div>
              <p className="text-xs font-extrabold text-[#092754]">Browse Freelancers</p>
              <p className="mt-0.5 text-[11px] text-[#455168]">Explore 15 service categories</p>
            </div>
            <ArrowRight size={16} className="text-[#8c5e0f]" />
          </Link>

          <Link
            to="/client/enquiries"
            className="flex items-center justify-between rounded-xl border border-[#e2d2ae] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c28b22]"
          >
            <div>
              <p className="text-xs font-extrabold text-[#092754]">My Enquiries</p>
              <p className="mt-0.5 text-[11px] text-[#455168]">Track status &amp; quotes</p>
            </div>
            <ArrowRight size={16} className="text-[#8c5e0f]" />
          </Link>

          <Link
            to="/client/profile"
            className="flex items-center justify-between rounded-xl border border-[#e2d2ae] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c28b22]"
          >
            <div>
              <p className="text-xs font-extrabold text-[#092754]">Edit Profile</p>
              <p className="mt-0.5 text-[11px] text-[#455168]">Update company &amp; location</p>
            </div>
            <ArrowRight size={16} className="text-[#8c5e0f]" />
          </Link>
        </div>

        {/* C. Enquiry Overview + D. Project Overview */}
        <div className="grid gap-5 lg:grid-cols-2">
          <article className="rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6d2] pb-3">
              <div>
                <h2
                  className="text-lg font-extrabold text-[#092754]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  Enquiry Overview
                </h2>
                <p className="text-xs text-[#455168]">
                  Recent service enquiries synced from your account
                </p>
              </div>
              <Link
                to="/client/enquiries"
                className="text-xs font-bold text-[#8c5e0f] hover:underline"
              >
                View all →
              </Link>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-[#fff8e9] p-2">
                <p className="text-[10px] font-bold uppercase text-[#8c5e0f]">New</p>
                <p className="text-sm font-extrabold text-[#092754]">
                  {loading ? "—" : stats.newCount ?? 0}
                </p>
              </div>
              <div className="rounded-lg bg-[#fff8e9] p-2">
                <p className="text-[10px] font-bold uppercase text-[#8c5e0f]">Active</p>
                <p className="text-sm font-extrabold text-[#092754]">
                  {loading ? "—" : stats.contactedOrInProgressCount ?? 0}
                </p>
              </div>
              <div className="rounded-lg bg-[#fff8e9] p-2">
                <p className="text-[10px] font-bold uppercase text-[#8c5e0f]">Quoted</p>
                <p className="text-sm font-extrabold text-[#092754]">
                  {loading ? "—" : stats.quotedCount ?? 0}
                </p>
              </div>
              <div className="rounded-lg bg-[#fff8e9] p-2">
                <p className="text-[10px] font-bold uppercase text-[#8c5e0f]">Closed</p>
                <p className="text-sm font-extrabold text-[#092754]">
                  {loading
                    ? "—"
                    : (stats.closedCount ?? 0) + (stats.convertedCount ?? 0)}
                </p>
              </div>
            </div>

            {loading ? (
              <p className="mt-5 text-xs text-[#455168]">Loading enquiries…</p>
            ) : !dash?.recentEnquiries?.length ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#e2d2ae] bg-[#fffdf8] p-5 text-center">
                <ClipboardList size={22} className="mx-auto text-[#8c5e0f]" />
                <p className="mt-2 text-xs font-bold text-[#092754]">
                  No service enquiries submitted yet
                </p>
                <p className="mt-1 text-[11px] text-[#455168]">
                  Click &ldquo;Submit Service Enquiry&rdquo; above to get started.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {dash.recentEnquiries.map((enq) => (
                  <li key={enq._id}>
                    <Link
                      to={`/client/enquiries/${enq._id}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#ede1c6] bg-[#fffdf8] p-3 text-xs transition hover:border-[#c28b22] hover:bg-white"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#092754]">
                          {enq.serviceName} ·{" "}
                          <span className="font-mono text-[#8c5e0f]">
                            {enq.referenceCode}
                          </span>
                        </p>
                        <p className="mt-0.5 truncate text-[#455168]">
                          {enq.requirement}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="inline-block rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[10px] font-bold text-[#092754]">
                          {enq.status}
                        </span>
                        <p className="mt-1 text-[10px] text-[#455168]">
                          {formatShortDate(enq.submittedAt || enq.createdAt)} ·{" "}
                          <span className="font-bold text-[#8c5e0f]">
                            View Details
                          </span>
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>

          {/* D. Project Overview */}
          <article className="flex flex-col justify-between rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e6d2] pb-3">
                <div>
                  <h2
                    className="text-lg font-extrabold text-[#092754]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    Project Overview
                  </h2>
                  <p className="text-xs text-[#455168]">
                    Milestones, deliverable reviews &amp; completions
                  </p>
                </div>
                <span className="rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#8c5e0f]">
                  Coming Soon
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-dashed border-[#e2d2ae] bg-[#fffdf8] p-6 text-center">
                <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff8e9] text-[#8c5e0f]">
                  <FolderKanban size={22} />
                </span>
                <h3 className="mt-3 text-sm font-extrabold text-[#092754]">
                  No Active Managed Projects Yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#455168]">
                  Once the Projects &amp; Hiring workspace launches in the next
                  phase, your active milestones, freelancer submissions, and
                  completed deliverables will be tracked here in real time.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5 border-t border-[#f0e6d2] pt-4">
              <Link
                to="/client/projects"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e2d2ae] bg-[#fff8e9] px-3.5 py-2 text-xs font-bold text-[#092754] hover:bg-[#f6ead0]"
              >
                Open Projects Workspace <ArrowRight size={13} />
              </Link>
              <Link
                to="/client/find-freelancers"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e2d2ae] bg-white px-3.5 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
              >
                Browse Freelancers
              </Link>
            </div>
          </article>
        </div>

        {/* E. Recent Activities + G. Profile Completion */}
        <div className="grid gap-5 lg:grid-cols-2">
          <article className="rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#f0e6d2] pb-3">
              <div>
                <h2
                  className="text-lg font-extrabold text-[#092754]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  Recent Activities
                </h2>
                <p className="text-xs text-[#455168]">
                  Real enquiry, security, and account updates
                </p>
              </div>
              <Activity size={17} className="text-[#8c5e0f]" />
            </div>

            {loading ? (
              <p className="mt-4 text-xs text-[#455168]">Loading activity…</p>
            ) : !dash?.recentActivities?.length ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#e2d2ae] bg-[#fffdf8] p-5 text-center text-xs text-[#455168]">
                No recorded account activity yet. Submit a service enquiry or
                update your profile to see live updates here.
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {dash.recentActivities.map((act) => (
                  <li key={act.id}>
                    <Link
                      to={act.actionUrl || "/client/dashboard"}
                      className="flex items-start justify-between gap-3 rounded-lg border border-[#ede1c6] bg-[#fffdf8] p-3 text-xs transition hover:border-[#c28b22]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#092754]">{act.title}</p>
                        <p className="mt-0.5 line-clamp-1 text-[#455168]">
                          {act.description}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] font-semibold text-[#8c5e0f]">
                        {formatShortDate(act.timestamp)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>

          {/* G. Profile Completion */}
          <article className="flex flex-col justify-between rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#f0e6d2] pb-3">
                <div>
                  <h2
                    className="text-lg font-extrabold text-[#092754]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    Profile Completion
                  </h2>
                  <p className="text-xs text-[#455168]">
                    Keep business &amp; contact details current
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    account.emailVerified
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  <BadgeCheck size={13} />
                  {account.emailVerified ? "Email Verified" : "Verification Pending"}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#092754]">
                  <span>Completion Progress</span>
                  <span>{loading ? "—" : `${completion}%`}</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#f0e6d2]">
                  <div
                    className="h-full rounded-full bg-[#092754] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(4, completion))}%` }}
                  />
                </div>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                  {missingFields.length > 0 ? "Missing Fields" : "Profile Status"}
                </p>
                {missingFields.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {missingFields.map((field) => (
                      <span
                        key={field}
                        className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={14} /> All core profile fields are complete.
                  </p>
                )}
              </div>

              <dl className="mt-4 grid gap-2 border-t border-[#f0e6d2] pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#455168]">Contact Name</dt>
                  <dd className="font-semibold text-[#092754]">
                    {profile.contactName || account.fullName || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#455168]">Mobile</dt>
                  <dd className="font-semibold text-[#092754]">
                    {profile.mobile || account.mobile || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#455168]">Location</dt>
                  <dd className="font-semibold text-[#092754]">
                    {profile.city && profile.state
                      ? `${profile.city}, ${profile.state}`
                      : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 border-t border-[#f0e6d2] pt-3">
              <Link
                to="/client/profile"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#092754] bg-white px-3.5 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#fff8e9]"
              >
                Edit Client Profile <ArrowRight size={14} />
              </Link>
            </div>
          </article>
        </div>

        {/* H. Notification Preview + Browser/Desktop Push Setup */}
        <div className="grid gap-5 lg:grid-cols-2">
          <article className="rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#f0e6d2] pb-3">
              <div>
                <h2
                  className="text-lg font-extrabold text-[#092754]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  Notification Preview
                </h2>
                <p className="text-xs text-[#455168]">
                  {stats.unreadNotificationsCount ?? 0} unread alert
                  {stats.unreadNotificationsCount === 1 ? "" : "s"}
                </p>
              </div>
              <Link
                to="/client/notifications"
                className="text-xs font-bold text-[#8c5e0f] hover:underline"
              >
                View all notifications →
              </Link>
            </div>

            {loading ? (
              <p className="mt-4 text-xs text-[#455168]">
                Loading notifications…
              </p>
            ) : !dash?.recentNotifications?.length ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#e2d2ae] bg-[#fffdf8] p-5 text-center text-xs text-[#455168]">
                <Bell size={20} className="mx-auto text-[#8c5e0f]" />
                <p className="mt-2 font-bold text-[#092754]">No notifications yet</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {dash.recentNotifications.map((item) => {
                  const isUnread = !item.readAt;
                  const target = item.actionUrl || item.actionPath || "/client/notifications";
                  return (
                    <li key={item._id}>
                      <Link
                        to={target.startsWith("/client/") ? target : "/client/notifications"}
                        className={`flex items-start justify-between gap-3 rounded-lg border border-[#ede1c6] p-3 text-xs transition hover:border-[#c28b22] ${
                          isUnread ? "bg-[#fff8e9]/70" : "bg-[#fffdf8]"
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              isUnread ? "bg-[#c28b22]" : "bg-emerald-500"
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#092754]">{item.title}</p>
                            <p className="mt-0.5 line-clamp-1 text-[#455168]">
                              {item.message}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] text-[#455168]">
                          {formatShortDate(item.createdAt)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          <PushNotificationCard
            user={user}
            role="client"
            compact
            onPushEvent={() => loadDash()}
          />
        </div>
      </section>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        initialService={preferredService}
        source="client-section"
        onClose={() => {
          setEnquiryOpen(false);
          loadDash();
        }}
      />
    </PortalDashboardShell>
  );
}

export function ClientProfilePage() {
  const { user, refreshSession, logout } = usePortalAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    clientType: "INDIVIDUAL",
    businessName: "",
    contactName: "",
    mobile: "",
    city: "",
    state: "",
    businessCategory: "",
    interestedServiceSlug: "",
  });

  useEffect(() => {
    let active = true;
    getClientProfile()
      .then((res) => {
        if (!active || !res.profile) return;
        const p = res.profile;
        setForm({
          clientType: p.clientType || "INDIVIDUAL",
          businessName: p.businessName || "",
          contactName: p.contactName || user?.fullName || "",
          mobile: p.mobile || user?.mobile || "",
          city: p.city || "",
          state: p.state || "",
          businessCategory: p.businessCategory || "",
          interestedServiceSlug: p.interestedServiceSlug || "",
        });
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load client profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.fullName, user?.mobile]);

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setError("");
    setNotice("");
  };

  const { categories: liveCategories } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateClientProfile(form);
      await refreshSession();
      setNotice("Client profile updated successfully.");
    } catch (err) {
      setError(err?.message || "Failed to update client profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 py-2 text-sm text-[#111d36] outline-none focus:border-[#092754]";
  const labelClass = "mb-1.5 block text-xs font-bold text-[#092754]";

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="My Profile"
      onLogout={logout}
    >
      <div className="mx-auto max-w-[820px] rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-5">
        <div className="border-b border-[#ede1c6] pb-3">
          <h1
            className="text-2xl font-extrabold text-[#092754]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            My Client Profile
          </h1>
          <p className="mt-1 text-xs text-[#455168]">
            Verified email ({user?.email}) is managed separately from profile
            fields.
          </p>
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
              role="client"
              onUploaded={async () => {
                setError("");
                await refreshSession("client");
                setNotice("Profile photo updated.");
              }}
              onError={(msg) => setError(msg)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cp-type" className={labelClass}>
                  Client Type
                </label>
                <select
                  id="cp-type"
                  value={form.clientType}
                  onChange={setField("clientType")}
                  className={inputClass}
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="BUSINESS">Business / Organization</option>
                </select>
              </div>

              <div>
                <label htmlFor="cp-name" className={labelClass}>
                  Contact Full Name *
                </label>
                <input
                  id="cp-name"
                  required
                  value={form.contactName}
                  onChange={setField("contactName")}
                  className={inputClass}
                />
              </div>

              {form.clientType === "BUSINESS" && (
                <div className="sm:col-span-2">
                  <label htmlFor="cp-biz" className={labelClass}>
                    Business Name *
                  </label>
                  <input
                    id="cp-biz"
                    required
                    value={form.businessName}
                    onChange={setField("businessName")}
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label htmlFor="cp-mobile" className={labelClass}>
                  Mobile Number *
                </label>
                <input
                  id="cp-mobile"
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={setField("mobile")}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cp-biz-cat" className={labelClass}>
                  Business Category
                </label>
                <input
                  id="cp-biz-cat"
                  value={form.businessCategory}
                  onChange={setField("businessCategory")}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cp-city" className={labelClass}>
                  City *
                </label>
                <input
                  id="cp-city"
                  required
                  value={form.city}
                  onChange={setField("city")}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cp-state" className={labelClass}>
                  State *
                </label>
                <select
                  id="cp-state"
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
                <label htmlFor="cp-service" className={labelClass}>
                  Interested Service Category
                </label>
                <select
                  id="cp-service"
                  value={form.interestedServiceSlug}
                  onChange={setField("interestedServiceSlug")}
                  className={inputClass}
                >
                  <option value="">None selected</option>
                  {form.interestedServiceSlug &&
                  !liveCategories.some((c) => c.slug === form.interestedServiceSlug) ? (
                    <option value={form.interestedServiceSlug}>
                      {form.interestedServiceSlug} (Saved / Historical)
                    </option>
                  ) : null}
                  {liveCategories.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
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
    </PortalDashboardShell>
  );
}
