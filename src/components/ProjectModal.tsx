import { useEffect } from 'react';
import type { RepositoryItem } from '../data/portfolioData';

interface ProjectModalProps {
  repo: RepositoryItem | null;
  onClose: () => void;
}

export function ProjectModal({ repo, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!repo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [repo, onClose]);

  if (!repo) return null;

  return (
    <div
      id="project-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 p-gutter-md backdrop-blur-sm"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-outline bg-surface-card p-gutter-lg lg:p-gutter-xl shadow-2xl">
        <div className="flex items-start justify-between gap-gutter-md border-b border-outline-subtle pb-gutter-md mb-gutter-md">
          <div>
            <span id="modal-category" className="font-body text-label-md text-primary">
              {repo.language || repo.category} · {repo.status}
            </span>
            <h3 id="modal-title" className="font-headline text-headline-md text-on-surface mt-1">
              {repo.name}
            </h3>
          </div>
          <button
            id="modal-close"
            type="button"
            aria-label="Close project details"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline bg-surface-secondary text-text-secondary hover:border-primary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div id="modal-body" className="flex flex-col gap-gutter-md font-body text-body-md text-text-secondary">
          {repo.imageUrl && (
            <div className="overflow-hidden rounded-md border border-outline bg-surface-secondary">
              <img
                src={repo.imageUrl}
                alt={`${repo.name} preview`}
                referrerPolicy="no-referrer"
                className="w-full max-h-64 object-cover"
              />
            </div>
          )}
          <p>{repo.description}</p>
          {repo.problem && (
            <div>
              <h4 className="font-headline text-title-md text-on-surface mb-1">Problem Statement</h4>
              <p>{repo.problem}</p>
            </div>
          )}
          {repo.solution && (
            <div>
              <h4 className="font-headline text-title-md text-on-surface mb-1">Solution</h4>
              <p>{repo.solution}</p>
            </div>
          )}
          {repo.architecture && (
            <div>
              <h4 className="font-headline text-title-md text-on-surface mb-1">Architecture</h4>
              <p>{repo.architecture}</p>
            </div>
          )}
          {repo.features.length > 0 && (
            <div>
              <h4 className="font-headline text-title-md text-on-surface mb-1">Key Highlights</h4>
              <ul className="list-disc pl-5 flex flex-col gap-1">
                {repo.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
            {repo.html_url && (
              <a
                href={repo.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-gutter-md py-2 font-body text-label-lg text-on-primary hover:brightness-110 transition-all"
              >
                Inspect Repository
              </a>
            )}
            {repo.homepage && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-outline bg-surface-secondary px-gutter-md py-2 font-body text-label-lg text-on-surface hover:border-primary transition-colors"
              >
                Open Live Demo
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
