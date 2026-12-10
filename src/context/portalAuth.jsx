import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Navigate } from "react-router-dom";
import LoadingScreen from "../components/LoadingScreen.jsx";
import { getPortalMe, logoutPortalAccount } from "../utils/portalAuthApi.js";

const PortalAuthCtx = createContext(null);

export function PortalAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await getPortalMe();
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setAuthenticatedUser = useCallback((nextUser) => {
    setUser(nextUser || null);
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutPortalAccount();
    } catch {
      // ignore network failures when clearing local state
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <PortalAuthCtx.Provider
      value={{
        user,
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

export function usePortalAuth() {
  const ctx = useContext(PortalAuthCtx);
  if (!ctx) {
    throw new Error("usePortalAuth must be used inside PortalAuthProvider.");
  }
  return ctx;
}

export function RequirePortalRole({ allowedRole, loginPath, children }) {
  const { user, loading } = usePortalAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  if (user.role !== allowedRole) {
    const fallbackPath =
      user.role === "freelancer"
        ? "/freelancer/dashboard"
        : user.role === "client"
          ? "/client/dashboard"
          : "/";
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}
