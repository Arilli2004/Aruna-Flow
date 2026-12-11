import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { AppRoutes } from '../App';
import { advancedApi } from '../services/advancedApi';

vi.mock('../services/advancedApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/advancedApi')>();
  return {
    ...actual,
    advancedApi: {
      ...actual.advancedApi,
      registerDevotee: vi.fn(),
      getCategories: vi.fn(),
      getMyBookings: vi.fn(),
      createBooking: vi.fn(),
      staffLogin: vi.fn(),
      getCheckpoints: vi.fn(),
      verifyQr: vi.fn(),
      approveAdmission: vi.fn(),
      getAdminDashboard: vi.fn(),
      getAdminSchedule: vi.fn(),
      getScheduleSettings: vi.fn(),
      getAccessibilityQueue: vi.fn(),
    },
  };
});

function renderAt(route: string) {
  return render(
    <AuthProvider>
      <LanguageProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}

describe('ARUNA FLOW Advanced Flows (Dual Auth, 5-Step Wizard, QR Verification)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(advancedApi.registerDevotee).mockResolvedValue({
      accessToken: 'dev-jwt',
      tokenType: 'Bearer',
      expiresInMinutes: 60,
      devotee: {
        id: 'dev_1',
        name: 'Arjun Kumar',
        age: 22,
        mobileNumber: '9876543210',
        preferredLanguage: 'en',
        needsAccessibility: false,
        accessibilityNotes: null,
        emergencyContact: null,
        createdAt: '2026-12-11T00:00:00Z',
      },
    });
    vi.mocked(advancedApi.getCategories).mockResolvedValue([
      {
        id: 'GENERAL',
        code: 'GENERAL',
        name: 'General Darshan (Free)',
        nameTa: 'பொது தரிசனம்',
        feeInr: 0,
        requiresPaymentVerification: false,
        separateLaneEnabled: false,
        dailyDemoQuotaPct: 80,
        description: 'Free category',
        isActive: true,
      },
      {
        id: 'SPECIAL_50',
        code: 'SPECIAL_50',
        name: 'Special Entry Darshan (₹50 Category — Demo)',
        nameTa: 'சிறப்பு தரிசனம்',
        feeInr: 50,
        requiresPaymentVerification: true,
        separateLaneEnabled: false,
        dailyDemoQuotaPct: 20,
        description: 'Existing ₹50 category',
        isActive: true,
      },
    ]);
    vi.mocked(advancedApi.getMyBookings).mockResolvedValue([]);
    vi.mocked(advancedApi.createBooking).mockResolvedValue({
      id: 'bkg_1',
      bookingRef: 'AF-9A8B7C',
      categoryId: 'GENERAL',
      partySize: 1,
      preferredLanguage: 'en',
      isGirivalam: true,
      girivalamStartTime: '2026-12-11T00:00:00Z',
      girivalamEstDurationMin: 240,
      girivalamExpectedCompletion: '2026-12-11T04:00:00Z',
      restDurationMin: 60,
      girivalamStatus: 'NOT_STARTED',
      seniorCitizenAssistance: false,
      accessibilityAssistance: false,
      accessibilityDetails: null,
      paymentVerificationStatus: 'FREE_GENERAL',
      assignedSlotId: 'slt_1',
      assignedWindowLabel: '07:00–08:00',
      allocationReason: 'Assigned to 07:00–08:00 based on expected Girivalam completion + 60m recovery.',
      allocationStatus: 'ALLOCATED',
      tokenStatus: 'WAITING',
      qrToken: {
        tokenUid: 'AF1234567890AB',
        opaquePayload: 'AF1.AF1234567890AB.1122334455667788',
        status: 'ACTIVE',
        expiresAt: '2026-12-12T06:00:00Z',
      },
      memberQrTokens: [],
      group: null,
      girivalamScans: [],
      createdAt: '2026-12-11T00:00:00Z',
    });
    vi.mocked(advancedApi.staffLogin).mockResolvedValue({
      accessToken: 'staff-jwt',
      expiresInMinutes: 60,
      user: {
        id: 'stf_gate',
        username: 'gate_verifier',
        displayName: 'Darshan Gate Verification Employee',
        role: 'GATE_VERIFIER',
      },
    });
    vi.mocked(advancedApi.getCheckpoints).mockResolvedValue([
      {
        id: 'G1',
        code: 'G1',
        name: 'Checkpoint G1 — Start',
        nameTa: 'சோதனைச் சாவடி G1',
        sequenceOrder: 1,
        configurableLocationNote: 'Configurable entry',
        isOfflineMode: false,
      },
    ]);
    vi.mocked(advancedApi.verifyQr).mockResolvedValue({
      verified: true,
      admitted: false,
      warnings: [],
      booking: {
        id: 'bkg_1',
        bookingRef: 'AF-9A8B7C',
        categoryId: 'GENERAL',
        partySize: 2,
        preferredLanguage: 'ta',
        isGirivalam: true,
        girivalamStartTime: null,
        girivalamEstDurationMin: 240,
        girivalamExpectedCompletion: null,
        restDurationMin: 60,
        girivalamStatus: 'COMPLETED',
        seniorCitizenAssistance: true,
        accessibilityAssistance: true,
        accessibilityDetails: null,
        paymentVerificationStatus: 'FREE_GENERAL',
        assignedSlotId: 'slt_1',
        assignedWindowLabel: '07:00–08:00',
        allocationReason: 'Demo reason',
        allocationStatus: 'ALLOCATED',
        tokenStatus: 'VERIFIED',
        qrToken: null,
        memberQrTokens: [],
        group: null,
        girivalamScans: [],
        createdAt: '2026-12-11T00:00:00Z',
      },
    });
  });

  it('registers devotee at /devotee/login and completes 5-step Girivalam wizard with scannable QR', async () => {
    const user = userEvent.setup();
    renderAt('/devotee/login');

    await user.type(screen.getByLabelText(/Full Name/i), 'Arjun Kumar');
    await user.clear(screen.getByLabelText(/Age \(for Senior\/Child Care\)/i));
    await user.type(screen.getByLabelText(/Age \(for Senior\/Child Care\)/i), '22');
    await user.type(screen.getByLabelText(/Mobile Number/i), '9876543210');
    await user.type(screen.getByLabelText(/Password/i), 'devotee123');
    await user.click(screen.getByRole('button', { name: /Register & Continue/i }));

    await waitFor(() => {
      expect(screen.getByText(/5-Step Dynamic Darshan Wizard/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Next: Select Darshan Category/i }));
    await user.click(screen.getByRole('button', { name: /Next: Girivalam Selection/i }));
    await user.click(screen.getByRole('button', { name: /Next: Individual \/ Family/i }));
    await user.click(screen.getByRole('button', { name: /Confirm & Generate Opaque QR Token/i }));

    await waitFor(() => {
      expect(screen.getAllByText('AF-9A8B7C').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('AF1.AF1234567890AB.1122334455667788')).toBeInTheDocument();
      expect(screen.getByText('07:00–08:00')).toBeInTheDocument();
    });
  });

  it('renders 8 staff roles at /admin/login and verifies QR at /admin/verification', async () => {
    const user = userEvent.setup();
    renderAt('/admin/login');

    expect(screen.getByText(/Police \/ Crowd Safety Officer/i)).toBeInTheDocument();
    expect(screen.getByText(/Girivalam Checkpoint Employee/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Staff Username/i), 'gate_verifier');
    await user.type(screen.getByLabelText(/Password/i), 'demo-operator-pass');
    await user.click(screen.getByRole('button', { name: /Sign In with Staff Credentials/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Staff Verification Terminal/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Signed Opaque QR Payload/i), 'AF1.AF1234567890AB.1122334455667788');
    await user.click(screen.getByRole('button', { name: /Validate QR Token/i }));

    await waitFor(() => {
      expect(screen.getByText('AF-9A8B7C')).toBeInTheDocument();
      expect(screen.getByText(/Assisted Admission Indicator/i)).toBeInTheDocument();
    });
  });
});
