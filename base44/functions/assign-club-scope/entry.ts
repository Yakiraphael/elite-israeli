import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// One way to read a staff member's club: top level or under data.
const clubOf = (u: any): string | null => u?.club_id || u?.data?.club_id || null;


// ============================================================
// assign-club-scope — stamps club_id on club-scoped records on the server.
//
// The browser never chooses a club_id: this function reads it from the Team or
// the Player (PlayerRegistration / Player) the record belongs to. Only an admin
// may move an existing record to a different club.
//
// action: 'create' (default) — create a club-scoped record with the resolved club
// action: 'stamp'            — set club_id on an existing record
// ============================================================

const ALLOWED = new Set([
  'PlayerRegistration', 'PlayerCaseNote', 'TeamReport', 'BehaviorLog',
  'MentalAssessment', 'PhysioAssessment', 'Player', 'Contract', 'TransferProposal',
]);
const STAFF = new Set(['admin', 'director', 'coach']);

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const entity = body.entity;
    if (!ALLOWED.has(entity)) return Response.json({ error: 'Invalid entity' }, { status: 400 });

    const action = body.action === 'stamp' ? 'stamp' : 'create';
    const isAdmin = user.role === 'admin';
    const myClub = clubOf(user);

    // ---- resolve the owning club from the team, then the player ----
    let clubId: string | null = null;
    if (body.team_id) {
      const team = await base44.asServiceRole.entities.Team.get(String(body.team_id)).catch(() => null);
      if (team?.club_id) clubId = team.club_id;
    }
    if (!clubId && body.player_id) {
      const pid = String(body.player_id);
      const reg = await base44.asServiceRole.entities.PlayerRegistration.get(pid).catch(() => null);
      if (reg?.club_id) clubId = reg.club_id;
      if (!clubId) {
        const player = await base44.asServiceRole.entities.Player.get(pid).catch(() => null);
        if (player?.club_id) clubId = player.club_id;
      }
    }
    if (!clubId) clubId = myClub;
    if (!clubId) return Response.json({ error: 'No club could be determined for this record' }, { status: 400 });

    // ---- stamp an existing record ----
    if (action === 'stamp') {
      const recordId = body.record_id;
      if (!recordId) return Response.json({ error: 'record_id is required' }, { status: 400 });

      const existing = await base44.asServiceRole.entities[entity].get(String(recordId)).catch(() => null);
      if (!existing) return Response.json({ error: 'Record not found' }, { status: 404 });

      const currentClub = existing.club_id || null;
      if (!isAdmin) {
        if (clubId !== myClub) return Response.json({ error: 'Forbidden — club mismatch' }, { status: 403 });
        if (currentClub && currentClub !== myClub) {
          return Response.json({ error: 'Forbidden — only an admin can move a record to another club' }, { status: 403 });
        }
        if (existing.created_by_id && existing.created_by_id !== user.id) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
      }

      const updated = await base44.asServiceRole.entities[entity].update(String(recordId), { club_id: clubId });
      return Response.json({ record: updated, club_id: clubId });
    }

    // ---- create a club-scoped record ----
    if (!STAFF.has(user.role)) {
      return Response.json({ error: 'Forbidden — club-scoped records are created by club staff' }, { status: 403 });
    }
    if (!isAdmin && clubId !== myClub) {
      return Response.json({ error: 'Forbidden — you can only create records for your own club' }, { status: 403 });
    }

    const data = (body.data && typeof body.data === 'object') ? body.data : {};
    // club_id is always the resolved one — any value sent by the browser is ignored.
    const created = await base44.asServiceRole.entities[entity].create({ ...data, club_id: clubId });

    return Response.json({ record: created, club_id: clubId });
  } catch (error) {
    console.error('assign-club-scope error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}