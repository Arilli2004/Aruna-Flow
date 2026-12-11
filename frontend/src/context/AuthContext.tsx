import { createContext, useContext, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import { advancedApi } from '../services/advancedApi';
import type { DevoteeAuthResponse } from '../types/advanced';
import type { AuthSession } from '../types/platform';

interface AuthContextValue {
  // Staff / Control-room Session
  session: AuthSession | null;
  isReadOnlyReviewer: boolean;
  canOperate: boolean;
  canConfigureZones: boolean;
  canConfigureSchedule: boolean;
  canManageStaff: boolean;
  canVerifyQr: boolean;
  canScanGirivalam: boolean;
  canOverrideAdmission: boolean;
  canAssistAccessibility: boolean;
  login: (username: string, password: string) => Promise<AuthSession>;
  enterDemoReviewer: () => Promise<AuthSession>;
  logout: () => void;

  // Separate Devotee Session
  devoteeSession: DevoteeAuthResponse | null;
  registerDevotee: (payload: Parameters<typeof advancedApi.registerDevotee>[0]) => Promise<DevoteeAuthResponse>;
  loginDevotee: (mobileNumber: string, password: string) => Promise<DevoteeAuthResponse>;
  logoutDevotee: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [devoteeSession, setDevoteeSession] = useState<DevoteeAuthResponse | null>(null);

  const login = async (username: string, password: string) => {
    try {
      const res = await advancedApi.staffLogin(username, password);
      setSession(res);
      return res;
    } catch {
      const fallback = await api.login(username, password);
      setSession(fallback);
      return fallback;
    }
  };

  const enterDemoReviewer = async () => {
    const res = await api.enterDemoReviewer();
    setSession(res);
    return res;
  };

  const logout = () => {
    setSession(null);
  };

  const registerDevotee = async (payload: Parameters<typeof advancedApi.registerDevotee>[0]) => {
    const res = await advancedApi.registerDevotee(payload);
    setDevoteeSession(res);
    return res;
  };

  const loginDevotee = async (mobileNumber: string, password: string) => {
    const res = await advancedApi.loginDevotee(mobileNumber, password);
    setDevoteeSession(res);
    return res;
  };

  const logoutDevotee = () => {
    setDevoteeSession(null);
  };

  const role = session?.user.role ?? '';
  const isReadOnlyReviewer = role === 'GOV_REVIEWER';
  const canOperate = [
    'ADMIN',
    'TEMPLE_ADMIN',
    'SUPERVISOR',
    'QUEUE_SUPERVISOR',
    'OPERATOR',
    'POLICE_SAFETY_OFFICER',
    'EMERGENCY_SUPERVISOR',
  ].includes(role);
  const canConfigureZones = ['ADMIN', 'TEMPLE_ADMIN', 'SUPERVISOR', 'QUEUE_SUPERVISOR'].includes(role);
  const canConfigureSchedule = ['ADMIN', 'TEMPLE_ADMIN', 'SUPERVISOR', 'QUEUE_SUPERVISOR'].includes(role);
  const canManageStaff = ['ADMIN', 'TEMPLE_ADMIN'].includes(role);
  const canVerifyQr = ['ADMIN', 'TEMPLE_ADMIN', 'SUPERVISOR', 'OPERATOR', 'GATE_VERIFIER'].includes(role);
  const canScanGirivalam = ['ADMIN', 'TEMPLE_ADMIN', 'GIRIVALAM_OFFICER'].includes(role);
  const canOverrideAdmission = ['ADMIN', 'TEMPLE_ADMIN', 'SUPERVISOR', 'EMERGENCY_SUPERVISOR'].includes(role);
  const canAssistAccessibility = role !== 'GOV_REVIEWER' && role !== '';

  return (
    <AuthContext.Provider
      value={{
        session,
        isReadOnlyReviewer,
        canOperate,
        canConfigureZones,
        canConfigureSchedule,
        canManageStaff,
        canVerifyQr,
        canScanGirivalam,
        canOverrideAdmission,
        canAssistAccessibility,
        login,
        enterDemoReviewer,
        logout,
        devoteeSession,
        registerDevotee,
        loginDevotee,
        logoutDevotee,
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
