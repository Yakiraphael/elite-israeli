import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Invite a player to the platform by email. Staff only, one fixed message, one typed address.
const ALLOWED_ROLES = ['admin', 'director', 'coach'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ALLOWED_ROLES.includes(user.role)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { email } = await req.json().catch(() => ({}));
    const to = typeof email === 'string' ? email.trim() : '';
    if (!EMAIL_RE.test(to)) return Response.json({ error: 'Valid email is required' }, { status: 400 });

    const appUrl = (req.headers.get('X-Base44-App-Url') || '').replace(/\/+$/, '');
    if (!appUrl) {
      console.error('invite-player: missing X-Base44-App-Url header');
      return Response.json({ error: 'App URL unavailable' }, { status: 400 });
    }
    const inviteLink = `${appUrl}/transfer-portal`;

    await base44.asServiceRole.integrations.Core.SendEmail({
      to,
      subject: 'הזמנה להצטרפות לפלטפורמת עילית ישראלית',
      body: `שלום,\n\nהוזמנת להצטרף כשחקן/ית לפלטפורמת עילית ישראלית.\nלחץ/י על הקישור הבא כדי להירשם ולהשלים את הפרופיל שלך:\n\n${inviteLink}\n\nבברכה,\nצוות עילית ישראלית`,
      category: 'transactional',
    });

    return Response.json({ sent: true });
  } catch (error) {
    console.error('invite-player error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}