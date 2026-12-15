import { base44 } from '@/api/base44Client';

/**
 * createClubRecord — creates a club-scoped record through the server, which
 * resolves club_id from the team/player and stamps it. The browser never picks
 * a club_id, so a user cannot place a record in another club.
 *
 * Server function: assign-club-scope (validates role + club, writes club_id).
 */
export async function createClubRecord({ entity, data, teamId, playerId }) {
  const response = await base44.functions.invoke('assign-club-scope', {
    action: 'create',
    entity,
    data,
    team_id: teamId || undefined,
    player_id: playerId || undefined,
  });
  const payload = response.data || {};
  if (payload.error) throw new Error(payload.error);
  return payload.record;
}

/**
 * stampClubScope — sets club_id on a record that was created without one.
 * Only an admin can move a record to a different club (enforced on the server).
 */
export async function stampClubScope({ entity, recordId, teamId, playerId }) {
  const response = await base44.functions.invoke('assign-club-scope', {
    action: 'stamp',
    entity,
    record_id: recordId,
    team_id: teamId || undefined,
    player_id: playerId || undefined,
  });
  const payload = response.data || {};
  if (payload.error) throw new Error(payload.error);
  return payload.record;
}
// One way to read a staff member's club everywhere in the app.
// Base44 may return custom user fields at the top level or under `data`.
export function getUserClubId(user) {
  return user?.club_id || user?.data?.club_id || null;
}
