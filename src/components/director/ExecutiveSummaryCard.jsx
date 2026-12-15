import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Sparkles, Loader2 } from 'lucide-react';

export default function ExecutiveSummaryCard({ player, contracts, latestMental }) {
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    const response = await base44.functions.invoke('executive-summary', { player_id: player.id });
    setSummary(response.data?.summary || '');
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-l from-elite-gold/10 to-transparent border border-elite-gold/30 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-elite-gold text-xs font-bold uppercase tracking-widest flex items-center gap-2"><Sparkles size={13} /> תקציר מנהלים (AI)</h4>
        <button onClick={generate} disabled={loading}
          className="flex items-center gap-1.5 bg-elite-gold text-[#0D1B2A] font-black text-[11px] px-3 py-1.5 rounded-sm hover:bg-amber-400 transition-colors disabled:opacity-50">
          {loading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} {summary ? 'רענן' : 'צור דוח'}
        </button>
      </div>
      {summary ? (
        <p className="text-white text-sm leading-relaxed">{summary}</p>
      ) : (
        <p className="text-white/30 text-xs">לחץ "צור דוח" לקבלת תקציר מנהלים אוטומטי המבוסס על נתוני השחקן</p>
      )}
    </div>
  );
}