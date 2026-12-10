import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  FolderKanban,
  Globe2,
  IndianRupee,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  PublicSiteFooter,
  PublicSiteHeader,
} from "../Landingpage/CommunityConnectLanding.jsx";
import { ServiceEnquiryModal } from "../Landingpage/ServiceModals.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import { resolveServiceIcon } from "../../data/serviceIcons.js";
import { API_URL } from "../../utils/api.js";
import { fetchPublicFreelancerProfile } from "../../utils/marketplaceApi.js";
import {
  defaultLandingSettings,
  getLandingSettings,
} from "../../utils/siteSettings.js";

const AVAILABILITY_LABELS = {
  AVAILABLE: "Available Now",
  FULL_TIME: "Full-time Availability",
  PART_TIME: "Part-time Availability",
  PROJECT_BASED: "Project-based Availability",
  BUSY: "Limited Availability",
  UNAVAILABLE: "Currently Unavailable",
};

function getInitials(name = "") {
  return String(name || "FL")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function FreelancerPublicProfilePage() {
  const { publicId = "" } = useParams();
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

  const [freelancer, setFreelancer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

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

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorStatus(0);
    setErrorMessage("");
    try {
      const res = await fetchPublicFreelancerProfile(publicId);
      setFreelancer(res.freelancer || null);
    } catch (err) {
      setErrorStatus(err?.status || 500);
      setErrorMessage(err?.message || "Unable to load freelancer profile.");
      setFreelancer(null);
    } finally {
      setLoading(false);
    }
  }, [publicId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const backSlug = freelancer?.primaryServiceSlug || "";
  const matchedQuoteCategory =
    navAllCategories.find((c) => c.slug === backSlug) || navAllCategories[0];

  return (
    <div className="cc-site min-h-screen bg-[#fff8e9]">
      <PublicSiteHeader
        settings={settings}
        navigationCategories={navigationCategories}
        categoriesLoading={navLoading}
        homeLinkPrefix="/"
      />

      <main className="cc-container px-4 py-5 sm:px-7 lg:px-[42px] lg:py-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#455168]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-[#092754] hover:underline">
              Home
            </Link>
            <span>/</span>
            {backSlug ? (
              <>
                <Link
                  to={`/services/${backSlug}`}
                  className="hover:text-[#092754] hover:underline"
                >
                  {freelancer?.primaryServiceName || backSlug}
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="font-bold text-[#092754]">
              {freelancer?.displayName || "Freelancer Preview"}
            </span>
          </nav>

          <Link
            to={backSlug ? `/services/${backSlug}` : "/#services"}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-white px-3.5 py-2 text-xs font-bold text-[#092754] hover:bg-[#fffdf8]"
          >
            <ArrowLeft size={14} /> Back to{" "}
            {freelancer?.primaryServiceName
              ? `${freelancer.primaryServiceName} Listing`
              : "Services"}
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-2xl border border-[#e2d2ae] bg-white p-6" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#e2d2ae] bg-white p-6" />
          </div>
        ) : errorMessage ? (
          <section className="rounded-2xl border border-[#e2d2ae] bg-white p-8 text-center shadow-sm">
            <AlertCircle size={34} className="mx-auto text-[#c28b22]" />
            <h1 className="mt-3 text-xl font-extrabold text-[#092754]">
              {errorStatus === 404
                ? "Freelancer Profile Not Available"
                : "Unable to Load Freelancer Profile"}
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#455168]">
              {errorMessage}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {errorStatus !== 404 ? (
                <button
                  type="button"
                  onClick={loadProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white"
                >
                  <RefreshCw size={14} /> Retry
                </button>
              ) : null}
              <Link
                to="/#services"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-4 py-2 text-xs font-bold text-[#092754]"
              >
                Explore Marketplace Services
              </Link>
            </div>
          </section>
        ) : freelancer ? (
          <div className="space-y-6">
            {/* Profile Hero Card */}
            <section className="rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {freelancer.avatarUrl ? (
                    <img
                      src={freelancer.avatarUrl}
                      alt={freelancer.displayName}
                      className="h-20 w-20 shrink-0 rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#092754] text-2xl font-extrabold text-white">
                      {getInitials(freelancer.displayName)}
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1
                        className="text-2xl font-extrabold text-[#092754] sm:text-3xl"
                        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                      >
                        {freelancer.displayName}
                      </h1>
                      {freelancer.isDemo ? (
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                          Demo Profile
                        </span>
                      ) : null}
                      <span className="rounded-full bg-[#092754]/5 px-2.5 py-0.5 text-xs font-bold text-[#092754]">
                        New Freelancer
                      </span>
                    </div>

                    <p className="mt-1 text-sm font-bold text-[#8c5e0f]">
                      {freelancer.headline}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-semibold text-[#455168]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e9] px-3 py-1 text-[#092754] ring-1 ring-[#e2d2ae]">
                        <Award size={13} className="text-[#8c5e0f]" />
                        {freelancer.experienceLevel}
                      </span>
                      {freelancer.city || freelancer.state ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fffdf8] px-3 py-1 ring-1 ring-[#ede1c6]">
                          <MapPin size={13} className="text-[#8c5e0f]" />
                          {[freelancer.city, freelancer.state]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      ) : null}
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200">
                        {AVAILABILITY_LABELS[freelancer.availability] ||
                          freelancer.availability}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-stretch gap-2 rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] p-4 sm:min-w-[230px]">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                    Starting Estimate
                  </p>
                  <p className="inline-flex items-center text-xl font-extrabold text-[#092754]">
                    {typeof freelancer.startingPrice === "number" ? (
                      <>
                        <IndianRupee size={17} />
                        {freelancer.startingPrice.toLocaleString("en-IN")}
                      </>
                    ) : (
                      "Custom Managed Quote"
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuoteModalOpen(true)}
                    className="mt-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white hover:bg-[#10376e]"
                  >
                    Request Managed Quote <ArrowRight size={14} />
                  </button>
                  <p className="inline-flex items-center gap-1 text-[10px] font-medium text-[#455168]">
                    <ShieldCheck size={12} className="shrink-0 text-[#8c5e0f]" />{" "}
                    Coordinated safely by Scholars Mediatech
                  </p>
                </div>
              </div>

              {/* About */}
              <div className="mt-5 border-t border-[#ede1c6] pt-4">
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                  About
                </h2>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#25334a]">
                  {freelancer.bio}
                </p>
              </div>

              {freelancer.languages?.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#092754]">
                    <Globe2 size={14} className="text-[#8c5e0f]" /> Languages:
                  </span>
                  {freelancer.languages.map((lang) => (
                    <span
                      key={lang}
                      className="rounded-full border border-[#e2d2ae] bg-[#fffdf8] px-2.5 py-0.5 text-xs font-semibold text-[#092754]"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              ) : null}
            </section>

            {/* Offered Services + Subcategories + Skills */}
            <section className="rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#092754]">
                <Briefcase size={18} className="text-[#8c5e0f]" /> Offered Services &amp; Capabilities
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {(freelancer.services || []).map((svc) => (
                  <article
                    key={svc.id}
                    className="rounded-xl border border-[#e2d2ae] bg-[#fffdf8] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/services/${svc.categorySlug}`}
                        className="text-base font-extrabold text-[#092754] hover:underline"
                      >
                        {svc.categoryName}
                      </Link>
                      {svc.isPrimary ? (
                        <span className="rounded-full bg-[#c28b22] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          Primary
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#25334a]">
                      {svc.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold text-[#092754]">
                      {typeof svc.startingPrice === "number" ? (
                        <span>
                          Starts ₹{svc.startingPrice.toLocaleString("en-IN")}
                        </span>
                      ) : null}
                      {svc.deliveryTimeframe ? (
                        <span className="text-[#5c667d]">
                          · {svc.deliveryTimeframe}
                        </span>
                      ) : null}
                    </div>
                    {svc.subcategories?.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {svc.subcategories.map((sub) => (
                          <span
                            key={sub.id}
                            className="inline-flex items-center gap-1 rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[10px] font-bold text-[#8c5e0f]"
                          >
                            <Tag size={10} /> {sub.name}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>

              {freelancer.skills?.length > 0 ? (
                <div className="mt-5 border-t border-[#ede1c6] pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                    Verified Skills &amp; Tools
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {freelancer.skills.map((sk) => (
                      <span
                        key={sk.id || sk.name}
                        className="rounded-full border border-[#d5c5a3] bg-[#fff8e9] px-3 py-1 text-xs font-semibold text-[#092754]"
                      >
                        {sk.name}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            {/* Public Portfolio Samples */}
            <section className="rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#092754]">
                  <FolderKanban size={18} className="text-[#8c5e0f]" /> Portfolio Showcase
                </h2>
                {freelancer.isDemo ? (
                  <span className="text-[11px] font-semibold text-[#8c5e0f]">
                    Synthetic placeholder portfolio samples for discovery preview
                  </span>
                ) : null}
              </div>

              {(freelancer.portfolio || []).length === 0 ? (
                <p className="mt-3 text-xs text-[#5c667d]">
                  No public portfolio samples uploaded yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {freelancer.portfolio.map((item) => (
                    <article
                      key={item.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-[#e2d2ae] bg-[#fffdf8]"
                    >
                      <div className="relative h-36 w-full overflow-hidden border-b border-[#ede1c6] bg-[#fff8e9]">
                        <img
                          src={
                            item.thumbnailUrl ||
                            resolveServiceIcon({ slug: item.serviceSlug }, API_URL)
                          }
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                        {item.isDemo ? (
                          <span className="absolute right-2 top-2 rounded-full bg-[#092754]/85 px-2 py-0.5 text-[10px] font-bold text-[#ffd47a]">
                            Sample Placeholder
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-1 flex-col p-3.5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#8c5e0f]">
                          {item.categoryTag || item.serviceName}
                          {item.completionDate ? ` · ${item.completionDate}` : ""}
                        </p>
                        <h3 className="mt-1 text-sm font-extrabold text-[#092754]">
                          {item.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[#455168]">
                          {item.description}
                        </p>
                        {item.skillsUsed?.length > 0 ? (
                          <div className="mt-auto flex flex-wrap gap-1 pt-2.5">
                            {item.skillsUsed.slice(0, 3).map((sk) => (
                              <span
                                key={sk}
                                className="rounded-full bg-[#092754]/5 px-2 py-0.5 text-[10px] font-semibold text-[#092754]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Related Services */}
            {freelancer.relatedServices?.length > 0 ? (
              <section className="rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-sm">
                <h2 className="text-base font-extrabold text-[#092754]">
                  Explore Related Services
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {freelancer.relatedServices.map((rel) => (
                    <Link
                      key={rel.id}
                      to={`/services/${rel.slug}`}
                      className="flex items-center gap-3 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] p-3 text-left transition hover:border-[#092754]"
                    >
                      <img
                        src={resolveServiceIcon(rel, API_URL)}
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-1"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#092754]">
                          {rel.name}
                        </p>
                        <p className="truncate text-[10px] text-[#5c667d]">
                          Explore Freelancers
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </main>

      <PublicSiteFooter settings={settings} />

      <ServiceEnquiryModal
        isOpen={quoteModalOpen}
        initialService={matchedQuoteCategory}
        categories={navAllCategories}
        source="service-detail"
        onClose={() => setQuoteModalOpen(false)}
      />
    </div>
  );
}
