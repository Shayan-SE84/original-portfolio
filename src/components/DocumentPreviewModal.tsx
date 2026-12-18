import { useEffect } from 'react';
import type { DocumentType, PortfolioDocumentsMap } from '../data/portfolioData';
import { PdfViewer } from './PdfViewer';

interface DocumentPreviewModalProps {
  activeDocType: DocumentType | null;
  documents: PortfolioDocumentsMap;
  onSwitchType: (type: DocumentType) => void;
  onClose: () => void;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDocumentDate(isoOrSqliteDate: string): string {
  if (!isoOrSqliteDate) return '';
  const normalized = isoOrSqliteDate.includes('T')
    ? isoOrSqliteDate
    : `${isoOrSqliteDate.replace(' ', 'T')}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrSqliteDate.slice(0, 10);
  }
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function DocumentPreviewModal({
  activeDocType,
  documents,
  onSwitchType,
  onClose,
}: DocumentPreviewModalProps) {
  useEffect(() => {
    if (!activeDocType) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDocType, onClose]);

  if (!activeDocType) return null;

  const doc = documents[activeDocType];
  const label = activeDocType === 'cv' ? 'Curriculum Vitae (CV)' : 'Professional Resume';
  const requiredDownloadName =
    doc?.downloadName || (activeDocType === 'cv' ? 'Shayan-Khan-CV.pdf' : 'Shayan-Khan-Resume.pdf');

  return (
    <div
      id="document-preview-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface/85 p-3 sm:p-gutter-md backdrop-blur-sm"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-outline bg-surface-card shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-subtle bg-surface-secondary px-gutter-md py-gutter-sm sm:px-gutter-lg sm:py-gutter-md">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-primary/30 bg-primary-container px-2.5 py-0.5 font-body text-label-sm text-on-primary-container uppercase tracking-wider">
                {activeDocType === 'cv' ? 'CV Document' : 'Resume Document'}
              </span>
              {doc && (
                <span className="font-mono text-label-sm text-text-secondary truncate">
                  {formatFileSize(doc.sizeBytes)} · Updated {formatDocumentDate(doc.updatedAt)}
                </span>
              )}
            </div>
            <h3
              id="doc-preview-title"
              className="mt-1 truncate font-headline text-title-lg text-on-surface"
            >
              {doc ? doc.title : label}
            </h3>
            {doc && (
              <p className="truncate font-mono text-label-sm text-text-secondary">
                {doc.originalName}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick switcher between CV & Resume */}
            <div
              className="inline-flex rounded-md border border-outline bg-surface p-0.5"
              role="tablist"
              aria-label="Switch document preview"
            >
              {(['cv', 'resume'] as const).map((type) => {
                const active = activeDocType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSwitchType(type)}
                    className={`rounded-sm px-2.5 py-1 font-body text-label-md transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-text-secondary hover:text-on-surface'
                    }`}
                  >
                    {type === 'cv' ? 'CV' : 'Resume'}
                  </button>
                );
              })}
            </div>

            {doc && (
              <>
                <a
                  href={doc.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    open_in_new
                  </span>
                  <span className="hidden sm:inline">Open in New Tab</span>
                </a>
                <a
                  href={doc.downloadUrl}
                  download={requiredDownloadName}
                  className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-primary to-secondary px-3 py-1.5 font-body text-label-md text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    download
                  </span>
                  <span>{activeDocType === 'cv' ? 'Download CV' : 'Download Resume'}</span>
                </a>
              </>
            )}

            <button
              type="button"
              aria-label="Close document preview"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline bg-surface text-text-secondary hover:border-primary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        {/* Viewer Body powered by PDF.js */}
        <div className="flex-1 overflow-y-auto bg-surface p-gutter-sm sm:p-gutter-md">
          {doc ? (
            <PdfViewer
              key={doc.viewUrl}
              url={doc.viewUrl}
              title={doc.title}
              heightClass="h-[66vh] min-h-[380px]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-outline bg-surface-card p-10 text-center">
              <span
                className="material-symbols-outlined text-display-md text-text-secondary/50"
                aria-hidden="true"
              >
                description
              </span>
              <h4 className="font-headline text-title-lg text-on-surface">
                Document Unavailable
              </h4>
              <p className="max-w-md font-body text-body-md text-text-secondary">
                {label} is currently unavailable. Please check back later or send an inquiry through
                the Contact section.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
