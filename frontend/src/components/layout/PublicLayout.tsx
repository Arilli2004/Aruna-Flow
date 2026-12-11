import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Globe, Menu, ShieldAlert, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { DISCLAIMER_TEXT, NAV_LINKS } from '../../data/publicContent';
import { AppSwitcherBar } from './AppSwitcherBar';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { language, toggleLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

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

      {/* Top Authority & Prototype Disclaimer Bar */}
      <div className="no-print bg-maroon-950 text-ivory-50 border-b border-gold-500/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className={`flex items-center gap-2 text-gold-200 ${language === 'ta' ? 'font-tamil' : ''}`}>
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
            <span>{t(DISCLAIMER_TEXT)}</span>
          </p>
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch interface language to Tamil' : 'Switch interface language to English'}
            className="focus-on-dark inline-flex items-center gap-1.5 rounded bg-maroon-700 px-3 py-1 text-xs font-semibold text-white hover:bg-maroon-800 border border-gold-500/40 transition-colors"
          >
            <Globe className="h-3.5 w-3.5 text-gold-200" aria-hidden="true" />
            <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
          </button>
        </div>
      </div>

      {/* Connected Platform Interfaces Bar */}
      <AppSwitcherBar />

      {/* Institutional Header & Navigation */}
      <header className="no-print sticky top-0 z-40 bg-ivory-50/95 backdrop-blur-sm border-b border-stonebg-300 shadow-stone">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
            <Link to="/" className="flex items-center gap-2.5 min-w-0 shrink">
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md bg-maroon-700 text-gold-200 border border-gold-500/50">
                <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M5 20h14M7 17h10M8 14h8M9.5 11h5M11 8h2M12 5v3" />
                  <rect x="10.5" y="17" width="3" height="3" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold tracking-tight text-maroon-900 leading-tight truncate">
                  ARUNA FLOW
                </div>
                <div className={`text-[10.5px] sm:text-[11px] font-medium text-ink-600 leading-tight truncate ${language === 'ta' ? 'font-tamil' : ''}`}>
                  {language === 'ta' ? 'கோவில் கூட்ட மேலாண்மை' : 'Temple Crowd Flow Proposal'}
                </div>
              </div>
            </Link>

            <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-0.5 shrink-0">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-2 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                      language === 'ta' ? 'font-tamil text-[11.5px]' : ''
                    } ${
                      isActive
                        ? 'bg-maroon-700 text-white'
                        : 'text-ink-700 hover:bg-stonebg-200 hover:text-maroon-900'
                    }`
                  }
                >
                  {t(item.label)}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden shrink-0 inline-flex items-center gap-1.5 rounded-md border border-stonebg-300 bg-white px-2.5 py-2 text-xs sm:text-sm font-semibold text-maroon-900 hover:bg-stonebg-100"
            >
              {mobileMenuOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" /> : <Menu className="h-4 w-4 sm:h-5 sm:w-5" />}
              <span className={language === 'ta' ? 'font-tamil' : ''}>{language === 'ta' ? 'பட்டியல்' : 'Menu'}</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="xl:hidden border-t border-stonebg-300 bg-ivory-50 px-4 py-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-md text-sm font-semibold border transition-colors ${
                      language === 'ta' ? 'font-tamil' : ''
                    } ${
                      isActive
                        ? 'bg-maroon-700 text-white border-maroon-700'
                        : 'bg-white text-ink-900 border-stonebg-300 hover:bg-stonebg-200'
                    }`
                  }
                >
                  {t(item.label)}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Institutional Footer */}
      <footer className="no-print bg-maroon-900 text-ivory-50 border-t-4 border-gold-500 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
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
                Public Presentation Pages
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
                Connected Platform Applications
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-ivory-100/90">
                <li>
                  <Link to="/admin" className="focus-on-dark flex items-center justify-between rounded bg-maroon-950/60 px-3 py-2 border border-gold-500/25 hover:bg-maroon-800">
                    <span>Temple Operations Control Room</span>
                    <span className="text-gold-200 font-semibold">/admin →</span>
                  </Link>
                </li>
                <li>
                  <Link to="/devotee" className="focus-on-dark flex items-center justify-between rounded bg-maroon-950/60 px-3 py-2 border border-gold-500/25 hover:bg-maroon-800">
                    <span>Devotee Bilingual Portal (EN / தமிழ்)</span>
                    <span className="text-gold-200 font-semibold">/devotee →</span>
                  </Link>
                </li>
                <li>
                  <Link to="/simulation" className="focus-on-dark flex items-center justify-between rounded bg-maroon-950/60 px-3 py-2 border border-gold-500/25 hover:bg-maroon-800">
                    <span>Interactive Crowd Simulation Lab</span>
                    <span className="text-gold-200 font-semibold">/simulation →</span>
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-gold-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-ivory-100/75">
            <p>Zero-budget open-source innovation prototype • No facial recognition • No biometric tracking</p>
            <p>Target Evaluation Stakeholder: Tamil Nadu HR&amp;CE &amp; Arunachaleswarar Temple Authorities</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
