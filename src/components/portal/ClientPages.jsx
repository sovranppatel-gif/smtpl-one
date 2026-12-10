import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Loader2,
  Save,
  UserRound,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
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
  const { user, logout } = usePortalAuth();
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

  const profile = dash?.profile || user?.profile || {};
  const stats = dash?.stats || {};
  const account = dash?.user || user || {};
  const completion = profile.profileCompletion || 0;
  const preferredService =
    findServiceBySlugOrName(profile.interestedServiceSlug) ||
    SERVICES_CATALOG[0];

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="Dashboard"
      unreadCountOverride={stats.unreadNotificationsCount}
      onLogout={logout}
    >
      <section className="space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-2xl border border-[#e2d2ae] bg-gradient-to-br from-[#092754] via-[#10376e] to-[#061c3d] p-5 text-white shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#f3cf6d]">
            Client Workspace
          </p>
          <h1
            className="mt-1.5 text-2xl font-extrabold sm:text-3xl"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Welcome, {profile.contactName || account.fullName}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/85">
            {profile.clientType === "BUSINESS" && profile.businessName
              ? `${profile.businessName} · Business Account`
              : "Individual Client Account"}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#f6d56b] to-[#c28b22] px-5 py-2 text-xs font-extrabold text-[#092754]"
            >
              Submit Service Enquiry <ArrowRight size={15} />
            </button>
            <Link
              to="/client/enquiries"
              className="inline-flex min-h-[42px] items-center rounded-full border border-white/35 bg-white/10 px-5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              View My Enquiries
            </Link>
            <Link
              to="/#services"
              className="inline-flex min-h-[42px] items-center rounded-full border border-white/35 bg-white/10 px-5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              Explore 15 Services
            </Link>
          </div>
        </div>

        {/* Real Scoped Client Enquiry Counts */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <ClipboardList size={14} /> Total Enquiries
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading ? "—" : stats.totalEnquiries ?? 0}
            </p>
          </article>

          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <Clock size={14} /> New
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading ? "—" : stats.newCount ?? 0}
            </p>
          </article>

          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              Contacted / Active
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading ? "—" : stats.contactedOrInProgressCount ?? 0}
            </p>
          </article>

          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <FileCheck2 size={14} /> Quoted
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading ? "—" : stats.quotedCount ?? 0}
            </p>
          </article>

          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              Closed / Converted
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {loading
                ? "—"
                : (stats.closedCount ?? 0) + (stats.convertedCount ?? 0)}
            </p>
          </article>

          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">
              <UserRound size={14} /> Profile
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#092754]">
              {completion}%
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
              <BadgeCheck size={13} />{" "}
              {account.emailVerified ? "Verified" : "Pending"}
            </p>
          </article>
        </div>

        {/* Recent Enquiries + Profile Summary */}
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-lg font-extrabold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Recent Enquiry Activity
              </h2>
              <Link
                to="/client/enquiries"
                className="text-xs font-bold text-[#8c5e0f] hover:underline"
              >
                View all
              </Link>
            </div>
            {loading ? (
              <p className="mt-4 text-xs text-[#455168]">Loading enquiries…</p>
            ) : !dash?.recentEnquiries?.length ? (
              <p className="mt-4 text-xs text-[#455168]">
                No service enquiries submitted yet. Click &ldquo;Submit Service
                Enquiry&rdquo; above to get started.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {dash.recentEnquiries.map((enq) => (
                  <li key={enq._id}>
                    <Link
                      to={`/client/enquiries/${enq._id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#ede1c6] bg-white p-3 text-xs transition hover:border-[#c28b22]"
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
                        <span className="inline-block rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[10px] font-bold text-[#092754]">
                          {enq.status}
                        </span>
                        <p className="mt-1 text-[10px] text-[#455168]">
                          {formatShortDate(enq.submittedAt || enq.createdAt)}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-5">
            <h2
              className="text-lg font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Client Profile Summary
            </h2>
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between gap-2 border-b border-[#ede1c6] pb-2">
                <dt className="text-[#455168]">Contact Name</dt>
                <dd className="font-semibold text-[#092754]">
                  {profile.contactName || account.fullName}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#ede1c6] pb-2">
                <dt className="text-[#455168]">Mobile</dt>
                <dd className="font-semibold text-[#092754]">
                  {profile.mobile || account.mobile || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#ede1c6] pb-2">
                <dt className="text-[#455168]">Location</dt>
                <dd className="font-semibold text-[#092754]">
                  {profile.city && profile.state
                    ? `${profile.city}, ${profile.state}`
                    : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#455168]">Business Category</dt>
                <dd className="font-semibold text-[#092754]">
                  {profile.businessCategory || "—"}
                </dd>
              </div>
            </dl>
            <Link
              to="/client/profile"
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#092754] bg-white px-4 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
            >
              Edit Client Profile <ArrowRight size={15} />
            </Link>
          </article>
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
    "min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white px-3.5 py-2 text-sm text-[#111d36] outline-none focus:border-[#092754]";
  const labelClass = "mb-1.5 block text-xs font-bold text-[#092754]";

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="My Profile"
      onLogout={logout}
    >
      <div className="mx-auto max-w-[820px] rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-5 sm:p-7">
        <div className="border-b border-[#ede1c6] pb-4">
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
          <p className="py-8 text-sm text-[#455168]">Loading profile…</p>
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-5">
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

            <div className="flex justify-end border-t border-[#ede1c6] pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#092754] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-60"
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
