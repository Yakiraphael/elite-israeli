import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Narrow translation endpoint for user-entered sports content (team names, notes, stadiums).
// Signed-in users only — prevents anonymous burn of integration credits.
const TARGETS = { en: 'English', ar: 'Modern Standard Arabic', he: 'Hebrew' };
const MAX_LEN = 600;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { text, target } = await req.json().catch(() => ({}));
    if (typeof text !== 'string' || !text.trim()) return Response.json({ error: 'text is required' }, { status: 400 });
    if (text.length > MAX_LEN) return Response.json({ error: 'text is too long' }, { status: 400 });
    const targetName = TARGETS[target];
    if (!targetName) return Response.json({ error: 'Unsupported target language' }, { status: 400 });

    const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Translate the following sports-management text to ${targetName}. Return ONLY the translation, no explanation or quotes:\n\n${text}`,
    });

    const translation = typeof response === 'string' ? response : (response?.text || '');
    return Response.json({ translation });
  } catch (error) {
    console.error('translate-text error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}