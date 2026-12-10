import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import {
  ENQUIRY_STATUSES,
  SERVICES_CATALOG,
  findServiceBySlugOrName,
} from "../../data/servicesCatalog.js";
import {
  getClientEnquiries,
  getClientEnquiryById,
} from "../../utils/portalAuthApi.js";
import { ServiceEnquiryModal } from "../Landingpage/ServiceModals.jsx";

const STATUS_BADGE = {
  NEW: "border-sky-200 bg-sky-50 text-sky-800",
  CONTACTED: "border-amber-200 bg-amber-50 text-amber-800",
  IN_PROGRESS: "border-indigo-200 bg-indigo-50 text-indigo-800",
  QUOTED: "border-purple-200 bg-purple-50 text-purple-800",
  CONVERTED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CLOSED: "border-slate-300 bg-slate-100 text-slate-700",
};

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(iso);
  }
}

export function ClientEnquiriesListPage() {
  const { user, logout } = usePortalAuth();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [serviceSlug, setServiceSlug] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getClientEnquiries({
        page,
        limit: 10,
        q,
        status,
        serviceSlug,
      });
      setRows(Array.isArray(data.rows) ? data.rows : []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err?.message || "Unable to load your enquiries.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status, serviceSlug]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setPage(1);
      setQ(searchInput);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const preferredService =
    findServiceBySlugOrName(user?.profile?.interestedServiceSlug) ||
    SERVICES_CATALOG[0];

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="My Enquiries"
      onLogout={logout}
    >
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4 sm:p-5">
          <div>
            <h1
              className="text-2xl font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              My Service Enquiries
            </h1>
            <p className="mt-1 text-xs text-[#455168]">
              Track status updates on enquiries submitted from your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEnquiryOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#092754] px-4 py-2 text-sm font-bold text-white hover:bg-[#10376e]"
          >
            <Plus size={16} /> New Service Enquiry
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-3.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search reference code, service, requirement…"
              className="min-h-[42px] w-full rounded-xl border border-[#d5c5a3] bg-white py-2 pr-3 pl-9 text-sm"
            />
          </div>
          <select
            value={serviceSlug}
            onChange={(e) => {
              setServiceSlug(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by service"
            className="min-h-[42px] rounded-xl border border-[#d5c5a3] bg-white px-3 text-sm"
          >
            <option value="">All Services</option>
            {SERVICES_CATALOG.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="min-h-[42px] rounded-xl border border-[#d5c5a3] bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            {ENQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadList}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-3 text-xs font-bold text-[#092754]"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-[#e2d2ae] bg-[#fffdf8]">
          {loading ? (
            <p className="p-8 text-center text-sm text-[#455168]">
              Loading your enquiries…
            </p>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList size={30} className="mx-auto text-[#8c5e0f]" />
              <p className="mt-3 text-base font-bold text-[#092754]">
                No service enquiries found
              </p>
              <p className="mt-1 text-xs text-[#455168]">
                Submit a new service enquiry to get started with Scholars
                Mediatech.
              </p>
              <button
                type="button"
                onClick={() => setEnquiryOpen(true)}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white"
              >
                <Plus size={15} /> Submit Service Enquiry
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead className="border-b border-[#e2d2ae] bg-[#fff8e9] text-xs uppercase tracking-wide text-[#092754]">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Requirement Summary</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ede1c6]">
                  {rows.map((row) => (
                    <tr key={row._id} className="hover:bg-[#fff8e9]/45">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#092754]">
                        {row.referenceCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#092754]">
                        {row.serviceName}
                      </td>
                      <td className="max-w-[280px] truncate px-4 py-3 text-xs text-[#25334a]">
                        {row.requirement}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            STATUS_BADGE[row.status] || STATUS_BADGE.NEW
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#455168]">
                        {formatDateTime(row.submittedAt || row.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/client/enquiries/${row._id}`}
                          className="inline-flex rounded-lg bg-[#092754] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#10376e]"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#ede1c6] bg-[#fff8e9] px-4 py-3 text-xs text-[#455168]">
            <span>
              Showing {rows.length} of {pagination.total} enquiries
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        initialService={preferredService}
        source="client-section"
        onClose={() => {
          setEnquiryOpen(false);
          loadList();
        }}
      />
    </PortalDashboardShell>
  );
}

export function ClientEnquiryDetailPage() {
  const { id } = useParams();
  const { user, logout } = usePortalAuth();
  const [entry, setEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    getClientEnquiryById(id)
      .then((res) => {
        if (active) setEntry(res.entry || null);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load enquiry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="My Enquiries"
      breadcrumbs={[
        { label: "Client Portal", to: "/client/dashboard" },
        { label: "My Enquiries", to: "/client/enquiries" },
        { label: entry?.referenceCode || "Enquiry Detail" },
      ]}
      onLogout={logout}
    >
      <div className="mx-auto max-w-[820px] space-y-4">
        <Link
          to="/client/enquiries"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#e2d2ae] bg-white px-3.5 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
        >
          <ArrowLeft size={15} /> Back to My Enquiries
        </Link>

        {loading ? (
          <p className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-8 text-center text-sm text-[#455168]">
            Loading enquiry…
          </p>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#f0b4b4] bg-[#fef2f2] p-5 text-sm text-[#991b1b]"
          >
            {error}
          </div>
        ) : entry ? (
          <article className="space-y-5 rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ede1c6] pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-[#8c5e0f]">
                  {entry.referenceCode}
                </p>
                <h1
                  className="mt-1 text-2xl font-extrabold text-[#092754]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {entry.serviceName}
                </h1>
              </div>
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${
                  STATUS_BADGE[entry.status] || STATUS_BADGE.NEW
                }`}
              >
                {entry.status}
              </span>
            </div>

            <dl className="grid gap-3 rounded-xl border border-[#ede1c6] bg-[#fff8e9] p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-bold text-[#8c5e0f]">Contact Name</dt>
                <dd className="mt-0.5 font-semibold text-[#092754]">
                  {entry.fullName}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#8c5e0f]">Contact Preference</dt>
                <dd className="mt-0.5 font-semibold text-[#092754]">
                  {entry.contactPreference} ({entry.mobile})
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#8c5e0f]">Estimated Budget</dt>
                <dd className="mt-0.5 font-semibold text-[#092754]">
                  {entry.estimatedBudget || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#8c5e0f]">Preferred Deadline</dt>
                <dd className="mt-0.5 font-semibold text-[#092754]">
                  {entry.preferredDeadline || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#8c5e0f]">Submitted On</dt>
                <dd className="mt-0.5 font-semibold text-[#092754]">
                  {formatDateTime(entry.submittedAt || entry.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#8c5e0f]">Last Updated</dt>
                <dd className="mt-0.5 font-semibold text-[#092754]">
                  {formatDateTime(entry.updatedAt)}
                </dd>
              </div>
            </dl>

            <div>
              <h2 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#8c5e0f]">
                Project Requirement
              </h2>
              <p className="whitespace-pre-wrap rounded-xl border border-[#ede1c6] bg-white p-4 text-sm leading-relaxed text-[#111d36]">
                {entry.requirement}
              </p>
            </div>
          </article>
        ) : null}
      </div>
    </PortalDashboardShell>
  );
}
