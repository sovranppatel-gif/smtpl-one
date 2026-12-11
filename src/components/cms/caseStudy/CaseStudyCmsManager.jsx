import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFieldArray, useForm } from "react-hook-form";
import {
  addCaseStudy,
  deleteCaseStudy,
  editCaseStudy,
  flipCaseStudyPublish,
  flipCaseStudyVisibility,
  loadCaseStudyList,
} from "../../../redux/caseStudy/caseStudySlice.js";
import { withExplicitVisibility } from "../../../utils/sectionVisibility.js";

const defaultValues = {
  sectionLabel: "",
  heading: "",
  description: "",
  snapshotLabel: "Snapshot",
  metrics: [{ value: "", label: "" }],
  isVisible: true,
  publishStatus: "draft",
  displayOrder: 1,
};

export default function CaseStudyCmsManager() {
  const dispatch = useDispatch();
  const { rows, pagination, loading, error, mutationLoading } = useSelector((state) => state.caseStudy);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast] = useState(null);

  const { register, handleSubmit, control, reset } = useForm({ defaultValues });
  const { fields, append, remove } = useFieldArray({ control, name: "metrics" });

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      dispatch(loadCaseStudyList({ page, limit: 10, search }));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [dispatch, page, search]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const activeRows = useMemo(() => rows || [], [rows]);

  const refetch = async () => {
    await dispatch(loadCaseStudyList({ page, limit: 10, search })).unwrap();
  };

  const onSubmit = async (values) => {
    const payload = withExplicitVisibility(values);
    try {
      if (editingRow?._id) {
        await dispatch(editCaseStudy({ id: editingRow._id, payload })).unwrap();
        setToast({ type: "success", message: "Case study strip updated" });
      } else {
        await dispatch(addCaseStudy(payload)).unwrap();
        setToast({ type: "success", message: "Case study strip created" });
      }
      setIsModalOpen(false);
      await refetch();
    } catch (err) {
      setToast({ type: "error", message: err || "Unable to save case study strip" });
    }
  };

  const toggleVisibility = async (row) => {
    try {
      await dispatch(flipCaseStudyVisibility(row._id)).unwrap();
      setToast({ type: "success", message: "Visibility updated" });
      await refetch();
    } catch (err) {
      setToast({ type: "error", message: err || "Unable to toggle visibility" });
    }
  };

  const togglePublish = async (row) => {
    try {
      await dispatch(flipCaseStudyPublish(row._id)).unwrap();
      setToast({ type: "success", message: "Publish status updated" });
      await refetch();
    } catch (err) {
      setToast({ type: "error", message: err || "Unable to toggle publish status" });
    }
  };

  const removeRow = async () => {
    try {
      await dispatch(deleteCaseStudy(confirmDelete._id)).unwrap();
      setToast({ type: "success", message: "Case study strip deleted" });
      setConfirmDelete(null);
      await refetch();
    } catch (err) {
      setToast({ type: "error", message: err || "Unable to delete case study strip" });
    }
  };

  const openEdit = (row) => {
    setEditingRow(row);
    reset({
      sectionLabel: row.sectionLabel || "",
      heading: row.heading || "",
      description: row.description || "",
      snapshotLabel: row.snapshotLabel || "Snapshot",
      metrics: row.metrics?.length ? row.metrics : [{ value: "", label: "" }],
      isVisible: row.isVisible ?? true,
      publishStatus: row.publishStatus || "draft",
      displayOrder: row.displayOrder ?? 1,
    });
    setIsModalOpen(true);
  };

  return (
    <section className="space-y-4">
      {toast ? (
        <div
          className={`fixed right-4 top-4 z-[60] rounded-md px-3 py-3 text-sm text-white shadow-lg ${
            toast.type === "error" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toast.message}
        </div>
      ) : null}

      <div className="rounded-md border border-[#d5e9e6] bg-white p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Case study strip CMS</h2>
            <p className="text-sm text-slate-500">Manage highlight copy and snapshot metrics.</p>
          </div>
          <div className="flex w-full gap-2 md:w-auto">
            <input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search case study content..."
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#44cfc3] md:w-64"
            />
            <button
              type="button"
              onClick={() => {
                setEditingRow(null);
                reset(defaultValues);
                setIsModalOpen(true);
              }}
              className="rounded-md bg-[#044b47] px-3 py-2 text-sm font-semibold text-white"
            >
              Add strip
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-[#d5e9e6] bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-3">Label</th>
              <th className="px-3 py-3">Heading</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Visible</th>
              <th className="px-3 py-3">Order</th>
              <th className="px-3 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-3 py-5 text-center text-slate-500">
                  Loading case study strips...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={6} className="px-3 py-5 text-center text-rose-600">
                  {error}
                </td>
              </tr>
            ) : activeRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-5 text-center text-slate-500">
                  No case study entries found.
                </td>
              </tr>
            ) : (
              activeRows.map((row) => (
                <tr key={row._id} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-medium text-slate-800">{row.sectionLabel}</td>
                  <td className="max-w-xs truncate px-3 py-3 text-slate-700">{row.heading}</td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => togglePublish(row)}
                      className={`rounded-md px-3 py-1 text-xs font-semibold ${
                        row.publishStatus === "published"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {row.publishStatus}
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleVisibility(row)}
                      className={`rounded-md px-3 py-1 text-xs font-semibold ${
                        row.isVisible ? "bg-indigo-100 text-indigo-700" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {row.isVisible ? "Shown" : "Hidden"}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-slate-700">{row.displayOrder}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(row)}
                        className="rounded-md border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between rounded-md border border-[#d5e9e6] bg-white px-3 py-3 text-sm">
        <p className="text-slate-600">
          Page {pagination.page || page} of {pagination.totalPages || 1}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={(pagination.page || page) <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={(pagination.page || page) >= (pagination.totalPages || 1)}
            onClick={() => setPage((prev) => prev + 1)}
            className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md bg-white p-3">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingRow ? "Edit case study strip" : "Add case study strip"}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-sm text-slate-500">
                Close
              </button>
            </div>
            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm text-slate-700">
                  Section label
                  <input className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" {...register("sectionLabel", { required: true })} />
                </label>
                <label className="text-sm text-slate-700">
                  Display order
                  <input
                    type="number"
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2"
                    {...register("displayOrder", { required: true, valueAsNumber: true })}
                  />
                </label>
              </div>
              <label className="block text-sm text-slate-700">
                Heading
                <input className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" {...register("heading", { required: true })} />
              </label>
              <label className="block text-sm text-slate-700">
                Description
                <textarea rows={4} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" {...register("description", { required: true })} />
              </label>
              <label className="block text-sm text-slate-700">
                Snapshot card title
                <input className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" {...register("snapshotLabel")} />
              </label>

              <div className="rounded-md border border-slate-200 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">Metrics</p>
                  <button type="button" onClick={() => append({ value: "", label: "" })} className="rounded-md border border-slate-200 px-3 py-1 text-xs">
                    Add metric
                  </button>
                </div>
                <div className="space-y-2">
                  {fields.map((field, index) => (
                    <div key={field.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <input
                        placeholder="Value (e.g. +150%)"
                        className="rounded-md border border-slate-200 px-3 py-2 text-sm"
                        {...register(`metrics.${index}.value`, { required: true })}
                      />
                      <input
                        placeholder="Label"
                        className="rounded-md border border-slate-200 px-3 py-2 text-sm"
                        {...register(`metrics.${index}.label`, { required: true })}
                      />
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        className="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700">
                  <input type="checkbox" {...register("isVisible")} />
                  Show section
                </label>
                <label className="text-sm text-slate-700">
                  Publish status
                  <select className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" {...register("publishStatus")}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="rounded-md border border-slate-200 px-3 py-2 text-sm">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mutationLoading}
                  className="rounded-md bg-[#044b47] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {mutationLoading ? "Saving..." : editingRow ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3">
          <div className="w-full max-w-md rounded-md bg-white p-3">
            <h3 className="text-base font-semibold text-slate-900">Delete case study strip?</h3>
            <p className="mt-2 text-sm text-slate-600">
              This will soft-delete <span className="font-medium">{confirmDelete.heading}</span>.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-md border border-slate-200 px-3 py-2 text-sm">
                Cancel
              </button>
              <button type="button" onClick={removeRow} className="rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white">
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
