import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { openPrivateFile } from '@/lib/privateFiles';

/**
 * Opens a private document through a short-lived signed link.
 * The server re-reads the record under the viewer's own permissions, so only
 * people allowed to see the record get a link.
 */
export default function PrivateFileLink({ entity, recordId, field, index, className, children, title }) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);
    await openPrivateFile({ entity, recordId, field, index });
    setLoading(false);
  };

  return (
    <button type="button" onClick={handleClick} disabled={loading} title={title} className={className}>
      {loading ? <Loader2 size={12} className="animate-spin" /> : children}
    </button>
  );
}