// One way to read a staff member's club everywhere in the app.
// Base44 may return custom user fields at the top level or under `data`.
export function getUserClubId(user) {
  return user?.club_id || user?.data?.club_id || null;
}
