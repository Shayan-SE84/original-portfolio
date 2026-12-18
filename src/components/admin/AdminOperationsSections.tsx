import { useState, type FormEvent } from 'react';
import type {
  ContactMessageItem,
  MediaAssetItem,
  SiteSettings,
} from '../../data/portfolioData';
import {
  deleteMedia,
  deleteMessage,
  replaceMedia,
  updateMessage,
  updateSettings,
  uploadMedia,
} from '../../lib/adminApi';
import {
  AdminField,
  ConfirmDeleteModal,
  inputClassName,
  selectClassName,
  validateClientImageFile,
} from './AdminUi';

// ============================================================================
// CONTACT MESSAGES MANAGEMENT
// ============================================================================
export function MessagesSection({
  messages,
  onChange,
  onNotify,
  onAuthError,
}: {
  messages: ContactMessageItem[];
  onChange: (next: ContactMessageItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread' | ContactMessageItem['status']>('all');
  const [selectedId, setSelectedId] = useState<number | null>(messages[0]?.id ?? null);
  const [deleting, setDeleting] = useState<ContactMessageItem | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = messages.filter((m) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !m.isRead;
    return m.status === filter;
  });

  const selected =
    messages.find((m) => m.id === selectedId) ||
    filtered[0] ||
    null;

  const handleToggleRead = async (msg: ContactMessageItem) => {
    try {
      const res = await updateMessage(msg.id, { isRead: !msg.isRead });
      onChange(messages.map((m) => (m.id === msg.id ? res.message : m)));
      onNotify(res.message.isRead ? 'Marked as read.' : 'Marked as unread.');
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to update message.', 'error');
    }
  };

  const handleStatusChange = async (
    msg: ContactMessageItem,
    status: ContactMessageItem['status']
  ) => {
    try {
      const res = await updateMessage(msg.id, { status, isRead: true });
      onChange(messages.map((m) => (m.id === msg.id ? res.message : m)));
      onNotify(`Message status changed to ${status.replace('_', ' ')}.`);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteMessage(deleting.id);
      const next = messages.filter((m) => m.id !== deleting.id);
      onChange(next);
      if (selectedId === deleting.id) {
        setSelectedId(next[0]?.id ?? null);
      }
      onNotify('Contact message deleted.');
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete message.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Contact Inbox</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Private contact submissions ({unreadCount} unread of {messages.length} total). Never
            exposed publicly.
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className={`${selectClassName} sm:max-w-[200px]`}
        >
          <option value="all">All Messages ({messages.length})</option>
          <option value="unread">Unread ({unreadCount})</option>
          <option value="new">Status: New</option>
          <option value="in_progress">Status: In Progress</option>
          <option value="replied">Status: Replied</option>
          <option value="archived">Status: Archived</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-outline bg-surface-card p-10 text-center">
          <span className="material-symbols-outlined text-headline-lg text-text-secondary/50">
            inbox
          </span>
          <p className="mt-2 font-body text-body-md text-text-secondary">
            No contact messages match this filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* List */}
          <div className="lg:col-span-5 flex flex-col gap-2">
            {filtered.map((msg) => {
              const active = selected?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(msg.id);
                    if (!msg.isRead) {
                      void updateMessage(msg.id, { isRead: true }).then((res) => {
                        onChange(messages.map((m) => (m.id === msg.id ? res.message : m)));
                      });
                    }
                  }}
                  className={`flex flex-col gap-1.5 rounded-lg border p-4 text-left transition-all ${
                    active
                      ? 'border-primary bg-primary-container/40'
                      : 'border-outline bg-surface-card hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-title-md text-on-surface truncate flex items-center gap-2">
                      {!msg.isRead && (
                        <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                      {msg.name}
                    </span>
                    <span className="font-mono text-label-sm uppercase text-primary shrink-0">
                      {msg.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface truncate">{msg.subject}</p>
                  <div className="flex items-center justify-between font-mono text-label-sm text-text-secondary">
                    <span className="truncate">{msg.email}</span>
                    <span className="shrink-0">{msg.createdAt.slice(0, 10)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail */}
          {selected && (
            <div className="lg:col-span-7 flex flex-col justify-between gap-5 rounded-lg border border-outline bg-surface-card p-6">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-subtle pb-4">
                  <div>
                    <h3 className="font-headline text-title-lg text-on-surface">
                      {selected.subject}
                    </h3>
                    <p className="mt-1 font-body text-body-sm text-primary">
                      From {selected.name} &lt;{selected.email}&gt;
                    </p>
                    <p className="font-mono text-label-sm text-text-secondary">
                      Received {selected.createdAt.replace('T', ' ').slice(0, 19)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleRead(selected)}
                      className="rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary"
                    >
                      {selected.isRead ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(selected)}
                      className="rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="whitespace-pre-wrap rounded-md border border-outline-subtle bg-surface p-4 font-body text-body-md text-on-surface">
                  {selected.message}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-subtle pt-4">
                <div className="flex items-center gap-2">
                  <span className="font-body text-label-md text-text-secondary">Status:</span>
                  <select
                    value={selected.status}
                    onChange={(e) =>
                      void handleStatusChange(
                        selected,
                        e.target.value as ContactMessageItem['status']
                      )
                    }
                    className={`${selectClassName} w-auto`}
                  >
                    <option value="new">New</option>
                    <option value="in_progress">In Progress</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                  className="inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2 font-body text-label-lg text-on-primary hover:brightness-110"
                >
                  <span className="material-symbols-outlined text-title-md">reply</span>
                  <span>Reply via Email</span>
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={`${deleting.name} — ${deleting.subject}`}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ============================================================================
// MEDIA LIBRARY MANAGEMENT
// ============================================================================
export function MediaSection({
  media,
  onChange,
  onNotify,
  onAuthError,
}: {
  media: MediaAssetItem[];
  onChange: (next: MediaAssetItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [category, setCategory] = useState<MediaAssetItem['category']>('project');
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<MediaAssetItem | null>(null);
  const [busy, setBusy] = useState(false);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    const errMsg = validateClientImageFile(file);
    if (errMsg) {
      onNotify(errMsg, 'error');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadMedia(file, category);
      onChange([res.media, ...media]);
      onNotify(`Uploaded "${res.media.originalName}".`);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleReplace = async (id: number, file: File | undefined) => {
    if (!file) return;
    const errMsg = validateClientImageFile(file);
    if (errMsg) {
      onNotify(errMsg, 'error');
      return;
    }

    setReplacingId(id);
    try {
      const res = await replaceMedia(id, file);
      onChange(media.map((m) => (m.id === id ? res.media : m)));
      onNotify(`Replaced image with "${res.media.originalName}".`);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Replace failed.', 'error');
    } finally {
      setReplacingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteMedia(deleting.id);
      onChange(media.filter((m) => m.id !== deleting.id));
      onNotify(`Deleted "${deleting.originalName}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete media.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Media Library</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Upload, preview, replace, and delete profile photos, project screenshots, and
            certificate images (JPG, PNG, WebP, GIF up to 5 MB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MediaAssetItem['category'])}
            className={`${selectClassName} w-auto`}
          >
            <option value="profile">Profile Photo</option>
            <option value="project">Project Screenshot</option>
            <option value="certificate">Certificate</option>
            <option value="other">Other</option>
          </select>

          <label className="cursor-pointer inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all">
            <span className="material-symbols-outlined text-title-md">cloud_upload</span>
            <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                void handleUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {media.length === 0 ? (
        <div className="rounded-lg border border-outline bg-surface-card p-10 text-center">
          <span className="material-symbols-outlined text-headline-lg text-text-secondary/50">
            photo_library
          </span>
          <p className="mt-2 font-body text-body-md text-text-secondary">
            No uploaded images yet. Upload your first profile, project, or certificate image above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {media.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-lg border border-outline bg-surface-card"
            >
              <div className="h-44 w-full bg-surface">
                <img
                  src={item.url}
                  alt={item.originalName}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col gap-3 p-4">
                <div>
                  <p className="truncate font-headline text-title-md text-on-surface">
                    {item.originalName}
                  </p>
                  <p className="font-mono text-label-sm text-text-secondary">
                    {item.category} · {formatBytes(item.sizeBytes)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-outline-subtle pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(item.url);
                      onNotify('Image URL copied to clipboard.');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-outline bg-surface px-2.5 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-label-lg">content_copy</span>
                    <span>Copy URL</span>
                  </button>

                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-outline bg-surface px-2.5 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary">
                    <span className="material-symbols-outlined text-label-lg">sync</span>
                    <span>{replacingId === item.id ? 'Replacing...' : 'Replace'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={replacingId === item.id}
                      onChange={(e) => {
                        void handleReplace(item.id, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setDeleting(item)}
                    className="ml-auto inline-flex items-center gap-1 rounded-md border border-outline bg-surface px-2.5 py-1.5 font-body text-label-md text-error hover:border-error"
                  >
                    <span className="material-symbols-outlined text-label-lg">delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={deleting.originalName}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ============================================================================
// WEBSITE & SEO SETTINGS
// ============================================================================
export function SettingsSection({
  initialSettings,
  onSaved,
  onNotify,
  onAuthError,
}: {
  initialSettings: SiteSettings;
  onSaved: (settings: SiteSettings) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [form, setForm] = useState<SiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateSettings(form);
      setForm(res.settings);
      onSaved(res.settings);
      onNotify('Website & SEO settings updated.');
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-6 rounded-lg border border-outline bg-surface-card p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-subtle pb-4">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">
            Website &amp; SEO Settings
          </h2>
          <p className="font-body text-body-sm text-text-secondary">
            Configure page title, SEO metadata, contact channels, and footer copy. The approved
            Dark Navy + Sky Blue visual identity remains locked.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 disabled:opacity-60 transition-all"
        >
          <span className="material-symbols-outlined text-title-md">save</span>
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AdminField label="Website Title" required>
          <input
            type="text"
            required
            value={form.siteTitle}
            onChange={(e) => setForm((f) => ({ ...f, siteTitle: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="Availability Banner Text">
          <input
            type="text"
            value={form.availabilityText}
            onChange={(e) => setForm((f) => ({ ...f, availabilityText: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <AdminField label="Website Description (SEO)" required>
        <textarea
          rows={2}
          required
          value={form.siteDescription}
          onChange={(e) => setForm((f) => ({ ...f, siteDescription: e.target.value }))}
          className={inputClassName}
        />
      </AdminField>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AdminField label="OpenGraph Title">
          <input
            type="text"
            value={form.ogTitle}
            onChange={(e) => setForm((f) => ({ ...f, ogTitle: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="SEO Keywords">
          <input
            type="text"
            value={form.seoKeywords}
            onChange={(e) => setForm((f) => ({ ...f, seoKeywords: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <AdminField label="OpenGraph Description">
        <textarea
          rows={2}
          value={form.ogDescription}
          onChange={(e) => setForm((f) => ({ ...f, ogDescription: e.target.value }))}
          className={inputClassName}
        />
      </AdminField>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <AdminField label="Contact Email" required>
          <input
            type="email"
            required
            value={form.contactEmail}
            onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField
          label="WhatsApp Display Number"
          hint="Shown once publicly (e.g. 03282305784). International wa.me link is built automatically."
        >
          <input
            type="text"
            value={form.whatsappNumber}
            onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="GitHub Handle">
          <input
            type="text"
            value={form.githubHandle}
            onChange={(e) => setForm((f) => ({ ...f, githubHandle: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AdminField label="Footer Bio">
          <textarea
            rows={2}
            value={form.footerBio}
            onChange={(e) => setForm((f) => ({ ...f, footerBio: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <div className="flex flex-col gap-4">
          <AdminField label="Copyright Name">
            <input
              type="text"
              value={form.copyrightName}
              onChange={(e) => setForm((f) => ({ ...f, copyrightName: e.target.value }))}
              className={inputClassName}
            />
          </AdminField>
          <AdminField label="Member Since Label">
            <input
              type="text"
              value={form.memberSince}
              onChange={(e) => setForm((f) => ({ ...f, memberSince: e.target.value }))}
              className={inputClassName}
            />
          </AdminField>
        </div>
      </div>
    </form>
  );
}
