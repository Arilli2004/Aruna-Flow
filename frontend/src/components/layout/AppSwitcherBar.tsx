import { NavLink, useLocation } from 'react-router-dom';
import { Activity, FlaskConical, Globe2, Smartphone } from 'lucide-react';

const PLATFORM_APPS = [
  { to: '/', label: 'Public Presentation', icon: Globe2, publicMatch: true },
  { to: '/admin', label: 'Operations (/admin)', icon: Activity, publicMatch: false },
  { to: '/admin/verification', label: 'QR Gate (/admin/verification)', icon: Activity, publicMatch: false },
  { to: '/devotee', label: 'Devotee Portal (/devotee)', icon: Smartphone, publicMatch: false },
  { to: '/devotee/login', label: 'Devotee Login', icon: Smartphone, publicMatch: false },
  { to: '/admin/login', label: 'Staff Login', icon: Activity, publicMatch: false },
  { to: '/simulation', label: 'Simulation Lab (/simulation)', icon: FlaskConical, publicMatch: false },
];

export function AppSwitcherBar() {
  const location = useLocation();
  const isAppRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/devotee') ||
    location.pathname.startsWith('/simulation');

  return (
    <div className="no-print bg-maroon-900 text-ivory-50 border-b border-gold-500/30">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gold-200">
          ARUNA FLOW Platform Interfaces
        </span>
        <nav aria-label="Platform module switcher" className="flex flex-wrap items-center gap-1.5">
          {PLATFORM_APPS.map((app) => {
            const Icon = app.icon;
            const active = app.publicMatch
              ? !isAppRoute
              : app.to === '/admin'
              ? location.pathname === '/admin'
              : app.to === '/devotee'
              ? location.pathname === '/devotee'
              : location.pathname.startsWith(app.to);
            return (
              <NavLink
                key={app.to}
                to={app.to}
                className={`focus-on-dark inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-gold-500 text-maroon-950'
                    : 'bg-maroon-950/60 text-ivory-100 hover:bg-maroon-800 border border-gold-500/25'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{app.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
