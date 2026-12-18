import { useState } from 'react';
import { STACK_MATRIX } from '../data/portfolioData';
import type { LivePortfolioState } from '../hooks/usePortfolioData';
import { SkillCloud3D } from './SkillCloud3D';

interface SkillsShowcaseViewProps {
  portfolio: LivePortfolioState;
}

const SKILL_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'Frontend', label: 'Frontend' },
  { id: 'Backend', label: 'Backend & DB' },
  { id: 'AI', label: 'AI & APIs' },
  { id: 'Tools', label: 'Tools & Security' },
] as const;

export function SkillsShowcaseView({ portfolio }: SkillsShowcaseViewProps) {
  const { skills, projects } = portfolio.data;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [paused, setPaused] = useState<boolean>(prefersReduced);
  const [activeCat, setActiveCat] = useState<string>('all');
  const [activeSearchTerm, setActiveSearchTerm] = useState<string>('');

  const cloudLabels = skills.filter((s) => s.inCloud).map((s) => s.name);

  const filteredSkills = skills.filter((s) => {
    const catMatch = activeCat === 'all' || s.category === activeCat;
    const termMatch =
      !activeSearchTerm ||
      s.name.toLowerCase().includes(activeSearchTerm.toLowerCase()) ||
      s.usedIn.join(' ').toLowerCase().includes(activeSearchTerm.toLowerCase());
    return catMatch && termMatch;
  });

  const bannerText = activeSearchTerm
    ? `Filtered by: ${activeSearchTerm}`
    : activeCat === 'all'
      ? `Showing all technologies across ${projects.length} repositories`
      : `Showing ${activeCat} skills`;

  return (
    <main id="skills-main" className="flex-1">
      {/* 1. HEADER & TWO-COLUMN INTERACTIVE SKILLS CLOUD + PROFICIENCY BARS */}
      <section className="relative overflow-hidden py-section">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-primary uppercase tracking-wider">
                Technical Stack
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-display-lg text-on-surface text-balance">
                Skills &amp; Expertise
              </h1>
              <p className="font-body text-body-lg text-text-secondary max-w-prose text-pretty">
                Every technology below is backed by my public GitHub repositories, package
                dependencies, or verified coursework—with repository counts instead of arbitrary
                percentages.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs rounded-full border border-primary/30 bg-primary-container px-gutter-md py-1.5 font-body text-label-md text-on-primary-container">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  verified
                </span>
                <span>{skills.length} Verified Technologies</span>
              </span>
            </div>
          </div>

          {/* Two-Column Layout */}
          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-stretch">
            {/* Left Card: Interactive Drag-to-Rotate Skill Cloud */}
            <article className="flex flex-col justify-between gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg lg:col-span-5">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Interactive Skill Cloud
                  </h2>
                  <p className="font-body text-body-sm text-text-secondary">
                    Drag to rotate · Click any skill to filter
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex items-center gap-gutter-xs rounded-md border border-outline bg-surface-secondary px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    3d_rotation
                  </span>
                  <span>{paused ? 'Resume' : 'Pause'}</span>
                </button>
              </div>

              <SkillCloud3D
                skills={cloudLabels}
                radius={128}
                heightClass="h-96"
                paused={paused}
                interactiveButtons
                activeSkill={activeSearchTerm}
                onSelectSkill={(label) => {
                  setActiveSearchTerm(label);
                  setActiveCat('all');
                }}
              />

              <div className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-subtle bg-surface-secondary px-gutter-md py-2.5 font-body text-body-sm text-text-secondary">
                <span>{bannerText}</span>
                {activeSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setActiveSearchTerm('')}
                    className="font-body text-label-md text-primary hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </article>

            {/* Right Card: Skills & Where They Have Been Used */}
            <article className="flex flex-col gap-gutter-md rounded-lg border border-outline bg-surface-card p-gutter-lg lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-subtle pb-gutter-md">
                <div>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Skills &amp; Repository Usage
                  </h2>
                  <p className="font-body text-body-sm text-text-secondary">
                    Animated bars scaled by verified repository &amp; training usage
                  </p>
                </div>
                <div className="flex flex-wrap gap-gutter-xs">
                  {SKILL_CATEGORIES.map((cat) => {
                    const active = activeCat === cat.id && !activeSearchTerm;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setActiveCat(cat.id);
                          setActiveSearchTerm('');
                        }}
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

              <div className="flex flex-col gap-gutter-md">
                {filteredSkills.length > 0 ? (
                  filteredSkills.map((skill) => (
                    <div
                      key={skill.id}
                      className="flex flex-col gap-gutter-xs rounded-md border border-outline-subtle bg-surface-secondary p-gutter-md"
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                          <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                            {skill.icon || 'code'}
                          </span>
                          <span>{skill.name}</span>
                        </span>
                        <span className="font-body text-label-md text-primary tabular-nums">
                          {skill.repos} {skill.repos === 1 ? 'repo' : 'repos'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface border border-outline-subtle">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-highlight transition-all duration-300"
                          style={{ width: skill.width }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                        <span className="font-body text-body-sm text-text-secondary mr-1">
                          Used in:
                        </span>
                        {skill.usedIn.map((u) => (
                          <span
                            key={u}
                            className="rounded-full border border-outline bg-surface-card px-2.5 py-0.5 font-body text-label-md text-text-secondary"
                          >
                            {u}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-md border border-outline-subtle bg-surface-secondary p-gutter-lg text-center">
                    <p className="font-body text-body-md text-text-secondary mb-gutter-sm">
                      No direct skill bar matched &ldquo;{activeSearchTerm}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSearchTerm('')}
                      className="rounded-md bg-primary px-gutter-md py-1.5 font-body text-label-md text-on-primary"
                    >
                      Show All Skills
                    </button>
                  </div>
                )}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 2. TECHNOLOGY CATEGORY BREAKDOWN */}
      <section className="bg-surface-secondary py-section border-t border-outline-subtle">
        <div className="mx-auto max-w-7xl px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-primary uppercase tracking-wider">
              Verified Stack Matrix
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Stack by Domain
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3 items-stretch">
            {STACK_MATRIX.map((group) => (
              <article
                key={group.title}
                className="flex flex-col gap-gutter-sm rounded-lg border border-outline bg-surface-card p-gutter-lg"
              >
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">
                    {group.icon}
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface">{group.title}</h3>
                </div>
                <p className="font-body text-body-sm text-text-secondary">{group.description}</p>
                <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
                  {group.items.map((item) => (
                    <span
                      key={item.label}
                      className={`rounded-full px-3 py-1 font-body text-label-md ${
                        item.primary
                          ? 'border border-primary/30 bg-primary-container text-on-primary-container'
                          : 'border border-outline bg-surface-secondary text-text-secondary'
                      }`}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
