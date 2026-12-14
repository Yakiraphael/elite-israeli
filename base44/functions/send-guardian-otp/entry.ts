import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Send the guardian's one-time signature code to the signed-in guardian's own address.
// Recipient comes from the session, never from the payload.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.email) return Response.json({ error: 'No email on the account' }, { status: 400 });

    const { offer_id, code } = await req.json().catch(() => ({}));
    if (!offer_id) return Response.json({ error: 'offer_id is required' }, { status: 400 });
    if (!/^\d{6}$/.test(String(code || ''))) return Response.json({ error: 'A 6-digit code is required' }, { status: 400 });

    // RLS scopes this read: a guardian only reaches proposals addressed to them.
    const offer = await base44.entities.TransferProposal
      .get(offer_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!offer) return Response.json({ error: 'Offer not found' }, { status: 404 });

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: user.email,
      subject: 'קוד אימות (OTP) — חתימת אפוטרופוס על העברת שחקן',
      body: `שלום ${user.full_name || ''},\n\nקוד האימות החד-פעמי לחתימה על העברת ${offer.player_name || 'השחקן'} למועדון ${offer.club_name || ''}:\n\n${code}\n\nהקוד תקף להשלמת החתימה בלבד.\nבברכה,\nפלטפורמת עילית ישראלית`,
      category: 'transactional',
    });

    return Response.json({ sent: true });
  } catch (error) {
    console.error('send-guardian-otp error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}