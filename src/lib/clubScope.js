import { base44 } from '@/api/base44Client';

/**
 * resolveClubId — stamps the owning club on a new record so club-scoped RLS
 * (data.club_id === user.data.club_id) keeps working for the people who
 * created it. Order: team → club, else player → club, else the signed-in
 * user's own club. Returns null when none can be determined.
 */
export async function resolveClubId({ teamId, teamName, playerId } = {}) {
  try {
    if (teamId) {
      const team = await base44.entities.Team.get(teamId);
      if (team?.club_id) return team.club_id;
    }
    if (teamName) {
      const found = await base44.entities.Team.filter({ name: teamName }, '-created_date', 1);
      const list = Array.isArray(found) ? found : found?.items || [];
      if (list[0]?.club_id) return list[0].club_id;
    }
    if (playerId) {
      const player = await base44.entities.PlayerRegistration.get(playerId);
      if (player?.club_id) return player.club_id;
    }
    const me = await base44.auth.me();
    return me?.data?.club_id || null;
  } catch {
    return null;
  }
}