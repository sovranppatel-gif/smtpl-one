import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  Eye,
  Film,
  FolderKanban,
  HardDrive,
  Images,
  Loader2,
  MapPin,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Trash2,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import {
  deleteFreelancerPortfolio,
  getFreelancerPortfolio,
  reconcileFreelancerPortfolioStorage,
} from "../../utils/portalAuthApi.js";
import { resolveServiceIcon } from "../../data/serviceIcons.js";
import { API_URL } from "../../utils/api.js";
import {
  BYTES_PER_MB,
  formatBinaryMb,
  formatBytesHuman,
  isProtectedApiMediaUrl,
  isValidHttpUrl,
  MAX_IMAGES_PER_PROJECT,
  MAX_PORTFOLIO_PROJECTS,
  MAX_PORTFOLIO_STORAGE_BYTES,
  resolvePortfolioMediaUrl,
} from "../../utils/portfolioMedia.js";
import PortfolioShowcaseSection from "../marketplace/PortfolioShowcaseSection.jsx";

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

export default function FreelancerPortfolioPage() {
  const location = useLocation();
  const { user, logout } = usePortalAuth();
  const { categories: liveCategories } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  const [rows, setRows] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [quota, setQuota] = useState({
    projectCount: 0,
    maxProjects: MAX_PORTFOLIO_PROJECTS,
    usedBytes: 0,
    usedMb: 0,
    remainingBytes: MAX_PORTFOLIO_STORAGE_BYTES,
    remainingMb: 100,
    storageLimitMb: 100,
    imageCount: 0,
    videoCount: 0,
    usagePercent: 0,
    isOverQuota: false,
  });

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(0);
  const [flashSuccess, setFlashSuccess] = useState(location.state?.flashSuccess || "");

  // Live Profile Preview state
  const [previewScope, setPreviewScope] = useState("all"); // 'all' | 'single'
  const [previewProjectId, setPreviewProjectId] = useState("");
  const [previewVisibility, setPreviewVisibility] = useState("include_drafts"); // 'public_only' | 'include_drafts'
  const [previewViewport, setPreviewViewport] = useState("desktop"); // 'desktop' | 'mobile'
  const livePreviewRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 280);
    return () => clearTimeout(t);
  }, [q]);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError("");
    setErrorStatus(0);
    try {
      const hasFilters = Boolean(debouncedQ || serviceFilter || statusFilter || sortBy !== "newest");
      const [filteredRes, allRes] = await Promise.all([
        getFreelancerPortfolio({
          q: debouncedQ,
          serviceSlug: serviceFilter,
          status: statusFilter,
          sort: sortBy,
          limit: 50,
        }),
        hasFilters
          ? getFreelancerPortfolio({ sort: "newest", limit: 50 })
          : Promise.resolve(null),
      ]);

      const filteredRows = filteredRes.rows || [];
      setRows(filteredRows);
      setAllProjects(allRes ? allRes.rows || [] : filteredRows);
      if (filteredRes.quota) {
        setQuota(filteredRes.quota);
      }
    } catch (err) {
      setErrorStatus(err?.status || 500);
      setError(err?.message || "Unable to load portfolio projects.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, serviceFilter, statusFilter, sortBy]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleReconcile = async () => {
    setReconciling(true);
    setError("");
    try {
      const res = await reconcileFreelancerPortfolioStorage();
      if (res.quota) setQuota(res.quota);
      setFlashSuccess("Storage usage recalculated from saved portfolio media.");
    } catch (err) {
      setError(err?.message || "Failed to recalculate storage quota.");
    } finally {
      setReconciling(false);
    }
  };

  const handleConfirmDelete = async (item) => {
    const id = item.id || item._id;
    setDeletingId(id);
    setError("");
    setFlashSuccess("");
    try {
      const res = await deleteFreelancerPortfolio(id);
      if (res.quota) setQuota(res.quota);
      setConfirmDeleteId("");
      setFlashSuccess(`Deleted "${item.title}" and released its storage.`);
      if (previewProjectId === id) {
        setPreviewProjectId("");
        setPreviewScope("all");
      }
      await loadPortfolio();
    } catch (err) {
      setError(err?.message || "Failed to delete project.");
    } finally {
      setDeletingId("");
    }
  };

  const handlePreviewProject = (item) => {
    const id = item.id || item._id;
    setPreviewProjectId(id);
    setPreviewScope("single");
    if (item.status === "DRAFT") {
      setPreviewVisibility("include_drafts");
    }
    livePreviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const projectCount = quota.projectCount ?? allProjects.length;
  const projectLimitReached = projectCount >= MAX_PORTFOLIO_PROJECTS;
  const profile = user?.profile || {};
  const approvalStatus = user?.approvalStatus || "PENDING_APPROVAL";
  const isPublicProfileLive =
    approvalStatus === "APPROVED" && profile.visibilityStatus === "PUBLIC_READY";

  const previewItems = useMemo(() => {
    let base = allProjects;
    if (previewScope === "single" && previewProjectId) {
      base = base.filter((p) => (p.id || p._id) === previewProjectId);
    }
    if (previewVisibility === "public_only") {
      base = base.filter((p) => p.status !== "DRAFT" && p.isVisible !== false);
    }
    return base;
  }, [allProjects, previewScope, previewProjectId, previewVisibility]);

  return (
    <PortalDashboardShell
      roleLabel="Freelancer Portal"
      user={user}
      activeSection="Portfolio"
      onLogout={logout}
    >
      <section className="space-y-5">
        {/* A. Portfolio Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-4 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className="text-2xl font-extrabold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Portfolio Projects
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${
                  projectLimitReached
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-[#e2d2ae] bg-[#fff8e9] text-[#092754]"
                }`}
              >
                Projects: {projectCount} / {MAX_PORTFOLIO_PROJECTS}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#455168]">
              Manage up to {MAX_PORTFOLIO_PROJECTS} portfolio projects, 5 images and 1 MP4 video per project, sharing 100 MB storage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {projectLimitReached ? (
              <span className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                <AlertTriangle size={14} /> Project Limit Reached (5/5)
              </span>
            ) : (
              <Link
                to="/freelancer/portfolio/new"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#092754] px-4 py-2 text-xs font-bold text-white hover:bg-[#10376e]"
              >
                <Plus size={15} /> Add New Project
              </Link>
            )}
          </div>
        </div>

        {/* Project Limit Explanation Notice */}
        {projectLimitReached ? (
          <div className="flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-bold">Maximum of {MAX_PORTFOLIO_PROJECTS} portfolio projects reached</p>
              <p className="mt-0.5">
                You have created {projectCount} of {MAX_PORTFOLIO_PROJECTS} allowed projects. Edit an existing project below or delete one to add a new project.
              </p>
            </div>
          </div>
        ) : null}

        {/* B. Storage Usage Card */}
        <div className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#8c5e0f]">
                <HardDrive size={14} /> Media Storage Quota
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                <span className="text-lg font-extrabold text-[#092754]">
                  Storage Used: {formatBinaryMb(quota.usedBytes, 2)} MB / {quota.storageLimitMb || 100} MB
                </span>
                <span className="text-xs font-semibold text-[#455168]">
                  Remaining: <strong>{formatBinaryMb(quota.remainingBytes, 2)} MB</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-1.5 font-bold text-[#092754]">
                <Images size={13} className="text-[#8c5e0f]" /> {quota.imageCount || 0} Images
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-1.5 font-bold text-[#092754]">
                <Film size={13} className="text-[#8c5e0f]" /> {quota.videoCount || 0} Videos
              </span>
              <button
                type="button"
                disabled={reconciling}
                onClick={handleReconcile}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-bold text-[#092754] hover:bg-[#fff8e9] disabled:opacity-55"
              >
                <RefreshCw size={12} className={reconciling ? "animate-spin" : ""} />
                Recalculate
              </button>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#f5e6c4]">
            <div
              className={`h-full rounded-full transition-all ${
                quota.isOverQuota
                  ? "bg-red-600"
                  : (quota.usedBytes || 0) >= 85 * BYTES_PER_MB
                    ? "bg-amber-600"
                    : "bg-[#092754]"
              }`}
              style={{
                width: `${Math.min(
                  100,
                  ((quota.usedBytes || 0) / MAX_PORTFOLIO_STORAGE_BYTES) * 100
                )}%`,
              }}
            />
          </div>

          {quota.isOverQuota ? (
            <div className="mt-3 flex items-start gap-2 rounded border border-red-300 bg-red-50 p-2.5 text-xs text-red-800">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              <span>
                Your existing portfolio media ({formatBinaryMb(quota.usedBytes, 2)} MB) exceeds the 100 MB limit. Existing files are preserved, and new uploads are disabled until usage is below 100 MB.
              </span>
            </div>
          ) : null}
        </div>

        {/* Status Feedback */}
        {flashSuccess ? (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={15} /> {flashSuccess}
            </span>
            <button
              type="button"
              onClick={() => setFlashSuccess("")}
              className="text-[11px] font-bold underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* Filter & Sorting Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, skills, or description…"
              className="min-h-[40px] w-full rounded-md border border-[#d5c5a3] bg-white py-2 pr-3 pl-9 text-xs sm:text-sm"
            />
          </div>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter by service category"
            className="min-h-[40px] rounded-md border border-[#d5c5a3] bg-white px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="">All Categories</option>
            {liveCategories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by publication status"
            className="min-h-[40px] rounded-md border border-[#d5c5a3] bg-white px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft (Private)</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort portfolio projects"
            className="min-h-[40px] rounded-md border border-[#d5c5a3] bg-white px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="updated">Sort: Recently Updated</option>
            <option value="title_asc">Sort: Title A–Z</option>
            <option value="title_desc">Sort: Title Z–A</option>
          </select>
        </div>

        {/* C. Portfolio Project Cards */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-60 animate-pulse rounded-md border border-[#e2d2ae] bg-[#fffdf8]"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-white p-8 text-center"
          >
            <AlertCircle size={32} className="mx-auto text-red-600" />
            <p className="mt-3 text-base font-bold text-[#092754]">
              {errorStatus === 401 || errorStatus === 403
                ? "Freelancer Session Verification Required"
                : "Unable to Load Portfolio Projects"}
            </p>
            <p className="mt-1 text-xs text-[#455168]">{error}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={loadPortfolio}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-4 text-xs font-bold text-[#092754]"
              >
                Retry
              </button>
              {errorStatus === 401 || errorStatus === 403 ? (
                <Link
                  to="/freelancer/login"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#092754] px-4 text-xs font-bold text-white"
                >
                  Sign In Again
                </Link>
              ) : null}
            </div>
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-10 text-center">
            <FolderKanban size={32} className="mx-auto text-[#8c5e0f]" />
            <p className="mt-3 text-base font-bold text-[#092754]">
              {allProjects.length === 0
                ? "No portfolio projects added yet"
                : "No projects matched your current filters"}
            </p>
            <p className="mt-1 text-xs text-[#455168]">
              {allProjects.length === 0
                ? "Showcase completed client work with up to 5 images, 1 MP4 video, and live project links."
                : "Try clearing search or changing your category/status filters."}
            </p>
            {allProjects.length === 0 && !projectLimitReached ? (
              <Link
                to="/freelancer/portfolio/new"
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#092754] px-4 py-2 text-xs font-bold text-white"
              >
                <Plus size={15} /> Create First Project
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((item) => {
              const id = item.id || item._id;
              const thumbSrc =
                resolvePortfolioMediaUrl(item.thumbnailUrl, API_URL) ||
                resolvePortfolioMediaUrl(item.images?.[0]?.url, API_URL) ||
                resolveServiceIcon({ slug: item.serviceSlug }, API_URL);
              const imgCount = Array.isArray(item.images) ? item.images.length : 0;
              const hasVideo = Boolean(item.video?.url);
              const projectBytes =
                (item.images || []).reduce((acc, i) => acc + (Number(i.sizeBytes) || 0), 0) +
                (Number(item.video?.sizeBytes) || 0);
              const isPublished = item.status !== "DRAFT" && item.isVisible !== false;
              const isConfirming = confirmDeleteId === id;

              return (
                <article
                  key={id}
                  className="flex flex-col overflow-hidden rounded-md border border-[#e2d2ae] bg-[#fffdf8] shadow-sm"
                >
                  <div className="relative h-44 w-full overflow-hidden border-b border-[#ede1c6] bg-[#fff8e9]">
                    <img
                      src={thumbSrc}
                      alt={item.title}
                      crossOrigin={
                        isProtectedApiMediaUrl(thumbSrc) ? "use-credentials" : undefined
                      }
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                      <span className="rounded-md border border-[#e2d2ae] bg-[#fff8e9]/95 px-2.5 py-0.5 text-[11px] font-bold text-[#8c5e0f]">
                        {item.serviceName}
                      </span>
                      <span
                        className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                          isPublished
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {isPublished ? "Published" : "Draft (Private)"}
                      </span>
                    </div>

                    <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded bg-[#092754]/85 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Images size={11} /> {imgCount}/{MAX_IMAGES_PER_PROJECT}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#092754]/85 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Film size={11} /> {hasVideo ? "1/1 Video" : "No Video"}
                      </span>
                      {projectBytes > 0 ? (
                        <span className="rounded bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white">
                          {formatBytesHuman(projectBytes)}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="text-lg font-extrabold text-[#092754]">{item.title}</h2>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#25334a]">
                      {item.description}
                    </p>

                    {(item.projectDuration || item.completionDate) && (
                      <p className="mt-2 text-[11px] font-semibold text-[#455168]">
                        {item.projectDuration ? `Duration: ${item.projectDuration}` : ""}
                        {item.projectDuration && item.completionDate ? " · " : ""}
                        {item.completionDate ? `Completed: ${item.completionDate}` : ""}
                      </p>
                    )}

                    {item.skillsUsed?.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.skillsUsed.slice(0, 6).map((sk) => (
                          <span
                            key={sk}
                            className="rounded-md border border-[#ede1c6] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#092754]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {/* Actions Row */}
                    <div className="mt-auto pt-4">
                      {isConfirming ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs">
                          <span className="font-bold text-red-900">
                            Delete project &amp; free media?
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={deletingId === id}
                              onClick={() => setConfirmDeleteId("")}
                              className="rounded border border-[#e2d2ae] bg-white px-2.5 py-1 font-bold text-[#092754]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === id}
                              onClick={() => handleConfirmDelete(item)}
                              className="inline-flex items-center gap-1 rounded bg-red-700 px-2.5 py-1 font-bold text-white disabled:opacity-60"
                            >
                              {deletingId === id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Trash2 size={12} />
                              )}
                              Confirm Delete
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ede1c6] pt-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/freelancer/portfolio/edit/${encodeURIComponent(id)}`}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#092754] px-3 text-xs font-bold text-white hover:bg-[#10376e]"
                            >
                              <Pencil size={13} /> Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => handlePreviewProject(item)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-3 text-xs font-bold text-[#092754] hover:border-[#092754]"
                            >
                              <Eye size={13} /> Preview
                            </button>
                            {isValidHttpUrl(item.externalUrl) ? (
                              <a
                                href={item.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 text-xs font-bold text-[#092754]"
                              >
                                Demo <ExternalLink size={12} />
                              </a>
                            ) : null}
                          </div>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* E. Live Public Profile Preview Section */}
        <section
          ref={livePreviewRef}
          aria-label="Live Freelancer Profile Preview"
          className="space-y-4 rounded-md border border-[#c28b22]/60 bg-[#fff8e9]/70 p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2d2ae] pb-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8c5e0f]">
                Live Profile Preview (Matches Public Freelancer Page)
              </p>
              <h2 className="text-lg font-extrabold text-[#092754]">
                See how clients view your portfolio
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {/* Complete vs Single Project Toggle */}
              <select
                value={previewScope === "single" ? previewProjectId : "__ALL__"}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "__ALL__") {
                    setPreviewScope("all");
                    setPreviewProjectId("");
                  } else {
                    setPreviewScope("single");
                    setPreviewProjectId(v);
                  }
                }}
                aria-label="Preview project scope"
                className="min-h-[36px] rounded-md border border-[#e2d2ae] bg-white px-2.5 text-xs font-bold text-[#092754]"
              >
                <option value="__ALL__">Complete Portfolio ({allProjects.length})</option>
                {allProjects.map((p) => (
                  <option key={p.id || p._id} value={p.id || p._id}>
                    Single: {p.title}
                  </option>
                ))}
              </select>

              {/* Public Only vs Include Drafts Toggle */}
              <select
                value={previewVisibility}
                onChange={(e) => setPreviewVisibility(e.target.value)}
                aria-label="Preview visibility mode"
                className="min-h-[36px] rounded-md border border-[#e2d2ae] bg-white px-2.5 text-xs font-bold text-[#092754]"
              >
                <option value="include_drafts">Private Preview (Include Drafts)</option>
                <option value="public_only">Public View (Published Only)</option>
              </select>

              {/* Desktop vs Mobile Toggle */}
              <div className="inline-flex rounded-md border border-[#e2d2ae] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewViewport("desktop")}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-bold ${
                    previewViewport === "desktop"
                      ? "bg-[#092754] text-white"
                      : "text-[#092754]"
                  }`}
                >
                  <Monitor size={13} /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport("mobile")}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-bold ${
                    previewViewport === "mobile"
                      ? "bg-[#092754] text-white"
                      : "text-[#092754]"
                  }`}
                >
                  <Smartphone size={13} /> Mobile
                </button>
              </div>
            </div>
          </div>

          {!isPublicProfileLive ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-white p-3 text-xs text-[#455168]">
              <span>
                <strong className="text-[#092754]">Account Visibility Notice:</strong> Published projects appear on your public profile once Admin approves your profile ({approvalStatus}) and Visibility is set to Public Ready.
              </span>
              {profile.publicId && isPublicProfileLive ? null : (
                <Link to="/freelancer/profile" className="font-bold text-[#092754] underline">
                  Manage Profile Settings
                </Link>
              )}
            </div>
          ) : profile.publicId ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-900">
              <span>Your public profile is live. Private drafts shown above remain hidden from visitors.</span>
              <Link
                to={`/freelancers/${encodeURIComponent(profile.publicId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline"
              >
                Open Public Profile <ExternalLink size={12} />
              </Link>
            </div>
          ) : null}

          {/* Framed Preview Container matching FreelancerPublicProfilePage */}
          <div
            className={
              previewViewport === "mobile"
                ? "mx-auto w-full max-w-[390px] space-y-4 rounded-2xl border-2 border-[#092754]/25 bg-[#fff8e9] p-3 shadow-inner"
                : "space-y-4 rounded-xl bg-[#fff8e9] p-3 sm:p-4"
            }
          >
            {/* Profile Hero Preview Strip */}
            <div className="rounded-2xl border border-[#e2d2ae] bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center gap-4">
                {profile.avatarUrl ? (
                  <img
                    src={resolvePortfolioMediaUrl(profile.avatarUrl, API_URL)}
                    alt={profile.displayName || user?.fullName || "Freelancer"}
                    className="h-16 w-16 shrink-0 rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#092754] text-xl font-extrabold text-white">
                    {getInitials(profile.displayName || user?.fullName)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3
                    className="truncate text-xl font-extrabold text-[#092754]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    {profile.displayName || user?.fullName || "Freelancer Name"}
                  </h3>
                  <p className="truncate text-xs font-bold text-[#8c5e0f]">
                    {profile.headline || profile.primaryServiceName || "Freelancer Headline"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#455168]">
                    {profile.experienceLevel ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e9] px-2.5 py-0.5 text-[#092754] ring-1 ring-[#e2d2ae]">
                        <Award size={11} className="text-[#8c5e0f]" /> {profile.experienceLevel}
                      </span>
                    ) : null}
                    {profile.city || profile.state ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fffdf8] px-2.5 py-0.5 ring-1 ring-[#ede1c6]">
                        <MapPin size={11} className="text-[#8c5e0f]" />{" "}
                        {[profile.city, profile.state].filter(Boolean).join(", ")}
                      </span>
                    ) : null}
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                      {AVAILABILITY_LABELS[profile.availability] ||
                        profile.availability ||
                        "Available Now"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Reused Exact Public Profile Showcase Component */}
            <PortfolioShowcaseSection
              items={previewItems}
              forceMobileLayout={previewViewport === "mobile"}
              usePrivateMediaCredentials={true}
              showDraftBadges={previewVisibility === "include_drafts"}
              selectedProjectId={previewScope === "single" ? previewProjectId : ""}
              emptyMessage={
                previewVisibility === "public_only"
                  ? "No published portfolio projects yet. Switch to 'Include Drafts' or publish a project."
                  : "No portfolio projects to preview yet."
              }
            />
          </div>
        </section>
      </section>
    </PortalDashboardShell>
  );
}
