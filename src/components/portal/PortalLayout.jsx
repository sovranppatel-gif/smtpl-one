import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  Star,
  UserRound,
  Users,
} from "lucide-react";
import logo from "../../assets/icons-opt/logo.webp";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../utils/portalAuthApi.js";
import { usePushNotifications } from "../../hooks/usePushNotifications.js";
import UserAvatar, { resolveUserDisplayName } from "./UserAvatar.jsx";

export function PortalPublicShell({
  children,
  topRightLink = { label: "Back to Home", to: "/" },
}) {
  return (
    <div className="min-h-screen bg-[#fffdf8] text-[#111d36] antialiased">
      <header className="sticky top-0 z-30 border-b border-[#e2d2ae] bg-[#fffdf8]/95 backdrop-blur-md shadow-[0_3px_14px_rgba(63,46,15,0.07)]">
        <div className="mx-auto flex min-h-[76px] max-w-[1380px] items-center justify-between gap-4 px-3 sm:px-5">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src={logo}
              alt="Scholars Mediatech logo"
              width={64}
              height={52}
              className="h-[48px] w-[58px] shrink-0 object-contain sm:h-[54px] sm:w-[64px]"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold uppercase tracking-[0.02em] text-[#092754] sm:text-base">
                Scholars <span className="text-[#8c5e0f]">Mediatech</span>
              </div>
              <div className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-[0.03em] text-[#455168] sm:text-[10px]">
                Freelancer Marketplace &amp; Digital Services Platform
              </div>
            </div>
          </Link>

          <Link
            to={topRightLink.to}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-md border-[1.5px] border-[#092754] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#092754] transition hover:bg-[#fff8e9] sm:text-sm"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {topRightLink.label}
          </Link>
        </div>
      </header>

      <main className="min-h-[calc(100vh-76px)] bg-[linear-gradient(125deg,#fff8e9_0%,#fffdf8_58%,#f6ead0_100%)] px-3 py-5 sm:px-5 sm:py-12">
        <div className="mx-auto max-w-[1180px]">{children}</div>
      </main>
    </div>
  );
}

const FREELANCER_NAV_GROUPS = [
  {
    title: "",
    items: [
      { key: "Dashboard", label: "Dashboard", icon: LayoutDashboard, to: "/freelancer/dashboard" },
      { key: "Services", label: "Services", icon: Briefcase, to: "/freelancer/services" },
      { key: "Portfolio", label: "Portfolio", icon: FolderKanban, to: "/freelancer/portfolio" },
      { key: "My Profile", label: "My Profile", icon: UserRound, to: "/freelancer/profile" },
      { key: "Notifications", label: "Notifications", icon: Bell, to: "/freelancer/notifications" },
      { key: "Settings", label: "Settings", icon: Settings, to: "/freelancer/settings" },
    ],
  },
];

const CLIENT_NAV_GROUPS = [
  {
    title: "OVERVIEW",
    items: [
      { key: "Dashboard", label: "Dashboard", icon: LayoutDashboard, to: "/client/dashboard" },
      { key: "My Enquiries", label: "My Enquiries", icon: ClipboardList, to: "/client/enquiries" },
    ],
  },
  {
    title: "MARKETPLACE",
    items: [
      { key: "Find Freelancers", label: "Find Freelancers", icon: Users, to: "/client/find-freelancers" },
      { key: "My Hires", label: "My Hires", icon: Briefcase, to: "/client/hires" },
      { key: "My Projects", label: "My Projects", icon: FolderKanban, to: "/client/projects" },
      { key: "My Quotations", label: "My Quotations", icon: FileSpreadsheet, to: "/client/quotations" },
      { key: "Messages", label: "Messages", icon: MessageSquare, to: "/client/messages" },
    ],
  },
  {
    title: "FINANCIAL",
    items: [
      { key: "Payments", label: "Payments", icon: CreditCard, to: "/client/payments" },
      { key: "Invoices", label: "Invoices", icon: Receipt, to: "/client/invoices" },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { key: "My Profile", label: "My Profile", icon: UserRound, to: "/client/profile" },
      { key: "Reviews & Ratings", label: "Reviews & Ratings", icon: Star, to: "/client/reviews" },
      { key: "Notifications", label: "Notifications", icon: Bell, to: "/client/notifications" },
      { key: "Settings", label: "Settings", icon: Settings, to: "/client/settings" },
    ],
  },
];

export function PortalDashboardShell({
  roleLabel,
  user,
  activeSection,
  pageTitle,
  breadcrumbs,
  unreadCountOverride,
  onLogout,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [foregroundBanner, setForegroundBanner] = useState(null);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  const isFreelancer = user?.role === "freelancer" || roleLabel === "Freelancer Portal";
  const portalRole = user?.role || (isFreelancer ? "freelancer" : "client");

  const {
    lastForegroundMessage,
    permission,
    currentDeviceTokenPresent,
    activeDevicesCount,
  } = usePushNotifications({
    authMode: "portal",
    portalRole,
    userId: user?.id || "",
    enabled: Boolean(user?.id),
  });

  const navGroups = isFreelancer ? FREELANCER_NAV_GROUPS : CLIENT_NAV_GROUPS;
  const dashboardPath = isFreelancer ? "/freelancer/dashboard" : "/client/dashboard";
  const profilePath = isFreelancer ? "/freelancer/profile" : "/client/profile";
  const notificationsPath = isFreelancer
    ? "/freelancer/notifications"
    : "/client/notifications";
  const settingsPath = isFreelancer ? "/freelancer/settings" : "/client/settings";

  const refreshBell = async () => {
    setNotifLoading(true);
    try {
      const res = await getNotifications({ page: 1, limit: 5 });
      setRecentNotifications(Array.isArray(res.rows) ? res.rows : []);
      if (typeof unreadCountOverride !== "number") {
        setUnreadCount(res.unreadCount || 0);
      }
    } catch {
      // ignore bell poll error
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    if (typeof unreadCountOverride === "number") {
      setUnreadCount(unreadCountOverride);
      return;
    }
    let mounted = true;
    getNotifications({ page: 1, limit: 5 })
      .then((res) => {
        if (!mounted) return;
        setUnreadCount(res.unreadCount || 0);
        setRecentNotifications(Array.isArray(res.rows) ? res.rows : []);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [unreadCountOverride, activeSection]);

  useEffect(() => {
    if (!lastForegroundMessage) return undefined;
    if (
      lastForegroundMessage.recipientRole &&
      lastForegroundMessage.recipientRole !== portalRole
    ) {
      return undefined;
    }
    setForegroundBanner(lastForegroundMessage);
    refreshBell();
    const timer = window.setTimeout(() => setForegroundBanner(null), 6500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastForegroundMessage?.receivedAt, portalRole]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return undefined;
    }
    const handleSwMessage = (event) => {
      if (event?.data?.type === "SMT_NOTIFICATION_CLICK" && event?.data?.actionUrl) {
        const dest = String(event.data.actionUrl);
        if (dest.startsWith("/")) {
          navigate(dest);
        }
      }
    };
    navigator.serviceWorker.addEventListener("message", handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", handleSwMessage);
    };
  }, [navigate]);

  useEffect(() => {
    if (!profileMenuOpen && !notifMenuOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
        setNotifMenuOpen(false);
      }
    };
    const handlePointer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointer);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointer);
    };
  }, [profileMenuOpen, notifMenuOpen]);

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await onLogout();
    navigate(isFreelancer ? "/freelancer/login" : "/client/login");
  };

  const crumbs =
    Array.isArray(breadcrumbs) && breadcrumbs.length > 0
      ? breadcrumbs
      : [{ label: roleLabel, to: dashboardPath }, { label: activeSection }];

  return (
    <div className="min-h-screen w-full bg-[#fff8e9] text-[#111d36] antialiased">
      <div className="relative grid min-h-screen w-full grid-cols-1 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        {sidebarOpen ? (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#092754]/45 lg:hidden"
          />
        ) : null}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex h-full w-[82%] max-w-[300px] flex-col border-r border-[#e2d2ae] bg-[#fffdf8] p-3 transition-transform duration-300 motion-reduce:transition-none lg:sticky lg:top-0 lg:h-screen lg:w-full lg:max-w-none lg:translate-x-0 lg:p-3 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="flex items-center gap-2.5 border-b border-[#ede1c6] pb-3.5">
            <Link
              to="/"
              className="flex min-w-0 flex-1 items-center gap-2.5"
              onClick={() => setSidebarOpen(false)}
            >
              <img
                src={logo}
                alt="Scholars Mediatech"
                width={44}
                height={38}
                className="h-9 w-11 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold uppercase text-[#092754]">
                  Scholars <span className="text-[#8c5e0f]">Mediatech</span>
                </p>
                <p className="truncate text-[10px] font-bold uppercase tracking-[0.08em] text-[#455168]">
                  {roleLabel}
                </p>
              </div>
            </Link>
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#e2d2ae] bg-white text-[#092754] lg:hidden"
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          <nav className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1" aria-label={`${roleLabel} navigation`}>
            {navGroups.map((group, gIdx) => (
              <div key={group.title || `group-${gIdx}`} className="space-y-1">
                {group.title ? (
                  <p className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#8c5e0f]">
                    {group.title}
                  </p>
                ) : null}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.key}
                      to={item.to}
                      end={item.key === "Dashboard"}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition ${
                          isActive || activeSection === item.key
                            ? "bg-[#092754] text-white shadow-sm"
                            : "text-[#111d36] hover:bg-[#fff8e9]"
                        }`
                      }
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.key === "Notifications" && unreadCount > 0 ? (
                        <span className="rounded-md bg-[#c28b22] px-2 py-0.5 text-[10px] font-extrabold text-[#092754]">
                          {unreadCount}
                        </span>
                      ) : null}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="mt-4 space-y-2 border-t border-[#ede1c6] pt-3">
            <div className="rounded-md border border-[#ede1c6] bg-[#fff8e9] p-3">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-bold text-[#092754]">
                  {user?.fullName || "Account"}
                </p>
                {user?.emailVerified && (
                  <BadgeCheck
                    size={14}
                    className="shrink-0 text-emerald-700"
                    title="Email verified"
                  />
                )}
              </div>
              <p className="truncate text-[11px] text-[#455168]">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[#092754] bg-white px-3 py-2 text-sm font-bold text-[#092754] transition hover:bg-[#fff8e9]"
            >
              <LogOut size={16} aria-hidden="true" />
              Logout
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col bg-[#fffaf0]">
          <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-3 border-b border-[#e2d2ae] bg-[#fffdf8]/95 px-3 backdrop-blur-md sm:px-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#e2d2ae] bg-white text-[#092754] lg:hidden"
              >
                <Menu size={18} />
              </button>
              <div className="min-w-0">
                <nav aria-label="Breadcrumb" className="min-w-0">
                  <ol className="flex flex-wrap items-center gap-1 text-[11px] sm:text-xs">
                    {crumbs.map((c, idx) => (
                      <li key={c.label} className="flex items-center gap-1 min-w-0">
                        {idx > 0 && (
                          <ChevronRight
                            size={12}
                            className="shrink-0 text-[#8c5e0f]"
                            aria-hidden="true"
                          />
                        )}
                        {c.to && idx < crumbs.length - 1 ? (
                          <Link
                            to={c.to}
                            className="truncate font-semibold text-[#8c5e0f] hover:underline"
                          >
                            {c.label}
                          </Link>
                        ) : (
                          <span className="truncate font-bold text-[#092754]">
                            {c.label}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                </nav>
                <p className="truncate text-sm font-extrabold text-[#092754] sm:text-base">
                  {pageTitle || activeSection}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  aria-expanded={notifMenuOpen}
                  aria-haspopup="menu"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  onClick={() => {
                    const next = !notifMenuOpen;
                    setNotifMenuOpen(next);
                    setProfileMenuOpen(false);
                    if (next) refreshBell();
                  }}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#e2d2ae] bg-white text-[#092754] transition hover:bg-[#fff8e9]"
                >
                  <Bell size={17} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-md bg-[#c28b22] px-1 text-[10px] font-extrabold text-[#092754]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Recent notifications"
                    className="absolute right-0 top-[calc(100%+8px)] z-40 w-[310px] max-w-[90vw] rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3 shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-[#ede1c6] pb-2">
                      <p className="text-xs font-extrabold text-[#092754]">
                        Notifications ({unreadCount} unread)
                      </p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await markAllNotificationsRead().catch(() => {});
                            await refreshBell();
                          }}
                          className="text-[11px] font-bold text-[#8c5e0f] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                      {notifLoading && recentNotifications.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[#455168]">
                          Loading…
                        </p>
                      ) : recentNotifications.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[#455168]">
                          No notifications yet.
                        </p>
                      ) : (
                        recentNotifications.map((item) => {
                          const unread = !item.readAt;
                          return (
                            <div
                              key={item._id}
                              className={`rounded-md border border-[#ede1c6] p-2.5 text-xs ${
                                unread ? "bg-[#fff8e9]" : "bg-white"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-[#092754]">
                                  {item.title}
                                </p>
                                {unread && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await markNotificationRead(item._id).catch(
                                        () => {}
                                      );
                                      await refreshBell();
                                    }}
                                    className="shrink-0 text-[10px] font-bold text-[#8c5e0f] hover:underline"
                                  >
                                    Read
                                  </button>
                                )}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-[#455168]">
                                {item.message}
                              </p>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      {!(currentDeviceTokenPresent && permission === "granted" && activeDevicesCount > 0) && (
                        <Link
                          to={notificationsPath}
                          onClick={() => setNotifMenuOpen(false)}
                          className="block rounded-md border border-[#e2d2ae] bg-[#fff8e9] py-1.5 text-center text-[11px] font-bold text-[#8c5e0f] hover:bg-[#f6ead0]"
                        >
                          Enable Desktop Push Alerts →
                        </Link>
                      )}
                      <Link
                        to={notificationsPath}
                        onClick={() => setNotifMenuOpen(false)}
                        className="block rounded-md bg-[#092754] py-2 text-center text-xs font-bold text-white hover:bg-[#10376e]"
                      >
                        View All Notifications
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setProfileMenuOpen((p) => !p)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#e2d2ae] bg-white pl-1.5 pr-3 py-1 text-xs font-bold text-[#092754] transition hover:bg-[#fff8e9]"
                >
                  <UserAvatar user={user} size="xs" />
                  <span className="hidden max-w-[130px] truncate sm:inline">
                    {resolveUserDisplayName(user) || "Account"}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform ${profileMenuOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+8px)] z-40 w-64 rounded-xl border border-[#e2d2ae] bg-white p-2 shadow-xl"
                  >
                    <div className="flex items-center gap-2.5 border-b border-[#ede1c6] px-2.5 py-2">
                      <UserAvatar user={user} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-[#092754]">
                          {resolveUserDisplayName(user) || user?.fullName}
                        </p>
                        <p className="truncate text-[11px] text-[#455168]">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={profilePath}
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="mt-1 flex min-h-[38px] items-center rounded-md px-3 text-xs font-semibold text-[#092754] hover:bg-[#fff8e9]"
                    >
                      My Profile
                    </Link>
                    <Link
                      to={settingsPath}
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex min-h-[38px] items-center rounded-md px-3 text-xs font-semibold text-[#092754] hover:bg-[#fff8e9]"
                    >
                      Account Settings
                    </Link>
                    <Link
                      to="/"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex min-h-[38px] items-center rounded-md px-3 text-xs font-semibold text-[#455168] hover:bg-[#fff8e9]"
                    >
                      Public Website
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="mt-1 flex min-h-[38px] w-full items-center gap-2 border-t border-[#ede1c6] px-3 pt-1 text-left text-xs font-bold text-red-700 hover:bg-red-50 rounded-b-md"
                    >
                      <LogOut size={14} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 p-3 sm:p-4">
            {foregroundBanner && (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#c28b22] bg-white px-4 py-3 shadow-md"
              >
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-extrabold text-[#092754]">
                    {foregroundBanner.title}
                  </p>
                  <p className="mt-0.5 text-[#455168]">
                    {foregroundBanner.body}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {foregroundBanner.actionUrl &&
                    foregroundBanner.actionUrl.startsWith("/") && (
                      <Link
                        to={foregroundBanner.actionUrl}
                        onClick={() => setForegroundBanner(null)}
                        className="rounded-md bg-[#092754] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#10376e]"
                      >
                        Open
                      </Link>
                    )}
                  <button
                    type="button"
                    onClick={() => setForegroundBanner(null)}
                    className="text-xs font-bold text-[#8c5e0f] hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
