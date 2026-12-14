import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Executive summary for one player. The server loads the player and composes the prompt,
// so the caller can only ask for a summary of a player it is allowed to read.
const ALLOWED_ROLES = ['admin', 'director', 'coach'];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ALLOWED_ROLES.includes(user.role)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { player_id } = await req.json().catch(() => ({}));
    if (!player_id) return Response.json({ error: 'player_id is required' }, { status: 400 });

    const player = await base44.entities.PlayerRegistration
      .get(player_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });

    const mentalHistory = await base44.entities.MentalAssessment.filter({ player_id }, '-assessment_date', 1);
    const latestMental = mentalHistory[0] || null;

    const prompt = `כתוב תקציר מנהלים קצר (2-3 משפטים בעברית) על שחקן הכדורגל הבא, בסגנון של מנהל מקצועי המסכם לעצמו את המצב:
שם: ${player.full_name}, עמדה: ${player.position}, גיל לפי תאריך לידה: ${player.birth_date || 'לא ידוע'}.
ציון מקצועי כולל: ${player.overall_rating ?? 'אין נתון'}.
תאריך סיום חוזה: ${player.contract_end_date || 'אין חוזה פעיל'}.
פוטנציאל שוק מתויג: ${player.market_potential_tag || 'לא תויג'}.
שווי שוק: ${player.transfermarkt_data?.market_value_current || 'לא ידוע'}.
כרטיסים צהובים בעונה: ${player.yellow_cards_count || 0}.
סטטוס רפואי: ${player.medical_certificate_url ? 'תקין' : 'חסר אישור'}.
ציון מנטלי אחרון: ${latestMental?.mental_score_nlp ?? 'אין נתון'}.
מטרות פיתוח לעונה: ${player.season_development_goals || 'לא הוגדרו'}.
כתוב בסגנון תמציתי כמו: "עידן כהן (17) – ציון מקצועי 8.8, חוזה מסתיים ב-2027, פוטנציאל מכירה גבוה, רמת סיכון רפואי: נמוכה. מומלץ: להחתים על חוזה בוגרים בקרוב."`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({ prompt });
    const summary = typeof result === 'string' ? result : (result?.text || '');

    return Response.json({ summary });
  } catch (error) {
    console.error('executive-summary error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}