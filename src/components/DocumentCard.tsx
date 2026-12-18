import { useEffect, useState } from 'react';
import type { DocumentType, PortfolioDocumentItem } from '../data/portfolioData';
import { formatDocumentDate, formatFileSize } from './DocumentPreviewModal';

export interface DocumentCardConfig {
  type: DocumentType;
  badge: string;
  defaultTitle: string;
  downloadFilename: string;
  icon: string;
  description: string;
  viewLabel: string;
  openTabLabel: string;
  downloadLabel: string;
  unavailableText: string;
}

interface DocumentCardProps {
  config: DocumentCardConfig;
  document: PortfolioDocumentItem | null;
  onView: (type: DocumentType) => void;
  onRequestDocument: () => void;
}

type ValidationStatus =
  | { state: 'checking' }
  | { state: 'valid' }
  | { state: 'invalid'; reason: string };

function hasPdfSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  const limit = Math.min(16, bytes.length);
  let head = '';
  for (let i = 0; i < limit; i++) {
    head += String.fromCharCode(bytes[i]);
  }
  return head.includes('%PDF-');
}

export function DocumentCard({
  config,
  document: doc,
  onView,
  onRequestDocument,
}: DocumentCardProps) {
  const [validation, setValidation] = useState<ValidationStatus>(
    doc ? { state: 'checking' } : { state: 'invalid', reason: config.unavailableText }
  );

  // Validate live PDF availability and binary signature before marking document Available
  useEffect(() => {
    if (!doc) {
      setValidation({ state: 'invalid', reason: config.unavailableText });
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    setValidation({ state: 'checking' });

    const verifyDocument = async () => {
      try {
        const res = await fetch(doc.viewUrl, {
          method: 'GET',
          cache: 'no-store',
          signal: abortController.signal,
        });

        if (res.status === 404) {
          throw new Error('PDF file not found on the server.');
        }

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok) {
          throw new Error(`Failed PDF request (HTTP ${res.status}).`);
        }
        if (!contentType.includes('application/pdf')) {
          throw new Error('Invalid PDF format: server did not return application/pdf.');
        }

        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        if (bytes.length < 5 || !hasPdfSignature(bytes)) {
          throw new Error('Corrupted PDF: invalid file signature.');
        }

        if (!cancelled) {
          setValidation({ state: 'valid' });
        }
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        const reason =
          err instanceof Error && err.message ? err.message : config.unavailableText;
        setValidation({ state: 'invalid', reason });
      }
    };

    void verifyDocument();

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [doc, config.unavailableText]);

  const isAvailable = Boolean(doc && validation.state === 'valid');
  const isChecking = Boolean(doc && validation.state === 'checking');
  const targetDownloadName = doc?.downloadName || config.downloadFilename;

  return (
    <article className="flex h-full flex-col justify-between gap-gutter-lg rounded-lg border border-outline bg-surface-card p-gutter-lg transition-colors duration-state-change hover:border-primary/60">
      <div className="flex flex-col gap-gutter-md">
        {/* Identical Header Alignment */}
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary-container text-primary">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {config.icon}
              </span>
            </div>
            <div className="min-w-0">
              <span className="block font-body text-label-md text-primary uppercase tracking-wider">
                {config.badge}
              </span>
              <h3 className="truncate font-headline text-title-lg text-on-surface">
                {doc ? doc.title : config.defaultTitle}
              </h3>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 font-body text-label-md whitespace-nowrap ${
              isAvailable
                ? 'border border-primary/30 bg-primary-container text-on-primary-container'
                : isChecking
                  ? 'border border-outline bg-surface-secondary text-primary'
                  : 'border border-outline bg-surface-secondary text-text-secondary'
            }`}
          >
            {isAvailable ? 'Available' : isChecking ? 'Verifying...' : 'Unavailable'}
          </span>
        </div>

        {/* Description */}
        <p className="font-body text-body-md text-text-secondary">{config.description}</p>

        {/* File Info / Error Row */}
        {doc && validation.state !== 'invalid' ? (
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs rounded-md border border-outline-subtle bg-surface-secondary px-gutter-md py-2.5 font-mono text-label-sm text-text-secondary">
            <span className="inline-flex items-center gap-1.5 text-on-surface truncate max-w-full">
              <span
                className="material-symbols-outlined text-title-md text-primary shrink-0"
                aria-hidden="true"
              >
                picture_as_pdf
              </span>
              <span className="truncate">{doc.originalName}</span>
            </span>
            <span className="tabular-nums shrink-0">{formatFileSize(doc.sizeBytes)}</span>
            <span className="shrink-0">Updated {formatDocumentDate(doc.updatedAt)}</span>
          </div>
        ) : (
          <div className="rounded-md border border-error/30 bg-error/10 px-gutter-md py-2.5 font-body text-body-sm text-error">
            {validation.state === 'invalid' ? validation.reason : config.unavailableText}
          </div>
        )}
      </div>

      {/* Identical Action Footer — Single Horizontal Row on Desktop */}
      {isAvailable && doc ? (
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 border-t border-outline-subtle pt-gutter-md">
          <button
            type="button"
            onClick={() => onView(config.type)}
            className="inline-flex h-10 min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-md border border-outline bg-surface-secondary px-2.5 xl:px-3.5 font-body text-[12px] xl:text-[13px] font-semibold leading-none whitespace-nowrap text-on-surface transition-colors duration-state-change hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[16px] xl:text-[18px] shrink-0" aria-hidden="true">
              visibility
            </span>
            <span>{config.viewLabel}</span>
          </button>

          <a
            href={doc.viewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-md border border-outline bg-surface-secondary px-2.5 xl:px-3.5 font-body text-[12px] xl:text-[13px] font-semibold leading-none whitespace-nowrap text-on-surface transition-colors duration-state-change hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[16px] xl:text-[18px] shrink-0" aria-hidden="true">
              open_in_new
            </span>
            <span>{config.openTabLabel}</span>
          </a>

          <a
            href={doc.downloadUrl}
            download={targetDownloadName}
            className="inline-flex h-10 min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-md border border-transparent bg-gradient-to-r from-primary to-secondary px-2.5 xl:px-3.5 font-body text-[12px] xl:text-[13px] font-semibold leading-none whitespace-nowrap text-on-primary shadow-md shadow-primary/20 transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-highlight"
          >
            <span className="material-symbols-outlined text-[16px] xl:text-[18px] shrink-0" aria-hidden="true">
              download
            </span>
            <span>{config.downloadLabel}</span>
          </a>
        </div>
      ) : isChecking ? (
        <div className="flex items-center border-t border-outline-subtle pt-gutter-md">
          <span className="inline-flex h-10 items-center gap-2 font-body text-label-md text-text-secondary">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-outline border-t-primary" />
            <span>Validating PDF document...</span>
          </span>
        </div>
      ) : (
        <div className="flex items-center border-t border-outline-subtle pt-gutter-md">
          <button
            type="button"
            onClick={onRequestDocument}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-outline bg-surface-secondary px-3.5 font-body text-label-lg whitespace-nowrap text-on-surface transition-colors hover:border-primary hover:text-primary"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              mail
            </span>
            <span>Request Document</span>
          </button>
        </div>
      )}
    </article>
  );
}
