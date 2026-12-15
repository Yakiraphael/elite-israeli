import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// One way to read a staff member's club: top level or under data.
const clubOf = (u: any): string | null => u?.club_id || u?.data?.club_id || null;


// ============================================================
// save-scout-notes — lets a club scout (and staff) save the three scouting
// fields on a player registration, and nothing else.
//
// The record is read with the CALLER's own permissions first, so RLS decides
// whether this user may see the player at all (a scout sees only their club).
// Only then are the scouting fields written, with the service role, which is
// the only way a scout can write them under the field-level locks.
//
// input: { player_id, scout_rating?, scout_pipeline_status?, scout_log? }
// ============================================================

const ROLES = new Set(['admin', 'director', 'coach', 'club_scout']);
const PIPELINE = new Set(['Watchlist', 'Trial', 'Promotion Ready', 'Archived']);
const MAX_LOG = 10000;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ROLES.has(user.role)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const playerId = typeof body.player_id === 'string' ? body.player_id : '';
    if (!playerId) return Response.json({ error: 'נדרש player_id' }, { status: 400 });

    // Caller-scoped read: fails or returns nothing if RLS hides the record.
    const record = await base44.entities.PlayerRegistration.get(playerId).catch(() => null);
    if (!record) return Response.json({ error: 'השחקן לא נמצא או שאין הרשאה' }, { status: 404 });
    if (user.role !== 'admin' && (!clubOf(user) || record.club_id !== clubOf(user))) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const patch: Record<string, unknown> = {};
    if ('scout_rating' in body) {
      const r = body.scout_rating;
      if (r === null || r === '') patch.scout_rating = null;
      else {
        const n = Number(r);
        if (!Number.isFinite(n) || n < 1 || n > 10) {
          return Response.json({ error: 'הדירוג חייב להיות בין 1 ל-10' }, { status: 400 });
        }
        patch.scout_rating = n;
      }
    }
    if ('scout_pipeline_status' in body) {
      if (!PIPELINE.has(body.scout_pipeline_status)) {
        return Response.json({ error: 'סטטוס מעקב לא תקין' }, { status: 400 });
      }
      patch.scout_pipeline_status = body.scout_pipeline_status;
    }
    if ('scout_log' in body) {
      const log = typeof body.scout_log === 'string' ? body.scout_log : '';
      if (log.length > MAX_LOG) return Response.json({ error: 'יומן המעקב ארוך מדי' }, { status: 400 });
      patch.scout_log = log;
    }
    if (Object.keys(patch).length === 0) {
      return Response.json({ error: 'אין שדות לשמירה' }, { status: 400 });
    }

    const updated = await base44.asServiceRole.entities.PlayerRegistration.update(playerId, patch);
    return Response.json({
      ok: true,
      scout_rating: updated?.scout_rating ?? patch.scout_rating ?? null,
      scout_pipeline_status: updated?.scout_pipeline_status ?? patch.scout_pipeline_status,
      scout_log: updated?.scout_log ?? patch.scout_log,
    });
  } catch (error) {
    return Response.json({ error: error?.message || 'Server error' }, { status: 500 });
  }
}
