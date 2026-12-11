export interface DevoteeProfile {
  id: string;
  name: string;
  age: number;
  mobileNumber: string;
  preferredLanguage: 'en' | 'ta';
  needsAccessibility: boolean;
  accessibilityNotes: string | null;
  emergencyContact: string | null;
  createdAt: string;
}

export interface DevoteeAuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMinutes: number;
  devotee: DevoteeProfile;
}

export interface DarshanCategoryInfo {
  id: 'GENERAL' | 'SPECIAL_50' | string;
  code: string;
  name: string;
  nameTa: string;
  feeInr: number;
  requiresPaymentVerification: boolean;
  separateLaneEnabled: boolean;
  dailyDemoQuotaPct: number;
  description: string;
  isActive: boolean;
}

export interface TimeSlotInfo {
  id: string;
  slotDate?: string;
  startTimeHm: string;
  endTimeHm: string;
  categoryId: string;
  configuredCapacity: number;
  usableCapacity: number;
  allocatedCount: number;
  remainingSeats: number;
  girivalamAllocated: number;
  directAllocated: number;
  seniorAssistanceCount: number;
  isRitualPaused: boolean;
  status: string;
}

export interface BookingRecord {
  id: string;
  bookingRef: string;
  categoryId: string;
  partySize: number;
  preferredLanguage: 'en' | 'ta';
  isGirivalam: boolean;
  girivalamStartTime: string | null;
  girivalamEstDurationMin: number | null;
  girivalamExpectedCompletion: string | null;
  restDurationMin: number;
  girivalamStatus: string;
  seniorCitizenAssistance: boolean;
  accessibilityAssistance: boolean;
  accessibilityDetails: string | null;
  paymentVerificationStatus: string;
  assignedSlotId: string | null;
  assignedWindowLabel: string | null;
  allocationReason: string;
  allocationStatus: string;
  tokenStatus: string;
  qrToken: {
    tokenUid: string;
    opaquePayload: string;
    status: string;
    expiresAt: string;
  } | null;
  memberQrTokens: Array<{ memberId: string; tokenUid: string; opaquePayload: string }>;
  group: {
    id: string;
    groupType: string;
    totalMembers: number;
    hasSeniorCitizen: boolean;
    caregiverLinked: boolean;
    members: Array<{
      id: string;
      memberName: string;
      ageCategory: string;
      needsAccessibility: boolean;
    }>;
  } | null;
  girivalamScans: Array<{
    checkpointId: string;
    syncSource: string;
    scannedAt: string;
    notes: string | null;
  }>;
  devoteeName?: string;
  devoteeAge?: number;
  mobileNumber?: string;
  createdAt: string;
}

export interface GirivalamCheckpointInfo {
  id: string;
  code: string;
  name: string;
  nameTa: string;
  sequenceOrder: number;
  configurableLocationNote: string;
  isOfflineMode: boolean;
}

export interface StaffAccountRecord {
  id: string;
  username: string;
  displayName: string;
  roleId: string;
  assignedCheckpointId: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
}

export interface AdvancedAdminDashboard {
  isDemoData: boolean;
  metrics: {
    totalRegistrations: number;
    freeDarshanRegistrations: number;
    specialCategoryRegistrations: number;
    girivalamDevotees: number;
    directDarshanDevotees: number;
    seniorAssistanceRequests: number;
    groupRegistrations: number;
    capacityShortagePending: number;
    currentTotalZoneOccupancy: number;
    activeAlertsCount: number;
  };
}

export interface AdvancedAuditEntry {
  id: string;
  actorUsername: string;
  actorRole: string;
  eventType: string;
  resourceType: string;
  resourceId: string;
  outcome: string;
  summary: string;
  createdAt: string;
}

export interface TempleScheduleSettings {
  templeOpenHm: string;
  templeCloseHm: string;
  slotDurationMinutes: number;
  defaultSlotCapacity: number;
  safetyBufferPct: number;
  admissionBatchSize: number;
  seniorCitizenMinAge: number;
  isDemoConfig: boolean;
}
