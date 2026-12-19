import React, { useEffect, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Film,
  FolderKanban,
  Images,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { resolveServiceIcon } from "../../data/serviceIcons.js";
import { API_URL } from "../../utils/api.js";
import {
  isProtectedApiMediaUrl,
  isValidHttpUrl,
  resolvePortfolioMediaUrl,
} from "../../utils/portfolioMedia.js";

/**
 * Shared Portfolio Showcase used identically by:
 * 1) Public Freelancer Profile (/freelancers/:publicId)
 * 2) Live Profile Preview inside /freelancer/portfolio & /freelancer/portfolio/edit/:id
 */
export default function PortfolioShowcaseSection({
  items = [],
  isDemoProfile = false,
  forceMobileLayout = false,
  usePrivateMediaCredentials = false,
  showDraftBadges = false,
  selectedProjectId = "",
  onSelectProject,
  emptyMessage = "No public portfolio samples uploaded yet.",
  sectionTitle = "Portfolio Showcase",
}) {
  const [activeDetailId, setActiveDetailId] = useState(selectedProjectId || "");
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    if (selectedProjectId) {
      setActiveDetailId(selectedProjectId);
      setActiveImageIdx(0);
    }
  }, [selectedProjectId]);

  const activeItem =
    items.find((it) => String(it.id || it._id) === String(activeDetailId)) || null;

  const openDetail = (item) => {
    const id = String(item.id || item._id || "");
    setActiveDetailId(id);
    setActiveImageIdx(0);
    if (typeof onSelectProject === "function") {
      onSelectProject(id);
    }
  };

  const closeDetail = () => {
    setActiveDetailId("");
    setActiveImageIdx(0);
    if (typeof onSelectProject === "function") {
      onSelectProject("");
    }
  };

  const gridClass = forceMobileLayout
    ? "mt-4 grid grid-cols-1 gap-4"
    : "mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#092754]">
          <FolderKanban size={18} className="text-[#8c5e0f]" /> {sectionTitle}
        </h2>
        {isDemoProfile ? (
          <span className="text-[11px] font-semibold text-[#8c5e0f]">
            Synthetic placeholder portfolio samples for discovery preview
          </span>
        ) : null}
      </div>

      {/* Inline Gallery & Video Spotlight Viewer */}
      {activeItem ? (
        <div className="mt-4 rounded-xl border border-[#c28b22] bg-[#fffdf8] p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ede1c6] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#8c5e0f]">
                  {activeItem.categoryTag || activeItem.serviceName}
                </span>
                {showDraftBadges && activeItem.status === "DRAFT" ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Private Draft Preview
                  </span>
                ) : null}
                {activeItem._isUnsavedPreview ? (
                  <span className="rounded-full bg-[#092754] px-2 py-0.5 text-[10px] font-bold text-[#ffd47a]">
                    Unsaved Preview
                  </span>
                ) : null}
              </div>
              <h3 className="mt-1 text-base font-extrabold text-[#092754] sm:text-lg">
                {activeItem.title || "Untitled Project"}
              </h3>
            </div>
            <button
              type="button"
              onClick={closeDetail}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
            >
              <X size={13} /> Close Preview
            </button>
          </div>

          <div
            className={`mt-4 grid gap-4 ${
              forceMobileLayout ? "grid-cols-1" : "lg:grid-cols-12"
            }`}
          >
            {/* Gallery + Video Column */}
            <div className={forceMobileLayout ? "space-y-3" : "space-y-3 lg:col-span-7"}>
              {(() => {
                const imgs = Array.isArray(activeItem.images) ? activeItem.images : [];
                const fallbackThumb = resolvePortfolioMediaUrl(
                  activeItem.thumbnailUrl,
                  API_URL
                );
                const galleryImages =
                  imgs.length > 0
                    ? imgs.map((im) => ({
                        ...im,
                        resolvedUrl: resolvePortfolioMediaUrl(im.url, API_URL),
                      }))
                    : fallbackThumb
                      ? [{ id: "thumb", resolvedUrl: fallbackThumb, originalName: activeItem.title }]
                      : [];
                const safeIdx = Math.min(activeImageIdx, Math.max(0, galleryImages.length - 1));
                const currentImg = galleryImages[safeIdx] || null;
                const videoUrl = resolvePortfolioMediaUrl(activeItem.video?.url, API_URL);

                return (
                  <>
                    {currentImg ? (
                      <div className="space-y-2">
                        <div className="relative overflow-hidden rounded-xl border border-[#e2d2ae] bg-[#fff8e9]">
                          <img
                            src={currentImg.resolvedUrl}
                            alt={currentImg.originalName || activeItem.title}
                            crossOrigin={
                              usePrivateMediaCredentials &&
                              isProtectedApiMediaUrl(currentImg.resolvedUrl)
                                ? "use-credentials"
                                : undefined
                            }
                            className="aspect-video w-full object-cover"
                          />
                          {galleryImages.length > 1 ? (
                            <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
                              <button
                                type="button"
                                aria-label="Previous project image"
                                onClick={() =>
                                  setActiveImageIdx(
                                    (safeIdx - 1 + galleryImages.length) % galleryImages.length
                                  )
                                }
                                className="rounded-full bg-[#092754]/80 p-1.5 text-white hover:bg-[#092754]"
                              >
                                <ChevronLeft size={16} />
                              </button>
                              <button
                                type="button"
                                aria-label="Next project image"
                                onClick={() =>
                                  setActiveImageIdx((safeIdx + 1) % galleryImages.length)
                                }
                                className="rounded-full bg-[#092754]/80 p-1.5 text-white hover:bg-[#092754]"
                              >
                                <ChevronRight size={16} />
                              </button>
                            </div>
                          ) : null}
                        </div>

                        {galleryImages.length > 1 ? (
                          <div className="flex flex-wrap gap-2">
                            {galleryImages.map((gImg, idx) => (
                              <button
                                key={gImg.id || idx}
                                type="button"
                                onClick={() => setActiveImageIdx(idx)}
                                className={`h-14 w-20 overflow-hidden rounded-lg border-2 ${
                                  idx === safeIdx
                                    ? "border-[#092754]"
                                    : "border-[#e2d2ae] opacity-75 hover:opacity-100"
                                }`}
                              >
                                <img
                                  src={gImg.resolvedUrl}
                                  alt={`${activeItem.title} ${idx + 1}`}
                                  crossOrigin={
                                    usePrivateMediaCredentials &&
                                    isProtectedApiMediaUrl(gImg.resolvedUrl)
                                      ? "use-credentials"
                                      : undefined
                                  }
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : !videoUrl ? (
                      <div className="flex aspect-video items-center justify-center rounded-xl border border-[#e2d2ae] bg-[#fff8e9]">
                        <img
                          src={resolveServiceIcon({ slug: activeItem.serviceSlug }, API_URL)}
                          alt={activeItem.serviceName}
                          className="h-24 w-24 object-contain"
                        />
                      </div>
                    ) : null}

                    {videoUrl ? (
                      <div className="overflow-hidden rounded-xl border border-[#e2d2ae] bg-black">
                        <video
                          key={videoUrl}
                          src={videoUrl}
                          controls
                          preload="metadata"
                          crossOrigin={
                            usePrivateMediaCredentials && isProtectedApiMediaUrl(videoUrl)
                              ? "use-credentials"
                              : undefined
                          }
                          className="aspect-video w-full"
                        />
                      </div>
                    ) : null}
                  </>
                );
              })()}
            </div>

            {/* Metadata Column */}
            <div className={forceMobileLayout ? "space-y-3" : "space-y-3 lg:col-span-5"}>
              <p className="whitespace-pre-line text-xs leading-relaxed text-[#25334a]">
                {activeItem.description || "Project description will appear here."}
              </p>

              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#455168]">
                {activeItem.projectDuration ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e9] px-2.5 py-1 text-[#092754] ring-1 ring-[#e2d2ae]">
                    <Clock size={12} className="text-[#8c5e0f]" /> {activeItem.projectDuration}
                  </span>
                ) : null}
                {activeItem.completionDate ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e9] px-2.5 py-1 text-[#092754] ring-1 ring-[#e2d2ae]">
                    <Calendar size={12} className="text-[#8c5e0f]" /> Completed:{" "}
                    {activeItem.completionDate}
                  </span>
                ) : null}
              </div>

              {activeItem.subcategories?.length > 0 ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#8c5e0f]">
                    Specializations
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {activeItem.subcategories.map((sub) => (
                      <span
                        key={sub}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2 py-0.5 text-[10px] font-bold text-[#8c5e0f]"
                      >
                        <Tag size={10} /> {sub}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeItem.skillsUsed?.length > 0 ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#8c5e0f]">
                    Technologies &amp; Tools
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {activeItem.skillsUsed.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-[#092754]/5 px-2.5 py-0.5 text-[11px] font-semibold text-[#092754]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {isValidHttpUrl(activeItem.externalUrl) ? (
                <a
                  href={activeItem.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#092754] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#10376e]"
                >
                  Open Live Demo <ExternalLink size={13} />
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <p className="mt-3 text-xs text-[#5c667d]">{emptyMessage}</p>
      ) : (
        <div className={gridClass}>
          {items.map((item) => {
            const itemId = String(item.id || item._id || item.title);
            const resolvedThumb =
              resolvePortfolioMediaUrl(item.thumbnailUrl, API_URL) ||
              resolvePortfolioMediaUrl(item.images?.[0]?.url, API_URL) ||
              resolveServiceIcon({ slug: item.serviceSlug }, API_URL);
            const imageCount = Array.isArray(item.images) ? item.images.length : 0;
            const hasVideo = Boolean(item.video?.url);
            const hasDemoLink = isValidHttpUrl(item.externalUrl);

            return (
              <article
                key={itemId}
                className="flex flex-col overflow-hidden rounded-xl border border-[#e2d2ae] bg-[#fffdf8]"
              >
                <button
                  type="button"
                  onClick={() => openDetail(item)}
                  className="group relative h-36 w-full overflow-hidden border-b border-[#ede1c6] bg-[#fff8e9] text-left"
                >
                  <img
                    src={resolvedThumb}
                    alt={item.title || "Portfolio item"}
                    crossOrigin={
                      usePrivateMediaCredentials && isProtectedApiMediaUrl(resolvedThumb)
                        ? "use-credentials"
                        : undefined
                    }
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />

                  <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                    {showDraftBadges && item.status === "DRAFT" ? (
                      <span className="rounded-full bg-amber-100/95 px-2 py-0.5 text-[10px] font-bold text-amber-800 shadow-sm">
                        Draft
                      </span>
                    ) : null}
                    {item._isUnsavedPreview ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#092754]/90 px-2 py-0.5 text-[10px] font-bold text-[#ffd47a] shadow-sm">
                        <Sparkles size={10} /> Unsaved
                      </span>
                    ) : null}
                  </div>

                  <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                    {imageCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#092754]/85 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Images size={10} /> {imageCount}
                      </span>
                    ) : null}
                    {hasVideo ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#8c5e0f]/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Film size={10} /> MP4
                      </span>
                    ) : null}
                  </div>

                  {item.isDemo ? (
                    <span className="absolute right-2 top-2 rounded-full bg-[#092754]/85 px-2 py-0.5 text-[10px] font-bold text-[#ffd47a]">
                      Sample Placeholder
                    </span>
                  ) : null}
                </button>

                <div className="flex flex-1 flex-col p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#8c5e0f]">
                    {item.categoryTag || item.serviceName}
                    {item.projectDuration ? ` · ${item.projectDuration}` : ""}
                    {item.completionDate ? ` · ${item.completionDate}` : ""}
                  </p>
                  <h3 className="mt-1 text-sm font-extrabold text-[#092754]">
                    {item.title || "Untitled Project"}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#455168]">
                    {item.description || "Project summary will appear here."}
                  </p>

                  {item.skillsUsed?.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {item.skillsUsed.slice(0, 3).map((sk) => (
                        <span
                          key={sk}
                          className="rounded-full bg-[#092754]/5 px-2 py-0.5 text-[10px] font-semibold text-[#092754]"
                        >
                          {sk}
                        </span>
                      ))}
                      {item.skillsUsed.length > 3 ? (
                        <span className="rounded-full bg-[#fff8e9] px-2 py-0.5 text-[10px] font-semibold text-[#8c5e0f]">
                          +{item.skillsUsed.length - 3}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#ede1c6] pt-2.5">
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="text-[11px] font-bold text-[#092754] hover:underline"
                    >
                      {hasVideo || imageCount > 1 ? "View Media & Details" : "View Details"}
                    </button>
                    {hasDemoLink ? (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8c5e0f] hover:underline"
                      >
                        Live Demo <ExternalLink size={11} />
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
