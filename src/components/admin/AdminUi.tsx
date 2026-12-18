import { useEffect, useState, type ReactNode } from 'react';
import type { MediaAssetItem } from '../../data/portfolioData';
import { uploadMedia } from '../../lib/adminApi';

export const inputClassName =
  'w-full rounded-md border border-outline bg-surface px-3.5 py-2.5 font-body text-body-sm text-on-surface placeholder:text-text-secondary/55 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors';

export const selectClassName =
  'w-full rounded-md border border-outline bg-surface px-3.5 py-2.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors';

export function AdminField({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-body text-label-md text-on-surface flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-primary">*</span>}
      </span>
      {children}
      {hint && <span className="font-body text-label-sm text-text-secondary">{hint}</span>}
    </label>
  );
}

export function AdminModal({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`relative flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-lg border border-outline bg-surface-secondary shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline-subtle bg-surface-card px-6 py-4">
          <div>
            <h3 className="font-headline text-title-lg text-on-surface">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 font-body text-body-sm text-text-secondary">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-outline bg-surface text-text-secondary hover:border-primary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({
  itemLabel,
  onCancel,
  onConfirm,
  busy,
}: {
  itemLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  return (
    <AdminModal
      title="Confirm Deletion"
      subtitle="This action permanently removes the record from your portfolio."
      onClose={onCancel}
      maxWidth="max-w-md"
    >
      <div className="flex flex-col gap-5">
        <div className="rounded-md border border-error/30 bg-error/10 p-4 font-body text-body-sm text-on-surface">
          Are you sure you want to delete <strong className="text-error">{itemLabel}</strong>?
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface hover:border-primary transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-md bg-error px-4 py-2 font-body text-label-lg text-on-error hover:brightness-110 disabled:opacity-60 transition-all"
          >
            <span className="material-symbols-outlined text-title-md">delete</span>
            <span>{busy ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </AdminModal>
  );
}

export function validateClientImageFile(file: File): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    return 'Unsupported file type. Please upload a JPG, PNG, WebP, or GIF image.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'Image file exceeds the 5 MB maximum size limit.';
  }
  return null;
}

export function ImagePickerField({
  label,
  value,
  category,
  mediaItems,
  onChange,
  onMediaUploaded,
}: {
  label: string;
  value: string;
  category: MediaAssetItem['category'];
  mediaItems: MediaAssetItem[];
  onChange: (url: string) => void;
  onMediaUploaded: (item: MediaAssetItem) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    const validationErr = validateClientImageFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const res = await uploadMedia(file, category);
      onMediaUploaded(res.media);
      onChange(res.media.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="font-body text-label-md text-on-surface">{label}</span>
      <div className="flex flex-col gap-3 rounded-md border border-outline bg-surface p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-md border border-outline-subtle bg-surface-card flex items-center justify-center">
            {value ? (
              <img src={value} alt={label} className="h-full w-full object-cover" />
            ) : (
              <span className="material-symbols-outlined text-text-secondary/50 text-headline-md">
                image
              </span>
            )}
          </div>

          <div className="flex-1 flex flex-col gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Paste image URL or upload below..."
              className={inputClassName}
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary-container px-3 py-1.5 font-body text-label-md text-primary hover:bg-primary hover:text-on-primary transition-colors">
                <span className="material-symbols-outlined text-label-lg">upload</span>
                <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    void handleFileChange(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              {mediaItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPicker((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface-card px-3 py-1.5 font-body text-label-md text-text-secondary hover:border-primary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-label-lg">photo_library</span>
                  <span>{showPicker ? 'Hide Library' : 'Choose Uploaded'}</span>
                </button>
              )}

              {value && (
                <button
                  type="button"
                  onClick={() => onChange('')}
                  className="inline-flex items-center gap-1 rounded-md border border-outline px-2.5 py-1.5 font-body text-label-md text-text-secondary hover:border-error hover:text-error transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {error && <p className="font-body text-label-md text-error">{error}</p>}

        {showPicker && mediaItems.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 border-t border-outline-subtle pt-3">
            {mediaItems.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.url);
                  setShowPicker(false);
                }}
                className={`group overflow-hidden rounded-md border text-left transition-all ${
                  value === m.url
                    ? 'border-primary ring-2 ring-primary/40'
                    : 'border-outline hover:border-primary'
                }`}
              >
                <img src={m.url} alt={m.originalName} className="h-14 w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
