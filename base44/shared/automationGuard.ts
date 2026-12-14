// Shared guard for functions that run on a schedule or from an entity automation.
// They are reachable by anyone who knows the URL, so every call must prove it
// comes from the platform's own runner (admin/service identity) or carry the
// app's automation secret.
export async function requireAutomationOrAdmin(req, base44) {
  const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
  if (user && user.role === 'admin') return { ok: true, user };

  const secret = Deno.env.get('AUTOMATION_SECRET');
  if (secret) {
    const provided = req.headers.get('x-automation-secret');
    if (provided && provided === secret) return { ok: true, user: null };
  }

  return { ok: false, user };
}