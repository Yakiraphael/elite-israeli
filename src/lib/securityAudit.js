import { base44 } from '@/api/base44Client';

/**
 * logSecurityEvent — Fire-and-forget security audit logging.
 * Calls the 'log-security-event' backend function which writes to AuditLog
 * as service role (bypassing RLS, since only admins can create AuditLog records
 * directly). This allows non-admin users' unauthorized access attempts to be
 * recorded for intrusion detection.
 *
 * Silently fails — audit logging must never block the user flow or crash the app.
 */
export async function logSecurityEvent(payload = {}) {
  try {
    await base44.functions.invoke('log-security-event', {
      action: payload.action,
      details: payload.details,
      player_id: payload.player_id,
      club_id: payload.club_id,
      terms_version: payload.terms_version,
      consent_fields: payload.consent_fields,
    });
  } catch (e) {
    // Silently swallow — don't expose audit infrastructure to the client
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('Security audit log failed');
    }
  }
}