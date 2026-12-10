import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  APPROVED_SERVICE_ICON_OPTIONS,
  isSafeServiceMediaUrl,
  resolveServiceIcon,
} from "../../../data/serviceIcons.js";
import { API_URL } from "../../../utils/api.js";

function toSlugDraft(value = "") {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function toCodeDraft(value = "") {
  return String(value || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

function DynamicListField({
  label,
  hint,
  items,
  onChange,
  placeholder,
  maxItems = 20,
}) {
  const [draft, setDraft] = useState("");

  const handleAdd = () => {
    const clean = draft.trim();
    if (!clean || items.length >= maxItems) return;
    onChange([...items, clean]);
    setDraft("");
  };

  const handleMove = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <div className="rounded-xl border border-[#e2d2ae] bg-[#fffdf8] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#092754]">
            {label}
          </p>
          {hint ? <p className="text-[11px] text-[#5c667d]">{hint}</p> : null}
        </div>
        <span className="rounded-full bg-[#fff8e9] px-2 py-0.5 text-[11px] font-semibold text-[#8c5e0f]">
          {items.length}/{maxItems}
        </span>
      </div>

      <div className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="h-9 flex-1 rounded-lg border border-[#e2d2ae] bg-white px-3 text-xs text-[#092754] outline-none focus:border-[#092754]"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!draft.trim() || items.length >= maxItems}
          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#092754] px-3 text-xs font-semibold text-white transition hover:bg-[#0f3878] disabled:opacity-45"
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="mt-2.5 space-y-1.5">
          {items.map((item, idx) => (
            <li
              key={`${idx}-${item}`}
              className="flex items-center gap-2 rounded-lg border border-[#ede1c6] bg-white px-2.5 py-1.5 text-xs text-[#111d36]"
            >
              <span className="w-5 text-[11px] font-bold text-[#8c5e0f]">
                {idx + 1}.
              </span>
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = e.target.value;
                  onChange(next);
                }}
                className="min-w-0 flex-1 bg-transparent text-xs text-[#092754] outline-none"
              />
              <button
                type="button"
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0}
                className="rounded p-1 text-[#455168] hover:bg-[#fff8e9] disabled:opacity-30"
                title="Move up"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleMove(idx, 1)}
                disabled={idx === items.length - 1}
                className="rounded p-1 text-[#455168] hover:bg-[#fff8e9] disabled:opacity-30"
                title="Move down"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="rounded p-1 text-red-600 hover:bg-red-50"
                title="Remove"
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default function ServiceCategoryFormModal({
  open,
  mode = "create", // "create" | "edit" | "view"
  category = null,
  onClose,
  onSave,
  saving = false,
  error = "",
}) {
  const isView = mode === "view";
  const isEdit = mode === "edit";

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [code, setCode] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [codeTouched, setCodeTouched] = useState(false);
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [iconKey, setIconKey] = useState("more-services");
  const [iconUrl, setIconUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [showOnLandingPage, setShowOnLandingPage] = useState(true);
  const [showInNavigation, setShowInNavigation] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [scopeOfWork, setScopeOfWork] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [features, setFeatures] = useState([]);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (category) {
      setName(category.name || "");
      setSlug(category.slug || "");
      setCode(category.code || "");
      setSlugTouched(true);
      setCodeTouched(true);
      setShortDescription(category.shortDescription || "");
      setFullDescription(category.fullDescription || "");
      setIconKey(category.iconKey || "more-services");
      setIconUrl(category.iconUrl || "");
      setCoverImageUrl(category.coverImageUrl || "");
      setDisplayOrder(Number(category.displayOrder ?? 1));
      setIsActive(Boolean(category.isActive));
      setShowOnLandingPage(Boolean(category.showOnLandingPage));
      setShowInNavigation(Boolean(category.showInNavigation));
      setIsFeatured(Boolean(category.isFeatured));
      setScopeOfWork(Array.isArray(category.scopeOfWork) ? category.scopeOfWork : []);
      setDeliverables(Array.isArray(category.deliverables) ? category.deliverables : []);
      setFeatures(Array.isArray(category.features) ? category.features : []);
    } else {
      setName("");
      setSlug("");
      setCode("");
      setSlugTouched(false);
      setCodeTouched(false);
      setShortDescription("");
      setFullDescription("");
      setIconKey("more-services");
      setIconUrl("");
      setCoverImageUrl("");
      setDisplayOrder(16);
      setIsActive(true);
      setShowOnLandingPage(true);
      setShowInNavigation(true);
      setIsFeatured(false);
      setScopeOfWork([]);
      setDeliverables([]);
      setFeatures([]);
    }
    setLocalError("");
  }, [open, category]);

  const previewImage = useMemo(
    () =>
      resolveServiceIcon(
        { iconKey, slug, iconUrl },
        API_URL
      ),
    [iconKey, slug, iconUrl]
  );

  if (!open) return null;

  const handleNameChange = (val) => {
    setName(val);
    if (!isEdit && !isView) {
      if (!slugTouched) setSlug(toSlugDraft(val));
      if (!codeTouched) setCode(toCodeDraft(val));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError("");

    if (!name.trim() || name.trim().length < 2) {
      setLocalError("Service name must be at least 2 characters.");
      return;
    }
    if (!shortDescription.trim() || shortDescription.trim().length < 8) {
      setLocalError("Short description must be at least 8 characters.");
      return;
    }
    if (iconUrl.trim() && !isSafeServiceMediaUrl(iconUrl.trim())) {
      setLocalError(
        "Custom icon URL must use /uploads/... or http(s):// and must not be an SVG."
      );
      return;
    }
    if (coverImageUrl.trim() && !isSafeServiceMediaUrl(coverImageUrl.trim())) {
      setLocalError(
        "Cover image URL must use /uploads/... or http(s):// and must not be an SVG."
      );
      return;
    }

    const cleanArray = (list) =>
      list.map((x) => String(x || "").trim()).filter(Boolean);

    const payload = {
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim() || shortDescription.trim(),
      iconKey,
      iconUrl: iconUrl.trim(),
      coverImageUrl: coverImageUrl.trim(),
      displayOrder: Math.max(0, Math.min(9999, Number(displayOrder) || 0)),
      isActive,
      showOnLandingPage,
      showInNavigation,
      isFeatured,
      scopeOfWork: cleanArray(scopeOfWork),
      deliverables: cleanArray(deliverables),
      features: cleanArray(features),
    };

    if (!isEdit) {
      payload.slug = (slug || toSlugDraft(name)).trim();
      payload.code = (code || toCodeDraft(name)).trim();
    }

    onSave?.(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/55 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e2d2ae] bg-[#092754] px-5 py-4 text-white">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffd47a]">
              Marketplace Service Catalog
            </p>
            <h3 className="mt-0.5 text-lg font-extrabold">
              {isView
                ? `Service Details — ${category?.name || ""}`
                : isEdit
                  ? `Edit Service Category — ${category?.name || ""}`
                  : "Create Service Category"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {isView && category ? (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-xl border border-[#e2d2ae] bg-white p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveServiceIcon(category, API_URL)}
                    alt={category.name}
                    className="h-14 w-14 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] object-contain p-1.5"
                  />
                  <div>
                    <h4 className="text-lg font-extrabold text-[#092754]">
                      {category.name}
                    </h4>
                    <p className="text-xs font-semibold text-[#8c5e0f]">
                      Slug: <code>{category.slug}</code> · Code:{" "}
                      <code>{category.code}</code>
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#5c667d]">
                  Short Description
                </p>
                <p className="mt-1 text-sm text-[#111d36]">
                  {category.shortDescription}
                </p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#5c667d]">
                  Full Overview
                </p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#455168]">
                  {category.fullDescription || category.shortDescription}
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-[#e2d2ae] bg-white p-4 text-xs">
                <p className="font-bold uppercase tracking-[0.08em] text-[#092754]">
                  Visibility & Governance
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-[#fff8e9] p-2.5">
                    <span className="text-[#5c667d]">Status</span>
                    <p className="mt-0.5 font-bold text-[#092754]">
                      {category.archivedAt
                        ? "Archived"
                        : category.isActive
                          ? "Active"
                          : "Inactive"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#fff8e9] p-2.5">
                    <span className="text-[#5c667d]">Display Order</span>
                    <p className="mt-0.5 font-bold text-[#092754]">
                      #{category.displayOrder}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#fff8e9] p-2.5">
                    <span className="text-[#5c667d]">Landing Grid</span>
                    <p className="mt-0.5 font-bold text-[#092754]">
                      {category.showOnLandingPage ? "Visible" : "Hidden"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#fff8e9] p-2.5">
                    <span className="text-[#5c667d]">Navigation</span>
                    <p className="mt-0.5 font-bold text-[#092754]">
                      {category.showInNavigation ? "Visible" : "Hidden"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#fff8e9] p-2.5">
                    <span className="text-[#5c667d]">Subcategories</span>
                    <p className="mt-0.5 font-bold text-[#092754]">
                      {category.subcategoryCount ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#fff8e9] p-2.5">
                    <span className="text-[#5c667d]">Skills</span>
                    <p className="mt-0.5 font-bold text-[#092754]">
                      {category.skillCount ?? 0}
                    </p>
                  </div>
                </div>
                <div className="rounded-lg border border-[#ede1c6] bg-[#fffdf8] p-2.5">
                  <span className="text-[#5c667d]">Associated Freelancers</span>
                  <p className="mt-0.5 text-sm font-extrabold text-[#092754]">
                    {category.associatedFreelancersCount ?? 0} freelancer listing(s)
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["Scope of Work", category.scopeOfWork],
                ["Key Deliverables", category.deliverables],
                ["Platform Features", category.features],
              ].map(([heading, list]) => (
                <div
                  key={heading}
                  className="rounded-xl border border-[#e2d2ae] bg-white p-3.5"
                >
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#092754]">
                    {heading}
                  </p>
                  {Array.isArray(list) && list.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#455168]">
                      {list.map((entry, idx) => (
                        <li key={idx}>{entry}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs italic text-[#7a8294]">
                      None specified
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
          >
            {localError || error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                {localError || error}
              </div>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
              <div className="space-y-3 rounded-xl border border-[#e2d2ae] bg-white p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-bold text-[#092754]">
                      Category Name *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Video Editing"
                      className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-sm text-[#092754] outline-none focus:border-[#092754]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold text-[#092754]">
                      Slug {isEdit ? "(Locked)" : "*"}
                    </span>
                    <input
                      type="text"
                      required
                      disabled={isEdit}
                      maxLength={120}
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(toSlugDraft(e.target.value));
                      }}
                      placeholder="video-editing"
                      className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-mono text-[#092754] outline-none focus:border-[#092754] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                    {isEdit ? (
                      <span className="mt-1 block text-[10px] text-[#5c667d]">
                        Immutable identifier preserving historical profiles & enquiries.
                      </span>
                    ) : null}
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold text-[#092754]">
                      Code {isEdit ? "(Locked)" : "*"}
                    </span>
                    <input
                      type="text"
                      required
                      disabled={isEdit}
                      maxLength={64}
                      value={code}
                      onChange={(e) => {
                        setCodeTouched(true);
                        setCode(toCodeDraft(e.target.value));
                      }}
                      placeholder="VIDEO_EDITING"
                      className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-mono text-[#092754] outline-none focus:border-[#092754] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Short Description * (shown on landing cards)
                  </span>
                  <textarea
                    rows={2}
                    required
                    maxLength={400}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Concise client-friendly description shown inside the service card."
                    className="mt-1 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] p-3 text-sm text-[#092754] outline-none focus:border-[#092754]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Full Service Overview (shown in View Details modal)
                  </span>
                  <textarea
                    rows={3}
                    maxLength={3000}
                    value={fullDescription}
                    onChange={(e) => setFullDescription(e.target.value)}
                    placeholder="Detailed explanation of what clients receive under this managed service category."
                    className="mt-1 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] p-3 text-sm text-[#092754] outline-none focus:border-[#092754]"
                  />
                </label>
              </div>

              {/* Card Live Preview + Visibility */}
              <div className="space-y-3">
                <div className="rounded-xl border border-[#e2d2ae] bg-white p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                    <Eye size={13} /> Landing Card Preview
                  </p>
                  <div className="mt-2.5 flex flex-col items-center rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] p-4 text-center shadow-sm">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-2 shadow-sm ring-1 ring-[#e2d2ae]">
                      <img
                        src={previewImage}
                        alt={name || "Service preview"}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <h4 className="mt-2.5 text-sm font-extrabold text-[#092754]">
                      {name.trim() || "Service Title"}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#455168]">
                      {shortDescription.trim() ||
                        "Short description preview appears here."}
                    </p>
                    <div className="mt-3 grid w-full grid-cols-2 gap-1.5">
                      <span className="rounded-lg border border-[#092754]/20 bg-white py-1.5 text-[10px] font-bold text-[#092754]">
                        View Details
                      </span>
                      <span className="rounded-lg bg-[#092754] py-1.5 text-[10px] font-bold text-white">
                        Get Quote
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-[#e2d2ae] bg-white p-3.5 text-xs">
                  <label className="block">
                    <span className="font-bold text-[#092754]">Display Order</span>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={displayOrder}
                      onChange={(e) => setDisplayOrder(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#fffdf8] px-2.5 py-2">
                    <span className="font-semibold text-[#092754]">Active Status</span>
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 accent-[#092754]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#fffdf8] px-2.5 py-2">
                    <span className="font-semibold text-[#092754]">
                      Show on Landing Page
                    </span>
                    <input
                      type="checkbox"
                      checked={showOnLandingPage}
                      onChange={(e) => setShowOnLandingPage(e.target.checked)}
                      className="h-4 w-4 accent-[#092754]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#fffdf8] px-2.5 py-2">
                    <span className="font-semibold text-[#092754]">
                      Show in Header Navigation
                    </span>
                    <input
                      type="checkbox"
                      checked={showInNavigation}
                      onChange={(e) => setShowInNavigation(e.target.checked)}
                      className="h-4 w-4 accent-[#092754]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#fffdf8] px-2.5 py-2">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#8c5e0f]">
                      <Sparkles size={13} /> Featured Service
                    </span>
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#c28b22]"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Controlled Icon Registry */}
            <div className="rounded-xl border border-[#e2d2ae] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#092754]">
                Approved Brand Icon Selector
              </p>
              <p className="mt-0.5 text-[11px] text-[#5c667d]">
                Select one of the verified bundled Scholars Mediatech WebP service icons or provide a safe raster asset URL.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {APPROVED_SERVICE_ICON_OPTIONS.map((opt) => {
                  const selected = iconKey === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setIconKey(opt.key)}
                      className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-left text-[11px] font-semibold transition ${
                        selected
                          ? "border-[#092754] bg-[#092754] text-white shadow-sm"
                          : "border-[#e2d2ae] bg-[#fffdf8] text-[#092754] hover:border-[#c28b22]"
                      }`}
                    >
                      <img
                        src={opt.image}
                        alt={opt.label}
                        className="h-7 w-7 shrink-0 rounded-lg bg-white object-contain p-0.5"
                      />
                      <span className="line-clamp-2 leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Optional Custom Icon URL (/uploads/... or https://...)
                  </span>
                  <input
                    type="text"
                    value={iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder="Leave blank to use selected bundled icon"
                    className="mt-1 h-9 w-full rounded-lg border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs text-[#092754] outline-none focus:border-[#092754]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Optional Cover Image URL
                  </span>
                  <input
                    type="text"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    placeholder="Optional safe raster image URL"
                    className="mt-1 h-9 w-full rounded-lg border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs text-[#092754] outline-none focus:border-[#092754]"
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <DynamicListField
                label="Scope of Work / Client Needs"
                hint="Shown in Service Details modal"
                items={scopeOfWork}
                onChange={setScopeOfWork}
                placeholder="e.g. Brand guidelines & raw assets"
              />
              <DynamicListField
                label="Deliverables"
                hint="What clients receive"
                items={deliverables}
                onChange={setDeliverables}
                placeholder="e.g. Print-ready & web assets"
              />
              <DynamicListField
                label="Highlights / Features"
                hint="Managed workflow strengths"
                items={features}
                onChange={setFeatures}
                placeholder="e.g. Admin-reviewed quality check"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2d2ae] pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#455168]">
                <ShieldCheck size={14} className="text-[#8c5e0f]" /> All catalog changes are audited in AdminAuditLog.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#e2d2ae] bg-white px-4 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#092754] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0f3878] disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : isEdit
                      ? "Save Category Changes"
                      : "Create Category"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
