import { useCallback, useEffect, useState } from "react";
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
  archiveAdminSubcategory,
  createAdminSubcategory,
  fetchAdminSubcategories,
  restoreAdminSubcategory,
  setAdminSubcategoryStatus,
  updateAdminSubcategory,
} from "../../../utils/marketplaceApi.js";

export default function SubcategoriesTab({
  categories = [],
  onCatalogMutated,
}) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formOrder, setFormOrder] = useState(1);
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadSubcategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminSubcategories({
        categoryId,
        status,
        search,
        page,
        limit: 15,
      });
      setRows(data.subcategories || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || "Failed to load subcategories.");
    } finally {
      setLoading(false);
    }
  }, [categoryId, status, search, page]);

  useEffect(() => {
    loadSubcategories();
  }, [loadSubcategories]);

  const openCreateModal = () => {
    setEditing(null);
    setFormCategoryId(categoryId || categories[0]?.id || categories[0]?._id || "");
    setFormName("");
    setFormSlug("");
    setFormDescription("");
    setFormOrder(1);
    setFormActive(true);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditing(row);
    setFormCategoryId(row.categoryId || "");
    setFormName(row.name || "");
    setFormSlug(row.slug || "");
    setFormDescription(row.description || "");
    setFormOrder(Number(row.displayOrder ?? 1));
    setFormActive(Boolean(row.isActive));
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!formCategoryId) {
      setFormError("Please select a parent service category.");
      return;
    }
    if (!formName.trim() || formName.trim().length < 2) {
      setFormError("Subcategory name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        categoryId: formCategoryId,
        name: formName.trim(),
        description: formDescription.trim(),
        displayOrder: Number(formOrder) || 0,
        isActive: formActive,
      };
      if (!editing && formSlug.trim()) {
        payload.slug = formSlug.trim();
      }

      if (editing) {
        await updateAdminSubcategory(editing.id || editing._id, payload);
      } else {
        await createAdminSubcategory(payload);
      }

      setModalOpen(false);
      await loadSubcategories();
      onCatalogMutated?.();
    } catch (err) {
      setFormError(err.message || "Unable to save subcategory.");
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
        await setAdminSubcategoryStatus(id, confirmAction.nextActive);
      } else if (confirmAction.type === "archive") {
        await archiveAdminSubcategory(id);
      } else if (confirmAction.type === "restore") {
        await restoreAdminSubcategory(id, true);
      }
      setConfirmAction(null);
      await loadSubcategories();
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
              placeholder="Search subcategories..."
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
            <option value="">All Service Categories</option>
            {categories.map((cat) => (
              <option key={cat.id || cat._id} value={cat.id || cat._id}>
                {cat.name}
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
            onClick={loadSubcategories}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-3 text-xs font-bold text-[#092754] hover:bg-[#f6ebd3]"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#092754] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#0f3878]"
          >
            <Plus size={15} /> Add Subcategory
          </button>
        </div>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
          <span>Failed to load subcategories: {error}</span>
          <button
            type="button"
            onClick={loadSubcategories}
            className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#e2d2ae] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#e2d2ae] bg-[#fff8e9] text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
              <tr>
                <th className="px-4 py-3">Subcategory</th>
                <th className="px-4 py-3">Parent Service</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Skills</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede1c6]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#5c667d]">
                    Loading subcategories...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-red-700">
                    Unable to retrieve subcategories ({error}).
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#5c667d]">
                    No subcategories matched your filter.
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
                        {row.description ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-[#455168]">
                            {row.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#092754]">
                        {row.categoryName || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#455168]">
                        #{row.displayOrder ?? 0}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#092754]">
                        {row.skillCount ?? 0}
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
            Showing page {page} of {totalPages} ({total} subcategories)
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

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/55 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e2d2ae] bg-[#fff8e9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#092754] px-5 py-3.5 text-white">
              <h3 className="text-base font-extrabold">
                {editing ? "Edit Subcategory" : "Create Subcategory"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 p-5">
              {formError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              ) : null}

              <label className="block">
                <span className="text-xs font-bold text-[#092754]">
                  Parent Service Category *
                </span>
                <select
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-white px-3 text-sm text-[#092754]"
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id || cat._id} value={cat.id || cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[#092754]">
                  Subcategory Name *
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. YouTube Video Editing"
                  className="mt-1 h-10 w-full rounded-xl border border-[#e2d2ae] bg-white px-3 text-sm text-[#092754]"
                />
              </label>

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
                    placeholder="youtube-video-editing"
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
                  maxLength={500}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#e2d2ae] bg-white p-2.5 text-sm text-[#092754]"
                />
              </label>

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
                  {saving ? "Saving..." : editing ? "Update" : "Create"}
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
                ? "Archive Subcategory?"
                : confirmAction.type === "restore"
                  ? "Restore Subcategory?"
                  : confirmAction.nextActive
                    ? "Activate Subcategory?"
                    : "Deactivate Subcategory?"}
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-[#455168]">
              <strong>{confirmAction.row.name}</strong> ({confirmAction.row.categoryName}).
              Historical freelancer profiles referencing it are never deleted.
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
