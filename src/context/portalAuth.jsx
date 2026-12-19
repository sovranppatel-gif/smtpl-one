import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Navigate } from "react-router-dom";
import LoadingScreen from "../components/LoadingScreen.jsx";
import {
  getPortalMe,
  getPortalSessions,
  logoutPortalAccount,
} from "../utils/portalAuthApi.js";

const PortalAuthCtx = createContext(null);
const PortalActiveRoleCtx = createContext("");
const PORTAL_SYNC_CHANNEL = "smt_portal_auth_sync_v1";
const PORTAL_SYNC_STORAGE_KEY = "smt_portal_auth_sync_ping_v1";
const ACTIVE_ROLE_STORAGE_KEY = "smt_active_portal_role_v1";

function inferRoleFromPathname() {
  if (typeof window === "undefined") return "";
  const pathname = window.location?.pathname || "";
  if (pathname === "/freelancer" || pathname.startsWith("/freelancer/")) return "freelancer";
  if (pathname === "/client" || pathname.startsWith("/client/")) return "client";
  return "";
}

function readStoredActiveRole() {
  if (typeof window === "undefined") return "";
  try {
    const val = sessionStorage.getItem(ACTIVE_ROLE_STORAGE_KEY) || "";
    return val === "client" || val === "freelancer" ? val : "";
  } catch {
    return "";
  }
}

function writeStoredActiveRole(role) {
  if (typeof window === "undefined") return;
  try {
    if (role === "client" || role === "freelancer") {
      sessionStorage.setItem(ACTIVE_ROLE_STORAGE_KEY, role);
    } else {
      sessionStorage.removeItem(ACTIVE_ROLE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function PortalAuthProvider({ children }) {
  const [sessions, setSessions] = useState({ freelancer: null, client: null });
  const [preferredRole, setPreferredRoleState] = useState(() => readStoredActiveRole());
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const setActivePortalRole = useCallback((role) => {
    const normalized = role === "client" || role === "freelancer" ? role : "";
    setPreferredRoleState(normalized);
    writeStoredActiveRole(normalized);
  }, []);

  const broadcastSync = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: "SESSIONS_CHANGED" });
    } catch {
      // ignore BroadcastChannel failures
    }
    try {
      localStorage.setItem(PORTAL_SYNC_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshSession = useCallback(async (role = "") => {
    try {
      if (role === "freelancer" || role === "client") {
        try {
          const data = await getPortalMe(role);
          setSessions((prev) => ({ ...prev, [role]: data.user || null }));
          if (data.user) {
            setActivePortalRole(role);
          }
          broadcastSync();
          return data.user || null;
        } catch {
          setSessions((prev) => ({ ...prev, [role]: null }));
          broadcastSync();
          return null;
        }
      }
      const data = await getPortalSessions();
      const nextSessions = {
        freelancer: data?.sessions?.freelancer || null,
        client: data?.sessions?.client || null,
      };
      setSessions(nextSessions);
      setPreferredRoleState((prev) => {
        const current = inferRoleFromPathname() || prev || readStoredActiveRole();
        if (current && nextSessions[current]) {
          writeStoredActiveRole(current);
          return current;
        }
        const fallback = nextSessions.client
          ? "client"
          : nextSessions.freelancer
            ? "freelancer"
            : "";
        writeStoredActiveRole(fallback);
        return fallback;
      });
      return nextSessions.client || nextSessions.freelancer || null;
    } catch {
      if (!role) {
        setSessions({ freelancer: null, client: null });
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [broadcastSync, setActivePortalRole]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        if (event?.data?.type === "SESSIONS_CHANGED") {
          refreshSession();
        }
      };
    }
    const handleStorage = (event) => {
      if (event.key === PORTAL_SYNC_STORAGE_KEY) {
        refreshSession();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      if (channel) {
        channel.close();
        channelRef.current = null;
      }
    };
  }, [refreshSession]);

  const setAuthenticatedUser = useCallback(
    (nextUser, explicitRole = "") => {
      const targetRole =
        explicitRole ||
        nextUser?.role ||
        inferRoleFromPathname() ||
        "freelancer";
      setSessions((prev) => ({
        ...prev,
        [targetRole]: nextUser || null,
      }));
      if (nextUser) {
        setActivePortalRole(targetRole);
      }
      setLoading(false);
      broadcastSync();
    },
    [broadcastSync, setActivePortalRole]
  );

  const logout = useCallback(
    async (explicitRole = "") => {
      const targetRole = explicitRole || inferRoleFromPathname();
      try {
        await logoutPortalAccount(targetRole);
      } catch {
        // ignore network failures when clearing local state
      } finally {
        setSessions((prev) => {
          const next =
            targetRole === "freelancer" || targetRole === "client"
              ? { ...prev, [targetRole]: null }
              : { freelancer: null, client: null };
          const remaining = next.client
            ? "client"
            : next.freelancer
              ? "freelancer"
              : "";
          setActivePortalRole(remaining);
          return next;
        });
        broadcastSync();
      }
    },
    [broadcastSync, setActivePortalRole]
  );

  return (
    <PortalAuthCtx.Provider
      value={{
        sessions,
        preferredRole,
        setActivePortalRole,
        loading,
        refreshSession,
        setAuthenticatedUser,
        logout,
      }}
    >
      {children}
    </PortalAuthCtx.Provider>
  );
}

export function usePortalAuth(roleOverride = "") {
  const ctx = useContext(PortalAuthCtx);
  const activeRoleFromGuard = useContext(PortalActiveRoleCtx);
  if (!ctx) {
    throw new Error("usePortalAuth must be used inside PortalAuthProvider.");
  }

  const pathnameRole = inferRoleFromPathname();
  const explicitRole = roleOverride || activeRoleFromGuard || pathnameRole;
  const publicFallbackRole =
    ctx.preferredRole && ctx.sessions[ctx.preferredRole]
      ? ctx.preferredRole
      : ctx.sessions.client
        ? "client"
        : ctx.sessions.freelancer
          ? "freelancer"
          : "";
  const activeRole = explicitRole || publicFallbackRole;
  const user = activeRole ? ctx.sessions[activeRole] || null : null;

  const roleRefresh = useCallback(
    (roleArg) => ctx.refreshSession(roleArg || activeRole),
    [ctx, activeRole]
  );

  const roleSetAuthenticated = useCallback(
    (nextUser, roleArg) =>
      ctx.setAuthenticatedUser(nextUser, roleArg || activeRole),
    [ctx, activeRole]
  );

  const roleLogout = useCallback(
    (roleArg) => ctx.logout(roleArg || activeRole),
    [ctx, activeRole]
  );

  return {
    user,
    sessions: ctx.sessions,
    activeRole,
    preferredRole: ctx.preferredRole,
    setActivePortalRole: ctx.setActivePortalRole,
    loading: ctx.loading,
    refreshSession: roleRefresh,
    setAuthenticatedUser: roleSetAuthenticated,
    logout: roleLogout,
  };
}

export function RequirePortalRole({ allowedRole, loginPath, children }) {
  const { sessions, loading, setActivePortalRole } = usePortalAuth(allowedRole);
  const roleUser = sessions?.[allowedRole] || null;

  useEffect(() => {
    if (roleUser) {
      setActivePortalRole(allowedRole);
    }
  }, [allowedRole, roleUser, setActivePortalRole]);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!roleUser) {
    return <Navigate to={loginPath} replace />;
  }

  return (
    <PortalActiveRoleCtx.Provider value={allowedRole}>
      {children}
    </PortalActiveRoleCtx.Provider>
  );
}
