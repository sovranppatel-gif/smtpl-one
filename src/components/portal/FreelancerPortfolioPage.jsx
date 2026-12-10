import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { SERVICES_CATALOG } from "../../data/servicesCatalog.js";
import {
  createFreelancerPortfolio,
  deleteFreelancerPortfolio,
  getFreelancerPortfolio,
  updateFreelancerPortfolio,
} from "../../utils/portalAuthApi.js";

const emptyPortfolioForm = {
  title: "",
  serviceSlug: SERVICES_CATALOG[0].slug,
  description: "",
  skillsUsed: "",
  externalUrl: "",
  completionDate: "",
  isVisible: true,
};

export default function FreelancerPortfolioPage() {
  const { user, logout } = usePortalAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(emptyPortfolioForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getFreelancerPortfolio({
        q,
        serviceSlug: serviceFilter,
        limit: 50,
      });
      setRows(Array.isArray(data.rows) ? data.rows : []);
    } catch (err) {
      setError(err?.message || "Unable to load portfolio projects.");
    } finally {
      setLoading(false);
    }
  }, [q, serviceFilter]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const openAdd = () => {
    setEditingItem(null);
    setForm(emptyPortfolioForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || "",
      serviceSlug: item.serviceSlug || SERVICES_CATALOG[0].slug,
      description: item.description || "",
      skillsUsed: Array.isArray(item.skillsUsed)
        ? item.skillsUsed.join(", ")
        : "",
      externalUrl: item.externalUrl || "",
      completionDate: item.completionDate || "",
      isVisible: Boolean(item.isVisible),
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (form.title.trim().length < 3) {
      setFormError("Project title must be at least 3 characters.");
      return;
    }
    if (form.description.trim().length < 15) {
      setFormError("Project description must be at least 15 characters.");
      return;
    }
    if (!/^https?:\/\//i.test(form.externalUrl.trim())) {
      setFormError("External demo/portfolio URL must start with http:// or https://.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        externalUrl: form.externalUrl.trim(),
        completionDate: form.completionDate.trim(),
      };
      if (editingItem) {
        await updateFreelancerPortfolio(editingItem._id, payload);
      } else {
        await createFreelancerPortfolio(payload);
      }
      setModalOpen(false);
      await loadPortfolio();
    } catch (err) {
      setFormError(err?.message || "Unable to save portfolio project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete portfolio project "${item.title}"?`)) return;
    try {
      await deleteFreelancerPortfolio(item._id);
      await loadPortfolio();
    } catch (err) {
      setError(err?.message || "Unable to delete portfolio project.");
    }
  };

  const inputClass =
    "min-h-[44px] w-full rounded-xl border border-[#d5c5a3] bg-white px-3.5 py-2 text-sm text-[#111d36] outline-none focus:border-[#092754]";

  return (
    <PortalDashboardShell
      roleLabel="Freelancer Portal"
      user={user}
      activeSection="Portfolio"
      onLogout={logout}
    >
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-4 sm:p-5">
          <div>
            <h1
              className="text-2xl font-extrabold text-[#092754]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Portfolio Projects
            </h1>
            <p className="mt-1 text-xs text-[#455168]">
              Share external portfolio links, live demos, Behance, Dribbble,
              YouTube, or GitHub projects.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#092754] px-4 py-2 text-sm font-bold text-white hover:bg-[#10376e]"
          >
            <Plus size={16} /> Add Project
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-3.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search project title, skills, or description…"
              className="min-h-[42px] w-full rounded-xl border border-[#d5c5a3] bg-white py-2 pr-3 pl-9 text-sm"
            />
          </div>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter by service category"
            className="min-h-[42px] rounded-xl border border-[#d5c5a3] bg-white px-3 text-sm"
          >
            <option value="">All Categories</option>
            {SERVICES_CATALOG.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-8 text-center text-sm text-[#455168]">
            Loading portfolio…
          </p>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-10 text-center">
            <FolderKanban size={30} className="mx-auto text-[#8c5e0f]" />
            <p className="mt-3 text-base font-bold text-[#092754]">
              No portfolio items added yet
            </p>
            <p className="mt-1 text-xs text-[#455168]">
              Add links to completed work so clients and admins can review your
              craft.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#092754] px-4 py-2 text-xs font-bold text-white"
            >
              <Plus size={15} /> Add Portfolio Item
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((item) => (
              <article
                key={item._id}
                className="flex flex-col rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-0.5 text-[11px] font-bold text-[#8c5e0f]">
                      {item.serviceName}
                    </span>
                    <h2 className="mt-2 text-lg font-extrabold text-[#092754]">
                      {item.title}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.isVisible
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {item.isVisible ? "Visible" : "Hidden"}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#25334a]">
                  {item.description}
                </p>

                {item.skillsUsed?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.skillsUsed.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-lg border border-[#ede1c6] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#092754]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ede1c6] pt-3">
                  <div className="text-[11px] text-[#455168]">
                    {item.completionDate ? `Completed: ${item.completionDate}` : ""}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#fff8e9] border border-[#e2d2ae] px-3 text-xs font-bold text-[#092754]"
                    >
                      Open Link <ExternalLink size={13} />
                    </a>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#e2d2ae] bg-white px-3 text-xs font-bold text-[#092754]"
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/50 p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingItem ? "Edit Portfolio Project" : "Add Portfolio Project"}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e2d2ae] bg-[#fffdf8] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e2d2ae] bg-[#fff8e9] px-5 py-4">
              <h2
                className="text-lg font-extrabold text-[#092754]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                {editingItem ? "Edit Portfolio Project" : "Add Portfolio Project"}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e2d2ae] bg-white text-[#092754]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-5">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="pf-title"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  Project Title *
                </label>
                <input
                  id="pf-title"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="e.g. Brand Launch Video Campaign"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pf-cat"
                    className="mb-1.5 block text-xs font-bold text-[#092754]"
                  >
                    Service Category *
                  </label>
                  <select
                    id="pf-cat"
                    value={form.serviceSlug}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, serviceSlug: e.target.value }))
                    }
                    className={inputClass}
                  >
                    {SERVICES_CATALOG.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pf-date"
                    className="mb-1.5 block text-xs font-bold text-[#092754]"
                  >
                    Completion Date (Optional)
                  </label>
                  <input
                    id="pf-date"
                    type="text"
                    value={form.completionDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, completionDate: e.target.value }))
                    }
                    placeholder="e.g. 2026-10"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pf-url"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  External Demo / Portfolio URL *
                </label>
                <input
                  id="pf-url"
                  type="url"
                  required
                  value={form.externalUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, externalUrl: e.target.value }))
                  }
                  placeholder="https://behance.net/gallery/..."
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="pf-skills"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  Skills Used (Comma-separated)
                </label>
                <input
                  id="pf-skills"
                  value={form.skillsUsed}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, skillsUsed: e.target.value }))
                  }
                  placeholder="e.g. React, Tailwind CSS, Figma"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="pf-desc"
                  className="mb-1.5 block text-xs font-bold text-[#092754]"
                >
                  Description *
                </label>
                <textarea
                  id="pf-desc"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Summarize your role, deliverables, and tools…"
                  className={`${inputClass} min-h-[88px] resize-y`}
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#092754]">
                <input
                  type="checkbox"
                  checked={form.isVisible}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isVisible: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#092754]"
                />
                <span>Visible on portfolio</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-[#ede1c6] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-[#e2d2ae] bg-white px-4 text-xs font-bold text-[#092754]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#092754] px-5 text-xs font-bold text-white disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Saving…
                    </>
                  ) : (
                    "Save Project"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalDashboardShell>
  );
}
