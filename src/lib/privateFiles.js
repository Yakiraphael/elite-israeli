import { base44 } from '@/api/base44Client';

/**
 * Sensitive documents are stored privately: the upload returns a file reference
 * (file_uri), never a public URL. A link is minted on demand, for 5 minutes,
 * only after the server re-reads the record under the caller's own permissions.
 */

export async function uploadPrivateFile(file) {
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  return file_uri;
}

/** Returns a short-lived link, or null when the caller may not see the file. */
export async function getFileLink({ entity, recordId, field, index }) {
  try {
    const response = await base44.functions.invoke('get-file-link', {
      entity,
      record_id: recordId,
      field,
      index,
    });
    const payload = response.data || {};
    return payload.url || null;
  } catch {
    return null;
  }
}

/**
 * For a file that was just uploaded and is not saved on a record yet
 * (form previews): mints a link straight from the reference the uploader holds.
 */
export async function openUploadedFile(fileUri) {
  if (!fileUri) return null;
  if (/^https?:\/\//i.test(fileUri)) { window.open(fileUri, '_blank', 'noopener,noreferrer'); return fileUri; }
  const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 300 });
  if (signed_url) window.open(signed_url, '_blank', 'noopener,noreferrer');
  return signed_url;
}

/** Opens the file in a new tab. */
export async function openPrivateFile({ entity, recordId, field, index }) {
  const url = await getFileLink({ entity, recordId, field, index });
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
  return url;
}