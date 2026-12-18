import { useEffect, useState, type FormEvent } from 'react';
import { type DocumentType, type RepositoryItem } from '../data/portfolioData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { LivePortfolioState } from '../hooks/usePortfolioData';
import { AvatarImage } from './AvatarImage';
import { DocumentCard, type DocumentCardConfig } from './DocumentCard';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import type { AppView } from './Navbar';
import { SkillCloud3D } from './SkillCloud3D';

interface HomeViewProps {
  portfolio: LivePortfolioState;
  favorites: string[];
  onToggleFavorite: (repoName: string) => void;
  onOpenModal: (repo: RepositoryItem) => void;
  onNavigateView: (view: AppView, sectionId?: string) => void;
}

interface FilterState {
  tab: 'featured' | 'all' | 'favorites';
  filter: string;
  search: string;
}

interface ContactDraft {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const SKILL_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'Frontend', label: 'Frontend' },
  { id: 'Backend', label: 'Backend & DB' },
  { id: 'Tools', label: 'Tools & Security' },
] as const;

const PROJECT_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'TypeScript', label: 'TypeScript' },
  { id: 'AI & Full-Stack', label: 'AI & Full-Stack' },
  { id: 'HTML', label: 'HTML & Portfolio' },
  { id: 'Cybersecurity', label: 'Cybersecurity' },
];

const DOCUMENT_CARDS: readonly DocumentCardConfig[] = [
  {
    type: 'cv',
    badge: 'CV · PDF',
    defaultTitle: 'Curriculum Vitae (CV)',
    downloadFilename: 'Shayan-Khan-CV.pdf',
    icon: 'article',
    description:
      'Comprehensive overview of my software engineering education, technical skills, academic projects, and verified certifications.',
    viewLabel: 'View CV',
    openTabLabel: 'Open CV in New Tab',
    downloadLabel: 'Download CV',
    unavailableText:
      'Document unavailable: The CV document is currently unavailable. Please check back later or send an inquiry via the contact form below.',
  },
  {
    type: 'resume',
    badge: 'Resume · PDF',
    defaultTitle: 'Professional Resume',
    downloadFilename: 'Shayan-Khan-Resume.pdf',
    icon: 'badge',
    description:
      'Focused one-page summary tailored for software engineering internships, web development roles, and technical recruiters.',
    viewLabel: 'View Resume',
    openTabLabel: 'Open Resume in New Tab',
    downloadLabel: 'Download Resume',
    unavailableText:
      'Document unavailable: The Resume document is currently unavailable. Please check back later or send an inquiry via the contact form below.',
  },
];

export function HomeView({
  portfolio,
  favorites,
  onToggleFavorite,
  onOpenModal,
  onNavigateView,
}: HomeViewProps) {
  const {
    profile,
    settings,
    skills,
    projects,
    experiences,
    certifications,
    education,
    socialLinks,
  } = portfolio.data;
  const documents = portfolio.data.documents ?? { cv: null, resume: null };
  const [previewDocType, setPreviewDocType] = useState<DocumentType | null>(null);

  const typingRoles =
    profile.typingRoles && profile.typingRoles.length > 0
      ? profile.typingRoles
      : [profile.tagline || 'Software Engineering Student'];

  const [typedRole, setTypedRole] = useState(typingRoles[0]);

  useEffect(() => {
    setTypedRole(typingRoles[0]);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    let roleIdx = 0;
    let charIdx = typingRoles[0].length;
    let deleting = false;

    const timer = window.setInterval(() => {
      const current = typingRoles[roleIdx] || typingRoles[0];
      if (!deleting) {
        if (charIdx < current.length) {
          charIdx++;
          setTypedRole(current.slice(0, charIdx));
        } else {
          deleting = true;
        }
      } else {
        if (charIdx > 0) {
          charIdx--;
          setTypedRole(current.slice(0, charIdx));
        } else {
          deleting = false;
          roleIdx = (roleIdx + 1) % typingRoles.length;
        }
      }
    }, 95);

    return () => window.clearInterval(timer);
  }, [typingRoles.join('|')]);

  // Skill bar filter
  const [skillCategory, setSkillCategory] = useState<string>('all');
  const homeSkills = skills.filter((s) => s.inHome);
  const filteredSkills =
    skillCategory === 'all'
      ? homeSkills
      : homeSkills.filter((s) => s.category === skillCategory);

  const cloudSkillLabels = skills.filter((s) => s.inCloud).map((s) => s.name);

  // Project filter state persisted in localStorage
  const [projectState, setProjectState] = useLocalStorage<FilterState>('shayan_project_filters', {
    tab: 'featured',
    filter: 'all',
    search: '',
  });

  const filteredRepos = projects.filter((repo) => {
    if (projectState.tab === 'featured' && !repo.featured) return false;
    if (projectState.tab === 'favorites' && !favorites.includes(repo.name)) return false;
    if (
      projectState.filter !== 'all' &&
      repo.category !== projectState.filter &&
      repo.language !== projectState.filter
    ) {
      return false;
    }
    const q = projectState.search.trim().toLowerCase();
    if (
      q &&
      !(
        repo.name.toLowerCase().includes(q) ||
        repo.description.toLowerCase().includes(q) ||
        repo.language.toLowerCase().includes(q)
      )
    ) {
      return false;
    }
    return true;
  });

  // Certification filter
  const [certFilter, setCertFilter] = useState<string>('all');
  const certCategories = Array.from(new Set(certifications.map((c) => c.category)));
  const visibleCerts =
    certFilter === 'all'
      ? certifications
      : certifications.filter((c) => c.category === certFilter);

  // Contact form with localStorage draft persistence + server submission
  const [draft, setDraft] = useLocalStorage<ContactDraft>('shayan_contact_draft', {
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const handleContactSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = draft.name.trim();
    const email = draft.email.trim();
    const subject = draft.subject.trim();
    const message = draft.message.trim();

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || !message) {
      setFeedback({
        type: 'error',
        text: 'Please complete all fields with a valid email address before submitting.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const body = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(body.error || 'Failed to send message.');
      }
      setDraft({ name: '', email: '', subject: '', message: '' });
      setFeedback({
        type: 'success',
        text: `Thank you, ${name}! Your message has been sent. I will get back to you soon.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Resolve social links cleanly without duplicating WhatsApp number
  const githubLink = socialLinks.find((s) => s.platform === 'github');
  const linkedinLink = socialLinks.find((s) => s.platform === 'linkedin');
  const emailLink = socialLinks.find((s) => s.platform === 'email');
  const whatsappLink = socialLinks.find((s) => s.platform === 'whatsapp');

  const whatsappDisplay = whatsappLink?.displayValue || settings.whatsappNumber || '03282305784';
  const whatsappHref = whatsappLink?.url || settings.whatsappUrl || 'https://wa.me/923282305784';
  const contactEmail = emailLink?.displayValue || settings.contactEmail;

  const extraSocialLinks = socialLinks.filter(
    (s) => !['github', 'linkedin', 'email', 'whatsapp'].includes(s.platform)
  );

  const liveDemoCount = projects.filter((p) => Boolean(p.homepage)).length;

  return (
    <main className="flex-1">
      {/* 1. HOME / HERO SECTION */}
      <section id="home" className="relative overflow-hidden py-section lg:py-section-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-secondary/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-gutter-xl px-gutter-md lg:grid-cols-12 lg:px-gutter-lg">
          {/* Left Column */}
          <div className="flex flex-col items-start gap-gutter-lg lg:col-span-7">
            <span className="inline-flex items-center gap-gutter-sm rounded-full border border-primary/30 bg-primary-container px-gutter-md py-1.5 text-on-primary-container">
              <span className="h-2 w-2 rounded-full bg-cyan-highlight" />
              <span className="font-body text-label-md">
                {settings.availabilityText || profile.availabilityStatus || `Software Engineering Student · ${profile.shortLocation}`}
              </span>
            </span>

            <div className="flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
                Hi, I&apos;m{' '}
                <span className="bg-gradient-to-r from-primary via-cyan-highlight to-secondary bg-clip-text text-transparent">
                  {profile.name}.
                </span>
              </h1>
              <div className="flex items-center gap-gutter-sm min-h-8">
                <span id="typing-role" className="font-headline text-headline-md text-primary">
                  {typedRole}
                </span>
                <span
                  className="inline-block h-6 w-0.5 bg-cyan-highlight animate-pulse"
                  aria-hidden="true"
                />
              </div>
            </div>

            <p className="font-body text-body-lg text-text-secondary max-w-prose text-pretty">
              {profile.intro}
            </p>

            {/* Two CTA Buttons */}
            <div className="flex flex-wrap items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => onNavigateView('home', 'contact')}
                className="inline-flex items-center justify-center gap-gutter-sm rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-lg py-3 text-on-primary shadow-lg shadow-primary/20 transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-highlight"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  send
                </span>
                <span className="font-body text-label-lg">Get in Touch</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('home', 'projects')}
                className="inline-flex items-center justify-center gap-gutter-sm rounded-md border border-outline bg-surface-card px-gutter-lg py-3 text-on-surface-card transition-colors duration-state-change ease-state-change hover:border-primary hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  folder_open
                </span>
                <span className="font-body text-label-lg">View Projects</span>
              </button>
            </div>

            {/* Social Icons */}
            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
              {githubLink && (
                <a
                  href={githubLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${profile.name} GitHub`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                </a>
              )}
              {linkedinLink && (
                <a
                  href={linkedinLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${profile.name} LinkedIn`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                  </svg>
                </a>
              )}
              {emailLink && (
                <a
                  href={`mailto:${contactEmail}`}
                  aria-label={`Email ${profile.name}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    mail
                  </span>
                </a>
              )}
              {whatsappLink && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`WhatsApp ${profile.name}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.12c-.25.7-1.44 1.34-2 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.42-5.21-4.62-.15-.2-1.24-1.65-1.24-3.15s.79-2.24 1.07-2.55c.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.61.86 2.11.94 2.26.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.63.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.49 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.19.2-.3.41-.25.69-.15.28.1 1.78.84 2.09.99.3.15.51.23.58.36.08.13.08.74-.17 1.44z" />
                  </svg>
                </a>
              )}
              {extraSocialLinks.map((extra) => (
                <a
                  key={extra.id ?? extra.label}
                  href={extra.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={extra.label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface-card text-text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {extra.icon || 'link'}
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Right Column: Static Profile Avatar with Rotating Cyan/Blue Square Frame */}
          <div className="flex justify-center lg:col-span-5">
            <div className="relative flex items-center justify-center p-8 sm:p-10">
              {/* Subtle Decorative Circles, Connecting Lines & Blue/Cyan Dots */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <svg
                  viewBox="0 0 420 420"
                  className="h-full w-full max-h-[420px] max-w-[420px] animate-pulse-subtle"
                  fill="none"
                >
                  <circle
                    cx="210"
                    cy="210"
                    r="188"
                    stroke="#2398D0"
                    strokeOpacity="0.22"
                    strokeWidth="1"
                    strokeDasharray="6 8"
                  />
                  <circle
                    cx="210"
                    cy="210"
                    r="164"
                    stroke="#42B9F5"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                  />
                  <line
                    x1="28"
                    y1="96"
                    x2="78"
                    y2="124"
                    stroke="#42B9F5"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                  <line
                    x1="342"
                    y1="296"
                    x2="392"
                    y2="324"
                    stroke="#39C4F2"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                  <circle cx="28" cy="96" r="3" fill="#42B9F5" fillOpacity="0.7" />
                  <circle cx="78" cy="124" r="2.5" fill="#39C4F2" fillOpacity="0.6" />
                  <circle cx="392" cy="324" r="3" fill="#39C4F2" fillOpacity="0.7" />
                  <circle cx="342" cy="296" r="2.5" fill="#42B9F5" fillOpacity="0.6" />
                  <circle cx="368" cy="82" r="3.5" fill="#42B9F5" fillOpacity="0.45" />
                  <circle cx="54" cy="336" r="3.5" fill="#2398D0" fillOpacity="0.55" />
                </svg>
              </div>

              {/* Independent Rotating Cyan & Light-Blue Square Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="h-[272px] w-[272px] sm:h-[340px] sm:w-[340px] rounded-xl border border-cyan-highlight/50 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 shadow-[0_0_24px_rgba(66,185,245,0.14)] animate-spin-frame">
                  <span className="absolute -top-1 left-6 h-2 w-2 rounded-full bg-cyan-highlight/80" />
                  <span className="absolute -bottom-1 right-6 h-2 w-2 rounded-full bg-primary/80" />
                </div>
              </div>

              {/* Subtle Ambient Sky-Blue & Cyan Radial Glow Behind Portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="h-60 w-60 sm:h-72 sm:w-72 rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(66,185,245,0.24)_0%,rgba(35,152,208,0.12)_45%,rgba(8,15,32,0)_74%)] blur-xl" />
              </div>

              {/* Completely Static, Borderless Transparent Portrait */}
              <div
                className="relative z-10 h-64 w-64 sm:h-80 sm:w-80 flex items-end justify-center select-none"
                style={{
                  maskImage:
                    'linear-gradient(to bottom, rgba(0, 0, 0, 1) 86%, rgba(0, 0, 0, 0) 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, rgba(0, 0, 0, 1) 86%, rgba(0, 0, 0, 0) 100%)',
                }}
              >
                <AvatarImage
                  src={profile.avatarUrl}
                  initials={profile.initials}
                  handle={settings.githubHandle}
                  alt={`${profile.name} Profile Avatar`}
                  className="h-full w-full object-contain object-bottom drop-shadow-[0_10px_28px_rgba(8,15,32,0.85)]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT ME SECTION */}
      <section id="about" className="bg-surface-secondary py-section border-y border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-primary uppercase tracking-wider">
              Introduction
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              About Me
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-stretch">
            {/* Main About Card */}
            <article className="flex flex-col justify-between gap-gutter-lg rounded-lg border border-outline bg-surface-card p-gutter-lg lg:p-gutter-xl lg:col-span-7">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs rounded-full border border-primary/30 bg-primary-container px-gutter-md py-1 text-on-primary-container">
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                      location_on
                    </span>
                    <span className="font-body text-label-md">{profile.location}</span>
                  </span>
                  <span className="inline-flex items-center gap-gutter-xs rounded-full border border-outline bg-surface-secondary px-gutter-md py-1 text-text-secondary">
                    <span
                      className="material-symbols-outlined text-label-lg text-primary"
                      aria-hidden="true"
                    >
                      school
                    </span>
                    <span className="font-body text-label-md">
                      {profile.universityShort} · Software Engineering
                    </span>
                  </span>
                </div>

                <h3 className="font-headline text-headline-md text-on-surface">
                  {profile.aboutHeadline}
                </h3>

                <p className="font-body text-body-md text-text-secondary text-pretty">
                  {profile.aboutP1}
                </p>
                {profile.aboutP2 && (
                  <p className="font-body text-body-md text-text-secondary text-pretty">
                    {profile.aboutP2}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-outline-subtle">
                <div>
                  <p id="about-repo-count" className="font-headline text-headline-md text-primary tabular-nums">
                    {projects.length}
                  </p>
                  <p className="font-body text-body-sm text-text-secondary">Public Repositories</p>
                </div>
                <div>
                  <p className="font-headline text-headline-md text-primary tabular-nums">
                    {liveDemoCount}
                  </p>
                  <p className="font-body text-body-sm text-text-secondary">Live Vercel Demos</p>
                </div>
                <div>
                  <p className="font-headline text-headline-md text-primary">
                    {profile.universityShort}
                  </p>
                  <p className="font-body text-body-sm text-text-secondary">
                    {profile.shortLocation} Campus
                  </p>
                </div>
              </div>
            </article>

            {/* Right-Side Cards */}
            <div className="flex flex-col gap-gutter-md lg:col-span-5">
              <article className="rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary/50">
                <div className="flex items-center gap-gutter-sm mb-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">
                    layers
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface">Core Expertise</h3>
                </div>
                <p className="font-body text-body-md text-text-secondary">
                  {profile.coreExpertise}
                </p>
              </article>

              <article className="rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary/50">
                <div className="flex items-center gap-gutter-sm mb-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">
                    code
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface">
                    Programming Languages
                  </h3>
                </div>
                <div className="flex flex-wrap gap-gutter-xs mt-gutter-sm">
                  {profile.programmingLanguages.map((lang) => (
                    <span
                      key={lang.label}
                      className={`rounded-full px-3 py-1 font-body text-label-md ${
                        lang.primary
                          ? 'border border-primary/30 bg-primary-container text-on-primary-container'
                          : 'border border-outline bg-surface-secondary text-text-secondary'
                      }`}
                    >
                      {lang.label}
                    </span>
                  ))}
                </div>
              </article>

              <article className="rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary/50">
                <div className="flex items-center gap-gutter-sm mb-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">
                    shield
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface">
                    Professional Interests
                  </h3>
                </div>
                <p className="font-body text-body-md text-text-secondary">{profile.interests}</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SKILLS & EXPERTISE SECTION */}
      <section id="skills" className="py-section">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-primary uppercase tracking-wider">
                Technical Stack
              </span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Skills &amp; Expertise
              </h2>
              <p className="font-body text-body-md text-text-secondary max-w-prose">
                Technologies verified across my GitHub repositories, README documentation, and
                academic training—never inflated with arbitrary percentages.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateView('skills')}
              className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-card px-gutter-md py-2 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                grid_view
              </span>
              <span>Explore Full Skills Showcase</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-stretch">
            {/* Left Card: Interactive Drag-to-Rotate Skill Cloud */}
            <div className="flex flex-col justify-between rounded-lg border border-outline bg-surface-card p-gutter-lg lg:col-span-5">
              <div className="flex items-center justify-between gap-gutter-sm mb-gutter-md">
                <div>
                  <h3 className="font-headline text-title-lg text-on-surface">
                    Interactive Skill Cloud
                  </h3>
                  <p className="font-body text-body-sm text-text-secondary">
                    Drag to rotate the technology sphere
                  </p>
                </div>
                <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">
                  3d_rotation
                </span>
              </div>

              <SkillCloud3D skills={cloudSkillLabels} radius={115} heightClass="h-80" />
            </div>

            {/* Right Card: Skills & Where They Have Been Used */}
            <div className="flex flex-col gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-headline text-title-lg text-on-surface">
                    Skills &amp; Repository Usage
                  </h3>
                  <p className="font-body text-body-sm text-text-secondary">
                    Bar width reflects verified repository count
                  </p>
                </div>
                <div className="flex flex-wrap gap-gutter-xs">
                  {SKILL_CATEGORIES.map((cat) => {
                    const active = skillCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSkillCategory(cat.id)}
                        className={`rounded-full px-3 py-1 font-body text-label-md transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'border border-outline bg-surface-secondary text-text-secondary hover:border-primary'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-md pt-gutter-xs">
                {filteredSkills.length > 0 ? (
                  filteredSkills.map((skill) => (
                    <div key={skill.id} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="inline-flex items-center gap-gutter-xs font-body text-title-md text-on-surface">
                          <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                            {skill.icon || 'code'}
                          </span>
                          <span>{skill.name}</span>
                        </span>
                        <span className="font-body text-label-md text-primary tabular-nums">
                          {skill.repos} {skill.repos === 1 ? 'repo' : 'repos'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-secondary border border-outline-subtle">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-highlight transition-all duration-300"
                          style={{ width: skill.width }}
                        />
                      </div>
                      <p className="font-body text-body-sm text-text-secondary">
                        Used in: {skill.usedIn.join(', ')}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="font-body text-body-md text-text-secondary py-gutter-md">
                    No skills listed in this category yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PROFESSIONAL EXPERIENCE SECTION */}
      <section id="experience" className="bg-surface-secondary py-section border-y border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-primary uppercase tracking-wider">
              Journey &amp; Practice
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Experience &amp; Engineering Practice
            </h2>
            <p className="font-body text-body-md text-text-secondary max-w-prose">
              Authentic hands-on project engineering, academic software development, and open-source
              learning milestones—with zero fabricated employment history.
            </p>
          </div>

          <div className="relative ml-3 border-l-2 border-outline pl-gutter-lg lg:pl-gutter-xl flex flex-col gap-gutter-xl">
            {experiences.map((exp) => (
              <article
                key={exp.id ?? exp.role}
                className="relative rounded-lg border border-outline bg-surface-card p-gutter-lg"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-9 top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-surface ${
                    exp.accent === 'primary' ? 'border-primary' : 'border-secondary'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      exp.accent === 'primary' ? 'bg-cyan-highlight' : 'bg-secondary'
                    }`}
                  />
                </span>
                <div className="flex flex-wrap items-start justify-between gap-gutter-sm mb-gutter-sm">
                  <div>
                    <h3 className="font-headline text-title-lg text-on-surface">{exp.role}</h3>
                    <p className="font-body text-body-sm text-primary">{exp.organization}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 font-body text-label-md tabular-nums ${
                      exp.accent === 'primary'
                        ? 'border border-primary/30 bg-primary-container text-on-primary-container'
                        : 'border border-outline bg-surface-secondary text-text-secondary'
                    }`}
                  >
                    {exp.period}
                  </span>
                </div>
                <p className="font-body text-body-sm text-text-secondary mb-gutter-md">
                  {exp.locationAndType}
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-gutter-xs font-body text-body-md text-text-secondary mb-gutter-md">
                  {exp.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-gutter-xs">
                  {exp.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-outline bg-surface-secondary px-3 py-1 font-body text-label-md text-text-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURED PROJECTS SECTION */}
      <section id="projects" className="py-section">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-lg flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-primary uppercase tracking-wider">
                GitHub Portfolio
              </span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Featured Projects
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs rounded-full border border-outline bg-surface-card px-3 py-1.5 font-body text-label-md text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-cyan-highlight" />
                <span>
                  {portfolio.syncState === 'synced'
                    ? 'Synced with GitHub'
                    : portfolio.syncState === 'syncing'
                      ? 'Syncing GitHub...'
                      : 'Cached GitHub Data'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onNavigateView('projects')}
                className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-card px-gutter-md py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  open_in_new
                </span>
                <span>GitHub Showcase</span>
              </button>
            </div>
          </div>

          {/* Tabs, Search, Category & Tech Filters */}
          <div className="mb-gutter-xl flex flex-col gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-md lg:p-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div
                className="inline-flex rounded-md border border-outline bg-surface-secondary p-1"
                role="tablist"
                aria-label="Project view"
              >
                {(
                  [
                    { id: 'featured', label: 'Featured' },
                    { id: 'all', label: 'All Repositories' },
                    { id: 'favorites', label: 'Saved' },
                  ] as const
                ).map((tab) => {
                  const active = projectState.tab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setProjectState((prev) => ({ ...prev, tab: tab.id }))}
                      className={`rounded-sm px-gutter-md py-1.5 font-body text-label-lg transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'text-text-secondary hover:text-on-surface'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-72">
                <span
                  className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-title-md text-text-secondary"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="project-search"
                  type="search"
                  value={projectState.search}
                  onChange={(e) =>
                    setProjectState((prev) => ({ ...prev, search: e.target.value }))
                  }
                  placeholder="Search repositories..."
                  aria-label="Search repositories"
                  className="w-full rounded-md border border-outline bg-surface-secondary pl-10 pr-gutter-md py-2 font-body text-body-md text-on-surface placeholder:text-text-secondary/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm border-t border-outline-subtle pt-gutter-md">
              <span className="font-body text-label-md text-text-secondary mr-1">Filter:</span>
              {PROJECT_FILTERS.map((f) => {
                const active = projectState.filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setProjectState((prev) => ({ ...prev, filter: f.id }))}
                    className={`rounded-full px-3 py-1 font-body text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-primary-container border border-primary/40 text-on-primary-container'
                        : 'border border-outline bg-surface-secondary text-text-secondary hover:border-primary'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Projects Grid */}
          {filteredRepos.length > 0 ? (
            <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3 items-stretch">
              {filteredRepos.map((repo) => {
                const isFav = favorites.includes(repo.name);
                return (
                  <article
                    key={repo.id ?? repo.name}
                    className="flex flex-col justify-between gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg text-on-surface-card transition-colors duration-state-change hover:border-primary/60"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <span className="rounded-full border border-primary/30 bg-primary-container px-3 py-0.5 font-body text-label-md text-on-primary-container">
                          {repo.language || repo.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(repo.name)}
                          aria-label={`Bookmark ${repo.name}`}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-surface-secondary hover:border-primary hover:text-primary transition-colors ${
                            isFav ? 'text-primary' : 'text-text-secondary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            {isFav ? 'bookmark' : 'bookmark_border'}
                          </span>
                        </button>
                      </div>
                      {repo.imageUrl && (
                        <div className="overflow-hidden rounded-md border border-outline-subtle bg-surface-secondary">
                          <img
                            src={repo.imageUrl}
                            alt={`${repo.name} screenshot`}
                            referrerPolicy="no-referrer"
                            className="h-36 w-full object-cover"
                          />
                        </div>
                      )}
                      <h3 className="font-headline text-title-lg text-on-surface">{repo.name}</h3>
                      <p className="font-body text-body-md text-text-secondary">
                        {repo.description}
                      </p>
                    </div>

                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between font-body text-body-sm text-text-secondary tabular-nums">
                        <span>
                          Stars: {repo.stargazers_count} · Forks: {repo.forks_count}
                        </span>
                        <span>Updated {repo.updated_at}</span>
                      </div>
                      <footer className="flex flex-wrap items-center gap-gutter-sm border-t border-outline-subtle pt-gutter-sm">
                        <button
                          type="button"
                          onClick={() => onOpenModal(repo)}
                          className="inline-flex items-center gap-gutter-xs rounded-md bg-primary px-3 py-1.5 font-body text-label-md text-on-primary hover:brightness-110 transition-all"
                        >
                          Details
                        </button>
                        {repo.html_url && (
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-secondary px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
                          >
                            GitHub
                          </a>
                        )}
                        {repo.homepage && (
                          <a
                            href={repo.homepage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-gutter-xs rounded-md border border-primary/40 bg-primary-container px-3 py-1.5 font-body text-label-md text-on-primary-container hover:brightness-110 transition-all"
                          >
                            Live Demo
                          </a>
                        )}
                      </footer>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-outline bg-surface-card p-gutter-xl text-center">
              <span
                className="material-symbols-outlined text-headline-lg text-primary mb-gutter-sm"
                aria-hidden="true"
              >
                search_off
              </span>
              <h3 className="font-headline text-title-lg text-on-surface mb-gutter-xs">
                No matching repositories
              </h3>
              <p className="font-body text-body-md text-text-secondary mb-gutter-md">
                Try clearing your search query or switching back to All Repositories.
              </p>
              <button
                type="button"
                onClick={() => setProjectState({ tab: 'all', filter: 'all', search: '' })}
                className="rounded-md bg-primary px-gutter-md py-2 font-body text-label-lg text-on-primary hover:brightness-110"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 6. CERTIFICATIONS & CREDENTIALS SECTION */}
      <section id="certifications" className="bg-surface-secondary py-section border-y border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-primary uppercase tracking-wider">
                Verified Learning
              </span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Certifications &amp; Credentials
              </h2>
            </div>

            <div className="flex flex-wrap gap-gutter-xs">
              <button
                type="button"
                onClick={() => setCertFilter('all')}
                className={`rounded-full px-3 py-1.5 font-body text-label-md transition-colors whitespace-nowrap ${
                  certFilter === 'all'
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline bg-surface-card text-text-secondary hover:border-primary'
                }`}
              >
                All ({certifications.length})
              </button>
              {certCategories.map((cat) => {
                const active = certFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCertFilter(cat)}
                    className={`rounded-full px-3 py-1.5 font-body text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'border border-outline bg-surface-card text-text-secondary hover:border-primary'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overview Stats */}
          <div className="mb-gutter-xl grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
            <div className="rounded-lg border border-outline bg-surface-card p-gutter-lg">
              <p className="font-body text-body-sm text-text-secondary">Verified Courses</p>
              <p className="font-headline text-headline-lg text-primary tabular-nums mt-1">
                {certifications.length}
              </p>
            </div>
            <div className="rounded-lg border border-outline bg-surface-card p-gutter-lg">
              <p className="font-body text-body-sm text-text-secondary">Focus Areas</p>
              <p className="font-headline text-headline-md text-on-surface mt-1">
                Cybersecurity &amp; Web
              </p>
            </div>
            <div className="rounded-lg border border-outline bg-surface-card p-gutter-lg">
              <p className="font-body text-body-sm text-text-secondary">Issuing Institutions</p>
              <p className="font-headline text-headline-md text-on-surface mt-1">
                {Array.from(new Set(certifications.map((c) => c.issuer))).join(' · ') || '—'}
              </p>
            </div>
          </div>

          {/* Credential Cards */}
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 items-stretch">
            {visibleCerts.map((cert) => (
              <article
                key={cert.id ?? cert.title}
                className="flex flex-col justify-between gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-md">
                    <span className="rounded-full border border-primary/30 bg-primary-container px-3 py-1 font-body text-label-md text-on-primary-container">
                      {cert.category}
                    </span>
                    <span
                      className="material-symbols-outlined text-headline-md text-primary"
                      aria-hidden="true"
                    >
                      {cert.icon}
                    </span>
                  </div>
                  {cert.imageUrl && (
                    <div className="overflow-hidden rounded-md border border-outline-subtle bg-surface-secondary">
                      <img
                        src={cert.imageUrl}
                        alt={`${cert.title} certificate`}
                        referrerPolicy="no-referrer"
                        className="h-40 w-full object-cover"
                      />
                    </div>
                  )}
                  <h3 className="font-headline text-title-lg text-on-surface">{cert.title}</h3>
                  <p className="font-body text-body-md text-primary">
                    {cert.issuer}
                    {cert.issueDate ? ` · ${cert.issueDate}` : ''}
                  </p>
                  <p className="font-body text-body-md text-text-secondary">{cert.description}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline-subtle pt-gutter-md font-body text-body-sm text-text-secondary">
                  <span>Status: {cert.status}</span>
                  <div className="flex items-center gap-gutter-sm">
                    <span>Credential ID: {cert.credentialId}</span>
                    {cert.verificationUrl && (
                      <a
                        href={cert.verificationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline font-medium"
                      >
                        Verify
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. EDUCATION SECTION */}
      <section id="education" className="py-section">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-primary uppercase tracking-wider">
              Academic Background
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Education
            </h2>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {education.map((edu) => (
              <article
                key={edu.id ?? edu.degree}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg"
              >
                <div className="flex items-start gap-gutter-md">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-primary ${
                      edu.highlight
                        ? 'border border-primary/30 bg-primary-container'
                        : 'border border-outline bg-surface-secondary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      {edu.icon}
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-lg text-on-surface">{edu.degree}</h3>
                    <p className="font-body text-body-md text-primary">
                      {edu.institution}
                      {edu.dates ? ` · ${edu.dates}` : ''}
                    </p>
                    <p className="font-body text-body-sm text-text-secondary">{edu.details}</p>
                  </div>
                </div>
                <span
                  className={`self-start sm:self-center rounded-full px-gutter-md py-1 font-body text-label-md whitespace-nowrap ${
                    edu.highlight
                      ? 'border border-primary/30 bg-primary-container text-on-primary-container'
                      : 'border border-outline bg-surface-secondary text-text-secondary'
                  }`}
                >
                  {edu.status}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CV & RESUME DOCUMENTS SECTION */}
      <section id="documents" className="bg-surface-secondary py-section border-t border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-primary uppercase tracking-wider">
                Credentials &amp; Documents
              </span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                CV &amp; Resume
              </h2>
              <p className="font-body text-body-md text-text-secondary max-w-prose">
                Preview or download my latest Curriculum Vitae and Resume directly in PDF format.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-2 items-stretch">
            {DOCUMENT_CARDS.map((card) => (
              <DocumentCard
                key={card.type}
                config={card}
                document={documents[card.type]}
                onView={(docType) => setPreviewDocType(docType)}
                onRequestDocument={() => onNavigateView('home', 'contact')}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 9. CONTACT SECTION */}
      <section id="contact" className="bg-surface py-section border-t border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-primary uppercase tracking-wider">
              Get in Touch
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Contact
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-start">
            {/* Left Column: Direct Contact Info */}
            <div className="flex flex-col gap-gutter-md lg:col-span-5">
              {emailLink && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="flex items-center gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-container text-primary">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      mail
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-body text-label-md text-text-secondary">Email</p>
                    <p className="font-body text-title-md text-on-surface truncate">
                      {contactEmail}
                    </p>
                  </div>
                </a>
              )}

              {whatsappLink && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-container text-primary">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      chat
                    </span>
                  </div>
                  <div>
                    <p className="font-body text-label-md text-text-secondary">WhatsApp</p>
                    <p className="font-body text-title-md text-on-surface tabular-nums">
                      {whatsappDisplay}
                    </p>
                  </div>
                </a>
              )}

              {linkedinLink && (
                <a
                  href={linkedinLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-container text-primary">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      person
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-body text-label-md text-text-secondary">LinkedIn</p>
                    <p className="font-body text-title-md text-on-surface truncate">
                      {linkedinLink.displayValue}
                    </p>
                  </div>
                </a>
              )}

              {githubLink && (
                <a
                  href={githubLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors hover:border-primary"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-container text-primary">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      code
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-body text-label-md text-text-secondary">GitHub</p>
                    <p className="font-body text-title-md text-on-surface truncate">
                      {githubLink.displayValue}
                    </p>
                  </div>
                </a>
              )}
            </div>

            {/* Right Column: Ready to Start a Project + Contact Form */}
            <div className="flex flex-col gap-gutter-lg rounded-lg border border-outline bg-surface-card p-gutter-lg lg:p-gutter-xl lg:col-span-7">
              <div className="flex flex-col gap-gutter-sm border-b border-outline-subtle pb-gutter-lg">
                <h3 className="font-headline text-headline-md text-on-surface">
                  Ready to Start a Project?
                </h3>
                <p className="font-body text-body-md text-text-secondary">
                  Reach out directly via Email, WhatsApp, or LinkedIn, or send a structured
                  inquiry below.
                </p>
                <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
                  <a
                    href={`mailto:${contactEmail}`}
                    className="inline-flex items-center gap-gutter-xs rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-md py-2 font-body text-label-lg text-on-primary"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      mail
                    </span>
                    <span>Send Email</span>
                  </a>
                  {whatsappLink && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-secondary px-gutter-md py-2 font-body text-label-lg text-on-surface hover:border-primary"
                    >
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {linkedinLink && (
                    <a
                      href={linkedinLink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-secondary px-gutter-md py-2 font-body text-label-lg text-on-surface hover:border-primary"
                    >
                      <span>LinkedIn</span>
                    </a>
                  )}
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className="flex flex-col gap-gutter-md" noValidate>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-md text-on-surface">Name</span>
                    <input
                      id="cf-name"
                      type="text"
                      required
                      value={draft.name}
                      onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Your full name"
                      className="w-full rounded-md border border-outline bg-surface-secondary px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-text-secondary/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-md text-on-surface">Email</span>
                    <input
                      id="cf-email"
                      type="email"
                      required
                      value={draft.email}
                      onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full rounded-md border border-outline bg-surface-secondary px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-text-secondary/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Subject</span>
                  <input
                    id="cf-subject"
                    type="text"
                    required
                    value={draft.subject}
                    onChange={(e) => setDraft((prev) => ({ ...prev, subject: e.target.value }))}
                    placeholder="Project inquiry or collaboration"
                    className="w-full rounded-md border border-outline bg-surface-secondary px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-text-secondary/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Message</span>
                  <textarea
                    id="cf-message"
                    rows={4}
                    required
                    value={draft.message}
                    onChange={(e) => setDraft((prev) => ({ ...prev, message: e.target.value }))}
                    placeholder="Tell me about your project or idea..."
                    className="w-full rounded-md border border-outline bg-surface-secondary px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-text-secondary/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                {feedback && (
                  <div
                    role="status"
                    className={`rounded-md border px-gutter-md py-3 font-body text-body-sm ${
                      feedback.type === 'error'
                        ? 'border-error/50 bg-error/10 text-error'
                        : 'border-primary/40 bg-primary-container text-on-primary-container'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-text-secondary">
                    Drafts auto-save locally in your browser.
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-gutter-sm rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-lg py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 transition-transform hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <DocumentPreviewModal
        activeDocType={previewDocType}
        documents={documents}
        onSwitchType={(nextType) => setPreviewDocType(nextType)}
        onClose={() => setPreviewDocType(null)}
      />
    </main>
  );
}
