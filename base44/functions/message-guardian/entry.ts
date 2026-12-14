import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Message the guardian (minor) or personal manager (adult) already on file for a player.
// The recipient is always resolved from the player record — never supplied by the caller.
const ALLOWED_ROLES = ['admin', 'director', 'coach'];
const MAX_LEN = 2000;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ALLOWED_ROLES.includes(user.role)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { player_id, message } = await req.json().catch(() => ({}));
    const body = typeof message === 'string' ? message.trim() : '';
    if (!player_id) return Response.json({ error: 'player_id is required' }, { status: 400 });
    if (!body) return Response.json({ error: 'message is required' }, { status: 400 });
    if (body.length > MAX_LEN) return Response.json({ error: 'message is too long' }, { status: 400 });

    const player = await base44.entities.PlayerRegistration
      .get(player_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });

    const to = player.is_adult ? player.manager_email : player.parent_email;
    if (!to) return Response.json({ error: 'No contact address on file' }, { status: 400 });

    await base44.asServiceRole.integrations.Core.SendEmail({
      to,
      subject: `הודעה בנוגע ל${player.full_name} — עילית ישראלית`,
      body,
      category: 'transactional',
    });

    return Response.json({ sent: true });
  } catch (error) {
    console.error('message-guardian error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}