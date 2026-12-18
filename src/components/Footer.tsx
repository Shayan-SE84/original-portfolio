import { PROFILE_DATA } from '../data/portfolioData';
import type { AppView } from './Navbar';

interface FooterProps {
  initials?: string;
  brandName?: string;
  footerBio?: string;
  copyrightName?: string;
  contactEmail?: string;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

const FOOTER_LINKS: Array<{ label: string; sectionId: string }> = [
  { label: 'Home', sectionId: 'home' },
  { label: 'About', sectionId: 'about' },
  { label: 'Skills', sectionId: 'skills' },
  { label: 'Projects', sectionId: 'projects' },
  { label: 'Education', sectionId: 'education' },
  { label: 'Contact', sectionId: 'contact' },
];

export function Footer({
  initials = PROFILE_DATA.initials,
  brandName = PROFILE_DATA.name,
  footerBio = 'Software Engineering student at MAJU building full-stack web applications and exploring cybersecurity.',
  copyrightName = PROFILE_DATA.name,
  contactEmail = PROFILE_DATA.email,
  onNavigate,
}: FooterProps) {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-outline-subtle bg-surface py-gutter-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-lg px-gutter-md lg:px-gutter-lg">
        <div className="flex flex-col justify-between gap-gutter-lg md:flex-row md:items-center">
          <div className="flex flex-col gap-gutter-xs max-w-md">
            <div className="flex items-center gap-gutter-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-primary to-secondary text-on-primary font-headline text-label-lg">
                {initials}
              </div>
              <span className="font-headline text-title-lg text-on-surface">{brandName}</span>
            </div>
            <p className="font-body text-body-sm text-text-secondary">{footerBio}</p>
          </div>

          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap gap-gutter-md font-body text-label-md text-text-secondary"
          >
            {FOOTER_LINKS.map((link) => (
              <button
                key={link.sectionId}
                type="button"
                onClick={() => onNavigate('home', link.sectionId)}
                className="hover:text-primary transition-colors whitespace-nowrap"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <button
            id="back-to-top"
            type="button"
            aria-label="Back to top"
            onClick={scrollToTop}
            className="inline-flex self-start md:self-auto items-center gap-gutter-xs rounded-md border border-outline bg-surface-card px-3 py-2 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_upward
            </span>
            <span>Back to Top</span>
          </button>
        </div>

        <div className="flex flex-col items-start justify-between gap-gutter-sm border-t border-outline-subtle pt-gutter-md sm:flex-row sm:items-center font-body text-body-sm text-text-secondary">
          <p>
            © {year} {copyrightName}. All rights reserved.
          </p>
          <div className="flex items-center gap-gutter-md">
            <a href={`mailto:${contactEmail}`} className="hover:text-primary transition-colors">
              {contactEmail}
            </a>
            <span aria-hidden="true" className="text-outline">
              ·
            </span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('admin');
              }}
              className="hover:text-primary transition-colors"
            >
              Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
