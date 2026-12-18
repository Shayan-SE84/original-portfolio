import { useState } from 'react';
import { PROFILE_DATA } from '../data/portfolioData';

export type AppView = 'home' | 'projects' | 'skills' | 'admin' | 'admin-login';

interface NavbarProps {
  currentView: AppView;
  activeSection: string;
  initials?: string;
  brandName?: string;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

const NAV_ITEMS: Array<{ label: string; sectionId: string; targetView?: AppView }> = [
  { label: 'Home', sectionId: 'home' },
  { label: 'About', sectionId: 'about' },
  { label: 'Skills', sectionId: 'skills', targetView: 'skills' },
  { label: 'Experience', sectionId: 'experience' },
  { label: 'Projects', sectionId: 'projects', targetView: 'projects' },
  { label: 'Certifications', sectionId: 'certifications' },
  { label: 'Education', sectionId: 'education' },
  { label: 'Contact', sectionId: 'contact' },
];

export function Navbar({
  currentView,
  activeSection,
  initials = PROFILE_DATA.initials,
  brandName = PROFILE_DATA.name,
  onNavigate,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isNavItemActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (currentView === 'projects') return item.sectionId === 'projects';
    if (currentView === 'skills') return item.sectionId === 'skills';
    return activeSection === item.sectionId;
  };

  const handleNavClick = (item: (typeof NAV_ITEMS)[number]) => {
    setMobileMenuOpen(false);
    if (currentView === 'home') {
      onNavigate('home', item.sectionId);
    } else if (item.targetView) {
      onNavigate(item.targetView);
    } else {
      onNavigate('home', item.sectionId);
    }
  };

  return (
    <header
      id="navbar"
      className="sticky top-0 z-50 border-b border-outline-subtle bg-surface/85 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-gutter-md px-gutter-md py-3 lg:px-gutter-lg">
        {/* Left: Logo & Brand */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigate('home', 'home');
          }}
          className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md text-left shrink-0"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-primary to-secondary text-on-primary shadow-md shadow-primary/20">
            <span className="font-headline text-title-md">{initials}</span>
          </div>
          <span className="font-headline text-title-md text-on-surface whitespace-nowrap">
            {brandName}
          </span>
        </button>

        {/* Center: Desktop Navigation */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-gutter-xs">
          {NAV_ITEMS.map((item) => {
            const active = isNavItemActive(item);
            return (
              <button
                key={item.sectionId}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item)}
                className={`rounded-md px-3 py-2 font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                  active
                    ? 'text-primary bg-primary-container'
                    : 'text-text-secondary hover:text-on-surface hover:bg-surface-card'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Hire Me CTA & Mobile Menu Toggle */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('home', 'contact');
            }}
            className="hidden sm:inline-flex items-center justify-center gap-gutter-sm rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-md py-2 text-on-primary shadow-md shadow-primary/20 transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-highlight whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              work
            </span>
            <span className="font-body text-label-lg">Hire Me</span>
          </button>

          <button
            id="mobile-menu-btn"
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-on-surface transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          className="lg:hidden border-t border-outline-subtle bg-surface-secondary px-gutter-md py-gutter-md"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item);
              return (
                <button
                  key={item.sectionId}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleNavClick(item)}
                  className={`rounded-md px-3 py-2.5 text-left font-body text-label-lg transition-colors ${
                    active
                      ? 'text-primary bg-primary-container'
                      : 'text-text-secondary hover:text-on-surface hover:bg-surface-card'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('home', 'contact');
              }}
              className="mt-gutter-sm inline-flex items-center justify-center gap-gutter-sm rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-md py-2.5 text-on-primary font-body text-label-lg"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                work
              </span>
              <span>Hire Me</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
