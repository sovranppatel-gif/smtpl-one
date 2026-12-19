import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Filter,
  IndianRupee,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Tag,
  UserRound,
  X,
} from "lucide-react";
import {
  PublicSiteFooter,
  PublicSiteHeader,
} from "../Landingpage/CommunityConnectLanding.jsx";
import { ServiceEnquiryModal } from "../Landingpage/ServiceModals.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import { resolveServiceIcon } from "../../data/serviceIcons.js";
import { API_URL } from "../../utils/api.js";
import UserAvatar from "../portal/UserAvatar.jsx";
import {
  fetchCategoryFreelancerFilters,
  fetchCategoryFreelancers,
} from "../../utils/marketplaceApi.js";
import {
  defaultLandingSettings,
  getLandingSettings,
} from "../../utils/siteSettings.js";

const AVAILABILITY_LABELS = {
  AVAILABLE: "Available Now",
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  PROJECT_BASED: "Project-based",
  BUSY: "Limited Availability",
  UNAVAILABLE: "Unavailable",
};

const PRICING_LABELS = {
  HOURLY: "Hourly",
  FIXED: "Fixed Project",
  CUSTOM_QUOTE: "Custom Quote",
};

function FreelancerListingCard({ fl, variant = "primary" }) {
  const isPrimary = variant === "primary" && fl.isPrimaryService !== false;
  const shownSkills = (fl.skillTags || []).slice(0, 4);
  const extraSkills = Math.max(0, (fl.skillTags || []).length - shownSkills.length);
  const primaryLabel = fl.primaryServiceName || fl.categoryName || "Other";

  return (
    <article
      data-listing-section={isPrimary ? "primary" : "additional"}
      data-public-id={fl.publicId}
      className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#e2d2ae] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c28b22] hover:shadow-md sm:p-5"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <UserAvatar
              user={fl}
              size="lg"
              className="!h-11 !w-11 text-white sm:!h-12 sm:!w-12"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="break-words text-sm font-extrabold text-[#092754] sm:text-base">
                  {fl.displayName}
                </h3>
                {isPrimary ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#c28b22] px-2 py-0.5 text-[10px] font-bold text-white">
                    <Star size={10} className="fill-current" /> Primary
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-[#092754]/20 bg-[#092754]/10 px-2 py-0.5 text-[10px] font-bold text-[#092754]">
                    Additional
                  </span>
                )}
                {fl.isDemo ? (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Demo Profile
                  </span>
                ) : null}
              </div>
              <p className="line-clamp-1 break-words text-xs font-semibold text-[#8c5e0f]">
                {fl.headline}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
            {AVAILABILITY_LABELS[fl.availability] || fl.availability}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#455168] sm:gap-2">
          {isPrimary ? (
            <span className="max-w-full break-words rounded-full bg-[#fff8e9] px-2.5 py-0.5 text-[#092754] ring-1 ring-[#e2d2ae]">
              {fl.categoryName}
            </span>
          ) : (
            <>
              <span className="max-w-full break-words rounded-full bg-[#092754]/5 px-2.5 py-0.5 text-[#092754] ring-1 ring-[#092754]/15">
                Primary: {primaryLabel}
              </span>
              <span className="max-w-full break-words rounded-full bg-[#fff8e9] px-2.5 py-0.5 text-[#8c5e0f] ring-1 ring-[#e2d2ae]">
                Additional: {fl.categoryName}
              </span>
            </>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#fffdf8] px-2.5 py-0.5 ring-1 ring-[#ede1c6]">
            <Award size={12} className="shrink-0 text-[#8c5e0f]" />
            {fl.experienceLevel}
          </span>
          {fl.city ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 ring-1 ring-[#ede1c6]">
              <MapPin size={11} className="shrink-0 text-[#8c5e0f]" />
              {fl.city}
            </span>
          ) : null}
        </div>

        <p className="mt-3 line-clamp-2 break-words text-xs leading-relaxed text-[#25334a]">
          {fl.shortBio}
        </p>

        {fl.subcategories?.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {fl.subcategories.slice(0, 3).map((sub) => (
              <span
                key={sub.id}
                className="max-w-full break-words rounded-md bg-[#fff8e9] px-2 py-0.5 text-[10px] font-bold text-[#8c5e0f]"
              >
                {sub.name}
              </span>
            ))}
          </div>
        ) : null}

        {shownSkills.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {shownSkills.map((skill) => (
              <span
                key={skill}
                className="max-w-full break-words rounded-full border border-[#d5c5a3] bg-[#fffdf8] px-2.5 py-0.5 text-[11px] font-semibold text-[#092754]"
              >
                {skill}
              </span>
            ))}
            {extraSkills > 0 ? (
              <span className="rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[11px] font-bold text-[#8c5e0f]">
                +{extraSkills} more
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ede1c6] pt-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#5c667d]">
            {PRICING_LABELS[fl.pricingType] || "Starting Rate"}
          </p>
          <p className="inline-flex items-center text-sm font-extrabold text-[#092754]">
            {typeof fl.startingPrice === "number" ? (
              <>
                <IndianRupee size={13} />
                {fl.startingPrice.toLocaleString("en-IN")}
              </>
            ) : (
              "Custom Quote"
            )}
          </p>
        </div>

        <Link
          to={`/freelancers/${encodeURIComponent(fl.publicId)}`}
          className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#10376e] min-[360px]:w-auto"
        >
          View Profile <ArrowRight size={13} />
        </Link>
      </div>
    </article>
  );
}

function SectionPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2d2ae] bg-white px-3.5 py-3 text-xs text-[#455168] sm:px-4">
      <span>
        Page <strong>{pagination.page}</strong> of{" "}
        <strong>{pagination.totalPages}</strong> ({pagination.total} freelancers)
      </span>
      <div className="flex w-full justify-end gap-2 min-[400px]:w-auto">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#e2d2ae] bg-[#fff8e9] px-3 py-1.5 font-bold text-[#092754] disabled:opacity-40 min-[400px]:flex-initial"
        >
          <ChevronLeft size={14} /> Previous
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() =>
            onPageChange(Math.min(pagination.totalPages, pagination.page + 1))
          }
          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#e2d2ae] bg-[#fff8e9] px-3 py-1.5 font-bold text-[#092754] disabled:opacity-40 min-[400px]:flex-initial"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export default function ServiceFreelancersPage() {
  const { slug = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [settings, setSettings] = useState(defaultLandingSettings);

  const {
    categories: navAllCategories,
    navigationCategories,
    loading: navLoading,
  } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  const [category, setCategory] = useState(null);
  const [filterMeta, setFilterMeta] = useState(null);
  const [primaryFreelancers, setPrimaryFreelancers] = useState([]);
  const [additionalFreelancers, setAdditionalFreelancers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    primaryTotal: 0,
    additionalTotal: 0,
    totalPages: 1,
  });
  const [primaryPagination, setPrimaryPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [additionalPagination, setAdditionalPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  // Active applied filter state synchronized cleanly with URL query parameters
  const [applied, setApplied] = useState(() => ({
    search: searchParams.get("search") || "",
    subcategory: searchParams.get("subcategory") || "",
    skills: searchParams.get("skills")
      ? searchParams.get("skills").split(",").filter(Boolean)
      : [],
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    experience: searchParams.get("experience") || "",
    availability: searchParams.get("availability") || "",
    language: searchParams.get("language") || "",
    sort: searchParams.get("sort") || "recommended",
    page: Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1),
    primaryPage: Math.max(
      1,
      Number.parseInt(
        searchParams.get("primaryPage") || searchParams.get("page") || "1",
        10
      ) || 1
    ),
    additionalPage: Math.max(
      1,
      Number.parseInt(
        searchParams.get("additionalPage") || searchParams.get("page") || "1",
        10
      ) || 1
    ),
  }));

  // Draft controls before pressing Apply Filters
  const [draft, setDraft] = useState(applied);

  useEffect(() => {
    let active = true;
    getLandingSettings()
      .then((d) => {
        if (active) setSettings(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Reset filters when navigating between service categories
  useEffect(() => {
    const basePage = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1
    );
    const cleanInitial = {
      search: searchParams.get("search") || "",
      subcategory: searchParams.get("subcategory") || "",
      skills: searchParams.get("skills")
        ? searchParams.get("skills").split(",").filter(Boolean)
        : [],
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      experience: searchParams.get("experience") || "",
      availability: searchParams.get("availability") || "",
      language: searchParams.get("language") || "",
      sort: searchParams.get("sort") || "recommended",
      page: basePage,
      primaryPage: Math.max(
        1,
        Number.parseInt(searchParams.get("primaryPage") || String(basePage), 10) || 1
      ),
      additionalPage: Math.max(
        1,
        Number.parseInt(searchParams.get("additionalPage") || String(basePage), 10) || 1
      ),
    };
    setApplied(cleanInitial);
    setDraft(cleanInitial);
    setDetailsOpen(false);
  }, [slug]);

  useEffect(() => {
    let active = true;
    fetchCategoryFreelancerFilters(slug)
      .then((res) => {
        if (!active) return;
        setFilterMeta(res.filters || null);
        if (res.category) {
          setCategory((prev) => prev || res.category);
        }
      })
      .catch(() => {
        if (active) setFilterMeta(null);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const loadDiscovery = useCallback(async () => {
    setLoading(true);
    setErrorStatus(0);
    setErrorMessage("");
    try {
      const res = await fetchCategoryFreelancers(slug, {
        ...applied,
        limit: 12,
      });
      const primary = Array.isArray(res.primaryFreelancers)
        ? res.primaryFreelancers
        : [];
      const primaryIds = new Set(primary.map((f) => f.publicId));
      const additional = (
        Array.isArray(res.additionalFreelancers) ? res.additionalFreelancers : []
      ).filter((f) => !primaryIds.has(f.publicId));

      setCategory(res.category || null);
      setPrimaryFreelancers(primary);
      setAdditionalFreelancers(additional);
      setPagination(
        res.pagination || {
          page: applied.page,
          limit: 12,
          total: res.total ?? primary.length + additional.length,
          primaryTotal: res.primaryTotal ?? primary.length,
          additionalTotal: res.additionalTotal ?? additional.length,
          totalPages: 1,
        }
      );
      setPrimaryPagination(
        res.primaryPagination || {
          page: applied.primaryPage || 1,
          limit: 12,
          total: res.primaryTotal ?? primary.length,
          totalPages: 1,
        }
      );
      setAdditionalPagination(
        res.additionalPagination || {
          page: applied.additionalPage || 1,
          limit: 12,
          total: res.additionalTotal ?? additional.length,
          totalPages: 1,
        }
      );
    } catch (err) {
      setErrorStatus(err?.status || 500);
      setErrorMessage(err?.message || "Unable to load freelancers right now.");
      setPrimaryFreelancers([]);
      setAdditionalFreelancers([]);
    } finally {
      setLoading(false);
    }
  }, [slug, applied]);

  useEffect(() => {
    loadDiscovery();
  }, [loadDiscovery]);

  const syncParamsAndApply = (nextState) => {
    const cleaned = { ...nextState };
    setApplied(cleaned);
    setDraft(cleaned);
    const nextParams = new URLSearchParams();
    if (cleaned.search.trim()) nextParams.set("search", cleaned.search.trim());
    if (cleaned.subcategory) nextParams.set("subcategory", cleaned.subcategory);
    if (cleaned.skills.length > 0) {
      nextParams.set("skills", cleaned.skills.join(","));
    }
    if (cleaned.minPrice !== "") nextParams.set("minPrice", cleaned.minPrice);
    if (cleaned.maxPrice !== "") nextParams.set("maxPrice", cleaned.maxPrice);
    if (cleaned.experience) nextParams.set("experience", cleaned.experience);
    if (cleaned.availability) nextParams.set("availability", cleaned.availability);
    if (cleaned.language) nextParams.set("language", cleaned.language);
    if (cleaned.sort && cleaned.sort !== "recommended") {
      nextParams.set("sort", cleaned.sort);
    }
    if (cleaned.page > 1) nextParams.set("page", String(cleaned.page));
    if (cleaned.primaryPage > 1) {
      nextParams.set("primaryPage", String(cleaned.primaryPage));
    }
    if (cleaned.additionalPage > 1) {
      nextParams.set("additionalPage", String(cleaned.additionalPage));
    }
    setSearchParams(nextParams, { replace: true });
    setMobileFiltersOpen(false);
  };

  const handleApplyFilters = (e) => {
    e?.preventDefault();
    syncParamsAndApply({
      ...draft,
      page: 1,
      primaryPage: 1,
      additionalPage: 1,
    });
  };

  const handleClearFilters = () => {
    const empty = {
      search: "",
      subcategory: "",
      skills: [],
      minPrice: "",
      maxPrice: "",
      experience: "",
      availability: "",
      language: "",
      sort: "recommended",
      page: 1,
      primaryPage: 1,
      additionalPage: 1,
    };
    syncParamsAndApply(empty);
  };

  const toggleDraftSkill = (skillSlugOrId) => {
    setDraft((prev) => {
      const exists = prev.skills.includes(skillSlugOrId);
      return {
        ...prev,
        skills: exists
          ? prev.skills.filter((s) => s !== skillSlugOrId)
          : [...prev.skills, skillSlugOrId],
      };
    });
  };

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        applied.search ||
          applied.subcategory ||
          applied.skills.length > 0 ||
          applied.minPrice !== "" ||
          applied.maxPrice !== "" ||
          applied.experience ||
          applied.availability ||
          applied.language
      ),
    [applied]
  );

  const subOptions =
    filterMeta?.subcategories || category?.subcategories || [];
  const skillOptions = filterMeta?.skills || category?.skills || [];
  const languageOptions = filterMeta?.languages || [];
  const categoryIconSrc = category
    ? resolveServiceIcon(category, API_URL)
    : resolveServiceIcon({ slug }, API_URL);

  return (
    <div className="cc-site min-h-screen bg-[#fff8e9]">
      <PublicSiteHeader
        settings={settings}
        navigationCategories={navigationCategories}
        categoriesLoading={navLoading}
        homeLinkPrefix="/"
      />

      <main className="cc-container px-3 py-4 sm:px-6 lg:px-8 lg:py-7 xl:px-[42px]">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#455168]"
        >
          <Link to="/" className="hover:text-[#092754] hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link to="/#services" className="hover:text-[#092754] hover:underline">
            Services
          </Link>
          <span>/</span>
          <span className="font-bold text-[#092754]">
            {category?.name || slug}
          </span>
        </nav>

        {/* Invalid / Missing Category State */}
        {!loading && errorStatus === 404 ? (
          <section className="rounded-2xl border border-[#e2d2ae] bg-white p-8 text-center shadow-sm">
            <AlertCircle size={36} className="mx-auto text-[#c28b22]" />
            <h1 className="mt-3 text-2xl font-extrabold text-[#092754]">
              Service Category Unavailable
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#455168]">
              {errorMessage ||
                "This service category does not exist or is currently inactive."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/#services"
                className="inline-flex items-center gap-2 rounded-xl bg-[#092754] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#10376e]"
              >
                <ArrowLeft size={14} /> Explore Active Services
              </Link>
              <button
                type="button"
                onClick={() => setQuoteModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-5 py-2.5 text-xs font-bold text-[#092754] hover:bg-[#f6ebd3]"
              >
                Request Custom Quote
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Category Hero (Matches Landing Light Navy + Gold + Cream Style) */}
            <section className="rounded-2xl border border-[#e2d2ae] bg-gradient-to-br from-[#fffaf0] via-[#fffdf8] to-[#f7ecd6] p-4 text-[#092754] shadow-sm sm:p-6 lg:p-7">
              <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#d8be89] bg-[#fff8e9] p-2 shadow-sm sm:h-16 sm:w-16 sm:p-2.5 lg:h-20 lg:w-20">
                    <img
                      src={categoryIconSrc}
                      alt={category?.name || slug}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.04em] text-[#8c5e0f] sm:px-3 sm:text-[11px] sm:tracking-[0.08em]">
                      <Sparkles size={11} className="shrink-0" /> Managed Freelancer Category
                    </span>
                    <h1
                      className="mt-2 break-words text-xl font-extrabold leading-tight tracking-tight text-[#092754] sm:text-2xl lg:text-3xl"
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                      Find {category?.name || slug} Freelancers
                    </h1>
                    <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[#455168] sm:text-sm">
                      {category?.shortDescription ||
                        "Browse verified freelancers screened under Scholars Mediatech managed service standards."}
                    </p>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-1 items-stretch gap-2.5 min-[400px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                  <div className="rounded-xl border border-[#e2d2ae] bg-white px-3.5 py-2 text-left shadow-xs sm:px-4 sm:py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                      Eligible Talent
                    </p>
                    <p className="text-base font-extrabold text-[#092754] sm:text-lg">
                      {loading ? "…" : pagination.total}{" "}
                      {pagination.total === 1 ? "Freelancer" : "Freelancers"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuoteModalOpen(true)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#b57d18] bg-gradient-to-r from-[#f6d56b] to-[#c28b22] px-4 py-2.5 text-[13px] font-extrabold text-[#092754] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:px-5 sm:text-sm"
                  >
                    Get Custom Quote <ArrowRight size={15} className="shrink-0" />
                  </button>
                </div>
              </div>

              {/* Compact Collapsible Service Details */}
              {category ? (
                <div className="mt-5 border-t border-[#e2d2ae] pt-3.5">
                  <button
                    type="button"
                    aria-expanded={detailsOpen}
                    onClick={() => setDetailsOpen((o) => !o)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-[#8c5e0f] hover:text-[#092754] hover:underline"
                  >
                    <span>
                      {detailsOpen
                        ? "Hide Service Scope, Deliverables & Subcategories"
                        : "View Service Scope, Deliverables & Subcategories"}
                    </span>
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${detailsOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {detailsOpen ? (
                    <div className="mt-4 grid gap-4 rounded-xl border border-[#e2d2ae] bg-white p-4 text-[#092754] md:grid-cols-3">
                      <div className="md:col-span-3">
                        <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                          Service Overview
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-[#25334a]">
                          {category.fullDescription || category.shortDescription}
                        </p>
                      </div>

                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[#092754]">
                          <ClipboardCheck size={15} className="text-[#8c5e0f]" /> Deliverables
                        </h3>
                        <ul className="mt-2 space-y-1 text-xs text-[#25334a]">
                          {(category.deliverables || []).length > 0 ? (
                            category.deliverables.map((d) => (
                              <li key={d} className="flex items-start gap-1.5">
                                <CheckCircle2
                                  size={13}
                                  className="mt-0.5 shrink-0 text-emerald-700"
                                />
                                <span>{d}</span>
                              </li>
                            ))
                          ) : (
                            <li className="italic text-[#5c667d]">
                              Custom deliverables aligned during scoping.
                            </li>
                          )}
                        </ul>
                      </div>

                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[#092754]">
                          <FileText size={15} className="text-[#8c5e0f]" /> Scope &amp; Requirements
                        </h3>
                        <ul className="mt-2 space-y-1 text-xs text-[#25334a]">
                          {(category.scopeOfWork || []).length > 0 ? (
                            category.scopeOfWork.map((s) => (
                              <li key={s} className="flex items-start gap-1.5">
                                <CheckCircle2
                                  size={13}
                                  className="mt-0.5 shrink-0 text-[#8c5e0f]"
                                />
                                <span>{s}</span>
                              </li>
                            ))
                          ) : (
                            <li className="italic text-[#5c667d]">
                              Share project goals and target timeline.
                            </li>
                          )}
                        </ul>
                      </div>

                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[#092754]">
                          <Tag size={15} className="text-[#8c5e0f]" /> Active Subcategories
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {subOptions.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                                onClick={() =>
                                  syncParamsAndApply({
                                    ...draft,
                                    subcategory: sub.slug,
                                    page: 1,
                                    primaryPage: 1,
                                    additionalPage: 1,
                                  })
                                }
                              className="rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-1 text-[11px] font-semibold text-[#092754] hover:border-[#092754]"
                            >
                              {sub.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>

            {/* Search, Sort & Mobile Filter Trigger */}
            <section className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#e2d2ae] bg-white p-3 shadow-sm sm:p-3.5 md:flex-row md:flex-wrap md:items-center md:justify-between">
              <form
                onSubmit={handleApplyFilters}
                className="flex w-full min-w-0 flex-1 items-center gap-2"
              >
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
                  />
                  <input
                    type="search"
                    value={draft.search}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, search: e.target.value }))
                    }
                    placeholder="Search name, title, skill, or bio…"
                    className="h-10 w-full min-w-0 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] pl-9 pr-3 text-sm text-[#092754] outline-none focus:border-[#092754]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 shrink-0 rounded-xl bg-[#092754] px-3.5 text-xs font-bold text-white hover:bg-[#10376e] sm:px-4"
                >
                  Search
                </button>
              </form>

              <div className="flex w-full flex-wrap items-center justify-between gap-2 md:w-auto md:justify-end">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((o) => !o)}
                  aria-expanded={mobileFiltersOpen}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-3 text-xs font-bold text-[#092754] lg:hidden"
                >
                  <Filter size={14} /> Filters
                </button>

                <label className="flex min-w-0 flex-1 items-center gap-2 text-xs font-bold text-[#092754] sm:flex-initial">
                  <span className="shrink-0">Sort:</span>
                  <select
                    value={applied.sort}
                    onChange={(e) =>
                      syncParamsAndApply({
                        ...applied,
                        sort: e.target.value,
                        page: 1,
                        primaryPage: 1,
                        additionalPage: 1,
                      })
                    }
                    className="h-10 w-full min-w-0 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs font-semibold text-[#092754] sm:w-auto sm:px-3"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="experience_desc">Experience (Highest)</option>
                    <option value="recent">Recently Joined</option>
                  </select>
                </label>

                <span className="shrink-0 rounded-full bg-[#fff8e9] px-3 py-1.5 text-xs font-bold text-[#8c5e0f] ring-1 ring-[#e2d2ae]">
                  {pagination.total} Result{pagination.total === 1 ? "" : "s"}
                </span>
              </div>
            </section>

            {/* Main Grid: Sidebar Filters + Results */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[275px_minmax(0,1fr)]">
              <aside
                className={`${
                  mobileFiltersOpen ? "block" : "hidden lg:block"
                } h-fit min-w-0 space-y-4 rounded-2xl border border-[#e2d2ae] bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#ede1c6] pb-2.5">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#092754]">
                    <Filter size={15} className="text-[#8c5e0f]" /> Refine Freelancers
                  </h2>
                  <div className="flex items-center gap-2">
                    {hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="text-xs font-bold text-[#8c5e0f] hover:underline"
                      >
                        Clear all
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(false)}
                      aria-label="Close filters"
                      className="rounded-lg border border-[#e2d2ae] bg-[#fff8e9] p-1 text-[#092754] lg:hidden"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                <form onSubmit={handleApplyFilters} className="space-y-4 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#092754]">
                      Subcategory
                    </label>
                    <select
                      value={draft.subcategory}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, subcategory: e.target.value }))
                      }
                      className="h-9 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                    >
                      <option value="">All Subcategories</option>
                      {subOptions.map((sub) => (
                        <option key={sub.id} value={sub.slug}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {skillOptions.length > 0 ? (
                    <div>
                      <p className="mb-1.5 font-bold text-[#092754]">
                        Skills &amp; Tools ({draft.skills.length} selected)
                      </p>
                      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                        {skillOptions.map((sk) => {
                          const key = sk.slug || sk.id;
                          const selected = draft.skills.includes(key);
                          return (
                            <button
                              key={sk.id}
                              type="button"
                              onClick={() => toggleDraftSkill(key)}
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                                selected
                                  ? "border-[#092754] bg-[#092754] text-white"
                                  : "border-[#e2d2ae] bg-[#fff8e9] text-[#092754] hover:border-[#c28b22]"
                              }`}
                            >
                              {sk.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <label className="mb-1 block font-bold text-[#092754]">
                      Experience Level
                    </label>
                    <select
                      value={draft.experience}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, experience: e.target.value }))
                      }
                      className="h-9 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                    >
                      <option value="">Any Experience</option>
                      {(filterMeta?.experienceRanges || []).map((range) => (
                        <option key={range.value} value={range.value}>
                          {range.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className="mb-1 font-bold text-[#092754]">
                      Starting Price Range (INR)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        placeholder="Min ₹"
                        value={draft.minPrice}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, minPrice: e.target.value }))
                        }
                        className="h-9 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Max ₹"
                        value={draft.maxPrice}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, maxPrice: e.target.value }))
                        }
                        className="h-9 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#092754]">
                      Availability
                    </label>
                    <select
                      value={draft.availability}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, availability: e.target.value }))
                      }
                      className="h-9 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                    >
                      <option value="">Any Availability</option>
                      <option value="AVAILABLE">Available Now</option>
                      <option value="FULL_TIME">Full-time</option>
                      <option value="PART_TIME">Part-time</option>
                      <option value="PROJECT_BASED">Project-based</option>
                    </select>
                  </div>

                  {languageOptions.length > 0 ? (
                    <div>
                      <label className="mb-1 block font-bold text-[#092754]">
                        Language
                      </label>
                      <select
                        value={draft.language}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, language: e.target.value }))
                        }
                        className="h-9 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                      >
                        <option value="">All Languages</option>
                        {languageOptions.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="submit"
                      className="h-10 w-full rounded-xl bg-[#092754] text-xs font-bold text-white shadow-sm hover:bg-[#10376e]"
                    >
                      Apply Filters
                    </button>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="h-9 w-full rounded-xl border border-[#e2d2ae] bg-[#fff8e9] text-xs font-bold text-[#092754]"
                    >
                      Clear All Filters
                    </button>
                  </div>
                </form>
              </aside>

              {/* Results Column */}
              <div className="min-w-0 space-y-4">
                {loading ? (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-56 animate-pulse rounded-2xl border border-[#e2d2ae] bg-white p-5"
                      >
                        <div className="flex gap-3">
                          <div className="h-12 w-12 rounded-full bg-[#f3e8cf]" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 w-1/2 rounded bg-[#f3e8cf]" />
                            <div className="h-3 w-3/4 rounded bg-[#fff8e9]" />
                          </div>
                        </div>
                        <div className="mt-4 h-12 rounded bg-[#fff8e9]" />
                      </div>
                    ))}
                  </div>
                ) : errorMessage ? (
                  <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
                    <AlertCircle size={32} className="mx-auto text-red-600" />
                    <h2 className="mt-3 text-lg font-extrabold text-[#092754]">
                      Unable to Load Freelancers
                    </h2>
                    <p className="mt-1 text-sm text-[#455168]">
                      {errorMessage}
                    </p>
                    <button
                      type="button"
                      onClick={loadDiscovery}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white"
                    >
                      <RefreshCw size={14} /> Retry
                    </button>
                  </div>
                ) : primaryFreelancers.length === 0 &&
                  additionalFreelancers.length === 0 ? (
                  <div className="rounded-2xl border border-[#e2d2ae] bg-white p-10 text-center shadow-sm">
                    <UserRound size={34} className="mx-auto text-[#8c5e0f]" />
                    <h2 className="mt-3 text-lg font-extrabold text-[#092754]">
                      {hasActiveFilters
                        ? "No Freelancers Matched Selected Filters"
                        : `No Eligible Freelancers Listed in ${category?.name || slug} Yet`}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#455168]">
                      {hasActiveFilters
                        ? "Try widening your experience range, price bounds, or clearing filters."
                        : "Submit a custom project quote and our managed service team will match you manually."}
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white"
                        >
                          Clear All Filters
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setQuoteModalOpen(true)}
                        className="rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-4 py-2 text-xs font-bold text-[#092754]"
                      >
                        Request Custom Quote
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {/* SECTION 1 — PRIMARY FREELANCERS */}
                    <section aria-labelledby="primary-freelancers-heading" className="min-w-0 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#e2d2ae] bg-white px-3.5 py-3 shadow-xs sm:px-4 sm:py-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2
                              id="primary-freelancers-heading"
                              className="break-words text-base font-extrabold text-[#092754] sm:text-lg"
                              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                            >
                              Primary {category?.name || slug} Freelancers
                            </h2>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#c28b22] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              <Star size={10} className="fill-current" /> Primary
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#455168]">
                            Freelancers whose approved primary specialization is{" "}
                            <strong>{category?.name || slug}</strong>.
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#fff8e9] px-3 py-1 text-xs font-bold text-[#8c5e0f] ring-1 ring-[#e2d2ae]">
                          {primaryPagination.total}{" "}
                          {primaryPagination.total === 1 ? "Freelancer" : "Freelancers"}
                        </span>
                      </div>

                      {primaryFreelancers.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#e2d2ae] bg-white/80 p-5 text-center text-xs text-[#455168] sm:p-6">
                          {hasActiveFilters
                            ? `No primary ${category?.name || slug} freelancers match the selected filters.`
                            : `No freelancers currently list ${category?.name || slug} as their approved primary category. See approved freelancers from other categories below.`}
                        </div>
                      ) : (
                        <>
                          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {primaryFreelancers.map((fl) => (
                              <FreelancerListingCard
                                key={fl.publicId}
                                fl={fl}
                                variant="primary"
                              />
                            ))}
                          </div>
                          <SectionPagination
                            pagination={primaryPagination}
                            onPageChange={(nextPage) =>
                              syncParamsAndApply({
                                ...applied,
                                primaryPage: nextPage,
                              })
                            }
                          />
                        </>
                      )}
                    </section>

                    {/* SECTION 2 — OTHER CATEGORY (ADDITIONAL) FREELANCERS */}
                    <section aria-labelledby="additional-freelancers-heading" className="min-w-0 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#e2d2ae] bg-white px-3.5 py-3 shadow-xs sm:px-4 sm:py-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2
                              id="additional-freelancers-heading"
                              className="break-words text-base font-extrabold text-[#092754] sm:text-lg"
                              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                            >
                              Other Category Freelancers
                            </h2>
                            <span className="inline-flex shrink-0 items-center rounded-full border border-[#092754]/20 bg-[#092754]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#092754]">
                              Additional
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#455168]">
                            Freelancers from other primary categories who have an approved, active{" "}
                            <strong>{category?.name || slug}</strong> skill association.
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#fff8e9] px-3 py-1 text-xs font-bold text-[#092754] ring-1 ring-[#e2d2ae]">
                          {additionalPagination.total}{" "}
                          {additionalPagination.total === 1 ? "Freelancer" : "Freelancers"}
                        </span>
                      </div>

                      {additionalFreelancers.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#e2d2ae] bg-white/80 p-5 text-center text-xs text-[#455168] sm:p-6">
                          {hasActiveFilters
                            ? `No freelancers from other primary categories match the selected filters for ${category?.name || slug}.`
                            : `No approved freelancers from other primary categories are listed under ${category?.name || slug} yet.`}
                        </div>
                      ) : (
                        <>
                          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {additionalFreelancers.map((fl) => (
                              <FreelancerListingCard
                                key={fl.publicId}
                                fl={fl}
                                variant="additional"
                              />
                            ))}
                          </div>
                          <SectionPagination
                            pagination={additionalPagination}
                            onPageChange={(nextPage) =>
                              syncParamsAndApply({
                                ...applied,
                                additionalPage: nextPage,
                              })
                            }
                          />
                        </>
                      )}
                    </section>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <PublicSiteFooter settings={settings} />

      <ServiceEnquiryModal
        isOpen={quoteModalOpen}
        initialService={category || undefined}
        categories={navAllCategories}
        source="service-detail"
        onClose={() => setQuoteModalOpen(false)}
      />
    </div>
  );
}
