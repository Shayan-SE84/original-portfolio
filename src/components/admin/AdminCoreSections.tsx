import { useState, type FormEvent } from 'react';
import type {
  MediaAssetItem,
  ProfileData,
  RepositoryItem,
  SkillItem,
} from '../../data/portfolioData';
import {
  createProject,
  createSkill,
  deleteProject,
  deleteSkill,
  updateProfile,
  updateProject,
  updateSkill,
  type AdminDashboardData,
} from '../../lib/adminApi';
import {
  AdminField,
  AdminModal,
  ConfirmDeleteModal,
  ImagePickerField,
  inputClassName,
  selectClassName,
} from './AdminUi';

export type AdminTab =
  | 'dashboard'
  | 'profile'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'certifications'
  | 'education'
  | 'documents'
  | 'social'
  | 'messages'
  | 'media'
  | 'settings';

export function DashboardOverviewSection({
  data,
  onNavigateTab,
}: {
  data: AdminDashboardData;
  onNavigateTab: (tab: AdminTab) => void;
}) {
  const maxSkillCount = Math.max(
    1,
    ...data.analytics.skillsByCategory.map((item) => item.count)
  );
  const maxProjectCount = Math.max(
    1,
    ...data.analytics.projectsByCategory.map((item) => item.count)
  );

  const statCards = [
    {
      label: 'Total Projects',
      value: data.counts.projects,
      sub: `${data.counts.featuredProjects} featured · ${data.counts.visibleProjects} visible`,
      icon: 'folder_open',
      tab: 'projects' as AdminTab,
    },
    {
      label: 'Total Skills',
      value: data.counts.skills,
      sub: `${data.analytics.skillsByCategory.length} categories`,
      icon: 'code',
      tab: 'skills' as AdminTab,
    },
    {
      label: 'Experience Entries',
      value: data.counts.experiences,
      sub: 'Timeline & milestones',
      icon: 'work_history',
      tab: 'experience' as AdminTab,
    },
    {
      label: 'Certifications',
      value: data.counts.certifications,
      sub: 'Verified credentials',
      icon: 'workspace_premium',
      tab: 'certifications' as AdminTab,
    },
    {
      label: 'Education Records',
      value: data.counts.education,
      sub: 'Academic degrees & diplomas',
      icon: 'school',
      tab: 'education' as AdminTab,
    },
    {
      label: 'Portfolio Status',
      value: data.portfolioStatus.state,
      sub: `${data.counts.unreadMessages} unread messages`,
      icon: 'public',
      tab: 'messages' as AdminTab,
      isTextValue: true,
    },
  ];

  const quickActions: Array<{ label: string; icon: string; tab: AdminTab }> = [
    { label: 'Edit Profile', icon: 'person', tab: 'profile' },
    { label: 'Manage Projects', icon: 'add_box', tab: 'projects' },
    { label: 'Manage Skills', icon: 'tune', tab: 'skills' },
    { label: 'CV & Resume', icon: 'description', tab: 'documents' },
    { label: 'Upload Media', icon: 'cloud_upload', tab: 'media' },
    { label: `Inbox (${data.counts.unreadMessages})`, icon: 'inbox', tab: 'messages' },
    { label: 'Site Settings', icon: 'settings', tab: 'settings' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigateTab(card.tab)}
            className="group flex items-start justify-between gap-4 rounded-lg border border-outline bg-surface-card p-5 text-left transition-all hover:border-primary/60 hover:-translate-y-0.5"
          >
            <div className="flex flex-col gap-1.5 min-w-0">
              <span className="font-body text-label-md text-text-secondary">{card.label}</span>
              <span
                className={`font-headline text-on-surface ${
                  card.isTextValue ? 'text-title-lg text-primary' : 'text-headline-lg'
                }`}
              >
                {card.value}
              </span>
              <span className="font-body text-body-sm text-text-secondary truncate">{card.sub}</span>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-outline bg-surface text-primary group-hover:bg-primary-container transition-colors">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {card.icon}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="rounded-lg border border-outline bg-surface-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-headline text-title-md text-on-surface">Quick Actions</h2>
            <p className="font-body text-body-sm text-text-secondary">
              Jump straight to editing content or reviewing incoming messages.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {quickActions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => onNavigateTab(action.tab)}
              className="flex flex-col items-center justify-center gap-2 rounded-md border border-outline bg-surface p-3.5 text-center font-body text-label-md text-on-surface hover:border-primary hover:bg-primary-container/50 hover:text-primary transition-all"
            >
              <span className="material-symbols-outlined text-headline-md text-primary">
                {action.icon}
              </span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Analytics + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Analytics */}
        <div className="lg:col-span-6 flex flex-col gap-5 rounded-lg border border-outline bg-surface-card p-5">
          <h2 className="font-headline text-title-md text-on-surface">Portfolio Analytics</h2>

          <div className="flex flex-col gap-3">
            <h3 className="font-body text-label-md uppercase tracking-wider text-text-secondary">
              Skills by Category
            </h3>
            {data.analytics.skillsByCategory.map((item) => {
              const pct = Math.round((item.count / maxSkillCount) * 100);
              return (
                <div key={item.category} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-body text-body-sm">
                    <span className="text-on-surface">{item.category}</span>
                    <span className="font-mono text-primary">{item.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-secondary to-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 border-t border-outline-subtle pt-4">
            <h3 className="font-body text-label-md uppercase tracking-wider text-text-secondary">
              Projects by Category
            </h3>
            {data.analytics.projectsByCategory.map((item) => {
              const pct = Math.round((item.count / maxProjectCount) * 100);
              return (
                <div key={item.category} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-body text-body-sm">
                    <span className="text-on-surface">{item.category}</span>
                    <span className="font-mono text-cyan-highlight">{item.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-highlight"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Updates */}
        <div className="lg:col-span-6 flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Recent Updates</h2>
            <span className="font-mono text-label-sm text-text-secondary">
              {data.counts.media} media files · {data.counts.socialLinks} links
            </span>
          </div>

          {data.recentActivity.length === 0 ? (
            <p className="py-6 text-center font-body text-body-sm text-text-secondary">
              No recent activity recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-outline-subtle">
              {data.recentActivity.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="rounded bg-primary-container px-2 py-0.5 font-mono text-label-sm text-primary shrink-0">
                      {item.action}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-body text-body-sm text-on-surface">
                        {item.entity_label}
                      </p>
                      <p className="font-mono text-label-sm text-text-secondary capitalize">
                        {item.entity_type}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-label-sm text-text-secondary shrink-0">
                    {item.created_at.slice(0, 16).replace('T', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PROFILE MANAGEMENT
// ============================================================================
export function ProfileSection({
  initialProfile,
  mediaItems,
  onMediaUploaded,
  onSaved,
  onNotify,
  onAuthError,
}: {
  initialProfile: ProfileData;
  mediaItems: MediaAssetItem[];
  onMediaUploaded: (item: MediaAssetItem) => void;
  onSaved: (profile: ProfileData) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [form, setForm] = useState<ProfileData>(initialProfile);
  const [typingRolesText, setTypingRolesText] = useState(
    (initialProfile.typingRoles || []).join('\n')
  );
  const [languagesText, setLanguagesText] = useState(
    (initialProfile.programmingLanguages || [])
      .map((l) => (l.primary ? `${l.label}*` : l.label))
      .join(', ')
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const typingRoles = typingRolesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const programmingLanguages = languagesText
        .split(',')
        .map((raw) => raw.trim())
        .filter(Boolean)
        .map((item) => ({
          label: item.replace(/\*$/, '').trim(),
          primary: item.endsWith('*'),
        }));

      const payload: ProfileData = {
        ...form,
        typingRoles: typingRoles.length > 0 ? typingRoles : [form.tagline],
        programmingLanguages,
      };
      const res = await updateProfile(payload);
      setForm(res.profile);
      onSaved(res.profile);
      onNotify('Profile updated and live on your portfolio.');
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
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
          <h2 className="font-headline text-title-lg text-on-surface">Profile Management</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Update your name, headline, About Me bio, location, availability, and portrait photo.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 disabled:opacity-60 transition-all"
        >
          <span className="material-symbols-outlined text-title-md">save</span>
          <span>{saving ? 'Saving...' : 'Save Profile'}</span>
        </button>
      </div>

      <ImagePickerField
        label="Profile Photograph"
        value={form.avatarUrl}
        category="profile"
        mediaItems={mediaItems}
        onChange={(url) => setForm((f) => ({ ...f, avatarUrl: url }))}
        onMediaUploaded={onMediaUploaded}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <AdminField label="Full Name" required>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="Initials" hint="Shown in navbar badge">
          <input
            type="text"
            maxLength={4}
            value={form.initials}
            onChange={(e) => setForm((f) => ({ ...f, initials: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="Professional Title" required>
          <input
            type="text"
            required
            value={form.tagline}
            onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AdminField label="Availability Status">
          <input
            type="text"
            value={form.availabilityStatus}
            onChange={(e) => setForm((f) => ({ ...f, availabilityStatus: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="Location (Full)">
          <input
            type="text"
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="Short Location">
          <input
            type="text"
            value={form.shortLocation}
            onChange={(e) => setForm((f) => ({ ...f, shortLocation: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="University (Full)">
          <input
            type="text"
            value={form.university}
            onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <AdminField label="Hero Introduction" required>
        <textarea
          rows={3}
          required
          value={form.intro}
          onChange={(e) => setForm((f) => ({ ...f, intro: e.target.value }))}
          className={inputClassName}
        />
      </AdminField>

      <AdminField label="Typing Animation Roles" hint="One role per line">
        <textarea
          rows={3}
          value={typingRolesText}
          onChange={(e) => setTypingRolesText(e.target.value)}
          className={inputClassName}
        />
      </AdminField>

      <AdminField label="About Me Headline">
        <input
          type="text"
          value={form.aboutHeadline}
          onChange={(e) => setForm((f) => ({ ...f, aboutHeadline: e.target.value }))}
          className={inputClassName}
        />
      </AdminField>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AdminField label="About Me — Paragraph 1">
          <textarea
            rows={4}
            value={form.aboutP1}
            onChange={(e) => setForm((f) => ({ ...f, aboutP1: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="About Me — Paragraph 2">
          <textarea
            rows={4}
            value={form.aboutP2}
            onChange={(e) => setForm((f) => ({ ...f, aboutP2: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AdminField label="Core Expertise Summary">
          <textarea
            rows={2}
            value={form.coreExpertise}
            onChange={(e) => setForm((f) => ({ ...f, coreExpertise: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
        <AdminField label="Focus & Interests">
          <textarea
            rows={2}
            value={form.interests}
            onChange={(e) => setForm((f) => ({ ...f, interests: e.target.value }))}
            className={inputClassName}
          />
        </AdminField>
      </div>

      <AdminField
        label="Programming Languages Badges"
        hint="Comma separated. Add * after primary badges (e.g. TypeScript*, JavaScript*, HTML5)"
      >
        <input
          type="text"
          value={languagesText}
          onChange={(e) => setLanguagesText(e.target.value)}
          className={inputClassName}
        />
      </AdminField>
    </form>
  );
}

// ============================================================================
// SKILLS MANAGEMENT
// ============================================================================
export function SkillsSection({
  skills,
  onChange,
  onNotify,
  onAuthError,
}: {
  skills: SkillItem[];
  onChange: (next: SkillItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editing, setEditing] = useState<Omit<SkillItem, 'id'> & { id?: number } | null>(null);
  const [usedInText, setUsedInText] = useState('');
  const [deleting, setDeleting] = useState<SkillItem | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      name: '',
      category: 'Frontend',
      repos: 1,
      usedIn: [],
      width: '80%',
      icon: 'code',
      inCloud: true,
      inHome: true,
      sortOrder: skills.length + 1,
    });
    setUsedInText('');
  };

  const openEdit = (skill: SkillItem) => {
    setEditing({ ...skill });
    setUsedInText(skill.usedIn.join(', '));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const payload: Omit<SkillItem, 'id'> = {
        name: editing.name.trim(),
        category: editing.category,
        repos: Number(editing.repos) || 0,
        usedIn: usedInText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        width: editing.width.trim().endsWith('%') ? editing.width.trim() : `${editing.width.trim()}%`,
        icon: editing.icon.trim() || 'code',
        inCloud: editing.inCloud,
        inHome: editing.inHome,
        sortOrder: Number(editing.sortOrder) || 0,
      };

      if (editing.id) {
        const res = await updateSkill(editing.id, payload);
        onChange(skills.map((s) => (s.id === res.skill.id ? res.skill : s)));
        onNotify(`Updated skill "${res.skill.name}".`);
      } else {
        const res = await createSkill(payload);
        onChange([...skills, res.skill]);
        onNotify(`Added skill "${res.skill.name}".`);
      }
      setEditing(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save skill.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteSkill(deleting.id);
      onChange(skills.filter((s) => s.id !== deleting.id));
      onNotify(`Deleted skill "${deleting.name}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete skill.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const filtered = skills.filter((s) => {
    const matchesCat = categoryFilter === 'all' || s.category === categoryFilter;
    const matchesQuery =
      !search.trim() ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Skills Management</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Manage skill categories, proficiency meters, icons, and 3D skill cloud membership.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
          <span>Add Skill</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search skills..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClassName} sm:max-w-xs`}
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={`${selectClassName} sm:max-w-[200px]`}
        >
          <option value="all">All Categories</option>
          <option value="Frontend">Frontend</option>
          <option value="Backend">Backend &amp; DB</option>
          <option value="AI">AI &amp; APIs</option>
          <option value="Tools">Tools &amp; Security</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((skill) => (
          <div
            key={skill.id}
            className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-card p-5"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-outline bg-surface text-primary">
                    <span className="material-symbols-outlined text-title-lg">{skill.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-title-md text-on-surface">{skill.name}</h3>
                    <span className="font-mono text-label-sm text-primary">{skill.category}</span>
                  </div>
                </div>
                <span className="font-mono text-label-md text-cyan-highlight">{skill.width}</span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-secondary to-primary"
                  style={{ width: skill.width }}
                />
              </div>

              <div className="flex flex-wrap gap-2 font-mono text-label-sm text-text-secondary">
                <span className="rounded border border-outline bg-surface px-2 py-0.5">
                  {skill.repos} repos
                </span>
                {skill.inCloud && (
                  <span className="rounded border border-primary/30 bg-primary-container/60 px-2 py-0.5 text-primary">
                    3D Cloud
                  </span>
                )}
                {skill.inHome && (
                  <span className="rounded border border-outline bg-surface px-2 py-0.5">
                    Home Matrix
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-subtle pt-3">
              <button
                type="button"
                onClick={() => openEdit(skill)}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-label-lg">edit</span>
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleting(skill)}
                className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error transition-colors"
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
          title={editing.id ? `Edit Skill: ${editing.name}` : 'Add New Skill'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Skill Name" required>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Category" required>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className={selectClassName}
                >
                  <option value="Frontend">Frontend</option>
                  <option value="Backend">Backend &amp; DB</option>
                  <option value="AI">AI &amp; APIs</option>
                  <option value="Tools">Tools &amp; Security</option>
                </select>
              </AdminField>
              <AdminField label="Proficiency Width (e.g. 88%)" required>
                <input
                  type="text"
                  required
                  value={editing.width}
                  onChange={(e) => setEditing({ ...editing, width: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Material Icon Name" hint="e.g. code, terminal, security, storage">
                <input
                  type="text"
                  value={editing.icon}
                  onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Repository Count">
                <input
                  type="number"
                  min={0}
                  value={editing.repos}
                  onChange={(e) => setEditing({ ...editing, repos: Number(e.target.value) })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Sort Order">
                <input
                  type="number"
                  value={editing.sortOrder}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <AdminField label="Used In Projects" hint="Comma separated project names">
              <input
                type="text"
                value={usedInText}
                onChange={(e) => setUsedInText(e.target.value)}
                className={inputClassName}
              />
            </AdminField>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.inCloud}
                  onChange={(e) => setEditing({ ...editing, inCloud: e.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                <span>Show in 3D Skill Cloud</span>
              </label>
              <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.inHome}
                  onChange={(e) => setEditing({ ...editing, inHome: e.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                <span>Show in Home Skills Section</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-outline-subtle pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface hover:border-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2 font-body text-label-lg text-on-primary hover:brightness-110 disabled:opacity-60"
              >
                {busy ? 'Saving...' : editing.id ? 'Save Changes' : 'Create Skill'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={deleting.name}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ============================================================================
// PROJECTS MANAGEMENT
// ============================================================================
export function ProjectsSection({
  projects,
  mediaItems,
  onMediaUploaded,
  onChange,
  onNotify,
  onAuthError,
}: {
  projects: RepositoryItem[];
  mediaItems: MediaAssetItem[];
  onMediaUploaded: (item: MediaAssetItem) => void;
  onChange: (next: RepositoryItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onAuthError: (err: unknown) => void;
}) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<RepositoryItem | null>(null);
  const [techText, setTechText] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [deleting, setDeleting] = useState<RepositoryItem | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      name: '',
      category: 'TypeScript',
      language: 'TypeScript',
      description: '',
      problem: '',
      solution: '',
      features: [],
      architecture: '',
      tech: ['TypeScript', 'React'],
      status: 'Completed',
      html_url: '',
      homepage: '',
      imageUrl: '',
      stargazers_count: 0,
      forks_count: 0,
      updated_at: new Date().toISOString().slice(0, 10),
      featured: true,
      visible: true,
      sortOrder: projects.length + 1,
    });
    setTechText('TypeScript, React');
    setFeaturesText('');
  };

  const openEdit = (project: RepositoryItem) => {
    setEditing({ ...project });
    setTechText((project.tech || []).join(', '));
    setFeaturesText((project.features || []).join('\n'));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const payload: RepositoryItem = {
        ...editing,
        tech: techText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        features: featuresText
          .split('\n')
          .map((f) => f.trim())
          .filter(Boolean),
      };

      if (editing.id) {
        const res = await updateProject(editing.id, payload);
        onChange(projects.map((p) => (p.id === res.project.id ? res.project : p)));
        onNotify(`Updated project "${res.project.name}".`);
      } else {
        const res = await createProject(payload);
        onChange([res.project, ...projects]);
        onNotify(`Added project "${res.project.name}".`);
      }
      setEditing(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to save project.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting?.id) return;
    setBusy(true);
    try {
      await deleteProject(deleting.id);
      onChange(projects.filter((p) => p.id !== deleting.id));
      onNotify(`Deleted project "${deleting.name}".`);
      setDeleting(null);
    } catch (err) {
      onAuthError(err);
      onNotify(err instanceof Error ? err.message : 'Failed to delete project.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const filtered = projects.filter(
    (p) =>
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()) ||
      p.tech.join(' ').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-headline text-title-lg text-on-surface">Projects Management</h2>
          <p className="font-body text-body-sm text-text-secondary">
            Add, edit, or hide portfolio projects, screenshots, GitHub links, and live demos.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-4 py-2.5 font-body text-label-lg text-on-primary shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
          <span>Add Project</span>
        </button>
      </div>

      <input
        type="search"
        placeholder="Search projects by title, category, or stack..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={`${inputClassName} sm:max-w-sm`}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((project) => (
          <div
            key={project.id ?? project.name}
            className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-card p-5"
          >
            <div className="flex flex-col gap-3">
              {project.imageUrl && (
                <div className="h-36 w-full overflow-hidden rounded-md border border-outline-subtle bg-surface">
                  <img
                    src={project.imageUrl}
                    alt={project.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-headline text-title-md text-on-surface">{project.name}</h3>
                  <p className="font-mono text-label-sm text-primary">
                    {project.category} · {project.language} · {project.status}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {project.featured && (
                    <span className="rounded bg-primary-container px-2 py-0.5 font-mono text-label-sm text-primary">
                      Featured
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-label-sm ${
                      project.visible !== false
                        ? 'bg-surface text-cyan-highlight border border-outline'
                        : 'bg-error/15 text-error border border-error/30'
                    }`}
                  >
                    {project.visible !== false ? 'Visible' : 'Hidden'}
                  </span>
                </div>
              </div>

              <p className="font-body text-body-sm text-text-secondary line-clamp-2">
                {project.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {project.tech.slice(0, 6).map((t) => (
                  <span
                    key={t}
                    className="rounded border border-outline-subtle bg-surface px-2 py-0.5 font-mono text-label-sm text-text-secondary"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-outline-subtle pt-3">
              <div className="flex items-center gap-3 font-mono text-label-sm text-text-secondary">
                {project.html_url && (
                  <a
                    href={project.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    GitHub
                  </a>
                )}
                {project.homepage && (
                  <a
                    href={project.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    Live Demo
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(project)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-label-lg">edit</span>
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(project)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-body text-label-md text-error hover:border-error transition-colors"
                >
                  <span className="material-symbols-outlined text-label-lg">delete</span>
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <AdminModal
          title={editing.id ? `Edit Project: ${editing.name}` : 'Add New Project'}
          onClose={() => setEditing(null)}
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <ImagePickerField
              label="Project Screenshot"
              value={editing.imageUrl || ''}
              category="project"
              mediaItems={mediaItems}
              onChange={(url) => setEditing({ ...editing, imageUrl: url })}
              onMediaUploaded={onMediaUploaded}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Project Name" required>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Category" required>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className={selectClassName}
                >
                  <option value="TypeScript">TypeScript</option>
                  <option value="AI & Full-Stack">AI &amp; Full-Stack</option>
                  <option value="HTML">HTML &amp; Portfolio</option>
                  <option value="Cybersecurity">Cybersecurity</option>
                </select>
              </AdminField>
              <AdminField label="Primary Language">
                <input
                  type="text"
                  value={editing.language}
                  onChange={(e) => setEditing({ ...editing, language: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Project Status">
                <input
                  type="text"
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  placeholder="Live Demo & Repo / Completed / In Progress"
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="GitHub Repository URL">
                <input
                  type="url"
                  value={editing.html_url}
                  onChange={(e) => setEditing({ ...editing, html_url: e.target.value })}
                  placeholder="https://github.com/..."
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Live Demo URL">
                <input
                  type="url"
                  value={editing.homepage}
                  onChange={(e) => setEditing({ ...editing, homepage: e.target.value })}
                  placeholder="https://..."
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <AdminField label="Short Description" required>
              <textarea
                rows={2}
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className={inputClassName}
              />
            </AdminField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Problem Statement">
                <textarea
                  rows={2}
                  value={editing.problem}
                  onChange={(e) => setEditing({ ...editing, problem: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Solution Implemented">
                <textarea
                  rows={2}
                  value={editing.solution}
                  onChange={(e) => setEditing({ ...editing, solution: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <AdminField label="Key Features" hint="One feature per line">
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className={inputClassName}
              />
            </AdminField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Technology Tags" hint="Comma separated">
                <input
                  type="text"
                  value={techText}
                  onChange={(e) => setTechText(e.target.value)}
                  className={inputClassName}
                />
              </AdminField>
              <AdminField label="Architecture Summary">
                <input
                  type="text"
                  value={editing.architecture}
                  onChange={(e) => setEditing({ ...editing, architecture: e.target.value })}
                  className={inputClassName}
                />
              </AdminField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <AdminField label="Updated Date (YYYY-MM-DD)">
                <input
                  type="text"
                  value={editing.updated_at}
                  onChange={(e) => setEditing({ ...editing, updated_at: e.target.value })}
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
              <div className="flex items-end gap-5 pb-2">
                <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.visible !== false}
                    onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Visible</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-outline-subtle pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-lg text-on-surface hover:border-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-2 font-body text-label-lg text-on-primary hover:brightness-110 disabled:opacity-60"
              >
                {busy ? 'Saving...' : editing.id ? 'Save Project' : 'Create Project'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemLabel={deleting.name}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
