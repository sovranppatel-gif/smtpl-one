import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Ban, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import {
  getMasterAdminAccountDetail,
  reviewMasterAdminFreelancerApproval,
  reviewMasterAdminFreelancerServiceApproval,
  updateMasterAdminAccountStatus,
} from '../../../utils/portalAuthApi.js'
import { APPROVAL_BADGE, APPROVAL_LABEL, formatDateTime } from './freelancerApprovalUi.js'
import { API_URL } from '../../../utils/api.js'
import UserAvatar from '../../portal/UserAvatar.jsx'
import { formatBytesHuman, isValidHttpUrl, resolvePortfolioMediaUrl } from '../../../utils/portfolioMedia.js'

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
    const action = typeof confirm === 'string' ? confirm : confirm.action
    if (action === 'REJECT' && !reason.trim()) {
      setError('A rejection reason is required.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const payload = { action, reason: reason.trim() }
      let data
      if (typeof confirm === 'object' && confirm.type === 'SERVICE') {
        data = await reviewMasterAdminFreelancerServiceApproval(id, confirm.serviceId, payload)
      } else if (action === 'APPROVE' || action === 'REJECT') {
        data = await reviewMasterAdminFreelancerApproval(id, payload)
      } else {
        data = await updateMasterAdminAccountStatus(id, payload)
      }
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
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar user={{ ...account, profile }} size="xl" />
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
                  {services.map((s) => {
                    const svcApproval = s.approvalStatus || 'APPROVED'
                    return (
                      <div key={s._id} className="rounded-md border border-[#ede1c6] bg-white p-3.5 text-sm">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold text-[#092754]">{s.serviceName}</p>
                            {s.isPrimary ? (
                              <span className="rounded bg-[#fff8e9] px-1.5 py-0.5 text-[10px] font-bold text-[#8c5e0f]">
                                PRIMARY
                              </span>
                            ) : (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                ADDITIONAL
                              </span>
                            )}
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                APPROVAL_BADGE[svcApproval] || APPROVAL_BADGE.APPROVED
                              }`}
                            >
                              {APPROVAL_LABEL[svcApproval] || 'Approved'}
                            </span>
                            {s.isActive ? null : (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                INACTIVE
                              </span>
                            )}
                          </div>
                          {!s.isPrimary ? (
                            <div className="flex gap-1.5">
                              {svcApproval !== 'APPROVED' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirm({
                                      type: 'SERVICE',
                                      action: 'APPROVE',
                                      serviceId: s._id,
                                      serviceName: s.serviceName,
                                    })
                                  }
                                  className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                                >
                                  Approve
                                </button>
                              ) : null}
                              {svcApproval !== 'REJECTED' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirm({
                                      type: 'SERVICE',
                                      action: 'REJECT',
                                      serviceId: s._id,
                                      serviceName: s.serviceName,
                                    })
                                  }
                                  className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                                >
                                  Reject
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-[#455168]">{s.description}</p>
                        {svcApproval === 'REJECTED' && s.rejectionReason ? (
                          <p className="mt-1 text-[11px] font-semibold text-red-700">
                            Rejection reason: {s.rejectionReason}
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs font-semibold text-[#25334a]">
                          {s.pricingType}
                          {s.startingPrice != null ? ` · from ${s.currency || 'INR'} ${s.startingPrice}` : ''}
                          {s.deliveryTimeframe ? ` · ${s.deliveryTimeframe}` : ''}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </Section>

            <Section title="4. Skills and Tools">
              <Chips items={profile.skills || []} empty="No skills listed." />
            </Section>

            <Section title={`5. Portfolio Projects, Images & Videos (${portfolio.length}/5)`}>
              {account?.portfolioQuota ? (
                <div className="mb-3 rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#092754]">
                    <span>
                      Storage Used: {account.portfolioQuota.usedMb ?? 0} MB /{' '}
                      {account.portfolioQuota.storageLimitMb ?? 100} MB
                    </span>
                    <span>
                      Projects: {account.portfolioQuota.projectCount ?? portfolio.length}/5 ·{' '}
                      Images: {account.portfolioQuota.imageCount ?? 0} · Videos:{' '}
                      {account.portfolioQuota.videoCount ?? 0}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e9d9b4]">
                    <div
                      className={`h-full rounded-full ${
                        account.portfolioQuota.isOverQuota ? 'bg-red-600' : 'bg-[#092754]'
                      }`}
                      style={{
                        width: `${Math.min(100, account.portfolioQuota.usagePercent ?? 0)}%`,
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {portfolio.length === 0 ? (
                <p className="text-sm text-[#455168]">No portfolio items.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {portfolio.map((p) => {
                    const isPublished = p.status !== 'DRAFT' && p.isVisible !== false
                    const imgs = Array.isArray(p.images) ? p.images : []
                    const thumbSrc = resolvePortfolioMediaUrl(
                      imgs[0]?.adminMediaUrl || imgs[0]?.url || p.thumbnailUrl,
                      API_URL
                    )
                    const videoSrc = resolvePortfolioMediaUrl(
                      p.video?.adminMediaUrl || p.video?.url,
                      API_URL
                    )
                    const projectBytes =
                      imgs.reduce((acc, im) => acc + (Number(im.sizeBytes) || 0), 0) +
                      (Number(p.video?.sizeBytes) || 0)

                    return (
                      <div key={p._id} className="flex flex-col overflow-hidden rounded-md border border-[#ede1c6] bg-white">
                        {videoSrc ? (
                          <video
                            src={videoSrc}
                            poster={thumbSrc || undefined}
                            controls
                            preload="metadata"
                            className="aspect-video w-full bg-black object-cover"
                          />
                        ) : thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt={p.title}
                            loading="lazy"
                            className="aspect-video w-full object-cover"
                          />
                        ) : null}

                        {imgs.length > 1 ? (
                          <div className="flex gap-1 border-b border-[#ede1c6] bg-[#fffdf8] p-1.5">
                            {imgs.map((im, idx) => (
                              <img
                                key={im._id || idx}
                                src={resolvePortfolioMediaUrl(im.adminMediaUrl || im.url, API_URL)}
                                alt={`${p.title} ${idx + 1}`}
                                className="h-9 w-12 rounded border border-[#e2d2ae] object-cover"
                              />
                            ))}
                          </div>
                        ) : null}

                        <div className="flex flex-1 flex-col p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-bold text-[#092754]">{p.title}</span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                isPublished
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {isPublished ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[#455168]">
                            {p.serviceName}
                            {p.projectDuration ? ` · ${p.projectDuration}` : ''}
                            {p.completionDate ? ` · ${p.completionDate}` : ''}
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-[#8c5e0f]">
                            {imgs.length} image(s) · {videoSrc ? '1 MP4 video' : '0 videos'}
                            {projectBytes > 0 ? ` · ${formatBytesHuman(projectBytes)}` : ''}
                          </p>
                          {p.description ? (
                            <p className="mt-1.5 line-clamp-2 text-[11px] text-[#455168]">
                              {p.description}
                            </p>
                          ) : null}
                          {isValidHttpUrl(p.externalUrl) ? (
                            <a
                              href={p.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-block font-semibold text-[#092754] underline"
                            >
                              Open Live Demo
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
            <h3 className="text-lg font-extrabold text-[#092754]">
              Confirm{' '}
              {(typeof confirm === 'string' ? confirm : confirm.action).toLowerCase()}
            </h3>
            <p className="text-sm text-[#25334a]">
              {typeof confirm === 'object' && confirm.type === 'SERVICE'
                ? confirm.action === 'APPROVE'
                  ? `Approve "${confirm.serviceName}" as an additional category for this freelancer? It will appear in public category discovery if active.`
                  : `Reject "${confirm.serviceName}" for this freelancer? A reason is required and will be shown to them.`
                : confirmCopy[confirm]}
            </p>
            {(typeof confirm === 'string' ? confirm : confirm.action) !== 'APPROVE' &&
            (typeof confirm === 'string' ? confirm : confirm.action) !== 'REACTIVATE' ? (
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder={
                  (typeof confirm === 'string' ? confirm : confirm.action) === 'REJECT'
                    ? 'Rejection reason (required)'
                    : 'Note (optional)'
                }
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
