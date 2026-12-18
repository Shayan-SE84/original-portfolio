import { useCallback, useEffect, useState } from 'react';
import type {
  CertificationItem,
  ContactMessageItem,
  EducationItem,
  ExperienceItem,
  MediaAssetItem,
  PortfolioDocumentsMap,
  ProfileData,
  RepositoryItem,
  SiteSettings,
  SkillItem,
  SocialLinkItem,
} from '../../data/portfolioData';
import {
  ApiError,
  getCertifications,
  getDashboard,
  getDocuments,
  getEducation,
  getExperiences,
  getMedia,
  getMessages,
  getProfile,
  getProjects,
  getSettings,
  getSkills,
  getSocialLinks,
  logoutAdmin,
  type AdminDashboardData,
} from '../../lib/adminApi';
import type { AppView } from '../Navbar';
import {
  DashboardOverviewSection,
  ProfileSection,
  ProjectsSection,
  SkillsSection,
  type AdminTab,
} from './AdminCoreSections';
import {
  MediaSection,
  MessagesSection,
  SettingsSection,
} from './AdminOperationsSections';
import { AdminDocumentsSection } from './AdminDocumentsSection';
import {
  CertificationsSection,
  EducationSection,
  ExperienceSection,
  SocialLinksSection,
} from './AdminPortfolioSections';

interface AdminDashboardViewProps {
  adminEmail: string;
  onLoggedOut: () => void;
  onNavigatePublic: (view: AppView, sectionId?: string) => void;
  onPortfolioChanged: () => void;
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: string }> = [
  { id: 'dashboard', label: 'Overview', icon: 'dashboard' },
  { id: 'profile', label: 'Profile', icon: 'person' },
  { id: 'skills', label: 'Skills', icon: 'code' },
  { id: 'projects', label: 'Projects', icon: 'folder_open' },
  { id: 'experience', label: 'Experience', icon: 'work_history' },
  { id: 'certifications', label: 'Certifications', icon: 'workspace_premium' },
  { id: 'education', label: 'Education', icon: 'school' },
  { id: 'documents', label: 'CV & Resume', icon: 'description' },
  { id: 'social', label: 'Social Links', icon: 'share' },
  { id: 'messages', label: 'Messages', icon: 'mail' },
  { id: 'media', label: 'Media Library', icon: 'photo_library' },
  { id: 'settings', label: 'Site Settings', icon: 'settings' },
];

export function AdminDashboardView({
  adminEmail,
  onLoggedOut,
  onNavigatePublic,
  onPortfolioChanged,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [projects, setProjects] = useState<RepositoryItem[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [certifications, setCertifications] = useState<CertificationItem[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [media, setMedia] = useState<MediaAssetItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [documents, setDocuments] = useState<PortfolioDocumentsMap>({ cv: null, resume: null });

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        onLoggedOut();
      }
    },
    [onLoggedOut]
  );

  const refreshDashboardMetrics = useCallback(async () => {
    try {
      const dash = await getDashboard();
      setDashboard(dash);
    } catch (err) {
      handleAuthError(err);
    }
  }, [handleAuthError]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [
        dashRes,
        profRes,
        skillsRes,
        projectsRes,
        expRes,
        certRes,
        eduRes,
        socialRes,
        msgRes,
        mediaRes,
        settingsRes,
        docsRes,
      ] = await Promise.all([
        getDashboard(),
        getProfile(),
        getSkills(),
        getProjects(),
        getExperiences(),
        getCertifications(),
        getEducation(),
        getSocialLinks(),
        getMessages(),
        getMedia(),
        getSettings(),
        getDocuments(),
      ]);

      setDashboard(dashRes);
      setProfile(profRes.profile);
      setSkills(skillsRes.skills);
      setProjects(projectsRes.projects);
      setExperiences(expRes.experiences);
      setCertifications(certRes.certifications);
      setEducation(eduRes.education);
      setSocialLinks(socialRes.socialLinks);
      setMessages(msgRes.messages);
      setMedia(mediaRes.media);
      setSettings(settingsRes.settings);
      setDocuments(docsRes.documents);
    } catch (err) {
      handleAuthError(err);
      setLoadError(err instanceof Error ? err.message : 'Failed to load admin workspace.');
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const syncAfterMutation = useCallback(() => {
    onPortfolioChanged();
    void refreshDashboardMetrics();
  }, [onPortfolioChanged, refreshDashboardMetrics]);

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } finally {
      onLoggedOut();
    }
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const activeItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 border-b border-outline-subtle pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-primary to-secondary text-on-primary font-headline text-title-md">
            {profile?.initials || 'SK'}
          </div>
          <div className="min-w-0">
            <p className="truncate font-headline text-title-md text-on-surface">
              Portfolio Admin
            </p>
            <p className="truncate font-mono text-label-sm text-primary">{adminEmail}</p>
          </div>
        </div>

        <nav aria-label="Admin Navigation" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex items-center justify-between gap-3 rounded-md px-3 py-2.5 font-body text-label-lg transition-colors ${
                  active
                    ? 'bg-primary-container text-primary'
                    : 'text-text-secondary hover:bg-surface-card hover:text-on-surface'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-title-md">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.id === 'messages' && unreadCount > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-label-sm text-on-primary">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2 border-t border-outline-subtle pt-4">
        <button
          type="button"
          onClick={() => onNavigatePublic('home', 'home')}
          className="flex items-center gap-2.5 rounded-md border border-outline bg-surface-card px-3 py-2.5 font-body text-label-lg text-on-surface hover:border-primary hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">open_in_new</span>
          <span>View Live Portfolio</span>
        </button>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex items-center gap-2.5 rounded-md border border-outline bg-surface px-3 py-2.5 font-body text-label-lg text-error hover:border-error transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">logout</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-outline-subtle bg-surface-secondary">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/70 backdrop-blur-sm"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full border-r border-outline bg-surface-secondary overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-outline-subtle bg-surface/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-on-surface hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined text-headline-md">menu</span>
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-primary text-headline-md">
                {activeItem.icon}
              </span>
              <h1 className="truncate font-headline text-title-lg text-on-surface">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface-card px-3 py-1.5 font-body text-label-md text-text-secondary hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined text-label-lg">refresh</span>
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePublic('home', 'home')}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary-container px-3 py-1.5 font-body text-label-md text-primary hover:bg-primary hover:text-on-primary transition-colors"
            >
              <span className="material-symbols-outlined text-label-lg">public</span>
              <span className="hidden sm:inline">Live Site</span>
            </button>
          </div>
        </header>

        {toast && (
          <div className="px-4 pt-4 sm:px-6">
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 font-body text-body-sm ${
                toast.type === 'error'
                  ? 'border-error/40 bg-error/10 text-error'
                  : 'border-primary/40 bg-primary-container/70 text-on-primary-container'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-current opacity-80 hover:opacity-100"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-outline border-t-primary" />
              <p className="font-body text-body-sm text-text-secondary">
                Loading portfolio workspace...
              </p>
            </div>
          ) : loadError ? (
            <div className="rounded-lg border border-error/40 bg-error/10 p-6 text-center">
              <p className="font-body text-body-md text-error">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="mt-4 rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface hover:border-primary"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && dashboard && (
                <DashboardOverviewSection data={dashboard} onNavigateTab={setActiveTab} />
              )}

              {activeTab === 'profile' && profile && (
                <ProfileSection
                  initialProfile={profile}
                  mediaItems={media}
                  onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
                  onSaved={(next) => {
                    setProfile(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'skills' && (
                <SkillsSection
                  skills={skills}
                  onChange={(next) => {
                    setSkills(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'projects' && (
                <ProjectsSection
                  projects={projects}
                  mediaItems={media}
                  onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
                  onChange={(next) => {
                    setProjects(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'experience' && (
                <ExperienceSection
                  experiences={experiences}
                  onChange={(next) => {
                    setExperiences(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'certifications' && (
                <CertificationsSection
                  certifications={certifications}
                  mediaItems={media}
                  onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
                  onChange={(next) => {
                    setCertifications(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'education' && (
                <EducationSection
                  education={education}
                  onChange={(next) => {
                    setEducation(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'documents' && (
                <AdminDocumentsSection
                  documents={documents}
                  onChange={(next) => {
                    setDocuments(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'social' && (
                <SocialLinksSection
                  socialLinks={socialLinks}
                  onChange={(next) => {
                    setSocialLinks(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'messages' && (
                <MessagesSection
                  messages={messages}
                  onChange={(next) => {
                    setMessages(next);
                    void refreshDashboardMetrics();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'media' && (
                <MediaSection
                  media={media}
                  onChange={(next) => {
                    setMedia(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}

              {activeTab === 'settings' && settings && (
                <SettingsSection
                  initialSettings={settings}
                  onSaved={(next) => {
                    setSettings(next);
                    syncAfterMutation();
                  }}
                  onNotify={notify}
                  onAuthError={handleAuthError}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
