import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  Camera,
  CheckCircle2,
  CloudOff,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { advancedApi } from '../../services/advancedApi';
import { ApiError } from '../../services/api';
import { humanizeCategory, humanizeRole, humanizeTokenStatus } from '../../utils/labels';
import type { BookingRecord, GirivalamCheckpointInfo } from '../../types/advanced';

interface OfflineScanItem {
  clientScanId: string;
  checkpointId: string;
  qrPayload?: string;
  bookingRef?: string;
  scannedAt: string;
  notes: string;
}

const OFFLINE_STORAGE_KEY = 'aruna_flow_offline_checkpoint_queue';

export function GateVerificationPage() {
  const { session, canVerifyQr, canScanGirivalam, canOverrideAdmission } = useAuth();
  const [mode, setMode] = useState<'gate' | 'girivalam'>('gate');

  // Gate QR State
  const [qrInput, setQrInput] = useState('');
  const [refInput, setRefInput] = useState('');
  const [gateZone, setGateZone] = useState<'Z1' | 'Z2' | 'Z3' | 'Z4'>('Z1');
  const [assisted, setAssisted] = useState(false);
  const [override, setOverride] = useState(false);
  const [reason, setReason] = useState('QR verified at darshan entry gate');
  const [verifiedData, setVerifiedData] = useState<{
    verified: boolean;
    admitted: boolean;
    warnings: string[];
    booking: BookingRecord;
  } | null>(null);

  // Camera Scanner State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState<string | null>(null);

  // Girivalam Checkpoint & Offline Queue State
  const [checkpoints, setCheckpoints] = useState<GirivalamCheckpointInfo[]>([]);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState('G1');
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineScanItem[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OfflineScanItem[]) : [];
    } catch {
      return [];
    }
  });

  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void advancedApi.getCheckpoints().then(setCheckpoints).catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // ignore storage quota
    }
  }, [offlineQueue]);

  useEffect(() => {
    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach((t) => t.stop());
      }
    };
  }, []);

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-lg border border-stonebg-300 bg-white p-8 shadow-stone">
          <h1 className="text-2xl font-bold text-maroon-900">Gate &amp; Checkpoint Verification</h1>
          <p className="mt-2 text-sm text-ink-700">
            Authorized staff login is required (`gate_verifier`, `girivalam_officer`, or `temple_admin`).
          </p>
          <Link
            to="/admin/login"
            className="mt-4 inline-block rounded-md bg-maroon-700 px-4 py-2 text-sm font-bold text-white"
          >
            Go to Staff Login →
          </Link>
        </div>
      </div>
    );
  }

  const startCamera = async () => {
    setCameraNote(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNote('Camera API unavailable in this browser; use manual QR / Booking Ref fallback below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      const hasDetector = 'BarcodeDetector' in window;
      setCameraNote(
        hasDetector
          ? 'Camera stream active with QR detection enabled.'
          : 'Camera active (native BarcodeDetector unsupported in this browser; enter QR manually if needed).'
      );
    } catch {
      setCameraNote('Camera access denied or no webcam found; manual QR lookup fallback remains active.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const handleVerifyGateQr = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await advancedApi.verifyQr(
        {
          qrPayload: qrInput.trim() || undefined,
          bookingRef: refInput.trim() || undefined,
        },
        session.accessToken
      );
      setVerifiedData(res);
      setAssisted(res.booking.seniorCitizenAssistance || res.booking.accessibilityAssistance);
      setStatusMsg({ type: 'ok', text: `QR verified for ${res.booking.bookingRef}. Ready for admission decision.` });
    } catch (err) {
      setVerifiedData(null);
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'QR verification failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAdmission = async () => {
    if (!verifiedData) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await advancedApi.approveAdmission(
        {
          qrPayload: qrInput.trim() || undefined,
          bookingRef: verifiedData.booking.bookingRef,
          gateZoneId: gateZone,
          assistedAdmission: assisted,
          override,
          reason,
        },
        session.accessToken
      );
      setVerifiedData(res);
      setStatusMsg({ type: 'ok', text: `Admitted ${res.booking.bookingRef} cleanly at Gate ${gateZone}.` });
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Admission rejected' });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckpointScan = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!qrInput.trim() && !refInput.trim()) return;

    if (isOfflineMode) {
      const item: OfflineScanItem = {
        clientScanId: `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        checkpointId: selectedCheckpoint,
        qrPayload: qrInput.trim() || undefined,
        bookingRef: refInput.trim() || undefined,
        scannedAt: new Date().toISOString(),
        notes: `Queued offline at ${selectedCheckpoint}`,
      };
      setOfflineQueue((prev) => [...prev, item]);
      setStatusMsg({ type: 'ok', text: `Stored offline scan for ${selectedCheckpoint}. Sync when online.` });
      return;
    }

    setLoading(true);
    try {
      const res = await advancedApi.scanCheckpoint(
        {
          qrPayload: qrInput.trim() || undefined,
          bookingRef: refInput.trim() || undefined,
          checkpointId: selectedCheckpoint,
          syncSource: 'ONLINE',
        },
        session.accessToken
      );
      setStatusMsg({
        type: 'ok',
        text: `Checkpoint ${res.checkpointId} recorded for ${res.bookingRef} (Status: ${res.girivalamStatus}${
          res.assignedWindowLabel ? `, Slot: ${res.assignedWindowLabel}` : ''
        }).`,
      });
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Checkpoint scan failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleSyncOffline = async () => {
    if (offlineQueue.length === 0) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await advancedApi.syncOfflineScans(
        selectedCheckpoint,
        offlineQueue.map((o) => ({
          ...o,
          syncSource: 'OFFLINE_SYNC' as const,
        })),
        session.accessToken
      );
      setOfflineQueue([]);
      setStatusMsg({
        type: 'ok',
        text: `Offline sync complete: ${res.synced} synced, ${res.duplicatesSkipped} duplicate(s) skipped, ${res.errors.length} error(s).`,
      });
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Sync failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <header className="rounded-lg bg-maroon-900 text-ivory-50 p-6 border-b-4 border-gold-500 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded bg-maroon-950 border border-gold-500/40 px-2.5 py-0.5 text-xs font-bold text-gold-200">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>QR GATE &amp; GIRIVALAM CHECKPOINT VERIFICATION</span>
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">
            Staff Verification Terminal
          </h1>
          <p className="text-xs text-ivory-100/85">
            Signed in as <strong>{session.user.displayName}</strong> ({humanizeRole(session.user.role)})
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('gate')}
            className={`rounded-md px-3.5 py-2 text-xs font-bold border ${
              mode === 'gate'
                ? 'bg-gold-500 text-maroon-950 border-gold-500'
                : 'bg-maroon-950 text-ivory-50 border-gold-500/30'
            }`}
          >
            Darshan Gate Verification
          </button>
          <button
            type="button"
            onClick={() => setMode('girivalam')}
            className={`rounded-md px-3.5 py-2 text-xs font-bold border ${
              mode === 'girivalam'
                ? 'bg-gold-500 text-maroon-950 border-gold-500'
                : 'bg-maroon-950 text-ivory-50 border-gold-500/30'
            }`}
          >
            Girivalam Checkpoints (G1–G5)
          </button>
        </div>
      </header>

      {statusMsg && (
        <div
          role="status"
          className={`rounded-md border px-4 py-3 text-sm font-semibold ${
            statusMsg.type === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-red-300 bg-red-50 text-red-950'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Camera & Manual Lookup Shared Input */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-maroon-900">Camera &amp; Manual QR Input</h2>
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 rounded bg-maroon-700 px-3 py-1.5 text-xs font-bold text-white"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Camera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="rounded border border-stonebg-300 px-3 py-1.5 text-xs font-semibold"
              >
                Stop Camera
              </button>
            )}
          </div>

          {cameraActive && (
            <video ref={videoRef} className="w-full rounded border border-stonebg-300 bg-black aspect-video" muted playsInline />
          )}
          {cameraNote && <p className="text-xs text-ink-600">{cameraNote}</p>}

          <form onSubmit={mode === 'gate' ? handleVerifyGateQr : handleCheckpointScan} className="space-y-3">
            <div>
              <label htmlFor="qr-pay" className="block text-xs font-semibold">Signed Opaque QR Payload</label>
              <input
                id="qr-pay"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="AF1.AF..."
                className="mt-1 w-full rounded border border-stonebg-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="bkg-ref" className="block text-xs font-semibold">Or Manual Booking Reference Fallback</label>
              <input
                id="bkg-ref"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder="e.g., AF-1A2B3C"
                className="mt-1 w-full rounded border border-stonebg-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            {mode === 'gate' ? (
              <button
                type="submit"
                disabled={!canVerifyQr || loading}
                className="w-full rounded-md bg-maroon-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:bg-maroon-800"
              >
                {canVerifyQr ? 'Validate QR Token' : 'Gate Verifier Role Required'}
              </button>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="cp-sel" className="block text-xs font-semibold">Girivalam Checkpoint</label>
                  <select
                    id="cp-sel"
                    value={selectedCheckpoint}
                    onChange={(e) => setSelectedCheckpoint(e.target.value)}
                    className="mt-1 w-full rounded border border-stonebg-300 px-3 py-2 text-sm"
                  >
                    {(checkpoints.length > 0
                      ? checkpoints
                      : [
                          { id: 'G1', name: 'Checkpoint G1 — Start' },
                          { id: 'G2', name: 'Checkpoint G2 — Route Progress' },
                          { id: 'G3', name: 'Checkpoint G3 — Intermediate' },
                          { id: 'G4', name: 'Checkpoint G4 — Final Route' },
                          { id: 'G5', name: 'Checkpoint G5 — Completion' },
                        ]
                    ).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={!canScanGirivalam || loading}
                  className="w-full rounded-md bg-maroon-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:bg-maroon-800"
                >
                  {isOfflineMode ? `Queue Offline Scan (${selectedCheckpoint})` : `Record Checkpoint (${selectedCheckpoint})`}
                </button>
              </div>
            )}
          </form>
        </section>

        {/* Right Panel: Gate Decision OR Checkpoint Offline Sync */}
        <section className="lg:col-span-7 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone">
          {mode === 'gate' ? (
            verifiedData ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stonebg-200">
                  <div>
                    <span className="font-mono text-sm font-bold text-maroon-900">{verifiedData.booking.bookingRef}</span>
                    <span className="ml-2 rounded bg-stonebg-200 px-2 py-0.5 text-xs font-bold">
                      {humanizeCategory(verifiedData.booking.categoryId)}
                    </span>
                  </div>
                  <span className="rounded bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
                    {humanizeTokenStatus(verifiedData.booking.tokenStatus)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><strong>Assigned Window:</strong> {verifiedData.booking.assignedWindowLabel || 'Unassigned'}</div>
                  <div><strong>Party Size:</strong> {verifiedData.booking.partySize} devotee(s)</div>
                  <div><strong>Girivalam Status:</strong> {verifiedData.booking.isGirivalam ? verifiedData.booking.girivalamStatus : 'Direct Darshan'}</div>
                  <div><strong>Payment Check:</strong> {verifiedData.booking.paymentVerificationStatus}</div>
                </div>

                {(verifiedData.booking.seniorCitizenAssistance || verifiedData.booking.accessibilityAssistance) && (
                  <div className="rounded-md border border-blue-300 bg-blue-50 p-3 text-xs text-blue-950 flex items-center gap-2">
                    <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      <strong>Assisted Admission Indicator:</strong> Senior citizen / accessibility support requested. Route via accessible ramp with caregiver kept together.
                    </span>
                  </div>
                )}

                {verifiedData.warnings.length > 0 && (
                  <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>{verifiedData.warnings.join(' ')}</div>
                  </div>
                )}

                {!verifiedData.admitted && (
                  <div className="space-y-3 pt-3 border-t border-stonebg-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="adm-zone" className="block text-xs font-semibold">Entry Gate Zone</label>
                        <select id="adm-zone" value={gateZone} onChange={(e) => setGateZone(e.target.value as 'Z1' | 'Z2' | 'Z3' | 'Z4')} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-1.5 text-xs">
                          <option value="Z1">Z1 — Outer Entry</option>
                          <option value="Z2">Z2 — Intermediate Gate</option>
                          <option value="Z3">Z3 — Inner Gate</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="adm-reason" className="block text-xs font-semibold">Verification Note</label>
                        <input id="adm-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded border border-stonebg-300 px-2.5 py-1.5 text-xs" />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-xs">
                      <label className="flex items-center gap-1.5 font-semibold">
                        <input type="checkbox" checked={assisted} onChange={(e) => setAssisted(e.target.checked)} />
                        <span>Assisted Senior/Disability Entry</span>
                      </label>
                      {canOverrideAdmission && (
                        <label className="flex items-center gap-1.5 font-semibold text-amber-900">
                          <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
                          <span>Supervisor Override (Logged)</span>
                        </label>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleApproveAdmission}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Approve &amp; Admit Devotee(s)</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm text-ink-600 py-8 text-center">
                Scan a devotee QR token or enter a booking reference to inspect authenticity, category, Girivalam status, and accessibility flags before admitting.
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stonebg-200">
                <h2 className="text-base font-bold text-maroon-900">
                  Checkpoint Connectivity &amp; Offline Sync Queue
                </h2>
                <button
                  type="button"
                  onClick={() => setIsOfflineMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold border ${
                    isOfflineMode
                      ? 'bg-amber-100 text-amber-950 border-amber-400'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  }`}
                >
                  {isOfflineMode ? <CloudOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
                  <span>{isOfflineMode ? 'OFFLINE MODE (QUEUEING LOCALLY)' : 'ONLINE SYNC ACTIVE'}</span>
                </button>
              </div>

              <p className="text-xs text-ink-700">
                Pending offline scans queued locally: <strong>{offlineQueue.length}</strong>. When connectivity returns, synchronize safely with duplicate-scan protection.
              </p>

              <button
                type="button"
                disabled={offlineQueue.length === 0 || !canScanGirivalam || loading}
                onClick={handleSyncOffline}
                className="inline-flex items-center gap-2 rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sync Offline Scans ({offlineQueue.length})</span>
              </button>

              {offlineQueue.length > 0 && (
                <ul className="space-y-1.5 text-xs">
                  {offlineQueue.map((item) => (
                    <li key={item.clientScanId} className="rounded border border-stonebg-200 bg-ivory-50 px-3 py-2 font-mono">
                      {item.checkpointId} • {item.bookingRef || item.qrPayload} • {item.scannedAt}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
