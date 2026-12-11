import { API_BASE_URL, ApiError } from './api';
import type {
  AdvancedAdminDashboard,
  AdvancedAuditEntry,
  BookingRecord,
  DarshanCategoryInfo,
  DevoteeAuthResponse,
  DevoteeProfile,
  GirivalamCheckpointInfo,
  StaffAccountRecord,
  TempleScheduleSettings,
  TimeSlotInfo,
} from '../types/advanced';
import type { AuthSession } from '../types/platform';

async function req<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    let code = 'API_ERROR';
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      const d = body?.detail ?? body?.error;
      if (d && typeof d === 'object') {
        code = String(d.code ?? code);
        message = String(d.message ?? message);
      } else if (typeof body?.detail === 'string') {
        message = body.detail;
      }
    } catch {
      // ignore parse failure
    }
    throw new ApiError(res.status, code, message);
  }
  return (await res.json()) as T;
}

export const advancedApi = {
  // Devotee Auth & Profile
  registerDevotee: (payload: {
    name: string;
    age: number;
    mobileNumber: string;
    password: string;
    preferredLanguage: 'en' | 'ta';
    needsAccessibility: boolean;
    accessibilityNotes?: string;
    emergencyContact?: string;
  }) => req<DevoteeAuthResponse>('/api/devotees/register', { method: 'POST', body: JSON.stringify(payload) }),

  loginDevotee: (mobileNumber: string, password: string) =>
    req<DevoteeAuthResponse>('/api/devotees/login', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber, password }),
    }),

  getDevoteeMe: async (token: string) =>
    (await req<{ data: DevoteeProfile }>('/api/devotees/me', {}, token)).data,

  // Bookings & Categories
  getCategories: async () =>
    (await req<{ data: DarshanCategoryInfo[] }>('/api/scheduling/categories')).data,

  updateCategory: async (
    categoryId: string,
    payload: { dailyDemoQuotaPct: number; separateLaneEnabled: boolean; isActive: boolean },
    token: string
  ) =>
    (
      await req<{ data: DarshanCategoryInfo }>(
        `/api/scheduling/categories/${categoryId}`,
        { method: 'PATCH', body: JSON.stringify(payload) },
        token
      )
    ).data,

  createBooking: async (
    payload: {
      slotDate?: string;
      categoryId: 'GENERAL' | 'SPECIAL_50';
      groupType: 'INDIVIDUAL' | 'FAMILY' | 'GROUP';
      partySize: number;
      preferredLanguage: 'en' | 'ta';
      isGirivalam: boolean;
      girivalamStartTime?: string;
      girivalamEstDurationMin?: number;
      restDurationMin?: number;
      accessibilityAssistance: boolean;
      accessibilityDetails?: string;
      members: Array<{
        memberName: string;
        age: number;
        needsAccessibility: boolean;
        guardianName?: string;
      }>;
      issueIndividualMemberQrs?: boolean;
    },
    token: string
  ) =>
    (await req<{ data: BookingRecord }>('/api/bookings/create', { method: 'POST', body: JSON.stringify(payload) }, token)).data,

  getMyBookings: async (token: string) =>
    (await req<{ data: BookingRecord[] }>('/api/bookings/my', {}, token)).data,

  getTimeSlots: async (slotDate?: string) =>
    (
      await req<{ data: TimeSlotInfo[] }>(
        `/api/scheduling/slots${slotDate ? `?slot_date=${encodeURIComponent(slotDate)}` : ''}`
      )
    ).data,

  getScheduleSettings: async () =>
    (await req<{ data: TempleScheduleSettings }>('/api/scheduling/settings')).data,

  updateScheduleSettings: async (payload: TempleScheduleSettings, token: string) =>
    (
      await req<{ data: { updated: boolean } }>(
        '/api/scheduling/settings',
        { method: 'PUT', body: JSON.stringify(payload) },
        token
      )
    ).data,

  // Girivalam Checkpoints & Offline Sync
  getCheckpoints: async () =>
    (await req<{ data: GirivalamCheckpointInfo[] }>('/api/girivalam/checkpoints')).data,

  scanCheckpoint: async (
    payload: {
      bookingRef?: string;
      qrPayload?: string;
      checkpointId: string;
      syncSource?: 'ONLINE' | 'OFFLINE_SYNC' | 'MANUAL_ASSIST';
      clientScanId?: string;
      notes?: string;
    },
    token: string
  ) =>
    (
      await req<{
        data: {
          bookingRef: string;
          checkpointId: string;
          girivalamStatus: string;
          assignedWindowLabel: string | null;
        };
      }>('/api/girivalam/checkpoint', { method: 'POST', body: JSON.stringify(payload) }, token)
    ).data,

  syncOfflineScans: async (
    checkpointId: string,
    scans: Array<{
      bookingRef?: string;
      qrPayload?: string;
      checkpointId: string;
      syncSource: 'OFFLINE_SYNC';
      clientScanId: string;
      scannedAt?: string;
      notes?: string;
    }>,
    token: string
  ) =>
    (
      await req<{ data: { synced: number; duplicatesSkipped: number; errors: Array<{ ref: string; message: string }> } }>(
        '/api/girivalam/sync-offline',
        { method: 'POST', body: JSON.stringify({ checkpointId, scans }) },
        token
      )
    ).data,

  // QR Gate Verification & Admission
  verifyQr: async (payload: { qrPayload?: string; bookingRef?: string }, token: string) =>
    (
      await req<{ data: { verified: boolean; admitted: boolean; warnings: string[]; booking: BookingRecord } }>(
        '/api/qr/verify',
        { method: 'POST', body: JSON.stringify(payload) },
        token
      )
    ).data,

  approveAdmission: async (
    payload: {
      qrPayload?: string;
      bookingRef?: string;
      gateZoneId: 'Z1' | 'Z2' | 'Z3' | 'Z4';
      assistedAdmission: boolean;
      override: boolean;
      reason: string;
    },
    token: string
  ) =>
    (
      await req<{ data: { verified: boolean; admitted: boolean; warnings: string[]; booking: BookingRecord } }>(
        '/api/admission/approve',
        { method: 'POST', body: JSON.stringify(payload) },
        token
      )
    ).data,

  // Staff Admin Portal
  staffLogin: (username: string, password: string) =>
    req<AuthSession>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getAdminDashboard: async (token: string) =>
    (await req<{ data: AdvancedAdminDashboard }>('/api/admin/dashboard', {}, token)).data,

  getAdminSchedule: async (
    params: { categoryId?: string; girivalamOnly?: boolean; seniorOnly?: boolean; groupOnly?: boolean },
    token: string
  ) => {
    const q = new URLSearchParams();
    if (params.categoryId) q.set('category_id', params.categoryId);
    if (params.girivalamOnly !== undefined) q.set('girivalam_only', String(params.girivalamOnly));
    if (params.seniorOnly) q.set('senior_only', 'true');
    if (params.groupOnly) q.set('group_only', 'true');
    const qs = q.toString();
    return (
      await req<{ data: { slotDate: string; slots: TimeSlotInfo[]; bookings: BookingRecord[] } }>(
        `/api/admin/schedule${qs ? `?${qs}` : ''}`,
        {},
        token
      )
    ).data;
  },

  getAccessibilityQueue: async (token: string) =>
    (await req<{ data: BookingRecord[] }>('/api/admin/accessibility-queue', {}, token)).data,

  getStaffList: async (token: string) =>
    (await req<{ data: StaffAccountRecord[] }>('/api/admin/staff', {}, token)).data,

  createStaff: async (
    payload: { username: string; displayName: string; roleId: string; assignedCheckpointId?: string; password: string },
    token: string
  ) =>
    (await req<{ data: StaffAccountRecord }>('/api/admin/staff', { method: 'POST', body: JSON.stringify(payload) }, token)).data,

  updateStaff: async (
    staffId: string,
    payload: { roleId?: string; assignedCheckpointId?: string; isActive?: boolean },
    token: string
  ) =>
    (await req<{ data: StaffAccountRecord }>(`/api/admin/staff/${staffId}`, { method: 'PATCH', body: JSON.stringify(payload) }, token)).data,

  getAdvancedAuditLogs: async (token: string) =>
    (await req<{ data: AdvancedAuditEntry[] }>('/api/admin/audit-logs', {}, token)).data,
};
