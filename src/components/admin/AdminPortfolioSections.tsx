import { useState, type FormEvent } from 'react';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  MediaAssetItem,
  SocialLinkItem,
} from '../../data/portfolioData';
import {
  createCertification,
  createEducation,
  createExperience,
  createSocialLink,
  deleteCertification,
  deleteEducation,
  deleteExperience,
  deleteSocialLink,
  updateCertification,
  updateEducation,
  updateExperience,
  updateSocialLink,
} from '../../lib/adminApi';
import {
  AdminField,
  AdminModal,
  ConfirmDeleteModal,
  ImagePickerField,
  inputClassName,
  selectClassName,
} from './AdminUi';

// ============================================================================
// EXPERIENCE MANAGEMENT
// ============================================================================
export function ExperienceSection({
  experiences,
  onChange,
  onNotify,
  onAuthError,
}: {
  experiences: ExperienceItem[];
  onChange: (next: ExperienceItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [editing, setEditing] = useState<ExperienceItem | null>(null);
  const [bulletsText, setBulletsText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [deleting, setDeleting] = useState<ExperienceItem | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      role: '',
      organization: '',
      period: '',
      locationAndType: '',
      bullets: [],
      tags: [],
      accent: 'primary',
      sortOrder: experiences.length + 1,
    });
    setBulletsText('');
    setTagsText('');
  };

  const openEdit = (item: ExperienceItem) => {
    setEditing({ ...item });
    setBulletsText(item.bullets.join('\n'));
    setTagsText(item.tags.join(', '));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const payload: ExperienceItem = {
        ...editing,
        bullets: bulletsText
          .split('\n')
          .map((b) => b.trim())
          .filter(Boolean),
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
      if (editing.id) {
        const res = await updateExperience(editing.id, payload);
        onChange(experiences.map((x) => (x.id === res.experience.id ? res.experience : x)));
        onNotify(`Updated experience "${res.experience.role}".`);
      } else {
        const res = await createExperience(payload);
        onChange([...experiences, res.experience]);
        onNotify(`Added experience "${res.experience.role}".`);
      }
      setEditing(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save experience.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting?.id) return;
    setBusy(true);
    try {
      await deleteExperience(deleting.id);
      onChange(experiences.filter((x) => x.id !== deleting.id));
      onNotify(`Deleted experience "${deleting.role}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete experience.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Experience Management</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Manage work, freelance, academic roles, responsibilities, and timeline ordering.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
          <span>Add Experience</span>
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {experiences.map((item) => (
          <div
            key={item.id ?? item.role}
            className="flex flex-col gap-3 rounded-lg border border-outline bg-surface-card p-5"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <h3 className="font-headline text-title-md text-on-surface">{item.role}</h3>
                <p className="font-body text-body-sm text-primary">
                  {item.organization} · {item.period}
                </p>
                {item.locationAndType && (
                  <p className="font-body text-label-md text-text-secondary">
                    {item.locationAndType}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary"
                >
                  <span className="material-symbols-outlined text-label-lg">edit</span>
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(item)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error"
                >
                  <span className="material-symbols-outlined text-label-lg">delete</span>
                  <span>Delete</span>
                </button>
              </div>
            </div>

            {item.bullets.length > 0 && (
              <ul className="list-disc pl-5 font-body text-body-sm text-text-secondary space-y-1">
                {item.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-outline-subtle bg-surface px-2 py-0.5 font-mono text-label-sm text-text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <AdminModal
          title={editing.id ? `Edit Experience: ${editing.role}` : 'Add Experience Entry'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Job Title / Role" required>
                <input
                  type="text"
                  required
                  value={editing.role}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Organization" required>
                <input
                  type="text"
                  required
                  value={editing.organization}
                  onChange={(e) => setEditing({ ...editing, organization: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Duration / Period" required>
                <input
                  type="text"
                  required
                  value={editing.period}
                  onChange={(e) => setEditing({ ...editing, period: e.target.value })}
                  placeholder="2025 — Present"
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Location & Type">
                <input
                  type="text"
                  value={editing.locationAndType}
                  onChange={(e) => setEditing({ ...editing, locationAndType: e.target.value })}
                  placeholder="Karachi · Full-time / Remote"
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Timeline Accent">
                <select
                  value={editing.accent}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      accent: e.target.value === 'secondary' ? 'secondary' : 'primary',
                    })
                  }
                  className={selectClassName}
                >
                  <option value="primary">Primary Sky Blue</option>
                  <option value="secondary">Secondary Deep Blue</option>
                </select>
              </AdminField>
              <AdminField label="Timeline Sort Order">
                <input
                  type="number"
                  value={editing.sortOrder ?? 0}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <AdminField label="Key Responsibilities" hint="One bullet point per line">
              <textarea
                rows={4}
                value={bulletsText}
                onChange={(e) => setBulletsText(e.target.value)}
                className={inputClassName}
              />
            </AdminField>

            <AdminField label="Skill Tags" hint="Comma separated">
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className={inputClassName}
              />
            </AdminField>

            <div className="flex justify-end gap-3 border-t border-outline-subtle pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2 font-body text-label-lg text-on-primary disabled:opacity-60"
              >
                {busy ? 'Saving...' : editing.id ? 'Save Changes' : 'Add Experience'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={`${deleting.role} at ${deleting.organization}`}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ============================================================================
// CERTIFICATIONS MANAGEMENT
// ============================================================================
export function CertificationsSection({
  certifications,
  mediaItems,
  onMediaUploaded,
  onChange,
  onNotify,
  onAuthError,
}: {
  certifications: CertificationItem[];
  mediaItems: MediaAssetItem[];
  onMediaUploaded: (item: MediaAssetItem) => void;
  onChange: (next: CertificationItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [editing, setEditing] = useState<CertificationItem | null>(null);
  const [deleting, setDeleting] = useState<CertificationItem | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      category: 'Web & Development',
      icon: 'workspace_premium',
      title: '',
      issuer: '',
      issueDate: '',
      description: '',
      status: 'Completed',
      credentialId: 'On Request',
      verificationUrl: '',
      imageUrl: '',
      sortOrder: certifications.length + 1,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      if (editing.id) {
        const res = await updateCertification(editing.id, editing);
        onChange(certifications.map((c) => (c.id === res.certification.id ? res.certification : c)));
        onNotify(`Updated certification "${res.certification.title}".`);
      } else {
        const res = await createCertification(editing);
        onChange([...certifications, res.certification]);
        onNotify(`Added certification "${res.certification.title}".`);
      }
      setEditing(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save certification.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting?.id) return;
    setBusy(true);
    try {
      await deleteCertification(deleting.id);
      onChange(certifications.filter((c) => c.id !== deleting.id));
      onNotify(`Deleted certification "${deleting.title}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete certification.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">
            Certifications Management
          </h2>
          <p className="font-body text-body-sm text-text-secondary">
            Manage credentials, issuing organizations, issue dates, verification links, and images.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
          <span>Add Certification</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {certifications.map((cert) => (
          <div
            key={cert.id ?? cert.title}
            className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-card p-5"
          >
            <div className="flex flex-col gap-3">
              {cert.imageUrl && (
                <div className="h-36 w-full overflow-hidden rounded-md border border-outline-subtle bg-surface">
                  <img
                    src={cert.imageUrl}
                    alt={cert.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface text-primary">
                    <span className="material-symbols-outlined text-title-lg">{cert.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-title-md text-on-surface">{cert.title}</h3>
                    <p className="font-body text-body-sm text-primary">
                      {cert.issuer}
                      {cert.issueDate ? ` · ${cert.issueDate}` : ''}
                    </p>
                  </div>
                </div>
                <span className="rounded bg-primary-container px-2 py-0.5 font-mono text-label-sm text-primary shrink-0">
                  {cert.status}
                </span>
              </div>

              <p className="font-body text-body-sm text-text-secondary">{cert.description}</p>
              <div className="flex flex-wrap items-center gap-3 font-mono text-label-sm text-text-secondary">
                <span>ID: {cert.credentialId}</span>
                {cert.verificationUrl && (
                  <a
                    href={cert.verificationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Verify Credential
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-subtle pt-3">
              <button
                type="button"
                onClick={() => setEditing({ ...cert })}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-label-lg">edit</span>
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleting(cert)}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error"
              >
                <span className="material-symbols-outlined text-label-lg">delete</span>
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <AdminModal
          title={editing.id ? `Edit Certification: ${editing.title}` : 'Add Certification'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <ImagePickerField
              label="Certificate Image"
              value={editing.imageUrl || ''}
              category="certificate"
              mediaItems={mediaItems}
              onChange={(url) => setEditing({ ...editing, imageUrl: url })}
              onMediaUploaded={onMediaUploaded}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Certification Title" required>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Issuing Organization" required>
                <input
                  type="text"
                  required
                  value={editing.issuer}
                  onChange={(e) => setEditing({ ...editing, issuer: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Category">
                <input
                  type="text"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Issue Date">
                <input
                  type="text"
                  value={editing.issueDate || ''}
                  onChange={(e) => setEditing({ ...editing, issueDate: e.target.value })}
                  placeholder="e.g. Mar 2025"
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Credential ID">
                <input
                  type="text"
                  value={editing.credentialId}
                  onChange={(e) => setEditing({ ...editing, credentialId: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Verification URL">
                <input
                  type="url"
                  value={editing.verificationUrl || ''}
                  onChange={(e) => setEditing({ ...editing, verificationUrl: e.target.value })}
                  placeholder="https://..."
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Status">
                <input
                  type="text"
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Material Icon">
                <input
                  type="text"
                  value={editing.icon}
                  onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <AdminField label="Description">
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className={inputClassName}
              />
            </AdminField>

            <div className="flex justify-end gap-3 border-t border-outline-subtle pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2 font-body text-label-lg text-on-primary disabled:opacity-60"
              >
                {busy ? 'Saving...' : editing.id ? 'Save Certification' : 'Add Certification'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={deleting.title}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ============================================================================
// EDUCATION MANAGEMENT
// ============================================================================
export function EducationSection({
  education,
  onChange,
  onNotify,
  onAuthError,
}: {
  education: EducationItem[];
  onChange: (next: EducationItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [editing, setEditing] = useState<EducationItem | null>(null);
  const [deleting, setDeleting] = useState<EducationItem | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      icon: 'school',
      degree: '',
      institution: '',
      dates: '',
      details: '',
      status: 'Completed',
      highlight: false,
      sortOrder: education.length + 1,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      if (editing.id) {
        const res = await updateEducation(editing.id, editing);
        onChange(education.map((ed) => (ed.id === res.education.id ? res.education : ed)));
        onNotify(`Updated education record "${res.education.degree}".`);
      } else {
        const res = await createEducation(editing);
        onChange([...education, res.education]);
        onNotify(`Added education record "${res.education.degree}".`);
      }
      setEditing(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save education record.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting?.id) return;
    setBusy(true);
    try {
      await deleteEducation(deleting.id);
      onChange(education.filter((ed) => ed.id !== deleting.id));
      onNotify(`Deleted education record "${deleting.degree}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete education record.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Education Management</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Manage degrees, diplomas, institutions, study dates, and curriculum notes.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
          <span>Add Education</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {education.map((edu) => (
          <div
            key={edu.id ?? edu.degree}
            className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-card p-5"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface text-primary">
                    <span className="material-symbols-outlined text-title-lg">{edu.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-title-md text-on-surface">{edu.degree}</h3>
                    <p className="font-body text-body-sm text-primary">
                      {edu.institution}
                      {edu.dates ? ` · ${edu.dates}` : ''}
                    </p>
                  </div>
                </div>
                <span className="rounded bg-primary-container px-2 py-0.5 font-mono text-label-sm text-primary shrink-0">
                  {edu.status}
                </span>
              </div>
              <p className="font-body text-body-sm text-text-secondary">{edu.details}</p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-subtle pt-3">
              <button
                type="button"
                onClick={() => setEditing({ ...edu })}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-label-lg">edit</span>
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleting(edu)}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error"
              >
                <span className="material-symbols-outlined text-label-lg">delete</span>
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <AdminModal
          title={editing.id ? `Edit Education: ${editing.degree}` : 'Add Education Record'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Degree / Qualification" required>
                <input
                  type="text"
                  required
                  value={editing.degree}
                  onChange={(e) => setEditing({ ...editing, degree: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Institution" required>
                <input
                  type="text"
                  required
                  value={editing.institution}
                  onChange={(e) => setEditing({ ...editing, institution: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Study Dates">
                <input
                  type="text"
                  value={editing.dates || ''}
                  onChange={(e) => setEditing({ ...editing, dates: e.target.value })}
                  placeholder="2024 — Present"
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Status">
                <input
                  type="text"
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  placeholder="Current / Completed"
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Material Icon">
                <input
                  type="text"
                  value={editing.icon}
                  onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Sort Order">
                <input
                  type="number"
                  value={editing.sortOrder ?? 0}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <AdminField label="Education Details">
              <textarea
                rows={3}
                value={editing.details}
                onChange={(e) => setEditing({ ...editing, details: e.target.value })}
                className={inputClassName}
              />
            </AdminField>

            <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={editing.highlight}
                onChange={(e) => setEditing({ ...editing, highlight: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              <span>Highlight card on public portfolio</span>
            </label>

            <div className="flex justify-end gap-3 border-t border-outline-subtle pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2 font-body text-label-lg text-on-primary disabled:opacity-60"
              >
                {busy ? 'Saving...' : editing.id ? 'Save Education' : 'Add Education'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={deleting.degree}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ============================================================================
// SOCIAL LINKS MANAGEMENT
// ============================================================================
export function SocialLinksSection({
  socialLinks,
  onChange,
  onNotify,
  onAuthError,
}: {
  socialLinks: SocialLinkItem[];
  onChange: (next: SocialLinkItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [editing, setEditing] = useState<SocialLinkItem | null>(null);
  const [deleting, setDeleting] = useState<SocialLinkItem | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      platform: 'website',
      label: '',
      url: '',
      displayValue: '',
      icon: 'link',
      visible: true,
      sortOrder: socialLinks.length + 1,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      if (editing.id) {
        const res = await updateSocialLink(editing.id, editing);
        onChange(socialLinks.map((l) => (l.id === res.socialLink.id ? res.socialLink : l)));
        onNotify(`Updated social link "${res.socialLink.label}".`);
      } else {
        const res = await createSocialLink(editing);
        onChange([...socialLinks, res.socialLink]);
        onNotify(`Added social link "${res.socialLink.label}".`);
      }
      setEditing(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save social link.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting?.id) return;
    setBusy(true);
    try {
      await deleteSocialLink(deleting.id);
      onChange(socialLinks.filter((l) => l.id !== deleting.id));
      onNotify(`Deleted social link "${deleting.label}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete social link.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Social Links Management</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Manage GitHub, LinkedIn, WhatsApp, Email, and external links. WhatsApp automatically
            normalizes to display only one local number while generating the international link internally.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
          <span>Add Link</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {socialLinks.map((link) => (
          <div
            key={link.id ?? link.label}
            className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-outline bg-surface text-primary">
                  <span className="material-symbols-outlined text-title-lg">{link.icon}</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline text-title-md text-on-surface">{link.label}</h3>
                    <span className="font-mono text-label-sm text-text-secondary uppercase">
                      {link.platform}
                    </span>
                  </div>
                  <p className="truncate font-body text-body-sm text-primary">{link.displayValue}</p>
                  <p className="truncate font-mono text-label-sm text-text-secondary">{link.url}</p>
                </div>
              </div>
              <span
                className={`rounded px-2 py-0.5 font-mono text-label-sm shrink-0 ${
                  link.visible
                    ? 'bg-primary-container text-primary'
                    : 'bg-surface text-text-secondary border border-outline'
                }`}
              >
                {link.visible ? 'Visible' : 'Hidden'}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-subtle pt-3">
              <button
                type="button"
                onClick={() => setEditing({ ...link })}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-label-lg">edit</span>
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleting(link)}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error"
              >
                <span className="material-symbols-outlined text-label-lg">delete</span>
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <AdminModal
          title={editing.id ? `Edit Social Link: ${editing.label}` : 'Add Social Link'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Platform Key" required hint="e.g. github, linkedin, whatsapp, email, x">
                <input
                  type="text"
                  required
                  value={editing.platform}
                  onChange={(e) => setEditing({ ...editing, platform: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Label" required>
                <input
                  type="text"
                  required
                  value={editing.label}
                  onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField
                label={
                  editing.platform.toLowerCase() === 'whatsapp'
                    ? 'WhatsApp Display Number (Single Format Only)'
                    : 'Display Value'
                }
                required
                hint={
                  editing.platform.toLowerCase() === 'whatsapp'
                    ? 'Shown publicly as e.g. 03282305784; wa.me URL is computed automatically.'
                    : undefined
                }
              >
                <input
                  type="text"
                  required
                  value={editing.displayValue}
                  onChange={(e) => setEditing({ ...editing, displayValue: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Material Icon">
                <input
                  type="text"
                  value={editing.icon}
                  onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            {editing.platform.toLowerCase() !== 'whatsapp' && (
              <AdminField label="Target URL" required>
                <input
                  type="text"
                  required
                  value={editing.url}
                  onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                  placeholder="https://... or mailto:..."
                  className={inputClassName}
                />
              </AdminField>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Sort Order">
                <input
                  type="number"
                  value={editing.sortOrder}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className={inputClassName}
                />
              </AdminField>
              <label className="flex items-center gap-2 pt-6 font-body text-body-sm text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.visible}
                  onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                <span>Visible on public portfolio</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-outline-subtle pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2 font-body text-label-lg text-on-primary disabled:opacity-60"
              >
                {busy ? 'Saving...' : editing.id ? 'Save Link' : 'Add Link'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={deleting.label}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
