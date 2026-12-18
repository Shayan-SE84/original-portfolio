import { useEffect, useState } from 'react';
import type {
  DocumentType,
  PortfolioDocumentItem,
  PortfolioDocumentsMap,
} from '../../data/portfolioData';
import { deleteDocument, uploadDocument } from '../../lib/adminApi';
import { formatDocumentDate, formatFileSize } from '../DocumentPreviewModal';
import { PdfViewer } from '../PdfViewer';
import { AdminField, ConfirmDeleteModal, inputClassName } from './AdminUi';

const MAX_PDF_BYTES = 10 * 1024 * 1024;

function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  const limit = Math.min(16, bytes.length);
  let head = '';
  for (let i = 0; i < limit; i++) {
    head += String.fromCharCode(bytes[i]);
  }
  return head.includes('%PDF-');
}

async function validateClientPdfFile(file: File): Promise<string | null> {
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !isPdfExt) {
    return 'Unsupported file format. Please select a valid PDF (.pdf) file.';
  }
  if (file.size <= 0) {
    return 'The selected PDF file appears to be empty.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return 'PDF file exceeds the 10 MB maximum size limit.';
  }
  try {
    const headBuffer = await file.slice(0, 16).arrayBuffer();
    const headBytes = new Uint8Array(headBuffer);
    if (!hasPdfMagicHeader(headBytes)) {
      return 'Corrupted or invalid PDF file: missing %PDF- header signature.';
    }
  } catch {
    return 'Unable to read the selected PDF file.';
  }
  return null;
}

interface DocumentCardProps {
  docType: DocumentType;
  label: string;
  defaultTitle: string;
  helperText: string;
  document: PortfolioDocumentItem | null;
  onDocumentsUpdated: (next: PortfolioDocumentsMap) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}

function DocumentManagementCard({
  docType,
  label,
  defaultTitle,
  helperText,
  document: doc,
  onDocumentsUpdated,
  onNotify,
  onAuthError,
}: DocumentCardProps) {
  const [title, setTitle] = useState(doc?.title || defaultTitle);
  const [uploading, setUploading] = useState(false);
  const [deletingModal, setDeletingModal] = useState(false);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setTitle(doc?.title || defaultTitle);
  }, [doc?.title, defaultTitle]);

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    setStatusMessage(null);

    const validationError = await validateClientPdfFile(file);
    if (validationError) {
      setStatusMessage({ type: 'error', text: validationError });
      onNotify(validationError, 'error');
      return;
    }

    setUploading(true);
    try {
      const wasExisting = Boolean(doc);
      const res = await uploadDocument(docType, file, title);
      onDocumentsUpdated(res.documents);
      const actionMsg = wasExisting
        ? `${label} replaced with "${res.document.originalName}".`
        : `${label} uploaded: "${res.document.originalName}".`;
      setStatusMessage({ type: 'success', text: actionMsg });
      onNotify(actionMsg);
    } catch (err) {
      onAuthError(err);
      const errMsg = err instanceof Error ? err.message : `Failed to upload ${label}.`;
      setStatusMessage({ type: 'error', text: errMsg });
      onNotify(errMsg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeletingBusy(true);
    setStatusMessage(null);
    try {
      const res = await deleteDocument(docType);
      onDocumentsUpdated(res.documents);
      setShowPreview(false);
      setDeletingModal(false);
      const msg = `${label} removed from storage.`;
      setStatusMessage({ type: 'success', text: msg });
      onNotify(msg);
    } catch (err) {
      onAuthError(err);
      const errMsg = err instanceof Error ? err.message : `Failed to remove ${label}.`;
      setStatusMessage({ type: 'error', text: errMsg });
      onNotify(errMsg, 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="flex flex-col justify-between gap-5 rounded-lg border border-outline bg-surface-card p-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-subtle pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary-container text-primary">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {docType === 'cv' ? 'article' : 'badge'}
              </span>
            </div>
            <div>
              <h3 className="font-headline text-title-lg text-on-surface">{label}</h3>
              <p className="font-body text-body-sm text-text-secondary">{helperText}</p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 font-mono text-label-sm whitespace-nowrap ${
              doc
                ? 'border border-primary/30 bg-primary-container text-primary'
                : 'border border-outline bg-surface text-text-secondary'
            }`}
          >
            {doc ? 'Active PDF' : 'Not Uploaded'}
          </span>
        </div>

        <AdminField
          label="Display Title"
          hint="Applied when uploading or replacing this PDF document."
        >
          <input
            type="text"
            value={title}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={defaultTitle}
            className={inputClassName}
          />
        </AdminField>

        {doc ? (
          <div className="flex flex-col gap-2 rounded-md border border-outline-subtle bg-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface min-w-0">
                <span
                  className="material-symbols-outlined text-title-md text-primary shrink-0"
                  aria-hidden="true"
                >
                  picture_as_pdf
                </span>
                <span className="truncate font-medium">{doc.originalName}</span>
              </span>
              <span className="font-mono text-label-sm text-primary shrink-0">
                {formatFileSize(doc.sizeBytes)}
              </span>
            </div>
            <p className="font-mono text-label-sm text-text-secondary">
              Last updated: {formatDocumentDate(doc.updatedAt)}
            </p>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-outline bg-surface p-5 text-center">
            <span
              className="material-symbols-outlined text-headline-md text-text-secondary/60"
              aria-hidden="true"
            >
              upload_file
            </span>
            <p className="mt-1 font-body text-body-sm text-text-secondary">
              No {label} PDF is currently stored. Upload a PDF below.
            </p>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className={`rounded-md border px-3.5 py-2.5 font-body text-body-sm ${
              statusMessage.type === 'error'
                ? 'border-error/40 bg-error/10 text-error'
                : 'border-primary/40 bg-primary-container/60 text-on-primary-container'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {showPreview && doc && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="font-mono text-label-sm text-primary">
                PDF Preview ({doc.originalName})
              </span>
              <a
                href={doc.viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-label-md text-primary hover:underline"
              >
                Open in New Tab
              </a>
            </div>
            <PdfViewer
              key={doc.viewUrl}
              url={doc.viewUrl}
              title={doc.title}
              heightClass="h-[420px]"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-outline-subtle pt-4">
        <label className="cursor-pointer inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {doc ? 'sync' : 'upload_file'}
          </span>
          <span>
            {uploading
              ? 'Uploading PDF...'
              : doc
                ? `Replace ${docType === 'cv' ? 'CV' : 'Resume'}`
                : `Upload ${docType === 'cv' ? 'CV' : 'Resume'}`}
          </span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              void handleFileSelect(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>

        {doc && (
          <>
            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3.5 py-2 font-body text-label-lg text-on-surface hover:border-primary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {showPreview ? 'visibility_off' : 'visibility'}
              </span>
              <span>{showPreview ? 'Hide Preview' : 'Preview PDF'}</span>
            </button>

            <a
              href={doc.downloadUrl}
              download={doc.downloadName || (docType === 'cv' ? 'Shayan-Khan-CV.pdf' : 'Shayan-Khan-Resume.pdf')}
              className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3.5 py-2 font-body text-label-lg text-on-surface hover:border-primary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                download
              </span>
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={() => setDeletingModal(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-2 font-body text-label-lg text-error hover:border-error transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                delete
              </span>
              <span>Remove</span>
            </button>
          </>
        )}
      </div>

      {deletingModal && doc && (
        <ConfirmDeleteModal
          itemLabel={`${label} (${doc.originalName})`}
          busy={deletingBusy}
          onCancel={() => setDeletingModal(false)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </div>
  );
}

export function AdminDocumentsSection({
  documents,
  onChange,
  onNotify,
  onAuthError,
}: {
  documents: PortfolioDocumentsMap;
  onChange: (next: PortfolioDocumentsMap) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-card p-5">
        <h2 className="font-headline text-title-lg text-on-surface">
          CV &amp; Resume Document Management
        </h2>
        <p className="font-body text-body-sm text-text-secondary">
          Upload, replace, preview, or remove your Curriculum Vitae (CV) and Professional Resume
          independently. PDFs (up to 10 MB) are stored persistently on the server and updated
          immediately on your public portfolio.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <DocumentManagementCard
          docType="cv"
          label="Curriculum Vitae (CV)"
          defaultTitle="Curriculum Vitae (CV)"
          helperText="Full academic and technical profile PDF. Managed independently from your Resume."
          document={documents.cv}
          onDocumentsUpdated={onChange}
          onNotify={onNotify}
          onAuthError={onAuthError}
        />

        <DocumentManagementCard
          docType="resume"
          label="Professional Resume"
          defaultTitle="Professional Resume"
          helperText="Focused career summary PDF. Managed independently from your CV."
          document={documents.resume}
          onDocumentsUpdated={onChange}
          onNotify={onNotify}
          onAuthError={onAuthError}
        />
      </div>
    </div>
  );
}
