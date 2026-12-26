import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { authApi } from "../api/endpoints";
import { setCsrfToken } from "../api/client";
import type { Lang, RequestStatus, Role, SessionInfo, User } from "../api/types";
import { setLanguage } from "../i18n";

interface AuthValue {
  user: User | null;
  doctorRequest: RequestStatus | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, name: string, password: string, language: Lang) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((next: SessionInfo | null) => {
    setCsrfToken(next?.csrf_token ?? "");
    setSession(next);
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await authApi.me());
    } catch {
      apply(null);
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      doctorRequest: session?.doctor_request ?? null,
      loading,
      refresh,
      login: async (email, password) => {
        const next = await authApi.login(email, password);
        apply(next);
        setLanguage(next.user.language);
        return next.user;
      },
      register: async (email, name, password, language) => {
        const next = await authApi.register(email, name, password, language);
        apply(next);
        return next.user;
      },
      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          apply(null);
        }
      },
      hasRole: (...roles) => session !== null && roles.includes(session.user.role),
    }),
    [session, loading, refresh, apply],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
