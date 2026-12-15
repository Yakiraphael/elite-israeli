import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Loader2, Check, X, UserCheck, AlertCircle } from 'lucide-react';

const ROLE_LABELS = {
  user: 'בלי תפקיד',
  player: 'שחקן',
  parent: 'הורה / אפוטרופוס',
  coach: 'מאמן',
  club_scout: 'סקאוטר / מועדון',
  director: 'מנהל מקצועי',
  admin: 'מנהל מערכת',
};

const NEEDS_CLUB = ['coach', 'director'];

// בקשות תפקיד: משתמש חדש בוחר תפקיד, ומנהל מערכת מאשר או דוחה כאן. התפקיד עצמו נקבע בצד השרת.
export default function RoleRequestsPanel() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [clubFor, setClubFor] = useState({});

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['role-requests'],
    queryFn: () => base44.entities.RoleChangeRequest.list('-created_date', 100),
  });

  const { data: clubs = [] } = useQuery({
    queryKey: ['role-requests-clubs'],
    queryFn: () => base44.entities.Club.list('club_name', 200),
  });

  const pending = requests.filter((r) => r.status === 'ממתין');
  const handled = requests.filter((r) => r.status !== 'ממתין').slice(0, 20);

  const decide = async (request, decision) => {
    const needsClub = NEEDS_CLUB.includes(request.requested_role);
    if (decision === 'approve' && needsClub && !clubFor[request.id]) {
      setError('לפני אישור מאמן או מנהל מקצועי, בחר את המועדון שלו.');
      return;
    }
    setBusyId(request.id);
    setError('');
    try {
      await base44.functions.invoke('approve-role-request', {
        request_id: request.id,
        decision,
        ...(decision === 'approve' && needsClub ? { club_id: clubFor[request.id] } : {}),
      });
      await queryClient.invalidateQueries({ queryKey: ['role-requests'] });
    } catch (e) {
      console.error(e);
      setError('הפעולה לא הושלמה. רענן את המסך ונסה שוב.');
    }
    setBusyId(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8" dir="rtl">
      <div className="flex items-center gap-2 mb-1">
        <UserCheck size={18} className="text-brand" />
        <h1 className="text-ink font-black text-xl">בקשות תפקיד</h1>
      </div>
      <p className="text-ink-muted text-xs mb-6">משתמש חדש בוחר תפקיד, והגישה לממשק שלו נפתחת רק אחרי אישור כאן.</p>

      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2 text-red-300 text-sm bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" /><span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-brand" /></div>
      ) : pending.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-panel border-hairline text-ink-muted text-sm">אין בקשות שממתינות לאישור.</div>
      ) : (
        <div className="space-y-3">
          {pending.map((r) => (
            <div key={r.id} className="rounded-xl border bg-panel border-hairline p-4 flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-ink font-bold text-sm truncate">{r.user_name || r.user_email || 'משתמש'}</div>
                <div className="text-ink-faint text-xs truncate" dir="ltr">{r.user_email}</div>
                <div className="text-ink-muted text-xs mt-1">
                  מבקש: <span className="font-bold text-brand">{ROLE_LABELS[r.requested_role] || r.requested_role}</span>
                  {' · '}כרגע: {ROLE_LABELS[r.current_role] || r.current_role}
                  {r.created_date ? ` · ${new Date(r.created_date).toLocaleDateString('he-IL')}` : ''}
                </div>
                {r.reason && <div className="text-ink-faint text-xs mt-1">{r.reason}</div>}
                {NEEDS_CLUB.includes(r.requested_role) && (
                  <select
                    aria-label="מועדון"
                    value={clubFor[r.id] || ''}
                    onChange={(e) => setClubFor((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    className="mt-2 w-full md:w-64 min-h-[40px] rounded-lg bg-surface border border-hairline text-ink text-sm px-2"
                  >
                    <option value="">בחר מועדון…</option>
                    {clubs.map((c) => <option key={c.id} value={c.id}>{c.club_name || c.id}</option>)}
                  </select>
                )}
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button type="button" disabled={busyId === r.id} onClick={() => decide(r, 'approve')}
                  className="min-h-[40px] px-4 rounded-lg bg-elite-gold text-elite-navy font-black text-sm flex items-center gap-1.5 disabled:opacity-50">
                  {busyId === r.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} אישור
                </button>
                <button type="button" disabled={busyId === r.id} onClick={() => decide(r, 'reject')}
                  className="min-h-[40px] px-4 rounded-lg border border-hairline-strong text-ink font-bold text-sm flex items-center gap-1.5 hover:bg-surface disabled:opacity-50">
                  <X size={14} /> דחייה
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {handled.length > 0 && (
        <div className="mt-10">
          <h2 className="text-ink font-bold text-sm mb-3">טופלו לאחרונה</h2>
          <div className="space-y-2">
            {handled.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-xs rounded-lg border border-hairline px-3 py-2 text-ink-muted">
                <span className="truncate">{r.user_name || r.user_email} · {ROLE_LABELS[r.requested_role] || r.requested_role}</span>
                <span className={r.status === 'אושר' ? 'text-emerald-400 font-bold' : 'text-red-300 font-bold'}>{r.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
