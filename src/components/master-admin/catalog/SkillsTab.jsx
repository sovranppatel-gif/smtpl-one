import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  Edit3,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ToggleLeft,
  ToggleRight,
  X,
} from "lucide-react";
import {
  archiveAdminSkill,
  createAdminSkill,
  fetchAdminSkills,
  fetchAdminSubcategories,
  restoreAdminSkill,
  setAdminSkillStatus,
  updateAdminSkill,
} from "../../../utils/marketplaceApi.js";

const SKILL_TYPES = [
  "Professional Skill",
  "Software / Tool",
  "Technical Skill",
  "Specialization",
];

export default function SkillsTab({ categories = [], onCatalogMutated }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [categoryId, setCategoryId] = useState("");
  const [skillTypeFilter, setSkillTypeFilter] = useState("");
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [allSubcategories, setAllSubcategories] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formType, setFormType] = useState("Professional Skill");
  const [formDescription, setFormDescription] = useState("");
  const [formOrder, setFormOrder] = useState(1);
  const [formActive, setFormActive] = useState(true);
  const [formCategoryIds, setFormCategoryIds] = useState([]);
  const [formSubcategoryIds, setFormSubcategoryIds] = useState([]);
  const [categoryPickerSearch, setCategoryPickerSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminSkills({
        categoryId,
        skillType: skillTypeFilter,
        status,
        search,
        page,
        limit: 15,
      });
      setRows(data.skills || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || "Failed to load skills.");
    } finally {
      setLoading(false);
    }
  }, [categoryId, skillTypeFilter, status, search, page]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  useEffect(() => {
    let active = true;
    fetchAdminSubcategories({ status: "active", page: 1, limit: 250 })
      .then((res) => {
        if (active) setAllSubcategories(res.subcategories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredModalCategories = useMemo(() => {
    const q = categoryPickerSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) =>
      String(c.name || "").toLowerCase().includes(q)
    );
  }, [categories, categoryPickerSearch]);

  const eligibleSubcategories = useMemo(() => {
    if (formCategoryIds.length === 0) return [];
    const set = new Set(formCategoryIds);
    return allSubcategories.filter((s) => set.has(String(s.categoryId)));
  }, [allSubcategories, formCategoryIds]);

  const toggleCategoryId = (id) => {
    setFormCategoryIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      const nextSet = new Set(next);
      setFormSubcategoryIds((subs) =>
        subs.filter((subId) => {
          const found = allSubcategories.find(
            (item) => (item.id || item._id) === subId
          );
          return found ? nextSet.has(String(found.categoryId)) : false;
        })
      );
      return next;
    });
  };

  const toggleSubcategoryId = (id) => {
    setFormSubcategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openCreateModal = () => {
    setEditing(null);
    setFormName("");
    setFormSlug("");
    setFormType("Professional Skill");
    setFormDescription("");
    setFormOrder(1);
    setFormActive(true);
    setFormCategoryIds(categoryId ? [categoryId] : []);
    setFormSubcategoryIds([]);
    setCategoryPickerSearch("");
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditing(row);
    setFormName(row.name || "");
    setFormSlug(row.slug || "");
    setFormType(row.skillType || "Professional Skill");
    setFormDescription(row.description || "");
    setFormOrder(Number(row.displayOrder ?? 1));
    setFormActive(Boolean(row.isActive));
    setFormCategoryIds((row.categoryIds || []).map(String));
    setFormSubcategoryIds((row.subcategoryIds || []).map(String));
    setCategoryPickerSearch("");
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!formName.trim() || formName.trim().length < 2) {
      setFormError("Skill name must be at least 2 characters.");
      return;
    }
    if (formCategoryIds.length === 0) {
      setFormError("Assign this skill to at least one service category.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formName.trim(),
        skillType: formType,
        description: formDescription.trim(),
        categoryIds: formCategoryIds,
        subcategoryIds: formSubcategoryIds,
        displayOrder: Number(formOrder) || 0,
        isActive: formActive,
      };
      if (!editing && formSlug.trim()) {
        payload.slug = formSlug.trim();
      }

      if (editing) {
        await updateAdminSkill(editing.id || editing._id, payload);
      } else {
        await createAdminSkill(payload);
      }
      setModalOpen(false);
      await loadSkills();
      onCatalogMutated?.();
    } catch (err) {
      setFormError(err.message || "Unable to save skill.");
    } finally {
      setSaving(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    setError("");
    try {
      const id = confirmAction.row.id || confirmAction.row._id;
      if (confirmAction.type === "status") {
        await setAdminSkillStatus(id, confirmAction.nextActive);
      } else if (confirmAction.type === "archive") {
        await archiveAdminSkill(id);
      } else if (confirmAction.type === "restore") {
        await restoreAdminSkill(id, true);
      }
      setConfirmAction(null);
      await loadSkills();
      onCatalogMutated?.();
    } catch (err) {
      setError(err.message || "Action failed.");
      setConfirmAction(null);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2d2ae] bg-white p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5c667d]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search skills or tools..."
              className="h-10 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] pl-9 pr-3 text-sm text-[#092754] outline-none focus:border-[#092754]"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id || cat._id} value={cat.id || cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={skillTypeFilter}
            onChange={(e) => {
              setSkillTypeFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="">All Skill Types</option>
            {SKILL_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
          >
            <option value="active">Active Only</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
            <option value="all">All Statuses</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadSkills}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-3 text-xs font-bold text-[#092754] hover:bg-[#f6ebd3]"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#092754] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#0f3878]"
          >
            <Plus size={15} /> Add Skill
          </button>
        </div>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
          <span>Failed to load skills: {error}</span>
          <button
            type="button"
            onClick={loadSkills}
            className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#e2d2ae] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#e2d2ae] bg-[#fff8e9] text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
              <tr>
                <th className="px-4 py-3">Skill / Tool</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Mapped Categories</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede1c6]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#5c667d]">
                    Loading skills...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-red-700">
                    Unable to retrieve skills ({error}).
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#5c667d]">
                    No skills matched your filter.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const id = row.id || row._id;
                  const archived = Boolean(row.archivedAt);
                  return (
                    <tr key={id} className="hover:bg-[#fffdf8]">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#092754]">{row.name}</p>
                        <p className="text-[11px] font-mono text-[#5c667d]">
                          {row.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-[#fff8e9] px-2.5 py-0.5 text-[11px] font-semibold text-[#8c5e0f] ring-1 ring-[#e2d2ae]">
                          {row.skillType}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(row.categories || []).map((c) => (
                            <span
                              key={c.id}
                              className="rounded-full bg-[#092754]/5 px-2 py-0.5 text-[11px] font-semibold text-[#092754]"
                            >
                              {c.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            archived
                              ? "bg-slate-100 text-slate-600"
                              : row.isActive
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                          }`}
                        >
                          {archived
                            ? "Archived"
                            : row.isActive
                              ? "Active"
                              : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#092754] hover:bg-[#fff8e9]"
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          {!archived ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({
                                    type: "status",
                                    row,
                                    nextActive: !row.isActive,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#092754] hover:bg-[#fff8e9]"
                              >
                                {row.isActive ? (
                                  <>
                                    <ToggleLeft size={14} /> Deactivate
                                  </>
                                ) : (
                                  <>
                                    <ToggleRight size={14} /> Activate
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({ type: "archive", row })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                <Archive size={13} /> Archive
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({ type: "restore", row })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              <RotateCcw size={13} /> Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#ede1c6] bg-[#fffdf8] px-4 py-2.5 text-xs text-[#455168]">
          <span>
            Showing page {page} of {totalPages} ({total} skills)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#e2d2ae] bg-white px-3 py-1 font-semibold text-[#092754] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#e2d2ae] bg-white px-3 py-1 font-semibold text-[#092754] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Skill Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/55 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#092754] px-5 py-3.5 text-white">
              <h3 className="text-base font-extrabold">
                {editing ? "Edit Skill / Tool" : "Create Skill / Tool"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={handleSave}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5"
            >
              {formError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Skill / Tool Name *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Adobe Premiere Pro"
                    className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-white px-3 text-sm text-[#092754]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Skill Type
                  </span>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-white px-3 text-xs font-semibold text-[#092754]"
                  >
                    {SKILL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {!editing ? (
                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Slug (optional auto-generated)
                  </span>
                  <input
                    type="text"
                    maxLength={120}
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    placeholder="adobe-premiere-pro"
                    className="mt-1 h-9 w-full rounded-xl border border-[#e2d2ae] bg-white px-3 text-xs font-mono text-[#092754]"
                  />
                </label>
              ) : null}

              <label className="block">
                <span className="text-xs font-bold text-[#092754]">
                  Description
                </span>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#e2d2ae] bg-white p-2.5 text-sm text-[#092754]"
                />
              </label>

              {/* Multi-Category Searchable Picker */}
              <div className="rounded-xl border border-[#e2d2ae] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#092754]">
                    Associated Categories * ({formCategoryIds.length} selected)
                  </span>
                  <input
                    type="text"
                    value={categoryPickerSearch}
                    onChange={(e) => setCategoryPickerSearch(e.target.value)}
                    placeholder="Filter categories..."
                    className="h-8 rounded-lg border border-[#e2d2ae] bg-[#fffdf8] px-2.5 text-xs text-[#092754]"
                  />
                </div>
                <div className="mt-2.5 grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {filteredModalCategories.map((cat) => {
                    const id = String(cat.id || cat._id);
                    const checked = formCategoryIds.includes(id);
                    return (
                      <label
                        key={id}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                          checked
                            ? "border-[#092754] bg-[#092754]/5 text-[#092754]"
                            : "border-[#ede1c6] bg-[#fffdf8] text-[#455168]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategoryId(id)}
                          className="h-3.5 w-3.5 accent-[#092754]"
                        />
                        <span className="truncate">{cat.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Optional Subcategories Picker */}
              {eligibleSubcategories.length > 0 ? (
                <div className="rounded-xl border border-[#e2d2ae] bg-white p-3.5">
                  <span className="text-xs font-bold text-[#092754]">
                    Optional Subcategories ({formSubcategoryIds.length} selected)
                  </span>
                  <div className="mt-2 grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {eligibleSubcategories.map((sub) => {
                      const id = String(sub.id || sub._id);
                      const checked = formSubcategoryIds.includes(id);
                      return (
                        <label
                          key={id}
                          className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                            checked
                              ? "border-[#c28b22] bg-[#fff8e9] font-semibold text-[#092754]"
                              : "border-[#ede1c6] bg-white text-[#455168]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSubcategoryId(id)}
                            className="h-3.5 w-3.5 accent-[#c28b22]"
                          />
                          <span className="truncate">
                            {sub.name}{" "}
                            <span className="text-[10px] text-[#8c5e0f]">
                              ({sub.categoryName})
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-bold text-[#092754]">
                    Display Order
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={formOrder}
                    onChange={(e) => setFormOrder(e.target.value)}
                    className="mt-1 h-9 w-full rounded-xl border border-[#e2d2ae] bg-white px-3 text-xs font-semibold text-[#092754]"
                  />
                </label>

                <label className="mt-5 flex items-center gap-2 rounded-xl border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-semibold text-[#092754]">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="h-4 w-4 accent-[#092754]"
                  />
                  Active
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#e2d2ae] bg-white px-4 py-2 text-xs font-bold text-[#092754]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Update Skill" : "Create Skill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Confirmation Modal */}
      {confirmAction ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/55 p-4"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#e2d2ae] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-extrabold text-[#092754]">
              {confirmAction.type === "archive"
                ? "Archive Skill?"
                : confirmAction.type === "restore"
                  ? "Restore Skill?"
                  : confirmAction.nextActive
                    ? "Activate Skill?"
                    : "Deactivate Skill?"}
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-[#455168]">
              <strong>{confirmAction.row.name}</strong> ({confirmAction.row.skillType}).
              Existing freelancer services remain intact for historical continuity.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-4 py-2 text-xs font-bold text-[#092754]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={executeConfirmAction}
                className="rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {actionBusy ? "Processing..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
