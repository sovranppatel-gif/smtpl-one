import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import { resolveServiceIcon } from "../../data/serviceIcons.js";
import { API_URL } from "../../utils/api.js";
import {
  fetchPublicCategorySkills,
  fetchPublicCategorySubcategories,
} from "../../utils/marketplaceApi.js";
import {
  createFreelancerService,
  deleteFreelancerService,
  getFreelancerServices,
  setPrimaryFreelancerService,
  updateFreelancerService,
} from "../../utils/portalAuthApi.js";

const PRICING_LABELS = {
  HOURLY: "Hourly",
  FIXED: "Fixed Price",
  CUSTOM_QUOTE: "Custom Quote",
};

const emptyServiceForm = {
  categoryId: "",
  serviceSlug: "",
  subcategoryIds: [],
  skillIds: [],
  isPrimary: false,
  description: "",
  pricingType: "CUSTOM_QUOTE",
  startingPrice: "",
  deliveryTimeframe: "",
  isActive: true,
};

export default function FreelancerServicesPage() {
  const { user, logout } = usePortalAuth();
  const {
    categories: activeCategories,
    loading: loadingCatalog,
    error: catalogError,
  } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(0);
  const [bannerMessage, setBannerMessage] = useState("");
  const [q, setQ] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(emptyServiceForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [subcategories, setSubcategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [subcatSearch, setSubcatSearch] = useState("");
  const [skillSearch, setSkillSearch] = useState("");

  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    setErrorStatus(0);
    try {
      const data = await getFreelancerServices({
        q,
        isActive: activeFilter,
        limit: 50,
      });
      setRows(Array.isArray(data.rows) ? data.rows : []);
    } catch (err) {
      setErrorStatus(err?.status || 500);
      setError(err?.message || "Unable to load your offered services.");
    } finally {
      setLoading(false);
    }
  }, [q, activeFilter]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  // Load dynamic subcategories & skills whenever the selected modal category changes
  useEffect(() => {
    if (!modalOpen) return;
    const catKey = form.categoryId || form.serviceSlug;
    if (!catKey) {
      setSubcategories([]);
      setSkills([]);
      return;
    }

    let active = true;
    setLoadingOptions(true);
    Promise.all([
      fetchPublicCategorySubcategories(catKey).catch(() => ({ subcategories: [] })),
      fetchPublicCategorySkills(catKey).catch(() => ({ skills: [] })),
    ])
      .then(([subRes, skillRes]) => {
        if (!active) return;
        setSubcategories(subRes.subcategories || []);
        setSkills(skillRes.skills || []);
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, [modalOpen, form.categoryId, form.serviceSlug]);

  const filteredSubcategories = useMemo(() => {
    const term = subcatSearch.trim().toLowerCase();
    if (!term) return subcategories;
    return subcategories.filter((s) =>
      String(s.name || "").toLowerCase().includes(term)
    );
  }, [subcategories, subcatSearch]);

  const filteredSkills = useMemo(() => {
    const term = skillSearch.trim().toLowerCase();
    if (!term) return skills;
    return skills.filter((s) =>
      String(s.name || "").toLowerCase().includes(term)
    );
  }, [skills, skillSearch]);

  const openAdd = () => {
    const usedSlugs = new Set(rows.map((r) => r.serviceSlug));
    const firstUnused =
      activeCategories.find((c) => !usedSlugs.has(c.slug)) ||
      activeCategories[0] ||
      null;

    setEditingItem(null);
    setSubcatSearch("");
    setSkillSearch("");
    setForm({
      ...emptyServiceForm,
      categoryId: firstUnused?.id || firstUnused?._id || "",
      serviceSlug: firstUnused?.slug || "",
      isPrimary: rows.length === 0,
    });
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    const matchedCategory = activeCategories.find(
      (c) =>
        (item.categoryId && String(c.id || c._id) === String(item.categoryId)) ||
        c.slug === item.serviceSlug
    );
    setEditingItem(item);
    setSubcatSearch("");
    setSkillSearch("");
    setForm({
      categoryId:
        matchedCategory?.id || matchedCategory?._id || item.categoryId || "",
      serviceSlug: item.serviceSlug || matchedCategory?.slug || "",
      subcategoryIds: Array.isArray(item.subcategoryIds)
        ? item.subcategoryIds.map(String)
        : [],
      skillIds: Array.isArray(item.skillIds) ? item.skillIds.map(String) : [],
      isPrimary: Boolean(item.isPrimary),
      description: item.description || "",
      pricingType: item.pricingType || "CUSTOM_QUOTE",
      startingPrice:
        item.startingPrice !== null && item.startingPrice !== undefined
          ? String(item.startingPrice)
          : "",
      deliveryTimeframe: item.deliveryTimeframe || "",
      isActive: Boolean(item.isActive),
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleCategorySelect = (value) => {
    const found = activeCategories.find(
      (c) => String(c.id || c._id) === value || c.slug === value
    );
    setForm((prev) => ({
      ...prev,
      categoryId: found?.id || found?._id || "",
      serviceSlug: found?.slug || value,
      subcategoryIds: [],
      skillIds: [],
    }));
  };

  const toggleSelection = (field, id) => {
    setForm((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(id);
      return {
        ...prev,
        [field]: exists ? current.filter((x) => x !== id) : [...current, id],
      };
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!form.serviceSlug && !form.categoryId) {
      setFormError("Please select an active service category.");
      return;
    }
    if (form.description.trim().length < 15) {
      setFormError("Please provide a description of at least 15 characters.");
      return;
    }

    setSaving(true);
    setFormError("");
    setBannerMessage("");
    try {
      const payload = {
        categoryId: form.categoryId || undefined,
        serviceSlug: form.serviceSlug,
        subcategoryIds: form.subcategoryIds,
        skillIds: form.skillIds,
        isPrimary: Boolean(form.isPrimary),
        description: form.description.trim(),
        pricingType: form.pricingType,
        deliveryTimeframe: form.deliveryTimeframe.trim(),
        startingPrice:
          form.startingPrice.trim() === "" ? null : Number(form.startingPrice),
        isActive: Boolean(form.isActive),
      };

      if (editingItem) {
        await updateFreelancerService(editingItem._id, {
          ...payload,
          ...(editingItem.approvalStatus === "REJECTED" ? { resubmit: true } : {}),
        });
        setBannerMessage("Updated your service offering successfully.");
      } else {
        await createFreelancerService(payload);
        setBannerMessage("Added new service offering to your profile.");
      }
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      setFormError(err?.message || "Unable to save service offering.");
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (item) => {
    setError("");
    setBannerMessage("");
    try {
      await setPrimaryFreelancerService(item._id);
      setBannerMessage(`"${item.serviceName}" is now your primary service.`);
      await loadServices();
    } catch (err) {
      setError(err?.message || "Failed to update primary service.");
    }
  };

  const handleToggleActive = async (item) => {
    setError("");
    try {
      await updateFreelancerService(item._id, { isActive: !item.isActive });
      await loadServices();
    } catch (err) {
      setError(err?.message || "Failed to toggle service status.");
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemove || removing) return;
    setRemoving(true);
    setError("");
    setBannerMessage("");
    try {
      const res = await deleteFreelancerService(confirmRemove._id);
      setBannerMessage(res.message || `Updated "${confirmRemove.serviceName}".`);
      setConfirmRemove(null);
      await loadServices();
    } catch (err) {
      setError(err?.message || "Failed to delete service offering.");
      setConfirmRemove(null);
    } finally {
      setRemoving(false);
    }
  };

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#d5c5a3] bg-white px-3.5 py-2 text-sm text-[#111d36] outline-none focus:border-[#092754]";

  const isHistoricalInactiveEditing = Boolean(
    editingItem &&
      (editingItem.category?.isActive === false || editingItem.category?.archivedAt)
  );

  return (
    <PortalDashboardShell
      roleLabel="Freelancer Portal"
      user={user}
      activeSection="Services"
      onLogout={logout}
    >
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
          <div>
            <h1
              className="text-2xl font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              My Offered Services
            </h1>
            <p className="mt-1 text-xs text-[#455168]">
              Select active marketplace categories, specializations, and verified tools/skills for your freelancer profile.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingCatalog && activeCategories.length === 0}
            onClick={openAdd}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#092754] px-3 py-2 text-sm font-bold text-white hover:bg-[#10376e] disabled:opacity-50"
          >
            <Plus size={16} /> Add Service
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search offered services…"
              className="min-h-[40px] w-full rounded-md border border-[#e2d2ae] bg-white pl-9 pr-3 text-sm text-[#111d36] outline-none focus:border-[#092754]"
            />
          </div>
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
            className="min-h-[40px] rounded-md border border-[#e2d2ae] bg-white px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>

        {bannerMessage ? (
          <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={15} /> {bannerMessage}
            </span>
            <button
              type="button"
              onClick={() => setBannerMessage("")}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {catalogError && activeCategories.length === 0 ? (
          <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
            <AlertCircle size={16} />
            <span>
              Unable to reach live marketplace catalog ({catalogError}). Existing services remain viewable below.
            </span>
          </div>
        ) : null}

        {loading ? (
          <p className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-5 text-center text-sm text-[#455168]">
            Loading services…
          </p>
        ) : error ? (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-white p-8 text-center shadow-sm"
          >
            {errorStatus === 401 || errorStatus === 403 ? (
              <ShieldAlert size={32} className="mx-auto text-red-600" />
            ) : (
              <AlertCircle size={32} className="mx-auto text-red-600" />
            )}
            <p className="mt-3 text-base font-bold text-[#092754]">
              {errorStatus === 401 || errorStatus === 403
                ? "Freelancer Session Verification Required"
                : "Unable to Load Offered Services"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#455168]">
              {errorStatus === 401 || errorStatus === 403
                ? `${error} Please sign in again to refresh your Freelancer session cookie.`
                : error}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={loadServices}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-4 text-xs font-bold text-[#092754]"
              >
                <RefreshCw size={14} /> Retry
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
            <Briefcase size={30} className="mx-auto text-[#8c5e0f]" />
            <p className="mt-3 text-base font-bold text-[#092754]">
              No offered services added yet
            </p>
            <p className="mt-1 text-xs text-[#455168]">
              Add the services you specialize in so our team can assign managed client requests accurately.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white"
            >
              <Plus size={15} /> Add First Service
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((item) => {
              const catInactive =
                item.category?.isActive === false ||
                Boolean(item.category?.archivedAt);
              const subList = Array.isArray(item.subcategories)
                ? item.subcategories
                : [];
              const skillList = Array.isArray(item.skills)
                ? item.skills
                : [];
              return (
                <article
                  key={item._id}
                  className={`flex flex-col rounded-md border p-3 shadow-sm ${
                    item.isPrimary
                      ? "border-[#c28b22] bg-[#fffdf8] ring-1 ring-[#c28b22]/30"
                      : "border-[#e2d2ae] bg-[#fffdf8]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={resolveServiceIcon(
                          {
                            slug: item.serviceSlug,
                            iconKey: item.category?.iconKey,
                            iconUrl: item.category?.iconUrl,
                          },
                          API_URL
                        )}
                        alt=""
                        aria-hidden="true"
                        className="h-11 w-11 shrink-0 rounded-md border border-[#e2d2ae] bg-[#fff8e9] object-contain p-1.5"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="text-lg font-extrabold text-[#092754]">
                            {item.serviceName}
                          </h2>
                          {item.isPrimary ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#c28b22] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              <Star size={11} className="fill-current" /> Primary
                            </span>
                          ) : (
                            <span className="rounded-md border border-[#d5c5a3] bg-[#fffdf8] px-2 py-0.5 text-[10px] font-bold text-[#092754]">
                              Additional
                            </span>
                          )}
                          {item.approvalStatus === "PENDING_APPROVAL" ? (
                            <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Pending Approval
                            </span>
                          ) : item.approvalStatus === "REJECTED" ? (
                            <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                              Rejected
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-bold">
                          <span className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[#8c5e0f]">
                            {PRICING_LABELS[item.pricingType] || item.pricingType}
                          </span>
                          {item.startingPrice !== null &&
                            item.startingPrice !== undefined && (
                              <span className="rounded-md border border-[#ede1c6] bg-white px-2.5 py-0.5 text-[#092754]">
                                Starts at ₹
                                {Number(item.startingPrice).toLocaleString("en-IN")}
                              </span>
                            )}
                          {item.deliveryTimeframe && (
                            <span className="rounded-md border border-[#ede1c6] bg-white px-2.5 py-0.5 text-[#455168]">
                              {item.deliveryTimeframe}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`shrink-0 rounded-md px-3 py-1 text-[11px] font-bold ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {item.isActive ? "Active" : "Inactive"}
                    </button>
                  </div>

                  {catInactive ? (
                    <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                      Notice: This category is currently inactive/archived by administration. Preserved for your history; choose an active category for new offerings.
                    </div>
                  ) : null}

                  {item.approvalStatus === "PENDING_APPROVAL" ? (
                    <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                      Pending Master Admin approval before appearing in public category listings.
                    </div>
                  ) : item.approvalStatus === "REJECTED" ? (
                    <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-800">
                      Not approved{item.rejectionReason ? `: ${item.rejectionReason}` : "."} Edit and save to request another review.
                    </div>
                  ) : null}

                  <p className="mt-3 text-xs leading-relaxed text-[#25334a]">
                    {item.description}
                  </p>

                  {subList.length > 0 ? (
                    <div className="mt-3">
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#8c5e0f]">
                        <Tag size={11} /> Subcategories
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {subList.map((sub) => (
                          <span
                            key={sub.id}
                            className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[11px] font-semibold text-[#092754]"
                          >
                            {sub.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {skillList.length > 0 ? (
                    <div className="mt-2.5">
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#092754]">
                        <Award size={11} /> Skills & Tools
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {skillList.map((sk) => (
                          <span
                            key={sk.id}
                            className="rounded-md border border-[#d5c5a3] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#111d36]"
                          >
                            {sk.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ede1c6] pt-3">
                    {!item.isPrimary &&
                    !catInactive &&
                    !["PENDING_APPROVAL", "REJECTED"].includes(item.approvalStatus) ? (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#c28b22] bg-[#fff8e9] px-3 text-xs font-bold text-[#8c5e0f] hover:bg-[#f6ebd3]"
                      >
                        <Star size={13} /> Set as Primary
                      </button>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-3 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemove(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/50 p-3"
          role="presentation"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border border-[#e2d2ae] bg-[#fffdf8] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e2d2ae] bg-[#092754] px-3 py-3 text-white">
              <h2 className="text-lg font-extrabold">
                {editingItem ? "Edit Service Offering" : "Add Service Offering"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md bg-white/10 p-1.5 text-white hover:bg-white/20"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3"
            >
              {formError && (
                <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                  <AlertCircle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="svc-cat"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  Service Category *
                </label>
                <select
                  id="svc-cat"
                  value={form.categoryId || form.serviceSlug}
                  onChange={(e) => handleCategorySelect(e.target.value)}
                  className={inputClass}
                >
                  {isHistoricalInactiveEditing ? (
                    <option value={editingItem.categoryId || editingItem.serviceSlug}>
                      {editingItem.serviceName} (Currently Inactive — Historical)
                    </option>
                  ) : null}
                  {activeCategories.length === 0 ? (
                    <option value="">No active categories loaded</option>
                  ) : (
                    activeCategories.map((c) => (
                      <option key={c.id || c.slug} value={c.id || c.slug}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Dynamic Subcategories Multi-Select */}
              <div className="rounded-md border border-[#e2d2ae] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#092754]">
                    Specializations / Subcategories ({form.subcategoryIds.length} selected)
                  </span>
                  <input
                    type="text"
                    value={subcatSearch}
                    onChange={(e) => setSubcatSearch(e.target.value)}
                    placeholder="Search subcategories..."
                    className="h-8 rounded-md border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                  />
                </div>
                {loadingOptions ? (
                  <p className="mt-2 text-xs text-[#5c667d]">
                    Loading subcategories…
                  </p>
                ) : filteredSubcategories.length === 0 ? (
                  <p className="mt-2 text-xs text-[#5c667d]">
                    No subcategories available for this category.
                  </p>
                ) : (
                  <div className="mt-2.5 grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {filteredSubcategories.map((sub) => {
                      const id = String(sub.id || sub._id);
                      const checked = form.subcategoryIds.includes(id);
                      return (
                        <label
                          key={id}
                          className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                            checked
                              ? "border-[#092754] bg-[#092754]/5 font-bold text-[#092754]"
                              : "border-[#ede1c6] bg-[#fffdf8] text-[#455168]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelection("subcategoryIds", id)}
                            className="h-3.5 w-3.5 accent-[#092754]"
                          />
                          <span className="truncate">{sub.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Dynamic Skills Multi-Select */}
              <div className="rounded-md border border-[#e2d2ae] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#092754]">
                    Skills & Tools ({form.skillIds.length} selected)
                  </span>
                  <input
                    type="text"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Filter skills & tools..."
                    className="h-8 rounded-md border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                  />
                </div>
                {loadingOptions ? (
                  <p className="mt-2 text-xs text-[#5c667d]">Loading skills…</p>
                ) : filteredSkills.length === 0 ? (
                  <p className="mt-2 text-xs text-[#5c667d]">
                    No mapped skills available for this category.
                  </p>
                ) : (
                  <div className="mt-2.5 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                    {filteredSkills.map((sk) => {
                      const id = String(sk.id || sk._id);
                      const selected = form.skillIds.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleSelection("skillIds", id)}
                          className={`inline-flex items-center gap-1 rounded-md border px-3 py-1 text-xs font-semibold transition ${
                            selected
                              ? "border-[#092754] bg-[#092754] text-white"
                              : "border-[#e2d2ae] bg-[#fff8e9] text-[#092754] hover:border-[#c28b22]"
                          }`}
                        >
                          <span>{sk.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="svc-desc"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  Service Description *
                </label>
                <textarea
                  id="svc-desc"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe your workflow, deliverables, and tools used…"
                  className={`${inputClass} min-h-[88px] resize-y`}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="svc-pricing"
                    className="mb-1.5 block text-xs font-bold text-[#092754]"
                  >
                    Pricing Type
                  </label>
                  <select
                    id="svc-pricing"
                    value={form.pricingType}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, pricingType: e.target.value }))
                    }
                    className={inputClass}
                  >
                    <option value="HOURLY">Hourly</option>
                    <option value="FIXED">Fixed</option>
                    <option value="CUSTOM_QUOTE">Custom Quote</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="svc-price"
                    className="mb-1.5 block text-xs font-bold text-[#092754]"
                  >
                    Starting Price (INR, Optional)
                  </label>
                  <input
                    id="svc-price"
                    type="number"
                    min="0"
                    value={form.startingPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, startingPrice: e.target.value }))
                    }
                    placeholder="e.g. 2500"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="svc-time"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  Estimated Delivery Timeframe (Optional)
                </label>
                <input
                  id="svc-time"
                  type="text"
                  value={form.deliveryTimeframe}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      deliveryTimeframe: e.target.value,
                    }))
                  }
                  placeholder="e.g. 3–5 business days"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#092754]">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#092754]"
                  />
                  <span>Offering is Active</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#8c5e0f]">
                  <input
                    type="checkbox"
                    checked={form.isPrimary}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isPrimary: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#c28b22]"
                  />
                  <span>Set as Primary Service Category</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#ede1c6] pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] rounded-md border border-[#e2d2ae] bg-white px-3 text-xs font-bold text-[#092754]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#092754] px-3 text-xs font-bold text-white disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} /> Save Service
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmRemove ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/55 p-3"
          onClick={() => setConfirmRemove(null)}
        >
          <div
            className="w-full max-w-md rounded-md border border-[#e2d2ae] bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-[#092754]">
              Remove &ldquo;{confirmRemove.serviceName}&rdquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#455168]">
              If this service is linked to portfolio projects, it will be safely marked inactive to preserve historical references; otherwise it will be removed.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(null)}
                className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-3 py-2 text-xs font-bold text-[#092754]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={handleConfirmRemove}
                className="rounded-md bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {removing ? "Removing..." : "Confirm Remove"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </PortalDashboardShell>
  );
}
