import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { advancedApi } from '../../services/advancedApi';
import { ApiError } from '../../services/api';
import type { AdvancedAuditEntry, StaffAccountRecord } from '../../types/advanced';

const ROLES = [
  'TEMPLE_ADMIN',
  'REGISTRATION_CLERK',
  'GATE_VERIFIER',
  'GIRIVALAM_OFFICER',
  'QUEUE_SUPERVISOR',
  'POLICE_SAFETY_OFFICER',
  'EMERGENCY_SUPERVISOR',
  'GOV_REVIEWER',
];

export function AdminStaffPanel({
  token,
  canManageStaff,
}: {
  token: string;
  canManageStaff: boolean;
}) {
  const [staff, setStaff] = useState<StaffAccountRecord[]>([]);
  const [logs, setLogs] = useState<AdvancedAuditEntry[]>([]);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleId, setRoleId] = useState('GATE_VERIFIER');
  const [checkpoint, setCheckpoint] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    if (canManageStaff) {
      await advancedApi.getStaffList(token).then(setStaff).catch(() => {});
    }
    await advancedApi.getAdvancedAuditLogs(token).then(setLogs).catch(() => {});
  };

  useEffect(() => {
    void load();
  }, [canManageStaff]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await advancedApi.createStaff(
        {
          username: username.trim(),
          displayName: displayName.trim(),
          roleId,
          assignedCheckpointId: checkpoint.trim() || undefined,
          password,
        },
        token
      );
      setUsername('');
      setDisplayName('');
      setPassword('');
      setMsg('Staff account created and logged in audit trail.');
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Unable to create staff account');
    }
  };

  const toggleActive = async (item: StaffAccountRecord) => {
    try {
      await advancedApi.updateStaff(item.id, { isActive: !item.isActive }, token);
      await load();
    } catch {
      // handled
    }
  };

  return (
    <div className="space-y-6">
      {canManageStaff ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreate} className="lg:col-span-4 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone space-y-3 h-fit">
            <h2 className="text-base font-bold text-maroon-900 flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-maroon-700" aria-hidden="true" />
              <span>Create Staff Account</span>
            </h2>
            {msg && <p className="text-xs font-semibold text-maroon-800">{msg}</p>}
            <input required placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full rounded border border-stonebg-300 px-3 py-2 text-xs" />
            <input required placeholder="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded border border-stonebg-300 px-3 py-2 text-xs" />
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className="w-full rounded border border-stonebg-300 px-3 py-2 text-xs">
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <input placeholder="Checkpoint ID (optional, e.g. G2 or Z1)" value={checkpoint} onChange={(e) => setCheckpoint(e.target.value)} className="w-full rounded border border-stonebg-300 px-3 py-2 text-xs" />
            <input required minLength={6} type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded border border-stonebg-300 px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-md bg-maroon-700 px-4 py-2 text-xs font-bold text-white hover:bg-maroon-800">
              Create Staff User
            </button>
          </form>

          <div className="lg:col-span-8 rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone overflow-x-auto">
            <h3 className="text-base font-bold text-maroon-900 mb-3">Authorized Staff Directory</h3>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stonebg-200 text-maroon-900 border-b border-stonebg-300">
                  <th className="p-2 font-bold">Username</th>
                  <th className="p-2 font-bold">Role</th>
                  <th className="p-2 font-bold">Checkpoint</th>
                  <th className="p-2 font-bold">Status</th>
                  <th className="p-2 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stonebg-200">
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td className="p-2 font-semibold">{s.username}</td>
                    <td className="p-2 font-mono text-[11px]">{s.roleId}</td>
                    <td className="p-2">{s.assignedCheckpointId || '—'}</td>
                    <td className="p-2 font-bold">{s.isActive ? 'ACTIVE' : 'DISABLED'}</td>
                    <td className="p-2">
                      <button
                        type="button"
                        onClick={() => void toggleActive(s)}
                        className="rounded border border-stonebg-300 px-2 py-1 text-[11px] font-semibold hover:bg-ivory-50"
                      >
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-stonebg-300 bg-stonebg-100 p-4 text-xs text-ink-700">
          Staff account provisioning is restricted to Temple Administrators.
        </div>
      )}

      <div className="rounded-lg border border-stonebg-300 bg-white p-5 shadow-stone overflow-x-auto">
        <h3 className="text-sm font-bold text-maroon-900 mb-3">Security &amp; Verification Audit Logs</h3>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-stonebg-200 text-maroon-900 border-b border-stonebg-300">
              <th className="p-2 font-bold">Time</th>
              <th className="p-2 font-bold">Actor</th>
              <th className="p-2 font-bold">Event</th>
              <th className="p-2 font-bold">Outcome</th>
              <th className="p-2 font-bold">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stonebg-200">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-2 tabular-nums">{new Date(l.createdAt).toLocaleTimeString()}</td>
                <td className="p-2 font-semibold">{l.actorUsername} ({l.actorRole})</td>
                <td className="p-2 font-mono text-[11px]">{l.eventType}</td>
                <td className="p-2 font-bold">{l.outcome}</td>
                <td className="p-2">{l.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
