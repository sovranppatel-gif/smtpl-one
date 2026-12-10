import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Edit3,
  Eye,
  GripVertical,
  Layers,
  ListOrdered,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Tag,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import {
  archiveAdminCategory,
  createAdminCategory,
  fetchAdminCatalogStats,
  fetchAdminCategories,
  getAdminCategory,
  reorderAdminCategories,
  restoreAdminCategory,
  setAdminCategoryStatus,
  updateAdminCategory,
} from "../../../utils/marketplaceApi.js";
import { API_URL } from "../../../utils/api.js";
import { resolveServiceIcon } from "../../../data/serviceIcons.js";
import ServiceCategoryFormModal from "./ServiceCategoryFormModal.jsx";
import SubcategoriesTab from "./SubcategoriesTab.jsx";
import SkillsTab from "./SkillsTab.jsx";

const TABS = [
  { id: "services", label: "Services & Categories", icon: Layers },
  { id: "subcategories", label: "Subcategories", icon: Tag },
  { id: "skills", label: "Skills Management", icon: Award },
  { id: "order", label: "Display Order", icon: ListOrdered },
];

export default function CatalogManagementPage({
  initialTab = "services",
  onTabChange,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");

  // All non-archived categories list for dropdown filters & Display Order tab
  const [allCategories, setAllCategories] = useState([]);
  const [orderList, setOrderList] = useState([]);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);

  // Services table state
  const [categories, setCategories] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [visibilityFilter, setVisibilityFilter] = useState("");
  const [featuredFilter, setFeaturedFilter] = useState("");
  const [sortBy, setSortBy] = useState("displayOrder");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCategories, setTotalCategories] = useState(0);

  // Modals
  const [categoryModal, setCategoryModal] = useState({
    open: false,
    mode: "create",
    category: null,
  });
  const [savingCategory, setSavingCategory] = useState(false);
  const [modalError, setModalError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadStats = useCallback(async () => {
    setStatsError("");
    try {
      const res = await fetchAdminCatalogStats();
      setStats(res.stats || null);
    } catch (err) {
      setStatsError(err.message || "Unable to load catalog stats.");
    }
  }, []);

  const loadAllCategoriesForSelectors = useCallback(async () => {
    try {
      const res = await fetchAdminCategories({
        status: "nonArchived",
        sortBy: "displayOrder",
        sortDir: "asc",
        page: 1,
        limit: 100,
      });
      const rows = res.categories || [];
      setAllCategories(rows);
      setOrderList(rows);
      setOrderDirty(false);
    } catch {
      // Errors surface on main list or stats.
    }
  }, []);

  const loadCategoriesTable = useCallback(async () => {
    setLoadingList(true);
    setListError("");
    try {
      const res = await fetchAdminCategories({
        search,
        status: statusFilter,
        visibility: visibilityFilter,
        featured: featuredFilter,
        sortBy,
        sortDir,
        page,
        limit: 12,
      });
      setCategories(res.categories || []);
      setTotalPages(res.totalPages || 1);
      setTotalCategories(res.total || 0);
    } catch (err) {
      setListError(err.message || "Failed to load service categories.");
    } finally {
      setLoadingList(false);
    }
  }, [
    search,
    statusFilter,
    visibilityFilter,
    featuredFilter,
    sortBy,
    sortDir,
    page,
  ]);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadStats(),
      loadAllCategoriesForSelectors(),
      loadCategoriesTable(),
    ]);
  }, [loadStats, loadAllCategoriesForSelectors, loadCategoriesTable]);

  useEffect(() => {
    loadStats();
    loadAllCategoriesForSelectors();
  }, [loadStats, loadAllCategoriesForSelectors]);

  useEffect(() => {
    loadCategoriesTable();
  }, [loadCategoriesTable]);

  const openCreateModal = () => {
    setModalError("");
    setCategoryModal({ open: true, mode: "create", category: null });
  };

  const openViewOrEditModal = async (row, mode) => {
    setModalError("");
    try {
      const res = await getAdminCategory(row.id || row._id);
      setCategoryModal({
        open: true,
        mode,
        category: res.category || row,
      });
    } catch {
      setCategoryModal({ open: true, mode, category: row });
    }
  };

  const handleSaveCategory = async (payload) => {
    setSavingCategory(true);
    setModalError("");
    setBannerMessage("");
    try {
      if (categoryModal.mode === "edit" && categoryModal.category) {
        const id = categoryModal.category.id || categoryModal.category._id;
        await updateAdminCategory(id, payload);
        setBannerMessage(`Updated service category "${payload.name}".`);
      } else {
        await createAdminCategory(payload);
        setBannerMessage(`Created service category "${payload.name}".`);
      }
      setCategoryModal({ open: false, mode: "create", category: null });
      await refreshAll();
    } catch (err) {
      setModalError(err.message || "Failed to save service category.");
    } finally {
      setSavingCategory(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    setListError("");
    setBannerMessage("");
    try {
      const id = confirmAction.row.id || confirmAction.row._id;
      if (confirmAction.type === "status") {
        await setAdminCategoryStatus(id, confirmAction.nextActive);
        setBannerMessage(
          `Service category "${confirmAction.row.name}" is now ${confirmAction.nextActive ? "Active" : "Inactive"}.`
        );
      } else if (confirmAction.type === "archive") {
        await archiveAdminCategory(id);
        setBannerMessage(`Archived service category "${confirmAction.row.name}".`);
      } else if (confirmAction.type === "restore") {
        await restoreAdminCategory(id, true);
        setBannerMessage(`Restored service category "${confirmAction.row.name}".`);
      }
      setConfirmAction(null);
      await refreshAll();
    } catch (err) {
      setListError(err.message || "Category status operation failed.");
      setConfirmAction(null);
    } finally {
      setActionBusy(false);
    }
  };

  const moveOrderRow = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= orderList.length || fromIndex === toIndex) {
      return;
    }
    const next = [...orderList];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, item);
    setOrderList(next);
    setOrderDirty(true);
  };

  const handleSaveOrder = async () => {
    setSavingOrder(true);
    setBannerMessage("");
    setListError("");
    try {
      const items = orderList.map((cat, idx) => ({
        id: cat.id || cat._id,
        displayOrder: idx + 1,
      }));
      await reorderAdminCategories(items);
      setOrderDirty(false);
      setBannerMessage("Updated public landing display order for services.");
      await refreshAll();
    } catch (err) {
      setListError(err.message || "Unable to save display order.");
    } finally {
      setSavingOrder(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <div className="rounded-2xl border border-[#e2d2ae] bg-white p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
            Total Services
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#092754]">
            {stats?.totalServices ?? "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5c667d]">
            {stats?.activeServices ?? 0} Active · {stats?.inactiveServices ?? 0} Inactive ·{" "}
            {stats?.archivedServices ?? 0} Archived
          </p>
        </div>

        <div className="rounded-2xl border border-[#e2d2ae] bg-white p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
            Public Visibility
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#092754]">
            {stats?.landingVisibleServices ?? "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5c667d]">
            Landing Grid · {stats?.navVisibleServices ?? 0} Header Nav
          </p>
        </div>

        <div className="rounded-2xl border border-[#e2d2ae] bg-white p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
            Subcategories
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#092754]">
            {stats?.activeSubcategories ?? "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5c667d]">
            {stats?.totalSubcategories ?? 0} non-archived total
          </p>
        </div>

        <div className="rounded-2xl border border-[#e2d2ae] bg-white p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
            Skills & Tools
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#092754]">
            {stats?.activeSkills ?? "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5c667d]">
            {stats?.totalSkills ?? 0} mapped skills total
          </p>
        </div>

        <div className="rounded-2xl border border-[#e2d2ae] bg-white p-3.5 col-span-2 sm:col-span-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
            Freelancer Links
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#092754]">
            {stats?.associatedFreelancersCount ?? "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5c667d]">
            Active freelancer service records
          </p>
        </div>
      </div>

      {statsError ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
          {statsError}
        </div>
      ) : null}

      {bannerMessage ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={15} /> {bannerMessage}
          </span>
          <button
            type="button"
            onClick={() => setBannerMessage("")}
            className="text-emerald-700 underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#e2d2ae] bg-white p-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                onTabChange?.(tab.id);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? "bg-[#092754] text-white shadow-sm"
                  : "text-[#092754] hover:bg-[#fff8e9]"
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "services" ? (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2d2ae] bg-white p-4">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[210px] flex-1">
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
                  placeholder="Search by service name, slug, or code..."
                  className="h-10 w-full rounded-xl border border-[#e2d2ae] bg-[#fffdf8] pl-9 pr-3 text-sm text-[#092754] outline-none focus:border-[#092754]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
              >
                <option value="active">Active Only</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
                <option value="nonArchived">Active & Inactive</option>
                <option value="all">All Statuses</option>
              </select>

              <select
                value={visibilityFilter}
                onChange={(e) => {
                  setVisibilityFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
              >
                <option value="">All Visibility</option>
                <option value="landing">Landing Visible</option>
                <option value="navigation">Navigation Visible</option>
              </select>

              <select
                value={featuredFilter}
                onChange={(e) => {
                  setFeaturedFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
              >
                <option value="">Featured: All</option>
                <option value="true">Featured Only</option>
                <option value="false">Standard Only</option>
              </select>

              <select
                value={`${sortBy}:${sortDir}`}
                onChange={(e) => {
                  const [sb, sd] = e.target.value.split(":");
                  setSortBy(sb);
                  setSortDir(sd);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-[#e2d2ae] bg-[#fffdf8] px-3 text-xs font-semibold text-[#092754]"
              >
                <option value="displayOrder:asc">Order (Ascending)</option>
                <option value="name:asc">Name (A-Z)</option>
                <option value="updatedAt:desc">Recently Updated</option>
                <option value="createdAt:desc">Newest Created</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={refreshAll}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-3 text-xs font-bold text-[#092754] hover:bg-[#f6ebd3]"
              >
                <RefreshCw size={14} /> Refresh
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#092754] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#0f3878]"
              >
                <Plus size={15} /> Add Service
              </button>
            </div>
          </div>

          {listError ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              <span>Failed to load service categories: {listError}</span>
              <button
                type="button"
                onClick={refreshAll}
                className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          ) : null}

          <div className="overflow-hidden rounded-2xl border border-[#e2d2ae] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-[#e2d2ae] bg-[#fff8e9] text-[11px] font-bold uppercase tracking-[0.08em] text-[#8c5e0f]">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Service Category</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3">Subcategories / Skills</th>
                    <th className="px-4 py-3">Freelancers</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ede1c6]">
                  {loadingList ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-xs text-[#5c667d]">
                        Loading marketplace service catalog...
                      </td>
                    </tr>
                  ) : listError ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-xs text-red-700">
                        Unable to retrieve service categories ({listError}).
                      </td>
                    </tr>
                  ) : categories.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-xs text-[#5c667d]">
                        No service categories found for the selected filter.
                      </td>
                    </tr>
                  ) : (
                    categories.map((row) => {
                      const id = row.id || row._id;
                      const archived = Boolean(row.archivedAt);
                      return (
                        <tr key={id} className="hover:bg-[#fffdf8]">
                          <td className="px-4 py-3 text-xs font-extrabold text-[#8c5e0f]">
                            #{row.displayOrder}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={resolveServiceIcon(row, API_URL)}
                                alt={row.name}
                                className="h-10 w-10 shrink-0 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] object-contain p-1"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="truncate font-bold text-[#092754]">
                                    {row.name}
                                  </p>
                                  {row.isFeatured ? (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#fff8e9] px-2 py-0.5 text-[10px] font-bold text-[#8c5e0f] ring-1 ring-[#e2d2ae]">
                                      <Sparkles size={10} /> Featured
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[11px] font-mono text-[#5c667d]">
                                  {row.slug} · {row.code}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[11px]">
                            <div className="flex flex-wrap gap-1">
                              <span
                                className={`rounded-full px-2 py-0.5 font-semibold ${
                                  row.showOnLandingPage
                                    ? "bg-[#092754]/10 text-[#092754]"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {row.showOnLandingPage ? "Landing ON" : "Landing OFF"}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-semibold ${
                                  row.showInNavigation
                                    ? "bg-[#fff8e9] text-[#8c5e0f] ring-1 ring-[#e2d2ae]"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {row.showInNavigation ? "Nav ON" : "Nav OFF"}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-[#092754]">
                            {row.subcategoryCount ?? 0} sub · {row.skillCount ?? 0} skills
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-[#455168]">
                            {row.associatedFreelancersCount ?? 0} linked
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
                                onClick={() => openViewOrEditModal(row, "view")}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#092754] hover:bg-[#fff8e9]"
                                title="View details"
                              >
                                <Eye size={13} /> View
                              </button>
                              <button
                                type="button"
                                onClick={() => openViewOrEditModal(row, "edit")}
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
                Page {page} of {totalPages} ({totalCategories} categories)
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
        </div>
      ) : null}

      {activeTab === "subcategories" ? (
        <SubcategoriesTab categories={allCategories} onCatalogMutated={refreshAll} />
      ) : null}

      {activeTab === "skills" ? (
        <SkillsTab categories={allCategories} onCatalogMutated={refreshAll} />
      ) : null}

      {activeTab === "order" ? (
        <div className="space-y-4 rounded-2xl border border-[#e2d2ae] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ede1c6] pb-3">
            <div>
              <h3 className="text-base font-extrabold text-[#092754]">
                Public Services Display Order
              </h3>
              <p className="text-xs text-[#455168]">
                Drag rows or use Up/Down arrows to arrange landing grid & dropdown sequence.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!orderDirty || savingOrder}
                onClick={() => {
                  setOrderList(allCategories);
                  setOrderDirty(false);
                }}
                className="rounded-xl border border-[#e2d2ae] bg-[#fff8e9] px-3.5 py-2 text-xs font-bold text-[#092754] disabled:opacity-45"
              >
                Reset
              </button>
              <button
                type="button"
                disabled={!orderDirty || savingOrder}
                onClick={handleSaveOrder}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-45"
              >
                <Save size={14} /> {savingOrder ? "Saving..." : "Save Order"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {orderList.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#5c667d]">
                No service categories available to reorder.
              </p>
            ) : (
              orderList.map((cat, idx) => {
                const id = cat.id || cat._id;
                return (
                  <div
                    key={id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null) {
                        moveOrderRow(dragIndex, idx);
                        setDragIndex(null);
                      }
                    }}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                      dragIndex === idx
                        ? "border-[#092754] bg-[#fff8e9]"
                        : "border-[#ede1c6] bg-[#fffdf8] hover:border-[#c28b22]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <GripVertical
                        size={16}
                        className="shrink-0 cursor-grab text-[#8c5e0f]"
                      />
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#092754] text-xs font-extrabold text-white">
                        {idx + 1}
                      </span>
                      <img
                        src={resolveServiceIcon(cat, API_URL)}
                        alt={cat.name}
                        className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-0.5 ring-1 ring-[#e2d2ae]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#092754]">
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-[#5c667d]">
                          {cat.isActive ? "Active" : "Inactive"} ·{" "}
                          {cat.showOnLandingPage ? "Landing Grid" : "Hidden on Landing"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveOrderRow(idx, idx - 1)}
                        className="rounded-lg border border-[#e2d2ae] bg-white p-1.5 text-[#092754] hover:bg-[#fff8e9] disabled:opacity-35"
                        title="Move up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderList.length - 1}
                        onClick={() => moveOrderRow(idx, idx + 1)}
                        className="rounded-lg border border-[#e2d2ae] bg-white p-1.5 text-[#092754] hover:bg-[#fff8e9] disabled:opacity-35"
                        title="Move down"
                      >
                        <ArrowDown size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      <ServiceCategoryFormModal
        open={categoryModal.open}
        mode={categoryModal.mode}
        category={categoryModal.category}
        onClose={() =>
          setCategoryModal({ open: false, mode: "create", category: null })
        }
        onSave={handleSaveCategory}
        saving={savingCategory}
        error={modalError}
      />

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
                ? "Archive Service Category?"
                : confirmAction.type === "restore"
                  ? "Restore Service Category?"
                  : confirmAction.nextActive
                    ? "Activate Service Category?"
                    : "Deactivate Service Category?"}
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-[#455168]">
              <strong>{confirmAction.row.name}</strong> currently has{" "}
              <strong>{confirmAction.row.associatedFreelancersCount ?? 0}</strong>{" "}
              associated freelancer service record(s).{" "}
              {confirmAction.type === "archive" ||
              (confirmAction.type === "status" && !confirmAction.nextActive)
                ? "New client enquiries and new freelancer selections will be blocked, while existing freelancer services and historical enquiries stay preserved. Affected freelancers will be notified."
                : "Making this category active allows it to appear cleanly according to its Landing/Navigation visibility settings."}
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
