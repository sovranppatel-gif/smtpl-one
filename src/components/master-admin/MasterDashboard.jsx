import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  BadgeIndianRupee,
  Activity,
  Menu,
  ChevronLeft,
  MessageSquare,
  Layers,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Users,
  ShieldCheck,
  Tag,
  Award,
} from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import logo from '../../assets/icons-opt/logo.webp'
import ServiceEnquiriesPage from './landing/ServiceEnquiriesPage.jsx'
import AccountsManagementPage from './landing/AccountsManagementPage.jsx'
import SystemIntegrationsPage from './integrations/SystemIntegrationsPage.jsx'
import CatalogManagementPage from './catalog/CatalogManagementPage.jsx'
import { getServiceEnquiries } from '../../utils/serviceEnquiryStorage.js'
import {
  getMasterAdminAccounts,
  unregisterCurrentNotificationDevice,
} from '../../utils/portalAuthApi.js'
import { revokeLocalFcmToken } from '../../utils/firebaseClient.js'
import PaymentsPage from './payments/PaymentsPage'
import ReportsPage from './reports/ReportsPage'
import SettingsPage from './settings/SettingsPage'
import { clearMasterAdminSession } from '../../utils/masterAdminAuth.js'

const CommunityJoinEntries = lazy(
  () => import('./landing/CommunityJoinEntries.jsx')
)

const sideMenu = [
  {
    group: 'MAIN MENU',
    items: [
      'Dashboard',
      'Service enquiries',
      'Freelancer accounts',
      'Client accounts',
      'Community join entries',
    ],
  },
  {
    group: 'MARKETPLACE MANAGEMENT',
    items: ['Services & Categories', 'Subcategories', 'Skills Management'],
  },
  { group: 'COMPLIANCE', items: ['Payments', 'Reports', 'Settings'] },
  { group: 'SYSTEM SETTINGS', items: ['System Integrations'] },
]

const itemIcon = {
  Dashboard: LayoutDashboard,
  'Service enquiries': MessageSquare,
  'Freelancer accounts': Users,
  'Client accounts': ClipboardList,
  'Community join entries': ClipboardList,
  'Services & Categories': Layers,
  Subcategories: Tag,
  'Skills Management': Award,
  Payments: BadgeIndianRupee,
  Reports: Activity,
  Settings: Settings,
  'System Integrations': ShieldCheck,
}

function formatShortWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return '—'
  }
}

const DASHBOARD_POLL_MS = 30_000

function DashboardHome({ onNavigate }) {
  const [recentEnquiries, setRecentEnquiries] = useState([])
  const [counts, setCounts] = useState({
    totalEnquiries: 0,
    unreadEnquiries: 0,
    newEnquiries: 0,
    freelancers: 0,
    clients: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statsUpdatedAt, setStatsUpdatedAt] = useState('')
  const reloadInFlight = useRef(false)

  const reload = useCallback(async () => {
    if (reloadInFlight.current) return
    reloadInFlight.current = true
    try {
      setError('')
      const [enquiryData, accountsData] = await Promise.all([
        getServiceEnquiries({ page: 1, limit: 5 }),
        getMasterAdminAccounts({ page: 1, limit: 1 }).catch(() => null),
      ])

      const rows = Array.isArray(enquiryData?.rows) ? enquiryData.rows : []
      setRecentEnquiries(rows)
      setCounts({
        totalEnquiries: enquiryData?.summary?.totalAll || 0,
        unreadEnquiries: enquiryData?.summary?.unreadCount || 0,
        newEnquiries: enquiryData?.summary?.statusCounts?.NEW || 0,
        freelancers: accountsData?.summary?.freelancerCount || 0,
        clients: accountsData?.summary?.clientCount || 0,
      })
      setStatsUpdatedAt(new Date().toISOString())
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard summary')
    } finally {
      reloadInFlight.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()

    const poll = () => {
      if (document.visibilityState === 'visible') reload()
    }
    const id = setInterval(poll, DASHBOARD_POLL_MS)
    document.addEventListener('visibilitychange', poll)

    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [reload])

  const highlights = useMemo(() => {
    const items = []
    if (counts.unreadEnquiries > 0) {
      items.push(
        `${counts.unreadEnquiries} unread service ${counts.unreadEnquiries === 1 ? 'enquiry' : 'enquiries'} awaiting review.`
      )
    } else {
      items.push('All service enquiries are currently reviewed. New requests appear automatically.')
    }
    items.push(
      `Pipeline snapshot: ${counts.newEnquiries} New · ${counts.totalEnquiries} Total service enquiries recorded.`
    )
    items.push(
      `Registered portal accounts: ${counts.freelancers} Freelancers and ${counts.clients} Clients.`
    )
    return items
  }, [counts])

  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-md border border-[#e2d2ae] bg-gradient-to-br from-[#092754] via-[#10376e] to-[#061c3d] p-3 text-white shadow-sm sm:p-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-white/10 ring-1 ring-[#f3cf6d]/35">
              <Sparkles size={20} className="text-[#f3cf6d]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug">Scholars Mediatech · Operations overview</p>
              <p className="mt-1 text-xs leading-relaxed text-white/80">
                Live summary of client service enquiries, freelancer accounts, and client accounts.
              </p>
              {statsUpdatedAt ? (
                <p className="mt-2 text-[11px] text-white/55">Updated {formatShortWhen(statsUpdatedAt)}</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              reload()
            }}
            className="inline-flex shrink-0 items-center gap-2 rounded-md border border-white/25 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/15"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <article className="rounded-md border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">{error}</article>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#092754]">
            <MessageSquare size={16} className="text-[#8c5e0f]" />
            Total Enquiries
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-[#092754]">
            {loading ? '—' : counts.totalEnquiries}
          </p>
          <p className="mt-1 text-sm text-[#455168]">Client service requests</p>
        </article>

        <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#092754]">
            <Bell size={16} className="text-[#8c5e0f]" />
            Unread Inbox
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-[#092754]">
            {loading ? '—' : counts.unreadEnquiries}
          </p>
          <p className="mt-1 text-sm text-[#455168]">New enquiries to review</p>
        </article>

        <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#092754]">
            <Users size={16} className="text-[#8c5e0f]" />
            Freelancer Accounts
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-[#092754]">
            {loading ? '—' : counts.freelancers}
          </p>
          <p className="mt-1 text-sm text-[#455168]">Registered freelancers</p>
        </article>

        <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#092754]">
            <Layers size={16} className="text-[#8c5e0f]" />
            Client Accounts
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-[#092754]">
            {loading ? '—' : counts.clients}
          </p>
          <p className="mt-1 text-sm text-[#455168]">Registered clients</p>
        </article>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_minmax(0,320px)]">
        <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
          <h2 className="text-lg font-semibold text-[#092754]" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>What to do next</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-1">
            {highlights.map((item) => (
              <p key={item} className="rounded-md bg-[#fff8e9] border border-[#ede1c6] px-3 py-3 text-sm leading-relaxed text-[#25334a]">
                {item}
              </p>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate?.('Service enquiries')}
              className="inline-flex items-center gap-2 rounded-md bg-[#092754] px-3 py-2 text-sm font-medium text-white hover:bg-[#10376e]"
            >
              Open Service enquiries
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('Freelancer accounts')}
              className="inline-flex items-center gap-2 rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-sm font-medium text-[#092754] hover:bg-[#fff8e9]"
            >
              Freelancer accounts
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('Client accounts')}
              className="inline-flex items-center gap-2 rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-sm font-medium text-[#092754] hover:bg-[#fff8e9]"
            >
              Client accounts
            </button>
          </div>
        </article>

        <article className="rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 sm:p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#092754]" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>Recent enquiries</h2>
            {!loading && recentEnquiries.length > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate?.('Service enquiries')}
                className="text-xs font-semibold text-[#8c5e0f] hover:underline"
              >
                View all
              </button>
            ) : null}
          </div>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading…</p>
          ) : recentEnquiries.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">
              No service enquiries yet. Incoming client quote requests appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {recentEnquiries.slice(0, 5).map((row) => (
                <li
                  key={row._id || row.referenceCode}
                  className="rounded-md border border-[#ede1c6] bg-[#fff8e9]/70 px-3 py-2.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#092754]">{row.fullName || '—'}</p>
                      <p className="truncate text-xs text-[#8c5e0f]">{row.serviceName || '—'}</p>
                    </div>
                    <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-[#455168] ring-1 ring-[#e2d2ae]">
                      {row.status || 'NEW'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#455168]">{formatShortWhen(row.submittedAt || row.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  )
}

const SECTION_ROUTES = {
  Dashboard: '/master-admin/dashboard',
  'Service enquiries': '/master-admin/dashboard?section=Service+enquiries',
  'Freelancer accounts': '/master-admin/dashboard?section=Freelancer+accounts',
  'Client accounts': '/master-admin/dashboard?section=Client+accounts',
  'Community join entries': '/master-admin/dashboard?section=Community+join+entries',
  'Services & Categories': '/master-admin/services',
  Subcategories: '/master-admin/subcategories',
  'Skills Management': '/master-admin/skills',
  Payments: '/master-admin/dashboard?section=Payments',
  Reports: '/master-admin/dashboard?section=Reports',
  Settings: '/master-admin/dashboard?section=Settings',
  'System Integrations': '/master-admin/integrations',
}

export default function MasterDashboard({ initialSection = 'Dashboard' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search])

  const resolvedSection = useMemo(() => {
    if (location.pathname === '/master-admin/services') return 'Services & Categories'
    if (location.pathname === '/master-admin/subcategories') return 'Subcategories'
    if (location.pathname === '/master-admin/skills') return 'Skills Management'
    if (location.pathname === '/master-admin/integrations') return 'System Integrations'
    const qsSection = searchParams.get('section')
    if (qsSection && SECTION_ROUTES[qsSection]) return qsSection
    return initialSection
  }, [location.pathname, searchParams, initialSection])

  const [activeSection, setActiveSection] = useState(resolvedSection)
  const [adminEmail, setAdminEmail] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadEnquiries, setUnreadEnquiries] = useState(0)

  useEffect(() => {
    setActiveSection(resolvedSection)
  }, [resolvedSection])

  const navigateSection = useCallback(
    (sectionName) => {
      setActiveSection(sectionName)
      const target = SECTION_ROUTES[sectionName]
      if (target && `${location.pathname}${location.search}` !== target) {
        navigate(target)
      }
    },
    [location.pathname, location.search, navigate]
  )

  const handleCatalogTabChange = useCallback(
    (tabId) => {
      if (tabId === 'subcategories') {
        navigateSection('Subcategories')
      } else if (tabId === 'skills') {
        navigateSection('Skills Management')
      } else if (tabId === 'order') {
        setActiveSection('Services & Categories')
        navigate('/master-admin/services?tab=order')
      } else {
        navigateSection('Services & Categories')
      }
    },
    [navigate, navigateSection]
  )

  const refreshUnreadEnquiries = useCallback(async () => {
    try {
      const data = await getServiceEnquiries({ page: 1, limit: 1, unreadOnly: true })
      setUnreadEnquiries(data?.summary?.unreadCount || 0)
    } catch {
      // ignore background poll failures
    }
  }, [])

  useEffect(() => {
    refreshUnreadEnquiries()
  }, [refreshUnreadEnquiries])

  useEffect(() => {
    try {
      const adminData = localStorage.getItem('__master_admin__')
      if (adminData) {
        const parsed = JSON.parse(adminData)
        setAdminEmail(parsed.email || '')
      }
    } catch {
      setAdminEmail('')
    }
  }, [])

  useEffect(() => {
    setSidebarOpen(false)
  }, [activeSection])

  const handleSignOut = async () => {
    try {
      await unregisterCurrentNotificationDevice({ useMasterAdmin: true })
    } catch {
      // ignore cleanup errors on sign out
    }
    try {
      await revokeLocalFcmToken()
    } catch {
      // ignore browser token cleanup errors
    }
    clearMasterAdminSession()
    window.location.href = '/master-admin'
  }

  const sectionHeading = useMemo(() => {
    if (activeSection === 'Dashboard') {
      return 'Operations pulse: live counts for client service enquiries, freelancer accounts, and client accounts.'
    }
    if (activeSection === 'Service enquiries') {
      return 'Manage incoming client service enquiries, status pipeline, assignments and internal notes.'
    }
    if (activeSection === 'Freelancer accounts') {
      return 'View registered freelancer accounts, verification states, and enforce suspension controls if needed.'
    }
    if (activeSection === 'Client accounts') {
      return 'View registered client accounts, verification states, and enforce suspension controls if needed.'
    }
    if (activeSection === 'Community join entries') {
      return 'Review, search, create, edit, export, and paginate community join applications.'
    }
    if (
      activeSection === 'Services & Categories' ||
      activeSection === 'Subcategories' ||
      activeSection === 'Skills Management'
    ) {
      return 'Manage database-driven service categories, subcategories, skills, visibility flags, and public display ordering.'
    }
    if (activeSection === 'System Integrations') {
      return 'Verify Firebase, Email OTP & SMTP status, send test alerts, and inspect delivery logs.'
    }
    return `${activeSection} management.`
  }, [activeSection])

  const catalogServiceTab = searchParams.get('tab') === 'order' ? 'order' : 'services'

  const sectionComponentMap = {
    Dashboard: <DashboardHome onNavigate={navigateSection} />,
    'Service enquiries': (
      <ServiceEnquiriesPage onUnreadCountChange={setUnreadEnquiries} />
    ),
    'Freelancer accounts': <AccountsManagementPage role="freelancer" />,
    'Client accounts': <AccountsManagementPage role="client" />,
    'Community join entries': (
      <Suspense fallback={<p className="text-sm text-slate-600">Loading community applications…</p>}>
        <CommunityJoinEntries />
      </Suspense>
    ),
    'Services & Categories': (
      <CatalogManagementPage
        initialTab={catalogServiceTab}
        onTabChange={handleCatalogTabChange}
      />
    ),
    Subcategories: (
      <CatalogManagementPage
        initialTab="subcategories"
        onTabChange={handleCatalogTabChange}
      />
    ),
    'Skills Management': (
      <CatalogManagementPage
        initialTab="skills"
        onTabChange={handleCatalogTabChange}
      />
    ),
    Payments: <PaymentsPage />,
    Reports: <ReportsPage />,
    Settings: <SettingsPage />,
    'System Integrations': <SystemIntegrationsPage />,
  }

  return (
    <section className="min-h-screen w-full bg-[#fff8e9]">
      <div className="relative grid min-h-screen w-full grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)] lg:h-screen">
        {sidebarOpen ? (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#092754]/45 lg:hidden"
          />
        ) : null}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex h-full max-h-[100dvh] w-[82%] max-w-[320px] flex-col overflow-hidden border-r border-[#e2d2ae] bg-[#fffdf8] p-3 transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:min-h-0 lg:w-72 lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:p-3 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex shrink-0 items-center gap-2.5 border-b border-[#ede1c6] pb-3.5">
            <img
              src={logo}
              alt="Scholars Mediatech"
              className="h-9 w-11 shrink-0 object-contain"
            />
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="truncate text-[15px] font-extrabold uppercase leading-snug tracking-tight text-[#092754]">
                Scholars <span className="text-[#8c5e0f]">Mediatech</span>
              </p>
              <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-[0.06em] text-[#455168]">
                Master Admin
              </p>
            </div>
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e2d2ae] bg-white text-[#092754] lg:hidden"
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          <div className="mt-5 min-h-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(9,39,84,0.28)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#092754]/22 hover:[&::-webkit-scrollbar-thumb]:bg-[#092754]/38">
            {sideMenu.map((menu) => (
              <div key={menu.group}>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8c5e0f]">
                  {menu.group}
                </p>
                <div className="space-y-1.5">
                  {menu.items.map((item) => {
                    const Icon = itemIcon[item]
                    const active = item === activeSection
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => navigateSection(item)}
                        className={`flex w-full min-w-0 items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-semibold transition ${
                          active ? 'bg-[#092754] text-white shadow-sm' : 'text-[#111d36] hover:bg-[#fff8e9]'
                        }`}
                      >
                        <Icon size={16} className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate">{item}</span>
                        {item === 'Service enquiries' && unreadEnquiries > 0 ? (
                          <span className="shrink-0 rounded-md bg-[#c28b22] px-1.5 py-0.5 text-[10px] font-bold text-[#092754]">
                            {unreadEnquiries}
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="min-h-screen w-full min-w-0 bg-[#fffaf0] p-3 sm:p-3 lg:h-screen lg:overflow-y-auto lg:p-4">
          {/* Mobile / tablet top bar */}
          <div className="mb-3 flex items-center gap-2 rounded-md border border-[#e2d2ae] bg-[#fffdf8] px-2.5 py-2 sm:px-3 lg:hidden">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e2d2ae] text-[#092754]"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#092754]">{activeSection}</p>
              <p className="truncate text-[11px] text-[#455168]">{adminEmail || 'master-admin'}</p>
            </div>
            <button
              type="button"
              aria-label={`Service enquiry notifications (${unreadEnquiries} unread)`}
              onClick={() => navigateSection('Service enquiries')}
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e2d2ae] bg-white text-[#092754]"
            >
              <Bell size={16} />
              {unreadEnquiries > 0 ? (
                <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-md bg-[#c28b22] px-1 text-[10px] font-bold text-[#092754]">
                  {unreadEnquiries}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[#092754] px-2.5 text-xs font-semibold text-white sm:px-3"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>

          {/* Desktop toolbar */}
          <div className="mb-4 hidden items-center justify-between gap-3 lg:flex">
            <div className="flex min-w-0 max-w-md flex-1 items-center gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] px-3.5 py-2 text-sm text-[#455168]">
              <Search size={16} className="shrink-0 text-[#8c5e0f]" />
              <span className="truncate">Search service enquiries, accounts, settings…</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label={`Service enquiry notifications (${unreadEnquiries} unread)`}
                onClick={() => navigateSection('Service enquiries')}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2d2ae] bg-[#fffdf8] text-[#092754] hover:bg-[#fff8e9]"
              >
                <Bell size={16} />
                {unreadEnquiries > 0 ? (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-md bg-[#c28b22] px-1 text-[10px] font-bold text-[#092754]">
                    {unreadEnquiries}
                  </span>
                ) : null}
              </button>
              <div
                className="max-w-[220px] truncate rounded-md border border-[#e2d2ae] bg-[#fffdf8] px-3 py-2 text-sm font-medium text-[#092754]"
                title={adminEmail || 'master-admin'}
              >
                {adminEmail || 'master-admin'}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#092754] px-3 py-2 text-sm font-semibold text-white hover:bg-[#10376e]"
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          </div>

          {/* Mobile / tablet search */}
          <div className="mb-4 flex items-center gap-2.5 rounded-md border border-[#e2d2ae] bg-[#fffdf8] px-3 py-2.5 text-sm text-[#455168] lg:hidden">
            <Search size={16} className="shrink-0 text-[#8c5e0f]" />
            <span className="min-w-0 truncate">Search service enquiries, accounts, settings…</span>
          </div>

          <div className="mb-4">
            <h1 className="text-lg font-extrabold text-[#092754] sm:text-xl lg:text-2xl" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>{activeSection}</h1>
            <p className="mt-1 text-xs leading-relaxed text-[#455168] sm:text-sm">{sectionHeading}</p>
          </div>

          {sectionComponentMap[activeSection]}
        </main>
      </div>
    </section>
  )
}
