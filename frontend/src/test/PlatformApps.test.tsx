import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { AppRoutes } from '../App';
import { api } from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      enterDemoReviewer: vi.fn(),
      getZones: vi.fn(),
      getAnalyticsSummary: vi.fn(),
      getAdmissions: vi.fn(),
      getIncidents: vi.fn(),
      getTelemetryHistory: vi.fn(),
      getSystemHealth: vi.fn(),
      getAuditLogs: vi.fn(),
      getDemoTokens: vi.fn(),
      createDemoToken: vi.fn(),
      getSimulationPresets: vi.fn(),
      runSimulation: vi.fn(),
    },
  };
});

function renderApp(route: string) {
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

describe('ARUNA FLOW Connected Applications (/admin, /devotee, /simulation)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.enterDemoReviewer).mockResolvedValue({
      accessToken: 'demo-jwt',
      expiresInMinutes: 60,
      user: {
        id: 'usr_rev',
        username: 'reviewer_demo',
        displayName: 'HR&CE Government Reviewer (Read-Only)',
        role: 'GOV_REVIEWER',
      },
    });
    vi.mocked(api.getZones).mockResolvedValue([
      {
        id: 'Z1',
        code: 'Z1',
        name: 'Outer Queue',
        nameTa: 'வெளி வரிசை',
        description: 'Demo outer buffer',
        sequenceOrder: 1,
        demoCapacity: 600,
        warningThresholdPct: 75,
        criticalThresholdPct: 90,
        baseServiceRatePerMin: 28,
        isManualFallback: false,
        plannedRitualPause: false,
        occupancy: 210,
        occupancyPct: 35,
        entryCount: 24,
        exitCount: 22,
        netAccumulation: 2,
        flowRatio: 0.92,
        movementSpeedMps: 0.8,
        estimatedWaitMinutes: 8,
        queueState: 'NORMAL',
        causeClassification: 'STEADY_FLOW',
        recommendedAction: 'CONTINUE',
        recommendationReason: 'Downstream safe',
        sensorOk: true,
        sourceMode: 'SIMULATED',
        activeAlertsCount: 0,
        recordedAt: '2026-12-11T08:00:00Z',
      },
    ]);
    vi.mocked(api.getAnalyticsSummary).mockResolvedValue({
      isSimulated: true,
      totalSimulatedOccupancy: 210,
      totalConfiguredCapacity: 600,
      overallOccupancyPct: 35,
      averageEstimatedWaitMinutes: 8,
      openIncidentsCount: 0,
      recordedStoppagesCount: 0,
      pendingOperatorReviews: 0,
      systemHealthStatus: 'HEALTHY',
      manualFallbackActive: false,
    });
    vi.mocked(api.getAdmissions).mockResolvedValue([]);
    vi.mocked(api.getIncidents).mockResolvedValue([]);
    vi.mocked(api.getTelemetryHistory).mockResolvedValue([]);
    vi.mocked(api.getSystemHealth).mockResolvedValue({
      id: 'core',
      componentName: 'Bus',
      status: 'HEALTHY',
      networkOk: true,
      sensorFeedOk: true,
      manualFallbackActive: false,
      lastHeartbeatAt: '2026-12-11T08:00:00Z',
      details: 'Nominal',
    });
    vi.mocked(api.getAuditLogs).mockResolvedValue([]);
    vi.mocked(api.getDemoTokens).mockResolvedValue([]);
    vi.mocked(api.createDemoToken).mockResolvedValue({
      id: 'tkn_1',
      tokenNumber: 'DEMO-7742',
      displayLabel: 'Senior Party',
      partySize: 2,
      preferredLanguage: 'en',
      needsAccessibility: true,
      girivalamCompletedWindow: 'Completed ~15 min ago',
      assignedZoneId: 'Z1',
      status: 'WAITING',
      estimatedWaitMinutes: 22,
      instructionsEn: 'Wait comfortably in Zone Z1.',
      instructionsTa: 'மண்டலம் Z1-ல் காத்திருக்கவும்.',
      isDemo: true,
      createdAt: '2026-12-11T08:00:00Z',
      updatedAt: '2026-12-11T08:00:00Z',
    });
    vi.mocked(api.getSimulationPresets).mockResolvedValue([
      {
        id: 'pournami_crowd',
        label: 'Pournami Crowd',
        description: 'Full moon surge',
        defaultIncomingPerMin: 52,
        defaultOutgoingPerMin: 25,
        defaultStoppageDurationMin: 0,
        defaultMovementSpeedMps: 0.48,
      },
    ]);
    vi.mocked(api.runSimulation).mockResolvedValue({
      runId: 'sim_1',
      isSimulatedExperiment: true,
      disclaimer: 'Simulated experiment',
      scenario: { id: 'pournami_crowd', label: 'Pournami Crowd', description: 'Surge' },
      parameters: {
        durationMinutes: 40,
        incomingPerMin: 52,
        outgoingPerMin: 25,
        stoppageDurationMin: 0,
        movementSpeedMps: 0.48,
        zoneCapacities: { Z1: 600, Z2: 420, Z3: 260, Z4: 140 },
      },
      arunaFlow: {
        mode: 'ARUNA_FLOW',
        summary: {
          finalTotalQueue: 400,
          peakTotalQueue: 450,
          peakInnerOccupancyPct: 82.5,
          avgEstimatedWaitMinutes: 19.5,
          stoppageOrCongestionMinutes: 0,
          safeThroughputDevotees: 920,
          finalZones: { Z1: 200, Z2: 100, Z3: 60, Z4: 40 },
        },
        series: [{ minute: 1, z1: 160, z2: 130, z3: 90, z4: 50, z3Pct: 35, z4Pct: 36, totalQueue: 430, estimatedWaitMin: 18, sanctumOutflow: 22, recommendation: 'CONTINUE' }],
        alerts: [],
      },
      baseline: {
        mode: 'BASELINE',
        summary: {
          finalTotalQueue: 460,
          peakTotalQueue: 520,
          peakInnerOccupancyPct: 112.0,
          avgEstimatedWaitMinutes: 25.0,
          stoppageOrCongestionMinutes: 14,
          safeThroughputDevotees: 760,
          finalZones: { Z1: 100, Z2: 110, Z3: 140, Z4: 110 },
        },
        series: [{ minute: 1, z1: 160, z2: 130, z3: 90, z4: 50, z3Pct: 35, z4Pct: 36, totalQueue: 430, estimatedWaitMin: 18, sanctumOutflow: 22, recommendation: 'CONTINUE' }],
        alerts: [],
      },
    });
  });

  it('enters Read-Only Demonstration Mode on /admin and renders simulated zone metrics', async () => {
    const user = userEvent.setup();
    renderApp('/admin');

    await user.click(screen.getByRole('button', { name: /Enter Read-Only Demonstration Mode/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Temple Crowd Operations Dashboard/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/Demonstration Mode \(Read-Only Government Reviewer\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Outer Queue/i)).toBeInTheDocument();
  });

  it('registers a bilingual demo token on /devotee and supports Tamil switching', async () => {
    const user = userEvent.setup();
    renderApp('/devotee');

    await user.type(screen.getByLabelText(/Optional Party/i), 'Senior Party');
    await user.click(screen.getByRole('button', { name: /Generate Demo Token/i }));

    await waitFor(() => {
      expect(screen.getAllByText('DEMO-7742').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Wait comfortably in Zone Z1\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /தமிழில் பார்க்க/i }));
    expect(screen.getByText(/பக்தர் தரிசன டோக்கன்/i)).toBeInTheDocument();
  });

  it('renders baseline vs ARUNA FLOW comparison results on /simulation', async () => {
    renderApp('/simulation');
    await waitFor(() => {
      expect(screen.getAllByText(/112%/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/82\.5%/i).length).toBeGreaterThanOrEqual(1);
    });
  });
});
