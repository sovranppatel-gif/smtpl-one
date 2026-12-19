import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  getMasterAdminAccountDetail,
  getMasterAdminAccounts,
  reviewMasterAdminFreelancerApproval,
  updateMasterAdminAccountStatus,
} from '../../../utils/portalAuthApi.js'
import { usePublicServicesCatalog } from '../../../hooks/usePublicServicesCatalog.js'
import { APPROVAL_BADGE, APPROVAL_LABEL } from './freelancerApprovalUi.js'

const STATUS_BADGE = {
  ACTIVE: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  PENDING_VERIFICATION: 'border-amber-200 bg-amber-50 text-amber-800',
  SUSPENDED: 'border-red-200 bg-red-50 text-red-800',
  DISABLED: 'border-slate-300 bg-slate-100 text-slate-700',
}

const FREELANCER_TABS = [
  { id: '', label: 'All' },
  { id: 'PENDING_APPROVAL', label: 'Pending Approval', countKey: 'pending' },
  { id: 'APPROVED', label: 'Approved / Active', countKey: 'approved' },
  { id: 'REJECTED', label: 'Rejected', countKey: 'rejected' },
  { id: 'SUSPENDED', label: 'Suspended', countKey: 'suspended' },
]

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return String(iso)
  }
}

export default function AccountsManagementPage({ role }) {
  const isFreelancer = role === 'freelancer'
  const navigate = useNavigate()
  const [tab, setTab] = useState('')
  const [rowBusyId, setRowBusyId] = useState('')
  const { categories: liveServices } = usePublicServicesCatalog({
    visibility: 'all',
    includeSubcategories: false,
  })
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({ realCount: 0, demoCount: 0 })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [originFilter, setOriginFilter] = useState('')
  const [serviceFilter, setServiceFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selected, setSelected] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [reason, setReason] = useState('')
  const [updating, setUpdating] = useState(false)
  const [actionMsg, setActionMsg] = useState('')

  const openAccountDetail = async (row) => {
    setSelected(row)
    setReason('')
    setActionMsg('')
    setDetailLoading(true)
    try {
      const full = await getMasterAdminAccountDetail(row.id)
      if (full) setSelected(full)
    } catch {
      // keep list row summary if detail refresh fails
    } finally {
      setDetailLoading(false)
    }
  }

  const loadAccounts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getMasterAdminAccounts({
        role,
        status: isFreelancer && tab === 'SUSPENDED' ? 'SUSPENDED' : statusFilter,
        approval:
          isFreelancer && tab && tab !== 'SUSPENDED' ? tab : '',
        origin: originFilter,
        serviceSlug: serviceFilter,
        q: query,
        page,
        limit: 10,
      })
      setRows(Array.isArray(data.rows) ? data.rows : [])
      if (data.pagination) setPagination(data.pagination)
      if (data.summary) setSummary(data.summary)
    } catch (err) {
      setError(err?.message || 'Unable to load accounts.')
    } finally {
      setLoading(false)
    }
  }, [role, isFreelancer, tab, statusFilter, originFilter, serviceFilter, query, page])

  const handleRowAction = async (row, action) => {
    if (rowBusyId) return
    let reasonText = ''
    if (action === 'APPROVE') {
      if (!window.confirm(`Approve ${row.name || row.email}? Their profile becomes eligible for public listing.`)) return
    } else if (action === 'REJECT' || action === 'SUSPEND') {
      const input = window.prompt(
        action === 'REJECT'
          ? `Rejection reason for ${row.name || row.email} (required):`
          : `Suspension note for ${row.name || row.email} (optional):`
      )
      if (input === null) return
      reasonText = input.trim()
      if (action === 'REJECT' && !reasonText) {
        setError('A rejection reason is required.')
        return
      }
    } else if (!window.confirm(`Reactivate ${row.name || row.email}?`)) {
      return
    }
    setRowBusyId(row.id)
    setError('')
    try {
      if (action === 'APPROVE' || action === 'REJECT') {
        await reviewMasterAdminFreelancerApproval(row.id, { action, reason: reasonText })
      } else {
        await updateMasterAdminAccountStatus(row.id, { action, reason: reasonText })
      }
      await loadAccounts()
    } catch (err) {
      setError(err?.message || 'Action failed.')
    } finally {
      setRowBusyId('')
    }
  }

  useEffect(() => {
    loadAccounts()
  }, [loadAccounts])

  useEffect(() => {
    const t = window.setTimeout(() => {
      setPage(1)
      setQuery(searchInput)
    }, 300)
    return () => window.clearTimeout(t)
  }, [searchInput])

  const handleStatusChange = async (action) => {
    if (!selected?.id || updating) return
    setUpdating(true)
    setActionMsg('')
    try {
      const data = await updateMasterAdminAccountStatus(selected.id, {
        action,
        reason: reason.trim(),
      })
      setSelected((prev) => ({ ...prev, ...data.account }))
      setActionMsg(data.message || 'Account updated.')
      setReason('')
      loadAccounts()
    } catch (err) {
      setActionMsg(err?.message || 'Unable to update status.')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <section className="space-y-4">
      {isFreelancer ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Freelancer approval filter">
          {FREELANCER_TABS.map((t) => {
            const count = t.countKey ? summary.approvalCounts?.[t.countKey] : undefined
            const active = tab === t.id
            return (
              <button
                key={t.id || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id)
                  setPage(1)
                }}
                className={`rounded-md border px-3.5 py-1.5 text-xs font-bold ${
                  active
                    ? 'border-[#092754] bg-[#092754] text-white'
                    : 'border-[#e2d2ae] bg-[#fffdf8] text-[#092754] hover:bg-[#fff8e9]'
                }`}
              >
                {t.label}
                {count !== undefined ? ` (${count})` : ''}
              </button>
            )
          })}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8c5e0f]"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={`Search ${isFreelancer ? 'freelancer' : 'client'} name, email or mobile…`}
            className="w-full rounded-md border border-[#d5c5a3] bg-white py-2 pr-3 pl-9 text-sm text-[#111d36] outline-none focus:border-[#092754]"
          />
        </div>

        {isFreelancer ? null : (
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-md border border-[#d5c5a3] bg-white px-3 py-2 text-sm text-[#111d36]"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
          <option value="SUSPENDED">SUSPENDED</option>
        </select>
        )}

        <select
          value={originFilter}
          onChange={(e) => {
            setOriginFilter(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by data origin"
          className="rounded-md border border-[#d5c5a3] bg-white px-3 py-2 text-sm text-[#111d36]"
        >
          <option value="">
            All Records ({(summary.realCount || 0) + (summary.demoCount || 0)})
          </option>
          <option value="real">Real Only ({summary.realCount || 0})</option>
          <option value="demo">Demo Only ({summary.demoCount || 0})</option>
        </select>

        <select
          value={serviceFilter}
          onChange={(e) => {
            setServiceFilter(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by service category"
          className="rounded-md border border-[#d5c5a3] bg-white px-3 py-2 text-sm text-[#111d36]"
        >
          <option value="">All Service Categories</option>
          {liveServices.map((svc) => (
            <option key={svc.slug} value={svc.slug}>
              {svc.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={loadAccounts}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-3 py-2 text-xs font-semibold text-[#092754]"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-md border border-[#e2d2ae] bg-[#fffdf8]">
        {loading ? (
          <div className="p-5 text-center text-sm text-[#455168]">
            Loading {isFreelancer ? 'freelancer' : 'client'} accounts…
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5 text-center text-sm text-[#455168]">
            No {isFreelancer ? 'freelancer' : 'client'} accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className={`w-full ${isFreelancer ? 'min-w-[1100px]' : 'min-w-[780px]'} border-collapse text-left text-sm`}
            >
              <thead className="border-b border-[#e2d2ae] bg-[#fff8e9] text-xs uppercase tracking-wide text-[#092754]">
                <tr>
                  <th className="px-3 py-3">Account</th>
                  <th className="px-3 py-3">
                    {isFreelancer ? 'Profession & Services' : 'Client Type'}
                  </th>
                  {isFreelancer ? <th className="px-3 py-3">Profile</th> : null}
                  {isFreelancer ? <th className="px-3 py-3">Portfolio &amp; Storage</th> : null}
                  <th className="px-3 py-3">Email Verified</th>
                  {isFreelancer ? <th className="px-3 py-3">Approval</th> : null}
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Registered</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ede1c6]">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#fff8e9]/45">
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-[#092754]">{row.name || '—'}</p>
                        {row.isDemo ? (
                          <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Demo Profile
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-[#455168]">{row.email}</p>
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-[#092754]">
                      {isFreelancer
                        ? row.profile?.headline || row.profile?.primaryServiceName || '—'
                        : row.profile?.clientType === 'BUSINESS'
                          ? `Business (${row.profile?.businessName || '—'})`
                          : 'Individual'}
                      {isFreelancer ? (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {(row.services || []).length === 0 ? (
                            <span className="text-[10px] font-medium text-[#5c667d]">
                              No services added
                            </span>
                          ) : (
                            row.services.map((s) => (
                              <span
                                key={s.serviceSlug}
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                  s.isActive
                                    ? 'border-[#e2d2ae] bg-[#fff8e9] text-[#092754]'
                                    : 'border-slate-200 bg-slate-100 text-slate-500'
                                }`}
                              >
                                {s.serviceName}
                              </span>
                            ))
                          )}
                        </span>
                      ) : null}
                    </td>
                    {isFreelancer ? (
                      <td className="px-3 py-3 text-xs font-semibold text-[#092754]">
                        {row.profile?.profileCompletion ?? 0}%
                      </td>
                    ) : null}
                    {isFreelancer ? (
                      <td className="px-3 py-3 text-xs text-[#25334a]">
                        <p className="font-bold text-[#092754]">
                          {row.portfolioSummary?.projectCount ?? 0}/5 projects ·{' '}
                          {row.portfolioSummary?.usedMb ?? 0} / 100 MB
                        </p>
                        <p className="text-[11px] text-[#5c667d]">
                          {row.portfolioSummary?.imageCount ?? 0} img ·{' '}
                          {row.portfolioSummary?.videoCount ?? 0} vid
                        </p>
                      </td>
                    ) : null}
                    <td className="px-3 py-3 text-xs">
                      {row.emailVerified ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 size={14} /> Verified
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-700">
                          Pending
                        </span>
                      )}
                    </td>
                    {isFreelancer ? (
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                            APPROVAL_BADGE[row.approvalStatus] || APPROVAL_BADGE.PENDING_APPROVAL
                          }`}
                        >
                          {APPROVAL_LABEL[row.approvalStatus] || 'Pending Approval'}
                        </span>
                      </td>
                    ) : null}
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                          STATUS_BADGE[row.accountStatus] || STATUS_BADGE.ACTIVE
                        }`}
                      >
                        {row.accountStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#455168]">
                      {formatDate(row.createdAt)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            isFreelancer
                              ? navigate(`/master-admin/freelancers/${row.id}`)
                              : openAccountDetail(row)
                          }
                          className="rounded-md bg-[#092754] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#10376e]"
                        >
                          {isFreelancer ? 'View Profile' : 'View'}
                        </button>
                        {isFreelancer ? (
                          <>
                            {row.approvalStatus !== 'APPROVED' ? (
                              <button
                                type="button"
                                disabled={rowBusyId === row.id}
                                onClick={() => handleRowAction(row, 'APPROVE')}
                                className="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 disabled:opacity-50"
                              >
                                Approve
                              </button>
                            ) : null}
                            {row.approvalStatus !== 'REJECTED' ? (
                              <button
                                type="button"
                                disabled={rowBusyId === row.id}
                                onClick={() => handleRowAction(row, 'REJECT')}
                                className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            ) : null}
                            {row.accountStatus === 'SUSPENDED' ? (
                              <button
                                type="button"
                                disabled={rowBusyId === row.id}
                                onClick={() => handleRowAction(row, 'REACTIVATE')}
                                className="rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#092754] disabled:opacity-50"
                              >
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={rowBusyId === row.id}
                                onClick={() => handleRowAction(row, 'SUSPEND')}
                                className="rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#092754] disabled:opacity-50"
                              >
                                Suspend
                              </button>
                            )}
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#ede1c6] bg-[#fff8e9] px-3 py-3 text-xs text-[#455168]">
          <span>
            Showing {rows.length} of {pagination.total} accounts
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-2.5 py-1.5 font-semibold disabled:opacity-45"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {selected && !isFreelancer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/50 p-3"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !updating) setSelected(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border border-[#e2d2ae] bg-[#fffdf8] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e2d2ae] bg-[#fff8e9] px-3 py-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#8c5e0f]">
                  {isFreelancer ? 'Freelancer Account' : 'Client Account'}
                </p>
                <h2
                  className="text-lg font-extrabold text-[#092754]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {selected.name} ({selected.email})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close account modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#e2d2ae] bg-white text-[#092754]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-3 text-sm">
              {actionMsg ? (
                <p className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-3 py-2 text-xs font-semibold text-[#092754]">
                  {actionMsg}
                </p>
              ) : null}

              <div className="grid gap-2.5 rounded-md border border-[#ede1c6] bg-white p-3 text-xs sm:grid-cols-2">
                <p>
                  <strong>Mobile:</strong> {selected.mobile || '—'}
                </p>
                <p>
                  <strong>Email Verified:</strong>{' '}
                  {selected.emailVerified ? 'Yes' : 'No'}
                </p>
                <p>
                  <strong>Status:</strong> {selected.accountStatus}
                </p>
                <p>
                  <strong>Profile Completion:</strong>{' '}
                  {selected.profile?.profileCompletion ?? 0}%
                </p>
                <p>
                  <strong>Location:</strong>{' '}
                  {selected.profile?.city
                    ? `${selected.profile.city}, ${selected.profile.state}`
                    : '—'}
                </p>
                <p>
                  <strong>Last Login:</strong> {formatDate(selected.lastLoginAt)}
                </p>
                {isFreelancer ? (
                  <p>
                    <strong>Availability:</strong>{' '}
                    {selected.profile?.availability || '—'}
                  </p>
                ) : null}
                {selected.suspendedReason ? (
                  <p className="sm:col-span-2 text-red-700">
                    <strong>Suspension Note:</strong> {selected.suspendedReason}{' '}
                    (by {selected.suspendedBy || 'Admin'})
                  </p>
                ) : null}
              </div>

              {detailLoading ? (
                <p className="text-xs text-[#455168]">
                  Loading workspace records…
                </p>
              ) : isFreelancer ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border border-[#ede1c6] bg-white p-3.5 text-xs">
                    <p className="font-bold text-[#092754]">
                      Offered Services ({selected.services?.length || 0})
                    </p>
                    {selected.services?.length ? (
                      <ul className="mt-2 space-y-1.5">
                        {selected.services.map((s) => (
                          <li key={s._id} className="text-[#25334a]">
                            • <strong>{s.serviceName}</strong> ({s.pricingType}
                            {s.isActive ? '' : ', Inactive'})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[#455168]">No services added.</p>
                    )}
                  </div>
                  <div className="rounded-md border border-[#ede1c6] bg-white p-3.5 text-xs">
                    <p className="font-bold text-[#092754]">
                      Portfolio Items ({selected.portfolio?.length || 0}/5 ·{' '}
                      {selected.portfolioQuota?.usedMb ?? 0} / 100 MB)
                    </p>
                    {selected.portfolio?.length ? (
                      <ul className="mt-2 space-y-1.5">
                        {selected.portfolio.map((p) => (
                          <li key={p._id} className="truncate text-[#25334a]">
                            • <strong>{p.title}</strong> ({p.serviceName} ·{' '}
                            {p.status === 'DRAFT' || p.isVisible === false ? 'Draft' : 'Published'})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[#455168]">No portfolio items.</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-md border border-[#ede1c6] bg-white p-3.5 text-xs">
                  <p className="font-bold text-[#092754]">
                    Client Service Enquiries ({selected.enquiries?.length || 0})
                  </p>
                  {selected.enquiries?.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {selected.enquiries.map((e) => (
                        <li key={e._id} className="text-[#25334a]">
                          • <span className="font-mono">{e.referenceCode}</span>{' '}
                          — {e.serviceName} ({e.status})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-[#455168]">
                      No enquiries submitted from this client account yet.
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-3 rounded-md border border-[#e2d2ae] bg-[#fff8e9]/70 p-3">
                <label
                  htmlFor="admin-acct-reason"
                  className="block text-xs font-bold text-[#092754]"
                >
                  Audit Reason / Note (Optional)
                </label>
                <input
                  id="admin-acct-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Policy enforcement or account verification note…"
                  className="w-full rounded-md border border-[#d5c5a3] bg-white px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  {selected.accountStatus === 'SUSPENDED' ? (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange('REACTIVATE')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <ShieldCheck size={14} /> Reactivate Account
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange('SUSPEND')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50"
                    >
                      <Ban size={14} /> Suspend Account
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
