import { type RepositoryItem } from '../data/portfolioData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { LivePortfolioState } from '../hooks/usePortfolioData';
import { AvatarImage } from './AvatarImage';

interface ProjectsShowcaseViewProps {
  portfolio: LivePortfolioState;
  favorites: string[];
  onToggleFavorite: (repoName: string) => void;
  onOpenModal: (repo: RepositoryItem) => void;
}

interface ShowcaseFilterState {
  tab: 'all' | 'featured' | 'favorites';
  filter: string;
  search: string;
  sort: 'updated' | 'demos' | 'alpha';
}

const SHOWCASE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'TypeScript', label: 'TypeScript' },
  { id: 'AI & Full-Stack', label: 'AI & Full-Stack' },
  { id: 'HTML', label: 'HTML & Portfolio' },
  { id: 'Cybersecurity', label: 'Cybersecurity' },
];

const ZAIQA_DEPENDENCIES = [
  { name: 'react', primary: true },
  { name: 'typescript', primary: true },
  { name: '@google/genai', primary: false },
  { name: 'express', primary: false },
  { name: 'tailwindcss', primary: false },
  { name: 'vite', primary: false },
  { name: 'lucide-react', primary: false },
  { name: 'motion', primary: false },
];

export function ProjectsShowcaseView({
  portfolio,
  favorites,
  onToggleFavorite,
  onOpenModal,
}: ProjectsShowcaseViewProps) {
  const { profile, settings, projects } = portfolio.data;
  const [state, setState] = useLocalStorage<ShowcaseFilterState>('shayan_showcase_filters', {
    tab: 'all',
    filter: 'all',
    search: '',
    sort: 'updated',
  });

  const q = state.search.trim().toLowerCase();
  const filtered = projects
    .filter((r) => {
      if (state.tab === 'featured' && !r.featured) return false;
      if (state.tab === 'favorites' && !favorites.includes(r.name)) return false;
      if (state.filter !== 'all' && r.category !== state.filter && r.language !== state.filter) {
        return false;
      }
      if (
        q &&
        !(
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.tech.join(' ').toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (state.sort === 'alpha') return a.name.localeCompare(b.name);
      if (state.sort === 'demos') return (b.homepage ? 1 : 0) - (a.homepage ? 1 : 0);
      return b.updated_at.localeCompare(a.updated_at);
    });

  const statusText =
    portfolio.syncState === 'synced'
      ? 'Synced with GitHub API'
      : portfolio.syncState === 'syncing'
        ? 'Syncing GitHub API...'
        : 'Cached GitHub Snapshot';

  const featuredCount = projects.filter((p) => p.featured).length;
  const liveDemoCount = projects.filter((p) => Boolean(p.homepage)).length;

  const flagship =
    projects.find((p) => p.name === 'Zaiqa-Flame-Web') ||
    projects.find((p) => p.featured) ||
    projects[0];

  const tsCount = projects.filter((p) => p.language === 'TypeScript').length;
  const secCount = projects.filter((p) => p.category === 'Cybersecurity').length;
  const webCount = Math.max(0, projects.length - tsCount - secCount);
  const totalSafe = Math.max(1, projects.length);

  return (
    <main id="showcase" className="flex-1">
      {/* 1. GITHUB INTEGRATION & PROFILE TELEMETRY HEADER */}
      <section className="relative overflow-hidden border-b border-outline-subtle bg-surface-secondary py-section">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-primary uppercase tracking-wider">
                GitHub REST API Showcase
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-display-lg text-on-surface text-balance">
                Featured Projects &amp; Repositories
              </h1>
              <p className="font-body text-body-lg text-text-secondary max-w-prose text-pretty">
                Live repository telemetry, architecture breakdowns, and deployed web applications
                synced from{' '}
                <strong className="text-on-surface font-semibold">
                  github.com/{settings.githubHandle}
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs rounded-full border border-primary/30 bg-primary-container px-gutter-md py-1.5 font-body text-label-md text-on-primary-container">
                <span className="h-2 w-2 rounded-full bg-cyan-highlight" />
                <span>{statusText}</span>
              </span>
              <button
                type="button"
                onClick={portfolio.refreshGitHub}
                className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-card px-gutter-md py-2 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  refresh
                </span>
                <span>Refresh API</span>
              </button>
            </div>
          </div>

          {/* GitHub Profile Banner + 4 Authentic Metrics */}
          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-stretch">
            {/* Profile Card */}
            <article className="flex flex-col justify-between gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg lg:col-span-5">
              <div className="flex items-center gap-gutter-md">
                <div className="h-16 w-16 overflow-hidden rounded-xl border border-primary/50 shrink-0">
                  <AvatarImage
                    src={profile.avatarUrl}
                    initials={profile.initials}
                    handle={settings.githubHandle}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-gutter-xs">
                    <h2 className="font-headline text-title-lg text-on-surface truncate">
                      {profile.name}
                    </h2>
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      verified
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-primary">
                    @{settings.githubHandle} · {profile.shortLocation}
                  </p>
                  <p className="font-body text-body-sm text-text-secondary mt-1 line-clamp-2">
                    {portfolio.githubBio}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline-subtle pt-gutter-md">
                <span className="font-body text-body-sm text-text-secondary tabular-nums">
                  {settings.memberSince}
                </span>
                <a
                  href={`https://github.com/${settings.githubHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-gutter-xs rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-md py-2 font-body text-label-md text-on-primary hover:brightness-110 transition-all"
                >
                  <span>View GitHub Profile</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </div>
            </article>

            {/* Metrics + Language Distribution */}
            <div className="flex flex-col justify-between gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
                <div className="rounded-md border border-outline-subtle bg-surface-secondary p-gutter-md">
                  <p className="font-body text-label-md text-text-secondary">Public Repos</p>
                  <p className="font-headline text-headline-md text-primary tabular-nums mt-1">
                    {projects.length}
                  </p>
                </div>
                <div className="rounded-md border border-outline-subtle bg-surface-secondary p-gutter-md">
                  <p className="font-body text-label-md text-text-secondary">Live Demos</p>
                  <p className="font-headline text-headline-md text-cyan-highlight tabular-nums mt-1">
                    {liveDemoCount}
                  </p>
                </div>
                <div className="rounded-md border border-outline-subtle bg-surface-secondary p-gutter-md">
                  <p className="font-body text-label-md text-text-secondary">Total Stars</p>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                    {portfolio.totalStars}
                  </p>
                </div>
                <div className="rounded-md border border-outline-subtle bg-surface-secondary p-gutter-md">
                  <p className="font-body text-label-md text-text-secondary">Total Forks</p>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                    {portfolio.totalForks}
                  </p>
                </div>
              </div>

              {/* Repository Stack Breakdown */}
              <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                <div className="flex flex-wrap items-center justify-between gap-gutter-xs font-body text-label-md">
                  <span className="text-on-surface">Repository Stack Breakdown</span>
                  <span className="text-text-secondary tabular-nums">
                    TypeScript ({tsCount}) · Web/HTML ({webCount}) · Security Study ({secCount})
                  </span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-secondary border border-outline-subtle">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${(tsCount / totalSafe) * 100}%` }}
                    title={`TypeScript: ${tsCount} repositories`}
                  />
                  <div
                    className="h-full bg-secondary"
                    style={{ width: `${(webCount / totalSafe) * 100}%` }}
                    title={`HTML & Web: ${webCount} repositories`}
                  />
                  <div
                    className="h-full bg-cyan-highlight"
                    style={{ width: `${(secCount / totalSafe) * 100}%` }}
                    title={`Cybersecurity Study: ${secCount} repositories`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SPOTLIGHT CASE STUDY */}
      {flagship && (
        <section className="py-section">
          <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
            <div className="mb-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-primary uppercase tracking-wider">
                  Featured Spotlight
                </span>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Flagship Deployment
                </h2>
              </div>
            </div>

            <article className="grid grid-cols-1 gap-gutter-lg rounded-lg border border-primary/40 bg-surface-card p-gutter-lg lg:grid-cols-12 lg:p-gutter-xl">
              <div className="flex flex-col justify-between gap-gutter-md lg:col-span-7">
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="inline-flex items-center gap-gutter-xs rounded-full border border-primary/30 bg-primary-container px-3 py-1 font-body text-label-md text-on-primary-container">
                      <span className="h-2 w-2 rounded-full bg-cyan-highlight" />
                      <span>{flagship.status || 'Live on Vercel'}</span>
                    </span>
                    <span className="rounded-full border border-outline bg-surface-secondary px-3 py-1 font-body text-label-md text-text-secondary">
                      {flagship.language} · {flagship.category}
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-md text-on-surface">{flagship.name}</h3>
                  <p className="font-body text-body-md text-text-secondary text-pretty">
                    {flagship.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md border-y border-outline-subtle py-gutter-md">
                  <div>
                    <h4 className="font-headline text-title-md text-on-surface mb-1">
                      Problem &amp; Solution
                    </h4>
                    <p className="font-body text-body-sm text-text-secondary">
                      {flagship.solution || flagship.problem}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-headline text-title-md text-on-surface mb-1">Architecture</h4>
                    <p className="font-body text-body-sm text-text-secondary">
                      {flagship.architecture}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {flagship.homepage && (
                    <a
                      href={flagship.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-gutter-xs rounded-md bg-gradient-to-r from-primary to-secondary px-gutter-md py-2.5 font-body text-label-lg text-on-primary hover:brightness-110 transition-all"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        rocket_launch
                      </span>
                      <span>Open Live Demo</span>
                    </a>
                  )}
                  {flagship.html_url && (
                    <a
                      href={flagship.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-secondary px-gutter-md py-2.5 font-body text-label-lg text-on-surface hover:border-primary hover:text-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        code
                      </span>
                      <span>Inspect Repository</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Technical Spec Summary Box */}
              <div className="flex flex-col justify-between gap-gutter-md rounded-md border border-outline bg-surface-secondary p-gutter-lg lg:col-span-5">
                <div>
                  <h4 className="font-headline text-title-md text-on-surface mb-gutter-sm">
                    Verified Package Dependencies
                  </h4>
                  <div className="flex flex-wrap gap-gutter-xs">
                    {(flagship.name === 'Zaiqa-Flame-Web'
                      ? ZAIQA_DEPENDENCIES
                      : flagship.tech.map((t, idx) => ({ name: t, primary: idx < 2 }))
                    ).map((dep) => (
                      <span
                        key={dep.name}
                        className={`rounded-full px-3 py-1 font-body text-label-md ${
                          dep.primary
                            ? 'border border-primary/30 bg-primary-container text-on-primary-container'
                            : 'border border-outline bg-surface-card text-text-secondary'
                        }`}
                      >
                        {dep.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-outline-subtle pt-gutter-md flex flex-col gap-gutter-xs font-body text-body-sm text-text-secondary tabular-nums">
                  <div className="flex justify-between">
                    <span>Primary Language</span>
                    <span className="text-on-surface">{flagship.language}</span>
                  </div>
                  {flagship.homepage && (
                    <div className="flex justify-between">
                      <span>Deployment</span>
                      <span className="text-primary">
                        {flagship.homepage.replace(/^https?:\/\//, '')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Last Updated</span>
                    <span className="text-on-surface">{flagship.updated_at}</span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* 3. INTERACTIVE REPOSITORY EXPLORER */}
      <section className="bg-surface-secondary py-section border-t border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-lg flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-primary uppercase tracking-wider">
              All Repositories
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Explore GitHub Repositories
            </h2>
          </div>

          {/* Filter & Search Controls */}
          <div className="mb-gutter-xl flex flex-col gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-md lg:p-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              {/* Tabs */}
              <div
                className="inline-flex rounded-md border border-outline bg-surface-secondary p-1"
                role="tablist"
                aria-label="Repository view"
              >
                {(
                  [
                    { id: 'all', label: `All (${projects.length})` },
                    { id: 'featured', label: `Featured (${featuredCount})` },
                    { id: 'favorites', label: 'Saved' },
                  ] as const
                ).map((tab) => {
                  const active = state.tab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setState((prev) => ({ ...prev, tab: tab.id }))}
                      className={`rounded-sm px-gutter-md py-1.5 font-body text-label-md sm:text-label-lg transition-colors whitespace-nowrap ${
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

              {/* Search + Sort */}
              <div className="flex flex-wrap items-center gap-gutter-sm w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <span
                    className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-title-md text-text-secondary"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={state.search}
                    onChange={(e) => setState((prev) => ({ ...prev, search: e.target.value }))}
                    placeholder="Search repositories..."
                    aria-label="Search repositories"
                    className="w-full rounded-md border border-outline bg-surface-secondary pl-10 pr-gutter-md py-2 font-body text-body-md text-on-surface placeholder:text-text-secondary/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <select
                  aria-label="Sort repositories"
                  value={state.sort}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      sort: e.target.value as ShowcaseFilterState['sort'],
                    }))
                  }
                  className="rounded-md border border-outline bg-surface-secondary px-3 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="updated">Recently Updated</option>
                  <option value="demos">Live Demos First</option>
                  <option value="alpha">Alphabetical</option>
                </select>
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-gutter-sm border-t border-outline-subtle pt-gutter-md">
              <span className="font-body text-label-md text-text-secondary mr-1">Category:</span>
              {SHOWCASE_CATEGORIES.map((cat) => {
                const active = state.filter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, filter: cat.id }))}
                    className={`rounded-full px-3 py-1 font-body text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-primary-container border border-primary/40 text-on-primary-container'
                        : 'border border-outline bg-surface-secondary text-text-secondary hover:border-primary'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid */}
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3 items-stretch">
              {filtered.map((repo) => {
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
                      <div className="flex flex-wrap gap-gutter-xs pt-1">
                        {repo.tech.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-outline bg-surface-secondary px-2.5 py-0.5 font-body text-label-md text-text-secondary"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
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
                          Inspect Details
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
                Try clearing your search query or resetting category filters.
              </p>
              <button
                type="button"
                onClick={() =>
                  setState({ tab: 'all', filter: 'all', search: '', sort: 'updated' })
                }
                className="rounded-md bg-primary px-gutter-md py-2 font-body text-label-lg text-on-primary hover:brightness-110"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
