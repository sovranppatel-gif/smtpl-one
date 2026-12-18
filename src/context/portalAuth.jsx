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

function inferRoleFromPathname() {
  if (typeof window === "undefined") return "";
  const pathname = window.location?.pathname || "";
  if (pathname.startsWith("/freelancer")) return "freelancer";
  if (pathname.startsWith("/client")) return "client";
  return "";
}

export function PortalAuthProvider({ children }) {
  const [sessions, setSessions] = useState({ freelancer: null, client: null });
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const broadcastSync = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: "SESSIONS_CHANGED" });
    } catch {
      // ignore BroadcastChannel failures
    }
  }, []);

  const refreshSession = useCallback(async (role = "") => {
    try {
      if (role === "freelancer" || role === "client") {
        try {
          const data = await getPortalMe(role);
          setSessions((prev) => ({ ...prev, [role]: data.user || null }));
          return data.user || null;
        } catch {
          setSessions((prev) => ({ ...prev, [role]: null }));
          return null;
        }
      }
      const data = await getPortalSessions();
      const nextSessions = {
        freelancer: data?.sessions?.freelancer || null,
        client: data?.sessions?.client || null,
      };
      setSessions(nextSessions);
      return nextSessions.freelancer || nextSessions.client || null;
    } catch {
      if (!role) {
        setSessions({ freelancer: null, client: null });
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      return undefined;
    }
    const channel = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event) => {
      if (event?.data?.type === "SESSIONS_CHANGED") {
        refreshSession();
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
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
      setLoading(false);
      broadcastSync();
    },
    [broadcastSync]
  );

  const logout = useCallback(
    async (explicitRole = "") => {
      const targetRole = explicitRole || inferRoleFromPathname();
      try {
        await logoutPortalAccount(targetRole);
      } catch {
        // ignore network failures when clearing local state
      } finally {
        if (targetRole === "freelancer" || targetRole === "client") {
          setSessions((prev) => ({ ...prev, [targetRole]: null }));
        } else {
          setSessions({ freelancer: null, client: null });
        }
        broadcastSync();
      }
    },
    [broadcastSync]
  );

  return (
    <PortalAuthCtx.Provider
      value={{
        sessions,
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

  const activeRole =
    roleOverride || activeRoleFromGuard || inferRoleFromPathname();
  const user = activeRole
    ? ctx.sessions[activeRole] || null
    : ctx.sessions.freelancer || ctx.sessions.client || null;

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
    loading: ctx.loading,
    refreshSession: roleRefresh,
    setAuthenticatedUser: roleSetAuthenticated,
    logout: roleLogout,
  };
}

export function RequirePortalRole({ allowedRole, loginPath, children }) {
  const { sessions, loading } = usePortalAuth(allowedRole);
  const roleUser = sessions?.[allowedRole] || null;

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
