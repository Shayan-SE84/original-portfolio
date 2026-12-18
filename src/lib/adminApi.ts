import type {
  CertificationItem,
  ContactMessageItem,
  DocumentType,
  EducationItem,
  ExperienceItem,
  MediaAssetItem,
  PortfolioDocumentItem,
  PortfolioDocumentsMap,
  ProfileData,
  RepositoryItem,
  SiteSettings,
  SkillItem,
  SocialLinkItem,
} from '../data/portfolioData';

export interface AdminAuthStatus {
  authenticated: boolean;
  needsSetup: boolean;
  envConfigured: boolean;
  admin: { email: string } | null;
}

export interface AdminDashboardData {
  counts: {
    projects: number;
    featuredProjects: number;
    visibleProjects: number;
    skills: number;
    experiences: number;
    certifications: number;
    education: number;
    socialLinks: number;
    media: number;
    messages: number;
    unreadMessages: number;
  };
  analytics: {
    skillsByCategory: Array<{ category: string; count: number }>;
    projectsByCategory: Array<{ category: string; count: number }>;
  };
  recentActivity: Array<{
    id: number;
    action: string;
    entity_type: string;
    entity_label: string;
    created_at: string;
  }>;
  portfolioStatus: {
    state: string;
    availabilityText: string;
    lastUpdated: string;
  };
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function adminFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!res.ok) {
    const errMsg =
      typeof payload.error === 'string' && payload.error
        ? payload.error
        : `Request failed (${res.status})`;
    throw new ApiError(errMsg, res.status);
  }

  return payload as T;
}

// Auth
export const getAuthStatus = () => adminFetch<AdminAuthStatus>('/api/admin/auth/status');

export const setupAdmin = (email: string, password: string) =>
  adminFetch<{ ok: boolean; admin: { email: string } }>('/api/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const loginAdmin = (email: string, password: string) =>
  adminFetch<{ ok: boolean; admin: { email: string } }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const logoutAdmin = () =>
  adminFetch<{ ok: boolean }>('/api/admin/auth/logout', {
    method: 'POST',
  });

// Dashboard
export const getDashboard = () => adminFetch<AdminDashboardData>('/api/admin/dashboard');

// Profile
export const getProfile = () => adminFetch<{ profile: ProfileData }>('/api/admin/profile');
export const updateProfile = (profile: ProfileData) =>
  adminFetch<{ profile: ProfileData }>('/api/admin/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });

// Skills
export const getSkills = () => adminFetch<{ skills: SkillItem[] }>('/api/admin/skills');
export const createSkill = (skill: Omit<SkillItem, 'id'>) =>
  adminFetch<{ skill: SkillItem }>('/api/admin/skills', {
    method: 'POST',
    body: JSON.stringify(skill),
  });
export const updateSkill = (id: number, skill: Omit<SkillItem, 'id'>) =>
  adminFetch<{ skill: SkillItem }>(`/api/admin/skills/${id}`, {
    method: 'PUT',
    body: JSON.stringify(skill),
  });
export const deleteSkill = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/skills/${id}`, { method: 'DELETE' });

// Projects
export const getProjects = () => adminFetch<{ projects: RepositoryItem[] }>('/api/admin/projects');
export const createProject = (project: RepositoryItem) =>
  adminFetch<{ project: RepositoryItem }>('/api/admin/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
export const updateProject = (id: number, project: RepositoryItem) =>
  adminFetch<{ project: RepositoryItem }>(`/api/admin/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(project),
  });
export const deleteProject = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/projects/${id}`, { method: 'DELETE' });

// Experiences
export const getExperiences = () =>
  adminFetch<{ experiences: ExperienceItem[] }>('/api/admin/experiences');
export const createExperience = (experience: ExperienceItem) =>
  adminFetch<{ experience: ExperienceItem }>('/api/admin/experiences', {
    method: 'POST',
    body: JSON.stringify(experience),
  });
export const updateExperience = (id: number, experience: ExperienceItem) =>
  adminFetch<{ experience: ExperienceItem }>(`/api/admin/experiences/${id}`, {
    method: 'PUT',
    body: JSON.stringify(experience),
  });
export const deleteExperience = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/experiences/${id}`, { method: 'DELETE' });

// Certifications
export const getCertifications = () =>
  adminFetch<{ certifications: CertificationItem[] }>('/api/admin/certifications');
export const createCertification = (cert: CertificationItem) =>
  adminFetch<{ certification: CertificationItem }>('/api/admin/certifications', {
    method: 'POST',
    body: JSON.stringify(cert),
  });
export const updateCertification = (id: number, cert: CertificationItem) =>
  adminFetch<{ certification: CertificationItem }>(`/api/admin/certifications/${id}`, {
    method: 'PUT',
    body: JSON.stringify(cert),
  });
export const deleteCertification = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/certifications/${id}`, { method: 'DELETE' });

// Education
export const getEducation = () =>
  adminFetch<{ education: EducationItem[] }>('/api/admin/education');
export const createEducation = (edu: EducationItem) =>
  adminFetch<{ education: EducationItem }>('/api/admin/education', {
    method: 'POST',
    body: JSON.stringify(edu),
  });
export const updateEducation = (id: number, edu: EducationItem) =>
  adminFetch<{ education: EducationItem }>(`/api/admin/education/${id}`, {
    method: 'PUT',
    body: JSON.stringify(edu),
  });
export const deleteEducation = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/education/${id}`, { method: 'DELETE' });

// Social Links
export const getSocialLinks = () =>
  adminFetch<{ socialLinks: SocialLinkItem[] }>('/api/admin/social-links');
export const createSocialLink = (link: SocialLinkItem) =>
  adminFetch<{ socialLink: SocialLinkItem }>('/api/admin/social-links', {
    method: 'POST',
    body: JSON.stringify(link),
  });
export const updateSocialLink = (id: number, link: SocialLinkItem) =>
  adminFetch<{ socialLink: SocialLinkItem }>(`/api/admin/social-links/${id}`, {
    method: 'PUT',
    body: JSON.stringify(link),
  });
export const deleteSocialLink = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/social-links/${id}`, { method: 'DELETE' });

// Messages
export const getMessages = () =>
  adminFetch<{ messages: ContactMessageItem[] }>('/api/admin/messages');
export const updateMessage = (
  id: number,
  patch: { isRead?: boolean; status?: ContactMessageItem['status'] }
) =>
  adminFetch<{ message: ContactMessageItem }>(`/api/admin/messages/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
export const deleteMessage = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/messages/${id}`, { method: 'DELETE' });

// Media
export const getMedia = () => adminFetch<{ media: MediaAssetItem[] }>('/api/admin/media');
export const uploadMedia = (file: File, category: MediaAssetItem['category']) => {
  const form = new FormData();
  form.append('category', category);
  form.append('file', file);
  return adminFetch<{ media: MediaAssetItem }>('/api/admin/media/upload', {
    method: 'POST',
    body: form,
  });
};
export const replaceMedia = (id: number, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return adminFetch<{ media: MediaAssetItem }>(`/api/admin/media/${id}/replace`, {
    method: 'POST',
    body: form,
  });
};
export const deleteMedia = (id: number) =>
  adminFetch<{ ok: boolean }>(`/api/admin/media/${id}`, { method: 'DELETE' });

// Settings
export const getSettings = () => adminFetch<{ settings: SiteSettings }>('/api/admin/settings');
export const updateSettings = (settings: SiteSettings) =>
  adminFetch<{ settings: SiteSettings }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });

// Documents (CV & Resume)
export const getDocuments = () =>
  adminFetch<{ documents: PortfolioDocumentsMap }>('/api/admin/documents');

export const uploadDocument = (docType: DocumentType, file: File, title?: string) => {
  const form = new FormData();
  if (title && title.trim()) {
    form.append('title', title.trim());
  }
  form.append('file', file);
  return adminFetch<{ document: PortfolioDocumentItem; documents: PortfolioDocumentsMap }>(
    `/api/admin/documents/${docType}/upload`,
    {
      method: 'POST',
      body: form,
    }
  );
};

export const deleteDocument = (docType: DocumentType) =>
  adminFetch<{ ok: boolean; documents: PortfolioDocumentsMap }>(`/api/admin/documents/${docType}`, {
    method: 'DELETE',
  });

