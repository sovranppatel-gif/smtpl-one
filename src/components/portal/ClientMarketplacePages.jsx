import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  MessageSquare,
  Receipt,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import { SERVICES_CATALOG } from "../../data/servicesCatalog.js";
import { ServiceEnquiryModal } from "../Landingpage/ServiceModals.jsx";

export function ClientFindFreelancersPage() {
  const { user, logout } = usePortalAuth("client");
  const { categories, loading } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: true,
    useNetworkFallbackCache: true,
  });
  const [search, setSearch] = useState("");
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = Array.isArray(categories) ? categories : [];
    if (!q) return list;
    return list.filter(
      (cat) =>
        String(cat.name || "").toLowerCase().includes(q) ||
        String(cat.shortDescription || "").toLowerCase().includes(q) ||
        (Array.isArray(cat.subcategories) &&
          cat.subcategories.some((s) =>
            String(s.name || "").toLowerCase().includes(q)
          ))
    );
  }, [categories, search]);

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection="Find Freelancers"
      onLogout={logout}
    >
      <section className="space-y-5">
        <div className="rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8c5e0f]">
                Marketplace Discovery
              </p>
              <h2
                className="mt-1 text-2xl font-extrabold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Find Verified Freelancers by Service
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#455168]">
                Select any digital service category to explore verified
                freelancers, compare skills and starting pricing, or submit a
                managed enquiry for tailored recommendations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#092754] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#10376e]"
            >
              Submit Managed Enquiry <ArrowRight size={14} />
            </button>
          </div>

          <div className="relative mt-4 max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services or subcategories (e.g. Video Editing, SEO)..."
              className="min-h-[42px] w-full rounded-lg border border-[#d5c5a3] bg-[#fffdf8] pl-10 pr-4 text-xs text-[#111d36] outline-none focus:border-[#092754]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-xl border border-[#e2d2ae] bg-white p-5"
              />
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-xl border border-[#e2d2ae] bg-white p-8 text-center shadow-sm">
            <Users size={28} className="mx-auto text-[#8c5e0f]" />
            <p className="mt-3 text-sm font-extrabold text-[#092754]">
              No matching service categories found
            </p>
            <p className="mt-1 text-xs text-[#455168]">
              Try another keyword or clear your search filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((cat) => (
              <article
                key={cat.slug}
                className="flex flex-col justify-between rounded-xl border border-[#e2d2ae] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c28b22] hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#092754]">
                      {cat.name}
                    </h3>
                    <span className="shrink-0 rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[11px] font-bold text-[#8c5e0f]">
                      {cat.eligibleFreelancersCount ?? 0} Freelancers
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#455168]">
                    {cat.shortDescription}
                  </p>
                  {Array.isArray(cat.subcategories) &&
                    cat.subcategories.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {cat.subcategories.slice(0, 3).map((sub) => (
                          <span
                            key={sub._id || sub.slug}
                            className="rounded-md bg-[#fff8e9] px-2 py-0.5 text-[10px] font-semibold text-[#092754]"
                          >
                            {sub.name}
                          </span>
                        ))}
                      </div>
                    )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#f0e6d2] pt-3">
                  <Link
                    to={`/services/${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#092754] hover:text-[#8c5e0f]"
                  >
                    Browse Freelancers <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(true)}
                    className="text-xs font-bold text-[#8c5e0f] hover:underline"
                  >
                    Get Quote
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        initialService={SERVICES_CATALOG[0]}
        source="client-section"
        onClose={() => setEnquiryOpen(false)}
      />
    </PortalDashboardShell>
  );
}

const SECTION_ICON_MAP = {
  "My Hires": Briefcase,
  "My Projects": FolderKanban,
  "My Quotations": FileSpreadsheet,
  Messages: MessageSquare,
  Payments: CreditCard,
  Invoices: Receipt,
  "Reviews & Ratings": Star,
};

export function ClientComingSoonPage({
  sectionKey,
  title,
  subtitle,
  highlights = [],
}) {
  const { user, logout } = usePortalAuth("client");
  const Icon = SECTION_ICON_MAP[sectionKey] || Sparkles;

  return (
    <PortalDashboardShell
      roleLabel="Client Portal"
      user={user}
      activeSection={sectionKey}
      onLogout={logout}
    >
      <section className="mx-auto max-w-[920px] space-y-5">
        <div className="rounded-xl border border-[#e2d2ae] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#e2d2ae] bg-[#fff8e9] text-[#8c5e0f]">
                <Icon size={24} aria-hidden="true" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#8c5e0f]">
                  Coming Soon · Planned Marketplace Module
                </span>
                <h2
                  className="mt-2 text-2xl font-extrabold text-[#092754]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#455168]">
                  {subtitle}
                </p>
              </div>
            </div>
          </div>

          {highlights.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {highlights.map((item) => (
                <div
                  key={item.title}
                  className="rounded-lg border border-[#ede1c6] bg-[#fffdf8] p-4"
                >
                  <p className="text-xs font-extrabold text-[#092754]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#455168]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3 border-t border-[#ede1c6] pt-5">
            <Link
              to="/client/dashboard"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#092754] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#10376e]"
            >
              Back to Dashboard
            </Link>
            <Link
              to="/client/find-freelancers"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#e2d2ae] bg-[#fff8e9] px-4 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#f6ead0]"
            >
              Find Freelancers <ArrowRight size={14} />
            </Link>
            <Link
              to="/client/enquiries"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#e2d2ae] bg-white px-4 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#fff8e9]"
            >
              <ClipboardList size={14} /> View My Enquiries
            </Link>
          </div>
        </div>
      </section>
    </PortalDashboardShell>
  );
}
