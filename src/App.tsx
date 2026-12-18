import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { Navbar, type AppView } from './components/Navbar';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsShowcaseView } from './components/ProjectsShowcaseView';
import { SkillsShowcaseView } from './components/SkillsShowcaseView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { AdminLoginView } from './components/admin/AdminLoginView';
import type { RepositoryItem } from './data/portfolioData';
import { useLocalStorage } from './hooks/useLocalStorage';
import { usePortfolioData } from './hooks/usePortfolioData';
import { getAuthStatus } from './lib/adminApi';

const SECTION_IDS = [
  'home',
  'about',
  'skills',
  'experience',
  'projects',
  'certifications',
  'education',
  'documents',
  'contact',
];

function resolveViewFromPath(pathname: string): AppView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin/login') return 'admin-login';
  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin';
  if (clean === '/projects') return 'projects';
  if (clean === '/skills') return 'skills';
  return 'home';
}

function getPathForView(view: AppView): string {
  if (view === 'admin-login') return '/admin/login';
  if (view === 'admin') return '/admin';
  if (view === 'projects') return '/projects';
  if (view === 'skills') return '/skills';
  return '/';
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(() =>
    resolveViewFromPath(window.location.pathname)
  );
  const [activeSection, setActiveSection] = useState<string>('home');
  const [pendingSection, setPendingSection] = useState<string | null>(null);
  const [selectedRepo, setSelectedRepo] = useState<RepositoryItem | null>(null);

  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [checkingAdminAuth, setCheckingAdminAuth] = useState<boolean>(false);

  const portfolio = usePortfolioData();
  const [favorites, setFavorites] = useLocalStorage<string[]>('shayan_favorite_projects', []);

  const syncRouteUrl = useCallback((view: AppView, replace = false) => {
    const nextPath = getPathForView(view);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentView(resolveViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Protect /admin route by verifying server-side session
  useEffect(() => {
    if (currentView !== 'admin') return;
    let active = true;
    setCheckingAdminAuth(true);

    const verify = async () => {
      try {
        const res = await getAuthStatus();
        if (!active) return;
        if (res.authenticated && res.admin) {
          setAdminEmail(res.admin.email);
        } else {
          setAdminEmail(null);
          setCurrentView('admin-login');
          syncRouteUrl('admin-login', true);
        }
      } catch {
        if (!active) return;
        setAdminEmail(null);
        setCurrentView('admin-login');
        syncRouteUrl('admin-login', true);
      } finally {
        if (active) setCheckingAdminAuth(false);
      }
    };

    void verify();
    return () => {
      active = false;
    };
  }, [currentView, syncRouteUrl]);

  const handleToggleFavorite = useCallback(
    (repoName: string) => {
      setFavorites((prev) =>
        prev.includes(repoName) ? prev.filter((name) => name !== repoName) : [...prev, repoName]
      );
    },
    [setFavorites]
  );

  const handleNavigate = useCallback(
    (view: AppView, sectionId?: string) => {
      syncRouteUrl(view);
      if (view !== currentView) {
        setCurrentView(view);
        if (view === 'home' && sectionId) {
          setPendingSection(sectionId);
          setActiveSection(sectionId);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (view === 'home' && sectionId) {
        setActiveSection(sectionId);
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentView, syncRouteUrl]
  );

  // Scroll to target section after transitioning back to HomeView
  useEffect(() => {
    if (currentView !== 'home' || !pendingSection) return;
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(pendingSection);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
      setPendingSection(null);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [currentView, pendingSection]);

  // ScrollSpy for HomeView navigation active indicator
  useEffect(() => {
    if (currentView !== 'home') return;

    const handleScroll = () => {
      const scrollY = window.scrollY + 140;
      let current = 'home';
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView]);

  if (currentView === 'admin-login') {
    return (
      <AdminLoginView
        onAuthenticated={(email) => {
          setAdminEmail(email);
          setCurrentView('admin');
          syncRouteUrl('admin', true);
        }}
        onNavigatePublic={handleNavigate}
      />
    );
  }

  if (currentView === 'admin') {
    if (checkingAdminAuth || !adminEmail) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-outline border-t-primary" />
          <p className="font-body text-body-sm text-text-secondary">
            Verifying administrator session...
          </p>
        </div>
      );
    }

    return (
      <AdminDashboardView
        adminEmail={adminEmail}
        onLoggedOut={() => {
          setAdminEmail(null);
          setCurrentView('admin-login');
          syncRouteUrl('admin-login', true);
        }}
        onNavigatePublic={(view, sectionId) => {
          void portfolio.reloadPortfolio();
          handleNavigate(view, sectionId);
        }}
        onPortfolioChanged={() => {
          void portfolio.reloadPortfolio();
        }}
      />
    );
  }

  const { profile, settings } = portfolio.data;

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-surface text-on-surface">
      <Navbar
        currentView={currentView}
        activeSection={activeSection}
        initials={profile.initials}
        brandName={profile.name}
        onNavigate={handleNavigate}
      />

      {currentView === 'home' && (
        <HomeView
          portfolio={portfolio}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onOpenModal={setSelectedRepo}
          onNavigateView={handleNavigate}
        />
      )}

      {currentView === 'projects' && (
        <ProjectsShowcaseView
          portfolio={portfolio}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onOpenModal={setSelectedRepo}
        />
      )}

      {currentView === 'skills' && <SkillsShowcaseView portfolio={portfolio} />}

      <Footer
        initials={profile.initials}
        brandName={profile.name}
        footerBio={settings.footerBio}
        copyrightName={settings.copyrightName}
        contactEmail={settings.contactEmail}
        onNavigate={handleNavigate}
      />

      <ProjectModal repo={selectedRepo} onClose={() => setSelectedRepo(null)} />
    </div>
  );
}
