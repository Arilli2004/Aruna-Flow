import { createContext, useContext, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import type { AuthSession } from '../types/platform';

interface AuthContextValue {
  session: AuthSession | null;
  isReadOnlyReviewer: boolean;
  canOperate: boolean;
  canConfigureZones: boolean;
  login: (username: string, password: string) => Promise<AuthSession>;
  enterDemoReviewer: () => Promise<AuthSession>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);

  const login = async (username: string, password: string) => {
    const res = await api.login(username, password);
    setSession(res);
    return res;
  };

  const enterDemoReviewer = async () => {
    const res = await api.enterDemoReviewer();
    setSession(res);
    return res;
  };

  const logout = () => {
    setSession(null);
  };

  const role = session?.user.role;
  const isReadOnlyReviewer = role === 'GOV_REVIEWER';
  const canOperate = role === 'ADMIN' || role === 'SUPERVISOR' || role === 'OPERATOR';
  const canConfigureZones = role === 'ADMIN' || role === 'SUPERVISOR';

  return (
    <AuthContext.Provider
      value={{
        session,
        isReadOnlyReviewer,
        canOperate,
        canConfigureZones,
        login,
        enterDemoReviewer,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
