import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// ============================================================
// approve-role-request — a system admin approves or rejects a user's role request.
//
// Users cannot set their own role. They send a RoleChangeRequest, and only an
// admin can turn it into a real role through this function. The admin role itself
// is never granted here.
//
// body: { request_id, decision: 'approve' | 'reject', admin_notes?, club_id? }
// club_id is required when approving a coach or a director, so club staff are
// always linked to their club (stored as the user's club_id).
// ============================================================

const GRANTABLE = new Set(['player', 'parent', 'coach', 'club_scout', 'director']);
const NEEDS_CLUB = new Set(['coach', 'director']);

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const requestId = body.request_id ? String(body.request_id) : '';
    const decision = body.decision === 'approve' ? 'approve' : body.decision === 'reject' ? 'reject' : '';
    const notes = typeof body.admin_notes === 'string' ? body.admin_notes.slice(0, 500) : '';
    if (!requestId || !decision) return Response.json({ error: 'request_id and decision are required' }, { status: 400 });

    const request = await base44.asServiceRole.entities.RoleChangeRequest.get(requestId).catch(() => null);
    if (!request) return Response.json({ error: 'Request not found' }, { status: 404 });
    if (request.status !== 'ממתין') return Response.json({ error: 'Request already handled' }, { status: 409 });

    if (decision === 'approve') {
      const role = String(request.requested_role || '');
      if (!GRANTABLE.has(role)) return Response.json({ error: 'This role cannot be granted here' }, { status: 400 });
      const target = await base44.asServiceRole.entities.User.get(String(request.user_id)).catch(() => null);
      if (!target) return Response.json({ error: 'User not found' }, { status: 404 });
      if (target.role === 'admin') return Response.json({ error: 'Admin accounts are not changed here' }, { status: 400 });
      const update: Record<string, string> = { role };
      if (NEEDS_CLUB.has(role)) {
        const clubId = body.club_id ? String(body.club_id) : '';
        if (!clubId) return Response.json({ error: 'club_id is required for this role' }, { status: 400 });
        const club = await base44.asServiceRole.entities.Club.get(clubId).catch(() => null);
        if (!club) return Response.json({ error: 'Club not found' }, { status: 404 });
        update.club_id = clubId;
      }
      await base44.asServiceRole.entities.User.update(target.id, update);
    }

    await base44.asServiceRole.entities.RoleChangeRequest.update(requestId, {
      status: decision === 'approve' ? 'אושר' : 'נדחה',
      admin_notes: notes || (decision === 'approve' ? `אושר על ידי ${caller.email}` : `נדחה על ידי ${caller.email}`),
    });

    await base44.asServiceRole.entities.AuditLog.create({
      actor_id: caller.id,
      actor_name: caller.full_name || caller.email || 'admin',
      actor_role: caller.role,
      action: 'status_change',
      details: `Role request ${requestId}: ${decision} (${request.requested_role})`,
    }).catch(() => null);

    return Response.json({ ok: true, decision });
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Server error' }, { status: 500 });
  }
}
