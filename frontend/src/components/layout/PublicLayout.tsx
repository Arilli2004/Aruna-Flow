import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  FlaskConical,
  Globe,
  Globe2,
  Menu,
  QrCode,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { DISCLAIMER_TEXT, NAV_LINKS } from '../../data/publicContent';

const WORKSPACE_TABS = [
  { to: '/', label: { en: 'Proposal & Overview', ta: 'முன்மொழிவு' }, icon: Globe2, match: 'public' },
  { to: '/devotee', label: { en: 'Devotee Services', ta: 'பக்தர் சேவைகள்' }, icon: Smartphone, match: '/devotee' },
  { to: '/simulation', label: { en: 'Crowd Planner', ta: 'கூட்டத் திட்டமிடல்' }, icon: FlaskConical, match: '/simulation' },
  { to: '/admin', label: { en: 'Control Room', ta: 'கட்டுப்பாட்டு அறை' }, icon: Activity, match: '/admin' },
  { to: '/admin/verification', label: { en: 'Gate Check', ta: 'நுழைவு சரிபார்ப்பு' }, icon: QrCode, match: '/admin/verification' },
] as const;

export function PublicLayout({ children }: { children: ReactNode }) {
  const { language, toggleLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isPublicSection =
    !location.pathname.startsWith('/admin') &&
    !location.pathname.startsWith('/devotee') &&
    !location.pathname.startsWith('/simulation');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-ivory-50 text-ink-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-maroon-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      {/* Slim Prototype Authority Notice */}
      <div className="no-print bg-maroon-950 text-ivory-50 border-b border-gold-500/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className={`flex items-center gap-2 text-gold-200 ${language === 'ta' ? 'font-tamil' : ''}`}>
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
            <span>{t(DISCLAIMER_TEXT)}</span>
          </p>
          <div className="flex items-center gap-3">
            <Link
              to="/devotee/login"
              className="focus-on-dark text-[11px] font-medium text-ivory-100/85 hover:text-gold-200 underline-offset-2 hover:underline"
            >
              {language === 'ta' ? 'பக்தர் உள்நுழைவு' : 'Devotee Sign In'}
            </Link>
            <span className="text-gold-500/40" aria-hidden="true">|</span>
            <Link
              to="/admin/login"
              className="focus-on-dark text-[11px] font-medium text-ivory-100/85 hover:text-gold-200 underline-offset-2 hover:underline"
            >
              {language === 'ta' ? 'பணியாளர் உள்நுழைவு' : 'Staff Sign In'}
            </Link>
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={language === 'en' ? 'Switch interface language to Tamil' : 'Switch interface language to English'}
              className="focus-on-dark inline-flex items-center gap-1.5 rounded bg-maroon-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-maroon-700 border border-gold-500/40 transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-gold-200" aria-hidden="true" />
              <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Clean Government Portal Header */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-stonebg-300 shadow-stone">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3 min-w-0 shrink">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-maroon-700 text-gold-200 border border-gold-500/50">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M5 20h14M7 17h10M8 14h8M9.5 11h5M11 8h2M12 5v3" />
                  <rect x="10.5" y="17" width="3" height="3" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="text-base font-bold tracking-tight text-maroon-900 leading-tight truncate">
                  ARUNA FLOW
                </div>
                <div className={`text-[11px] font-medium text-ink-600 leading-tight truncate ${language === 'ta' ? 'font-tamil' : ''}`}>
                  {language === 'ta' ? 'கோவில் தரிசன பாதுகாப்பு தளம்' : 'Temple Crowd Safety & Darshan Coordination'}
                </div>
              </div>
            </Link>

            {/* Primary Workspace Switcher (Clean, Non-Technical Labels) */}
            <nav aria-label="Primary workspaces" className="hidden lg:flex items-center gap-1.5">
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active =
                  tab.match === 'public'
                    ? isPublicSection
                    : tab.match === '/admin'
                    ? location.pathname === '/admin' || location.pathname === '/admin/login'
                    : tab.match === '/devotee'
                    ? location.pathname.startsWith('/devotee')
                    : location.pathname.startsWith(tab.match);

                return (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      language === 'ta' ? 'font-tamil' : ''
                    } ${
                      active
                        ? 'bg-maroon-700 text-white shadow-stone'
                        : 'text-ink-700 hover:bg-ivory-100 hover:text-maroon-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t(tab.label)}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden shrink-0 inline-flex items-center gap-1.5 rounded-md border border-stonebg-300 bg-ivory-50 px-3 py-2 text-xs font-semibold text-maroon-900 hover:bg-stonebg-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span className={language === 'ta' ? 'font-tamil' : ''}>{language === 'ta' ? 'பட்டியல்' : 'Menu'}</span>
            </button>
          </div>
        </div>

        {/* Presentation Sub-Navigation (Shown ONLY on Public Presentation pages) */}
        {isPublicSection && (
          <div className="hidden lg:block bg-ivory-50 border-t border-stonebg-200">
            <nav
              aria-label="Presentation sections"
              className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto py-1.5"
            >
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      language === 'ta' ? 'font-tamil text-[11.5px]' : ''
                    } ${
                      isActive
                        ? 'bg-stonebg-200 text-maroon-900 font-semibold'
                        : 'text-ink-600 hover:text-maroon-900 hover:bg-white'
                    }`
                  }
                >
                  {t(item.label)}
                </NavLink>
              ))}
            </nav>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-stonebg-300 bg-ivory-50 px-4 py-4 space-y-4"
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-600 mb-2">
                Platform Workspaces
              </div>
              <div className="grid grid-cols-2 gap-2">
                {WORKSPACE_TABS.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <NavLink
                      key={tab.to}
                      to={tab.to}
                      className="flex items-center gap-2 rounded-md border border-stonebg-300 bg-white px-3 py-2.5 text-xs font-bold text-maroon-900 hover:bg-stonebg-200"
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t(tab.label)}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-600 mb-2">
                Presentation Sections
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                        language === 'ta' ? 'font-tamil' : ''
                      } ${
                        isActive
                          ? 'bg-maroon-700 text-white border-maroon-700'
                          : 'bg-white text-ink-900 border-stonebg-300'
                      }`
                    }
                  >
                    {t(item.label)}
                  </NavLink>
                ))}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Clean Institutional Footer */}
      <footer className="no-print bg-maroon-900 text-ivory-50 border-t-4 border-gold-500 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h2 className="text-base font-bold text-gold-200 tracking-wide">ARUNA FLOW</h2>
              <p className="mt-2 text-sm text-ivory-100/85 leading-relaxed">
                Adaptive Real-time Understanding, Navigation and Admission Flow for Temples.
              </p>
              <p className={`mt-3 text-xs text-gold-200/90 border-l-2 border-gold-500 pl-3 ${language === 'ta' ? 'font-tamil' : ''}`}>
                {t(DISCLAIMER_TEXT)}
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gold-200">
                Proposal &amp; Documentation
              </h2>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {NAV_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="focus-on-dark text-ivory-100/85 hover:text-gold-200 underline-offset-4 hover:underline"
                    >
                      {t(item.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gold-200">
                Interactive Portals
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-ivory-100/90">
                <li>
                  <Link to="/devotee" className="focus-on-dark flex items-center justify-between rounded bg-maroon-950/60 px-3 py-2 border border-gold-500/25 hover:bg-maroon-800">
                    <span>Devotee Services &amp; Booking</span>
                    <span className="text-gold-200 font-semibold">Open →</span>
                  </Link>
                </li>
                <li>
                  <Link to="/simulation" className="focus-on-dark flex items-center justify-between rounded bg-maroon-950/60 px-3 py-2 border border-gold-500/25 hover:bg-maroon-800">
                    <span>Temple Crowd Scenario Planner</span>
                    <span className="text-gold-200 font-semibold">Open →</span>
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="focus-on-dark flex items-center justify-between rounded bg-maroon-950/60 px-3 py-2 border border-gold-500/25 hover:bg-maroon-800">
                    <span>Temple Operations Control Room</span>
                    <span className="text-gold-200 font-semibold">Open →</span>
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-gold-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-ivory-100/75">
            <p>Zero-budget open-source innovation prototype • No facial recognition • No biometric tracking</p>
            <p>For Evaluation by Tamil Nadu HR&amp;CE &amp; Arunachaleswarar Temple Authorities</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
