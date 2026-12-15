import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

// מסך ניהול אחד: ארבע לשוניות במקום ארבעה מסכים נפרדים. למנהל מערכת בלבד (RoleGuard ב-App).
const OwnerHub = lazy(() => import('./OwnerHub'));
const AdminPanel = lazy(() => import('./AdminPanel'));
const SuperAdminPanel = lazy(() => import('./SuperAdminPanel'));
const QaEnginePanel = lazy(() => import('../components/admin/QaEnginePanel'));
const RoleRequestsPanel = lazy(() => import('../components/admin/RoleRequestsPanel'));

export const ADMIN_TABS = [
  { id: 'overview', label: 'סקירה', Component: OwnerHub },
  { id: 'manage', label: 'ניהול', Component: AdminPanel },
  { id: 'roles', label: 'בקשות תפקיד', Component: RoleRequestsPanel },
  { id: 'onboarding', label: 'קליטת מועדונים ואזור מסוכן', Component: SuperAdminPanel },
  { id: 'qa', label: 'בדיקות איכות', Component: QaEnginePanel },
];

export default function AdminHub() {
  const [params, setParams] = useSearchParams();
  const active = ADMIN_TABS.find((tab) => tab.id === params.get('tab')) || ADMIN_TABS[0];
  const Active = active.Component;

  return (
    <div className="min-h-screen bg-surface" dir="rtl">
      <nav className="sticky top-0 z-40 bg-elite-navy border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setParams({ tab: tab.id })}
              className={`px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                tab.id === active.id
                  ? 'border-brand text-brand'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>
      <Suspense fallback={<div className="flex justify-center py-16"><Loader2 className="animate-spin text-brand" /></div>}>
        <Active />
      </Suspense>
    </div>
  );
}
