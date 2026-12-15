import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// ============================================================
// get-file-link — mints a short-lived signed URL for a private file.
//
// The caller never sends a raw file reference. It sends which record and which
// field it wants, the record is read with the CALLER's own permissions (so RLS
// decides), and only then is a link minted. A user who cannot read the record
// cannot obtain a link to its file.
//
// input: { entity, record_id, field, index? }
//   field = a string field name (e.g. 'medical_certificate_url')
//         = an array field name with index (e.g. 'documents' + index → documents[i].file_url)
// ============================================================

const ALLOWED = new Set([
  'PlayerRegistration', 'Player', 'Contract', 'TransferProposal', 'TransferDocument',
  'TransferTracker', 'Club', 'ClubUser', 'PhysioAssessment', 'MentalAssessment',
  'PlayerComplianceDoc', 'PlayerEvaluation', 'PlayerRequest',
]);
const EXPIRES_IN = 300; // 5 minutes

function pickFileUri(record, field, index) {
  if (index === undefined || index === null) return record?.[field];
  const list = record?.[field];
  if (!Array.isArray(list)) return null;
  const item = list[Number(index)];
  if (!item) return null;
  return item.file_url || item.file_uri || item.url || null;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const entity = body.entity;
    const recordId = body.record_id;
    const field = body.field;

    if (!ALLOWED.has(entity)) return Response.json({ error: 'Invalid entity' }, { status: 400 });
    if (!recordId || typeof recordId !== 'string') return Response.json({ error: 'record_id is required' }, { status: 400 });
    if (!field || typeof field !== 'string') return Response.json({ error: 'field is required' }, { status: 400 });

    // User-scoped read: RLS decides whether this caller may see the record at all.
    const record = await base44.entities[entity].get(recordId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!record) return Response.json({ error: 'Not found' }, { status: 404 });

    const fileUri = pickFileUri(record, field, body.index);
    if (!fileUri || typeof fileUri !== 'string') return Response.json({ error: 'No file on this record' }, { status: 404 });

    // Only private references are signed here; public URLs are returned as-is.
    if (/^https?:\/\//i.test(fileUri)) return Response.json({ url: fileUri, public: true });

    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
      file_uri: fileUri,
      expires_in: EXPIRES_IN,
    });

    return Response.json({ url: signed_url, expires_in: EXPIRES_IN });
  } catch (error) {
    console.error('get-file-link error:', error?.message || error);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}