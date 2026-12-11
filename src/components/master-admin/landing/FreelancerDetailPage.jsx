import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Ban, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import {
  getMasterAdminAccountDetail,
  reviewMasterAdminFreelancerApproval,
  updateMasterAdminAccountStatus,
} from '../../../utils/portalAuthApi.js'
import { APPROVAL_BADGE, APPROVAL_LABEL, formatDateTime } from './freelancerApprovalUi.js'

const VIDEO_RE = /\.(mp4|webm|mov|m4v)(\?|$)|youtube\.com|youtu\.be|vimeo\.com/i

function Section({ title, children }) {
  return (
    <section className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
      <h2
        className="mb-3 text-base font-extrabold text-[#092754]"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

function Field({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-wide text-[#8c5e0f]">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-[#25334a]">{value || '—'}</dd>
    </div>
  )
}

function Grid({ children }) {
  return <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
}

function Chips({ items, empty }) {
  if (!items.length) return <p className="text-sm text-[#455168]">{empty}</p>
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <span
          key={`${item}-${i}`}
          className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-1 text-xs font-semibold text-[#092754]"
        >
          {item}
        </span>
      ))}
    </div>
  )
}

export default function FreelancerDetailPage() {
  const { id } = useParams()
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getMasterAdminAccountDetail(id)
      if (data?.type !== 'freelancer') {
        setError('This account is not a freelancer.')
        setAccount(null)
      } else {
        setAccount(data)
      }
    } catch (err) {
      setError(err?.message || 'Unable to load freelancer.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const closeConfirm = () => {
    if (busy) return
    setConfirm(null)
    setReason('')
  }

  const submitConfirm = async () => {
    if (!confirm || busy) return
    if (confirm === 'REJECT' && !reason.trim()) {
      setError('A rejection reason is required.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const payload = { action: confirm, reason: reason.trim() }
      const data =
        confirm === 'APPROVE' || confirm === 'REJECT'
          ? await reviewMasterAdminFreelancerApproval(id, payload)
          : await updateMasterAdminAccountStatus(id, payload)
      setNotice(data.message || 'Updated.')
      setConfirm(null)
      setReason('')
      await load()
    } catch (err) {
      setError(err?.message || 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  const approval = account?.approvalStatus || 'PENDING_APPROVAL'
  const profile = account?.profile || {}
  const links = Object.entries(profile.portfolioLinks || {}).filter(([, v]) => v)
  const services = account?.services || []
  const portfolio = account?.portfolio || []
  const history = [...(account?.approvalHistory || [])].reverse()

  const confirmCopy = {
    APPROVE: 'Approve this freelancer? Their profile becomes eligible for public listing.',
    REJECT: 'Reject this freelancer? A reason is required and will be shown to them.',
    SUSPEND: 'Suspend this account? Active sessions are revoked and the listing is hidden immediately.',
    REACTIVATE: 'Reactivate this account?',
  }

  return (
    <div className="min-h-screen bg-[#fff8e9]/60 p-3 sm:p-4">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/master-admin/dashboard?section=Freelancer+accounts"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-bold text-[#092754]"
          >
            <ArrowLeft size={14} /> Back to Freelancer accounts
          </Link>
          <button
            type="button"
            onClick={load}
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
        {notice ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
            {notice}
          </div>
        ) : null}

        {loading && !account ? (
          <div className="p-5 text-center text-sm text-[#455168]">Loading freelancer…</div>
        ) : null}

        {account ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1
                    className="text-2xl font-extrabold text-[#092754]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    {account.name || profile.displayName}
                  </h1>
                  <span
                    className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                      APPROVAL_BADGE[approval] || APPROVAL_BADGE.PENDING_APPROVAL
                    }`}
                  >
                    {APPROVAL_LABEL[approval] || 'Pending Approval'}
                  </span>
                  <span className="rounded-md border border-[#e2d2ae] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#092754]">
                    {account.accountStatus}
                  </span>
                  {account.isDemo ? (
                    <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Demo Profile
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-[#455168]">{profile.headline || account.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {approval !== 'APPROVED' ? (
                  <button
                    type="button"
                    onClick={() => setConfirm('APPROVE')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle2 size={14} /> Approve
                  </button>
                ) : null}
                {approval !== 'REJECTED' ? (
                  <button
                    type="button"
                    onClick={() => setConfirm('REJECT')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-3 py-2 text-xs font-bold text-white"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                ) : null}
                {account.accountStatus === 'SUSPENDED' ? (
                  <button
                    type="button"
                    onClick={() => setConfirm('REACTIVATE')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#092754] bg-white px-3 py-2 text-xs font-bold text-[#092754]"
                  >
                    <ShieldCheck size={14} /> Reactivate
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirm('SUSPEND')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#092754] bg-white px-3 py-2 text-xs font-bold text-[#092754]"
                  >
                    <Ban size={14} /> Suspend
                  </button>
                )}
              </div>
            </div>

            <Section title="1. Personal Information">
              <Grid>
                <Field label="Full name" value={account.name} />
                <Field label="Display name" value={profile.displayName} />
                <Field label="Email" value={account.email} />
                <Field label="Mobile" value={account.mobile} />
                <Field
                  label="Location"
                  value={[profile.city, profile.state].filter(Boolean).join(', ')}
                />
                <Field label="Languages" value={(profile.languages || []).join(', ')} />
              </Grid>
              {profile.bio ? (
                <p className="mt-3 whitespace-pre-line text-sm text-[#25334a]">{profile.bio}</p>
              ) : null}
            </Section>

            <Section title="2. Professional Information">
              <Grid>
                <Field label="Profession / headline" value={profile.headline} />
                <Field label="Primary service" value={profile.primaryServiceName} />
                <Field label="Experience" value={profile.experienceLevel} />
                <Field label="Pricing model" value={profile.pricingModel} />
                <Field label="Profile completion" value={`${profile.profileCompletion ?? 0}%`} />
                <Field label="Visibility flag" value={profile.visibilityStatus} />
              </Grid>
            </Section>

            <Section title={`3. Services and Categories (${services.length})`}>
              {services.length === 0 ? (
                <p className="text-sm text-[#455168]">No services added.</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {services.map((s) => (
                    <div key={s._id} className="rounded-md border border-[#ede1c6] bg-white p-3.5 text-sm">
                      <p className="font-bold text-[#092754]">
                        {s.serviceName}
                        {s.isPrimary ? (
                          <span className="ml-2 text-[10px] font-bold text-[#8c5e0f]">PRIMARY</span>
                        ) : null}
                        {s.isActive ? null : (
                          <span className="ml-2 text-[10px] font-bold text-slate-500">INACTIVE</span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-[#455168]">{s.description}</p>
                      <p className="mt-1 text-xs font-semibold text-[#25334a]">
                        {s.pricingType}
                        {s.startingPrice != null ? ` · from ${s.currency || 'INR'} ${s.startingPrice}` : ''}
                        {s.deliveryTimeframe ? ` · ${s.deliveryTimeframe}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section title="4. Skills and Tools">
              <Chips items={profile.skills || []} empty="No skills listed." />
            </Section>

            <Section title={`5. Portfolio Images and Videos (${portfolio.length})`}>
              {portfolio.length === 0 ? (
                <p className="text-sm text-[#455168]">No portfolio items.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {portfolio.map((p) => {
                    const isVideo = p.categoryTag === 'Video' || VIDEO_RE.test(p.externalUrl || '')
                    return (
                      <div key={p._id} className="overflow-hidden rounded-md border border-[#ede1c6] bg-white">
                        {isVideo && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p.externalUrl || '') ? (
                          <video
                            src={p.externalUrl}
                            poster={p.thumbnailUrl || undefined}
                            controls
                            preload="none"
                            className="aspect-video w-full bg-black object-cover"
                          />
                        ) : p.thumbnailUrl || (!isVideo && p.externalUrl) ? (
                          <img
                            src={p.thumbnailUrl || p.externalUrl}
                            alt={p.title}
                            loading="lazy"
                            className="aspect-video w-full object-cover"
                          />
                        ) : null}
                        <div className="p-3 text-xs">
                          <p className="font-bold text-[#092754]">
                            {p.title}{' '}
                            <span className="font-semibold text-[#8c5e0f]">
                              ({isVideo ? 'Video' : 'Image'})
                            </span>
                          </p>
                          <p className="text-[#455168]">{p.serviceName}</p>
                          {p.externalUrl ? (
                            <a
                              href={p.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-block font-semibold text-[#092754] underline"
                            >
                              Open link
                            </a>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Section>

            <Section title="6. Social Media Links">
              {links.length === 0 ? (
                <p className="text-sm text-[#455168]">No links provided.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {links.map(([name, url]) => (
                    <li key={name}>
                      <span className="font-bold capitalize text-[#092754]">{name}: </span>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-[#092754] underline"
                      >
                        {url}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="7. Availability">
              <Grid>
                <Field label="Availability" value={profile.availability} />
              </Grid>
            </Section>

            <Section title="8. Registration Information">
              <Grid>
                <Field label="Registered" value={formatDateTime(account.createdAt)} />
                <Field label="Email verified" value={account.emailVerified ? 'Yes' : 'No'} />
                <Field label="Email verified at" value={formatDateTime(account.emailVerifiedAt)} />
                <Field label="Last login" value={formatDateTime(account.lastLoginAt)} />
                <Field label="Account status" value={account.accountStatus} />
                <Field label="Public ID" value={profile.publicId} />
                {account.suspendedReason ? (
                  <Field
                    label="Suspension"
                    value={`${account.suspendedReason} (by ${account.suspendedBy || 'Admin'}, ${formatDateTime(account.suspendedAt)})`}
                  />
                ) : null}
              </Grid>
            </Section>

            <Section title="9. Approval Status and History">
              <Grid>
                <Field label="Approval status" value={APPROVAL_LABEL[approval]} />
                <Field label="Approved by" value={account.approvedBy} />
                <Field label="Approved at" value={formatDateTime(account.approvedAt)} />
                <Field label="Rejected by" value={account.rejectedBy} />
                <Field label="Rejected at" value={formatDateTime(account.rejectedAt)} />
                <Field label="Rejection reason" value={account.rejectionReason} />
              </Grid>
              <ol className="mt-4 space-y-2 border-l-2 border-[#e2d2ae] pl-3 text-sm">
                {history.length === 0 ? (
                  <li className="text-[#455168]">No history recorded.</li>
                ) : (
                  history.map((h, i) => (
                    <li key={`${h.at}-${i}`}>
                      <span className="font-bold text-[#092754]">{h.action}</span>{' '}
                      <span className="text-[#455168]">
                        → {APPROVAL_LABEL[h.status] || h.status} by {h.by || 'system'} ·{' '}
                        {formatDateTime(h.at)}
                      </span>
                      {h.reason ? <p className="text-xs text-[#25334a]">Reason: {h.reason}</p> : null}
                    </li>
                  ))
                )}
              </ol>
            </Section>
          </>
        ) : null}
      </div>

      {confirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092754]/50 p-3"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeConfirm()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-[#092754]">Confirm {confirm.toLowerCase()}</h3>
            <p className="text-sm text-[#25334a]">{confirmCopy[confirm]}</p>
            {confirm !== 'APPROVE' && confirm !== 'REACTIVATE' ? (
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder={confirm === 'REJECT' ? 'Rejection reason (required)' : 'Note (optional)'}
                className="w-full rounded-md border border-[#d5c5a3] bg-white px-3 py-2 text-sm"
              />
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeConfirm}
                disabled={busy}
                className="rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-bold text-[#092754]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitConfirm}
                disabled={busy}
                className="rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? 'Working…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
