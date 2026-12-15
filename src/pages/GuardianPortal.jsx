import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Loader2, Users, UserPlus } from 'lucide-react';
import ChildOverviewCard from '../components/guardian/ChildOverviewCard';
import BackButton from '../components/BackButton';

const LOGO_URL = 'https://media.base44.com/images/public/user_699769932baa8921e5e16ee9/d4c51af10_OfficialLogo-noBG.png';

export default function GuardianPortal() {
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
      } catch {
        setUser(null);
      }
      setLoadingUser(false);
    })();
  }, []);

  const { data: children = [], isLoading: loadingChildren } = useQuery({
    queryKey: ['guardian-children', user?.email],
    queryFn: async () => {
      const [asGuardian, asManager] = await Promise.all([
        base44.entities.PlayerRegistration.filter({ parent_email: user.email }, '-created_date', 20),
        base44.entities.PlayerRegistration.filter({ manager_email: user.email }, '-created_date', 20),
      ]);
      const merged = [...asGuardian];
      asManager.forEach(p => { if (!merged.some(m => m.id === p.id)) merged.push(p); });
      return merged;
    },
    enabled: !!user?.email,
  });

  const { data: allOffers = [] } = useQuery({
    queryKey: ['guardian-offers', children.map(c => c.elite_id || c.id).join(',')],
    queryFn: async () => {
      // שחקן קטין — הצעות ממתינות לחתימת אפוטרופוס; שחקן בוגר — ממתינות לאישור השחקן עצמו (המנהל רק מנהל משא ומתן).
      const statuses = ['מאושר — ממתין לאפוטרופוס', 'מאושר — ממתין לשחקן (בוגר)'];
      const results = await Promise.all(
        children.map(async (c) => {
          const cols = await Promise.all(
            statuses.map(s => base44.entities.TransferProposal.filter({ player_elite_id: c.elite_id || c.id, status: s }, '-created_date', 20))
          );
          return [...cols[0], ...cols[1]];
        })
      );
      return results;
    },
    enabled: children.length > 0,
  });

  const loading = loadingUser || loadingChildren;

  return (
    <div className="min-h-screen bg-[#0D1B2A]" dir="rtl">
      <div className="border-b border-white/10 py-4 px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <BackButton label="חזרה" fallback="/transfer-portal" className="flex items-center gap-2 text-elite-gold hover:text-amber-300 transition-colors text-sm font-bold" />
          <img src={LOGO_URL} alt="עילית ישראלית" className="h-10" />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8 text-center">
          <div className="w-14 h-14 rounded-full bg-elite-gold/15 border border-elite-gold/40 flex items-center justify-center mx-auto mb-3">
            <Users size={22} className="text-elite-gold" />
          </div>
          <h1 className="text-white text-2xl font-black">פורטל האפוטרופוס / הניהול האישי</h1>
          <p className="text-white/40 text-xs mt-1">מעקב אחר השחקנים המשויכים אליך, מסמכים, חוזים והעברות</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 size={24} className="animate-spin text-elite-gold" /></div>
        ) : children.length === 0 ? (
          <div className="text-center py-16 bg-[#1B263B] border border-white/10 rounded-lg">
            <Users size={26} className="text-white/20 mx-auto mb-3" />
            <p className="text-white/40 text-sm">לא נמצאו שחקנים המשויכים לכתובת המייל שלך.</p>
            <p className="text-white/25 text-xs mt-1">ודא שכתובת המייל שלך תואמת לפרטי ההורה שהוזנו בטופס הרישום של השחקן.</p>
            <Link to="/register-player" className="mt-5 inline-flex items-center gap-2 bg-elite-gold text-[#0D1B2A] font-black text-sm px-5 py-2.5 rounded-lg hover:brightness-110">
              <UserPlus size={16} /> רישום הילד שלי
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {children.map((child, i) => (
              <ChildOverviewCard key={child.id} player={child} pendingOffers={allOffers[i] || []} guardianUser={user} />
            ))}
            <div className="text-center pt-2">
              <Link to="/register-player" className="inline-flex items-center gap-2 text-elite-gold text-xs font-bold hover:text-amber-300">
                <UserPlus size={14} /> רישום ילד נוסף
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}