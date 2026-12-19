import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Briefcase,
  ChevronDown,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import UserAvatar, { resolveUserDisplayName } from "./UserAvatar.jsx";

const CLIENT_MENU_ITEMS = [
  { label: "My Profile", to: "/client/profile", icon: UserRound },
  { label: "Client Dashboard", to: "/client/dashboard", icon: LayoutDashboard },
  { label: "My Enquiries", to: "/client/enquiries", icon: ClipboardList },
  { label: "Find Freelancers", to: "/client/find-freelancers", icon: Users },
  { label: "Notifications", to: "/client/notifications", icon: Bell },
  { label: "Account Settings", to: "/client/settings", icon: Settings },
];

const FREELANCER_MENU_ITEMS = [
  { label: "My Profile", to: "/freelancer/profile", icon: UserRound },
  { label: "Freelancer Dashboard", to: "/freelancer/dashboard", icon: LayoutDashboard },
  { label: "My Services", to: "/freelancer/services", icon: Briefcase },
  { label: "My Portfolio", to: "/freelancer/portfolio", icon: FolderKanban },
  { label: "Notifications", to: "/freelancer/notifications", icon: Bell },
  { label: "Account Settings", to: "/freelancer/settings", icon: Settings },
];

export default function PublicAccountMenu({
  variant = "desktop",
  homeLinkPrefix = "",
  onNavigate,
  compact = false,
}) {
  const {
    user,
    sessions,
    activeRole,
    setActivePortalRole,
    loading,
    logout,
  } = usePortalAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const rootRef = useRef(null);

  const isAuthenticated = Boolean(user && (activeRole === "client" || activeRole === "freelancer"));
  const otherRole = activeRole === "client" ? "freelancer" : "client";
  const hasOtherSession = Boolean(sessions?.[otherRole]);
  const menuItems =
    activeRole === "freelancer" ? FREELANCER_MENU_ITEMS : CLIENT_MENU_ITEMS;
  const displayName = resolveUserDisplayName(user) || (activeRole === "freelancer" ? "Freelancer" : "Client");
  const roleBadgeLabel = activeRole === "freelancer" ? "Freelancer" : "Client";

  useEffect(() => {
    if (!menuOpen && !loginOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setLoginOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setMenuOpen(false);
        setLoginOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen, loginOpen]);

  const closeAll = () => {
    setMenuOpen(false);
    setLoginOpen(false);
    if (typeof onNavigate === "function") onNavigate();
  };

  const handleLogout = async () => {
    const roleToLogout = activeRole;
    closeAll();
    await logout(roleToLogout);
  };

  const handleSwitchIdentity = () => {
    if (!hasOtherSession) return;
    setActivePortalRole(otherRole);
  };

  // Prevent flicker of Login / Sign Up buttons while global session state is restoring
  if (loading) {
    if (variant === "mobile-trigger") return null;
    if (variant === "mobile-drawer") {
      return (
        <div className="cc-mobile-actions" aria-busy="true">
          <div className="h-11 w-full animate-pulse rounded-xl bg-[#f0e6d2]" />
        </div>
      );
    }
    return (
      <div
        className="flex items-center gap-2"
        aria-busy="true"
        aria-label="Checking session"
      >
        <div className="h-10 w-36 animate-pulse rounded-full bg-[#f0e6d2]/80" />
      </div>
    );
  }

  // Mobile Drawer Mode
  if (variant === "mobile-drawer") {
    if (!isAuthenticated) {
      return (
        <div className="cc-mobile-actions">
          <Link
            to="/freelancer/login"
            onClick={closeAll}
            className="cc-btn cc-btn-outline cc-btn-full"
          >
            Freelancer Login
          </Link>
          <Link
            to="/client/login"
            onClick={closeAll}
            className="cc-btn cc-btn-outline cc-btn-full"
          >
            Client Login
          </Link>
          <Link
            to="/master-admin"
            onClick={closeAll}
            className="cc-btn cc-btn-outline cc-btn-full"
          >
            Master Admin Login
          </Link>
          <a
            href={`${homeLinkPrefix}#become-creator`}
            onClick={closeAll}
            className="cc-btn cc-btn-navy cc-btn-full"
          >
            Get Started <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      );
    }

    return (
      <div className="cc-mobile-actions space-y-2">
        <div className="flex items-center gap-3 rounded-xl border border-[#e2d2ae] bg-[#fff8e9] p-3">
          <UserAvatar user={user} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-extrabold text-[#092754]">
                {displayName}
              </p>
              <span className="shrink-0 rounded-full border border-[#c28b22] bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#8c5e0f]">
                {roleBadgeLabel}
              </span>
            </div>
            <p className="truncate text-xs text-[#455168]">{user?.email}</p>
          </div>
        </div>

        {hasOtherSession && (
          <button
            type="button"
            onClick={handleSwitchIdentity}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9]"
          >
            <ArrowLeftRight size={14} className="text-[#8c5e0f]" />
            Switch to {otherRole === "freelancer" ? "Freelancer" : "Client"} Account
          </button>
        )}

        <div className="grid gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={closeAll}
                className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#092754] hover:bg-[#fff8e9]"
              >
                <Icon size={16} className="text-[#8c5e0f]" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg border-t border-[#ede1c6] px-3 pt-2 text-left text-sm font-bold text-red-700 hover:bg-red-50"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    );
  }

  // Unauthenticated Guest Desktop Mode
  if (!isAuthenticated) {
    if (variant === "mobile-trigger") return null;
    if (compact) return null;
    return (
      <div className="flex items-center gap-2" ref={rootRef}>
        <div className="cc-nav-dropdown">
          <button
            type="button"
            aria-expanded={loginOpen}
            aria-haspopup="menu"
            onClick={() => setLoginOpen((prev) => !prev)}
            className="cc-btn cc-btn-outline"
          >
            Login
            <ChevronDown
              size={15}
              aria-hidden="true"
              className={`cc-chevron ${loginOpen ? "is-open" : ""}`}
            />
          </button>
          {loginOpen && (
            <div
              role="menu"
              aria-label="Account login options"
              className="cc-login-menu"
            >
              <Link
                to="/freelancer/login"
                role="menuitem"
                onClick={() => setLoginOpen(false)}
                className="cc-login-menu-item"
              >
                Freelancer Login
              </Link>
              <Link
                to="/client/login"
                role="menuitem"
                onClick={() => setLoginOpen(false)}
                className="cc-login-menu-item"
              >
                Client Login
              </Link>
              <Link
                to="/master-admin"
                role="menuitem"
                onClick={() => setLoginOpen(false)}
                className="cc-login-menu-item cc-login-menu-admin"
              >
                Master Admin
              </Link>
            </div>
          )}
        </div>
        <a
          href={`${homeLinkPrefix}#become-creator`}
          className="cc-btn cc-btn-navy"
        >
          Get Started <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    );
  }

  // Authenticated User Avatar + Amazon/Flipkart-Style Account Dropdown (Desktop & Mobile Top Bar)
  const isMobileTrigger = variant === "mobile-trigger";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`${displayName} account menu`}
        onClick={() => setMenuOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 rounded-full border border-[#e2d2ae] bg-white transition hover:border-[#c28b22] hover:bg-[#fffdf8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#092754] ${
          isMobileTrigger ? "h-10 px-1.5 pr-2" : "min-h-[42px] pl-1.5 pr-3 py-1 shadow-sm"
        }`}
      >
        <UserAvatar user={user} size={isMobileTrigger ? "sm" : "md"} />
        {!isMobileTrigger && (
          <span className="max-w-[130px] truncate text-xs font-extrabold text-[#092754]">
            {displayName}
          </span>
        )}
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`text-[#8c5e0f] transition-transform duration-200 ${
            menuOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Authenticated account menu"
          className="cc-account-dropdown absolute right-0 top-[calc(100%+10px)] z-[70] w-72 max-w-[calc(100vw-24px)] origin-top-right rounded-2xl border border-[#e2d2ae] bg-white p-2 shadow-[0_20px_44px_rgba(9,39,84,0.18)]"
        >
          {/* Dropdown Header */}
          <div className="flex items-center gap-3 rounded-xl bg-[#fffdf8] p-3 border border-[#f0e6d2]">
            <UserAvatar user={user} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-extrabold text-[#092754]">
                  {displayName}
                </p>
              </div>
              <p className="truncate text-[11px] text-[#455168]">{user?.email}</p>
              <span className="mt-1 inline-flex items-center rounded-full border border-[#e2d2ae] bg-[#fff8e9] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#8c5e0f]">
                {roleBadgeLabel}
              </span>
            </div>
          </div>

          {hasOtherSession && (
            <button
              type="button"
              onClick={handleSwitchIdentity}
              className="mt-1.5 flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#e2d2ae] bg-[#fff8e9]/70 px-3 py-1.5 text-[11px] font-bold text-[#092754] transition hover:bg-[#fff8e9]"
            >
              <ArrowLeftRight size={13} className="text-[#8c5e0f]" />
              Switch to {otherRole === "freelancer" ? "Freelancer" : "Client"} Account
            </button>
          )}

          {/* Role-Specific Menu Options */}
          <div className="mt-1.5 space-y-0.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAll();
                    navigate(item.to);
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-[#092754] transition hover:bg-[#fff8e9] hover:text-[#8c5e0f]"
                >
                  <Icon size={15} className="shrink-0 text-[#8c5e0f]" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Logout */}
          <div className="mt-1.5 border-t border-[#ede1c6] pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-bold text-red-700 transition hover:bg-red-50"
            >
              <LogOut size={15} className="shrink-0" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
