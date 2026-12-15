import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import BackButton from '../components/BackButton';
import PlayerRegistrationForm from '../components/registration/PlayerRegistrationForm';
import PlayerProfileView from '../components/player/PlayerProfileView';

const LOGO_URL = 'https://media.base44.com/images/public/user_699769932baa8921e5e16ee9/d4c51af10_OfficialLogo-noBG.png';

export default function PlayerProfile({ registerOnly = false }) {
  const [savedPlayer, setSavedPlayer] = useState(null);
  const playerId = registerOnly ? null : new URLSearchParams(window.location.search).get('id');

  const { data: events = [] } = useQuery({
    queryKey: ['team-events'],
    queryFn: () => base44.entities.TeamEvent.filter({ is_active: true }, 'date_start', 20),
  });

  const { data: directPlayer, isLoading: loadingDirect, isError: directError } = useQuery({
    queryKey: ['player-by-id', playerId],
    queryFn: () => base44.entities.PlayerRegistration.get(playerId),
    enabled: !!playerId,
    retry: false,
  });

  if (playerId) {
    if (!loadingDirect && (directError || !directPlayer)) {
      return (
        <div className="min-h-screen bg-[#0D1B2A] flex flex-col items-center justify-center gap-4 px-6 text-center" dir="rtl">
          <p className="text-white font-bold text-lg">פרופיל השחקן לא נמצא</p>
          <p className="text-white/60 text-sm max-w-sm">ייתכן שהקישור שגוי, שהפרופיל הוסר או שאין לך הרשאה לצפות בו.</p>
          <a href="/" className="min-h-[44px] px-5 rounded-xl bg-elite-gold text-elite-navy font-black text-sm flex items-center">חזרה למסך הראשי</a>
        </div>
      );
    }
    if (loadingDirect) {
      return (
        <div className="min-h-screen bg-[#0D1B2A] flex items-center justify-center" dir="rtl">
          <div className="w-8 h-8 border-4 border-white/10 border-t-elite-gold rounded-full animate-spin" />
        </div>
      );
    }
    return <PlayerProfileView player={directPlayer} events={events} />;
  }

  if (savedPlayer) {
    return <PlayerProfileView player={savedPlayer} events={events} />;
  }

  return (
    <div className="min-h-screen bg-[#0D1B2A]" dir="rtl">
      <div className="border-b border-white/10 py-4 px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <BackButton label="חזרה לכניסה" fallback="/transfer-portal" className="flex items-center gap-2 text-elite-gold hover:text-amber-300 transition-colors text-sm font-bold touch-44" />
          <img src={LOGO_URL} alt="עילית ישראלית" className="h-10" />
        </div>
      </div>
      <PlayerRegistrationForm onSuccess={setSavedPlayer} />
    </div>
  );
}