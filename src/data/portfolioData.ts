export type GitHubSyncState = 'syncing' | 'synced' | 'cached';

export type DocumentType = 'cv' | 'resume';

export interface PortfolioDocumentItem {
  docType: DocumentType;
  title: string;
  originalName: string;
  downloadName: string;
  sizeBytes: number;
  updatedAt: string;
  viewUrl: string;
  downloadUrl: string;
}

export interface PortfolioDocumentsMap {
  cv: PortfolioDocumentItem | null;
  resume: PortfolioDocumentItem | null;
}

export interface ProfileData {
  initials: string;
  name: string;
  tagline: string;
  typingRoles: string[];
  intro: string;
  aboutHeadline: string;
  aboutP1: string;
  aboutP2: string;
  avatarUrl: string;
  location: string;
  shortLocation: string;
  university: string;
  universityShort: string;
  availabilityStatus: string;
  coreExpertise: string;
  programmingLanguages: Array<{ label: string; primary: boolean }>;
  interests: string;
  updatedAt?: string;
}

export interface SiteSettings {
  siteTitle: string;
  siteDescription: string;
  seoKeywords: string;
  ogTitle: string;
  ogDescription: string;
  contactEmail: string;
  whatsappNumber: string;
  whatsappUrl: string;
  githubHandle: string;
  memberSince: string;
  footerBio: string;
  copyrightName: string;
  availabilityText: string;
  updatedAt?: string;
}

export interface SkillItem {
  id: number;
  name: string;
  category: string;
  repos: number;
  usedIn: string[];
  width: string;
  icon: string;
  inCloud: boolean;
  inHome: boolean;
  sortOrder: number;
}

export interface RepositoryItem {
  id?: number;
  name: string;
  category: string;
  language: string;
  description: string;
  problem: string;
  solution: string;
  features: string[];
  architecture: string;
  tech: string[];
  status: string;
  html_url: string;
  homepage: string;
  imageUrl?: string;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  featured: boolean;
  visible?: boolean;
  sortOrder?: number;
}

export interface ExperienceItem {
  id?: number;
  role: string;
  organization: string;
  period: string;
  locationAndType: string;
  bullets: string[];
  tags: string[];
  accent: 'primary' | 'secondary';
  sortOrder?: number;
}

export interface CertificationItem {
  id?: number;
  category: string;
  icon: string;
  title: string;
  issuer: string;
  issueDate?: string;
  description: string;
  status: string;
  credentialId: string;
  verificationUrl?: string;
  imageUrl?: string;
  sortOrder?: number;
}

export interface EducationItem {
  id?: number;
  icon: string;
  degree: string;
  institution: string;
  dates?: string;
  details: string;
  status: string;
  highlight: boolean;
  sortOrder?: number;
}

export interface SocialLinkItem {
  id?: number;
  platform: string;
  label: string;
  url: string;
  displayValue: string;
  icon: string;
  visible: boolean;
  sortOrder: number;
}

export interface ContactMessageItem {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  status: 'new' | 'in_progress' | 'replied' | 'archived';
  createdAt: string;
}

export interface MediaAssetItem {
  id: number;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  category: 'profile' | 'project' | 'certificate' | 'other';
  url: string;
  createdAt: string;
}

export interface PortfolioPayload {
  profile: ProfileData;
  settings: SiteSettings;
  skills: SkillItem[];
  projects: RepositoryItem[];
  experiences: ExperienceItem[];
  certifications: CertificationItem[];
  education: EducationItem[];
  socialLinks: SocialLinkItem[];
  documents: PortfolioDocumentsMap;
}

export const PROFILE_DATA = {
  initials: 'SK',
  name: 'Shayan Khan',
  githubHandle: 'Shayan-SE84',
  location: 'Karachi, Pakistan',
  shortLocation: 'Karachi',
  university: 'Muhammad Ali Jinnah University (MAJU)',
  universityShort: 'MAJU',
  avatarUrl: '/src/assets/shayan_avatar.png',
  githubUrl: 'https://github.com/Shayan-SE84',
  linkedinUrl: 'https://linkedin.com/in/shayan-khan-684b063b5',
  linkedinDisplay: 'linkedin.com/in/shayan-khan-684b063b5',
  email: 'shayankhan.1946a@gmail.com',
  whatsappUrl: 'https://wa.me/923282305784',
  whatsappDisplay: '03282305784',
  githubBio:
    'Software Engineering Student at Muhammad Ali Jinnah University · Learning Web Development, Programming, and Open Source',
  memberSince: 'Member since Mar 2026',
};

export const CLOUD_SKILLS = [
  'TypeScript',
  'React',
  'JavaScript',
  'Tailwind CSS',
  'HTML5',
  'CSS3',
  'Express.js',
  'Node.js',
  'MySQL',
  'Vite',
  'Bootstrap',
  'Git',
  'GitHub',
  'VS Code',
  'Gemini API',
  'Cybersecurity',
];

export const STACK_MATRIX = [
  {
    icon: 'code',
    title: 'Programming Languages',
    description: 'Core languages used across university coursework and GitHub apps.',
    items: [
      { label: 'TypeScript', primary: true },
      { label: 'JavaScript', primary: true },
      { label: 'HTML5', primary: false },
      { label: 'CSS3', primary: false },
      { label: 'SQL', primary: false },
    ],
  },
  {
    icon: 'web',
    title: 'Frontend Development',
    description: 'Component architectures and responsive styling frameworks.',
    items: [
      { label: 'React', primary: true },
      { label: 'Tailwind CSS', primary: true },
      { label: 'Vite', primary: false },
      { label: 'Bootstrap', primary: false },
      { label: 'Motion', primary: false },
    ],
  },
  {
    icon: 'dns',
    title: 'Backend, Databases & AI',
    description: 'Server-side APIs, relational data, and generative AI SDKs.',
    items: [
      { label: 'Express.js', primary: true },
      { label: '@google/genai', primary: true },
      { label: 'Node.js', primary: false },
      { label: 'MySQL', primary: false },
    ],
  },
];

export const DEFAULT_PORTFOLIO: PortfolioPayload = {
  profile: {
    initials: PROFILE_DATA.initials,
    name: PROFILE_DATA.name,
    tagline: 'Software Engineering Student',
    typingRoles: [
      'Software Engineering Student',
      'Full-Stack Web Developer',
      'TypeScript & React Builder',
      'Cybersecurity Enthusiast',
    ],
    intro:
      'Software Engineering student at Muhammad Ali Jinnah University (MAJU) building modern, responsive full-stack web applications with TypeScript, React, and Tailwind CSS—while exploring cybersecurity and open-source development.',
    aboutHeadline: 'Building practical web applications with a security-first mindset.',
    aboutP1:
      'I am Shayan Khan, an aspiring Software Engineer currently pursuing my degree in Software Engineering at Muhammad Ali Jinnah University (MAJU) in Karachi. My foundation in web technologies began at Aptech, where I learned HTML, CSS, JavaScript, Bootstrap, and MySQL alongside office automation tools.',
    aboutP2:
      'Beyond university coursework, I build full-stack TypeScript and React projects—ranging from restaurant ordering interfaces to AI-powered chatbots—and completed a beginner-friendly Cybersecurity & Ethical Hacking course at NED Academy. My goal is to engineer clean, reliable software and contribute to impactful open-source and production web products.',
    avatarUrl: PROFILE_DATA.avatarUrl,
    location: PROFILE_DATA.location,
    shortLocation: PROFILE_DATA.shortLocation,
    university: PROFILE_DATA.university,
    universityShort: PROFILE_DATA.universityShort,
    availabilityStatus: 'Open to Internships & Projects',
    coreExpertise:
      'Full-stack TypeScript & React web apps, responsive Tailwind CSS interfaces, Express.js backends, and Gemini API integrations.',
    programmingLanguages: [
      { label: 'TypeScript', primary: true },
      { label: 'JavaScript', primary: true },
      { label: 'HTML5', primary: false },
      { label: 'CSS3', primary: false },
      { label: 'SQL (MySQL)', primary: false },
    ],
    interests:
      'Modern Frontend Architecture, AI-assisted Web Apps, Open-Source Collaboration, and Cybersecurity & Ethical Hacking.',
  },
  settings: {
    siteTitle: 'Shayan Khan — Software Engineer & Full-Stack Developer',
    siteDescription:
      'Personal developer portfolio of Shayan Khan — Software Engineering student at Muhammad Ali Jinnah University, full-stack web developer, and cybersecurity enthusiast.',
    seoKeywords: 'Shayan Khan, Software Engineer, Full-Stack Developer, TypeScript, React, MAJU',
    ogTitle: 'Shayan Khan — Developer Portfolio',
    ogDescription: "Explore Shayan Khan's projects, technical skills, education, and credentials.",
    contactEmail: PROFILE_DATA.email,
    whatsappNumber: PROFILE_DATA.whatsappDisplay,
    whatsappUrl: PROFILE_DATA.whatsappUrl,
    githubHandle: PROFILE_DATA.githubHandle,
    memberSince: PROFILE_DATA.memberSince,
    footerBio:
      'Software Engineering student at MAJU building full-stack web applications and exploring cybersecurity.',
    copyrightName: PROFILE_DATA.name,
    availabilityText: 'Software Engineering Student · Karachi',
  },
  skills: [],
  projects: [],
  experiences: [],
  certifications: [],
  education: [],
  socialLinks: [
    {
      platform: 'github',
      label: 'GitHub',
      url: PROFILE_DATA.githubUrl,
      displayValue: 'github.com/Shayan-SE84',
      icon: 'code',
      visible: true,
      sortOrder: 1,
    },
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      url: PROFILE_DATA.linkedinUrl,
      displayValue: PROFILE_DATA.linkedinDisplay,
      icon: 'person',
      visible: true,
      sortOrder: 2,
    },
    {
      platform: 'email',
      label: 'Email',
      url: `mailto:${PROFILE_DATA.email}`,
      displayValue: PROFILE_DATA.email,
      icon: 'mail',
      visible: true,
      sortOrder: 3,
    },
    {
      platform: 'whatsapp',
      label: 'WhatsApp',
      url: PROFILE_DATA.whatsappUrl,
      displayValue: PROFILE_DATA.whatsappDisplay,
      icon: 'chat',
      visible: true,
      sortOrder: 4,
    },
  ],
  documents: {
    cv: null,
    resume: null,
  },
};
