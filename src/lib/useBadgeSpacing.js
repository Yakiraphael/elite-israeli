import { useEffect } from 'react';

// The hosting platform adds a fixed "Edit with Base44" badge at the bottom right.
// While it is on the page, mark <html> so mobile layouts leave room for it
// (see .has-b44-badge in index.css). The badge itself is left untouched.
export default function useBadgeSpacing() {
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => root.classList.toggle('has-b44-badge', !!document.getElementById('base44-edit-badge'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true });
    return () => { observer.disconnect(); root.classList.remove('has-b44-badge'); };
  }, []);
}
