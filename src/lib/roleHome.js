// המסך הראשי של כל תפקיד. משמש לניתוב אחרי כניסה ולכפתור "למסך שלי" במסך החסימה.
export const ROLE_HOME = {
  admin: '/admin',
  director: '/director',
  coach: '/coach',
  club_scout: '/scouting',
  player: '/player-profile',
  parent: '/guardian-portal',
};

export function homeForRole(role) {
  return ROLE_HOME[role] || '/transfer-portal';
}
