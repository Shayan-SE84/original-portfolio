import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  checkRateLimit,
  clearSessionCookie,
  getAuthenticatedAdmin,
  getEnvAdminCredentials,
  hasClaimedAdmin,
  hashPassword,
  issueSessionCookie,
  requireAdminAuth,
  resetRateLimit,
  verifyCsrf,
  verifyPassword,
  type AuthRequest,
} from './server/auth.ts';
import { db, isSafeUrl, logActivity, normalizeWhatsAppNumber } from './server/db.ts';
import {
  deleteUploadFile,
  isValidPdfBuffer,
  pdfUploadMiddleware,
  resolveSafeUploadPath,
  saveValidatedImage,
  saveValidatedPdf,
  uploadMiddleware,
} from './server/uploads.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function parseJsonArray<T>(raw: string, fallback: T[] = []): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function mapProfileRow(row: Record<string, unknown>) {
  return {
    initials: String(row.initials || 'SK'),
    name: String(row.name || 'Shayan Khan'),
    tagline: String(row.tagline || ''),
    typingRoles: parseJsonArray<string>(String(row.typing_roles_json || '[]')),
    intro: String(row.intro || ''),
    aboutHeadline: String(row.about_headline || ''),
    aboutP1: String(row.about_p1 || ''),
    aboutP2: String(row.about_p2 || ''),
    avatarUrl: String(row.avatar_url || ''),
    location: String(row.location || ''),
    shortLocation: String(row.short_location || ''),
    university: String(row.university || ''),
    universityShort: String(row.university_short || ''),
    availabilityStatus: String(row.availability_status || ''),
    coreExpertise: String(row.core_expertise || ''),
    programmingLanguages: parseJsonArray<{ label: string; primary: boolean }>(
      String(row.programming_languages_json || '[]')
    ),
    interests: String(row.interests || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

function mapSkillRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    name: String(row.name || ''),
    category: String(row.category || 'Frontend'),
    repos: Number(row.repos_count || 0),
    usedIn: parseJsonArray<string>(String(row.used_in_json || '[]')),
    width: String(row.proficiency_width || '70%'),
    icon: String(row.icon || 'code'),
    inCloud: Boolean(row.in_cloud),
    inHome: Boolean(row.in_home),
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapProjectRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    name: String(row.name || ''),
    category: String(row.category || ''),
    language: String(row.language || ''),
    description: String(row.description || ''),
    problem: String(row.problem || ''),
    solution: String(row.solution || ''),
    features: parseJsonArray<string>(String(row.features_json || '[]')),
    architecture: String(row.architecture || ''),
    tech: parseJsonArray<string>(String(row.tech_json || '[]')),
    status: String(row.status || 'Completed'),
    html_url: String(row.html_url || ''),
    homepage: String(row.homepage || ''),
    imageUrl: String(row.image_url || ''),
    stargazers_count: Number(row.stargazers_count || 0),
    forks_count: Number(row.forks_count || 0),
    updated_at: String(row.updated_at || ''),
    featured: Boolean(row.featured),
    visible: Boolean(row.visible),
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapExperienceRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    role: String(row.role || ''),
    organization: String(row.organization || ''),
    period: String(row.period || ''),
    locationAndType: String(row.location_and_type || ''),
    bullets: parseJsonArray<string>(String(row.bullets_json || '[]')),
    tags: parseJsonArray<string>(String(row.tags_json || '[]')),
    accent: row.accent === 'secondary' ? 'secondary' : 'primary',
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapCertificationRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    category: String(row.category || ''),
    icon: String(row.icon || 'workspace_premium'),
    title: String(row.title || ''),
    issuer: String(row.issuer || ''),
    issueDate: String(row.issue_date || ''),
    description: String(row.description || ''),
    status: String(row.status || 'Completed'),
    credentialId: String(row.credential_id || 'On Request'),
    verificationUrl: String(row.verification_url || ''),
    imageUrl: String(row.image_url || ''),
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapEducationRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    icon: String(row.icon || 'school'),
    degree: String(row.degree || ''),
    institution: String(row.institution || ''),
    dates: String(row.dates || ''),
    details: String(row.details || ''),
    status: String(row.status || 'Completed'),
    highlight: Boolean(row.highlight),
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapSocialLinkRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    platform: String(row.platform || ''),
    label: String(row.label || ''),
    url: String(row.url || ''),
    displayValue: String(row.display_value || ''),
    icon: String(row.icon || 'link'),
    visible: Boolean(row.visible),
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapSettingsRow(row: Record<string, unknown>) {
  return {
    siteTitle: String(row.site_title || ''),
    siteDescription: String(row.site_description || ''),
    seoKeywords: String(row.seo_keywords || ''),
    ogTitle: String(row.og_title || ''),
    ogDescription: String(row.og_description || ''),
    contactEmail: String(row.contact_email || ''),
    whatsappNumber: String(row.whatsapp_number || '03282305784'),
    whatsappUrl: String(row.whatsapp_url || 'https://wa.me/923282305784'),
    githubHandle: String(row.github_handle || 'Shayan-SE84'),
    memberSince: String(row.member_since || ''),
    footerBio: String(row.footer_bio || ''),
    copyrightName: String(row.copyright_name || ''),
    availabilityText: String(row.availability_text || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

function mapDocumentRow(row: Record<string, unknown>) {
  const docType = row.doc_type === 'resume' ? 'resume' : 'cv';
  const downloadName = docType === 'cv' ? 'Shayan-Khan-CV.pdf' : 'Shayan-Khan-Resume.pdf';
  const canonicalUrl = `/files/${downloadName}`;
  const cacheBust = encodeURIComponent(String(row.updated_at || ''));
  return {
    docType,
    title: String(row.title || (docType === 'cv' ? 'Curriculum Vitae (CV)' : 'Professional Resume')),
    originalName: String(row.original_name || downloadName),
    downloadName,
    sizeBytes: Number(row.size_bytes || 0),
    updatedAt: String(row.updated_at || ''),
    viewUrl: `${canonicalUrl}?v=${cacheBust}`,
    downloadUrl: `${canonicalUrl}?download=1&v=${cacheBust}`,
  };
}

function isReadableValidPdfFile(filename: string): boolean {
  const safePath = resolveSafeUploadPath(filename);
  if (!safePath || !fs.existsSync(safePath)) return false;
  try {
    const stats = fs.statSync(safePath);
    if (!stats.isFile() || stats.size < 5) return false;
    const fd = fs.openSync(safePath, 'r');
    try {
      const headBuf = Buffer.alloc(16);
      const bytesRead = fs.readSync(fd, headBuf, 0, 16, 0);
      return isValidPdfBuffer(headBuf.subarray(0, bytesRead));
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

function getDocumentsMap() {
  const rows = db.prepare('SELECT * FROM documents').all() as Array<Record<string, unknown>>;
  const cvRow = rows.find((r) => r.doc_type === 'cv');
  const resumeRow = rows.find((r) => r.doc_type === 'resume');
  return {
    cv:
      cvRow && isReadableValidPdfFile(String(cvRow.filename || ''))
        ? mapDocumentRow(cvRow)
        : null,
    resume:
      resumeRow && isReadableValidPdfFile(String(resumeRow.filename || ''))
        ? mapDocumentRow(resumeRow)
        : null,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Serve uploaded images safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safePath = resolveSafeUploadPath(req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(safePath);
  });

  // ============================================================================
  // PUBLIC PORTFOLIO API
  // ============================================================================
  app.get('/api/portfolio', (_req: Request, res: Response) => {
    try {
      const profileRow = db.prepare('SELECT * FROM profile WHERE id = 1').get() as Record<
        string,
        unknown
      >;
      const settingsRow = db.prepare('SELECT * FROM site_settings WHERE id = 1').get() as Record<
        string,
        unknown
      >;
      const skillRows = db
        .prepare('SELECT * FROM skills ORDER BY sort_order ASC, id ASC')
        .all() as Array<Record<string, unknown>>;
      const projectRows = db
        .prepare('SELECT * FROM projects WHERE visible = 1 ORDER BY sort_order ASC, updated_at DESC, id DESC')
        .all() as Array<Record<string, unknown>>;
      const experienceRows = db
        .prepare('SELECT * FROM experiences ORDER BY sort_order ASC, id DESC')
        .all() as Array<Record<string, unknown>>;
      const certificationRows = db
        .prepare('SELECT * FROM certifications ORDER BY sort_order ASC, id DESC')
        .all() as Array<Record<string, unknown>>;
      const educationRows = db
        .prepare('SELECT * FROM education ORDER BY sort_order ASC, id DESC')
        .all() as Array<Record<string, unknown>>;
      const socialRows = db
        .prepare('SELECT * FROM social_links WHERE visible = 1 ORDER BY sort_order ASC, id ASC')
        .all() as Array<Record<string, unknown>>;

      res.json({
        profile: mapProfileRow(profileRow),
        settings: mapSettingsRow(settingsRow),
        skills: skillRows.map(mapSkillRow),
        projects: projectRows.map(mapProjectRow),
        experiences: experienceRows.map(mapExperienceRow),
        certifications: certificationRows.map(mapCertificationRow),
        education: educationRows.map(mapEducationRow),
        socialLinks: socialRows.map(mapSocialLinkRow),
        documents: getDocumentsMap(),
      });
    } catch (error) {
      console.error('Failed to load portfolio data:', error);
      res.status(500).json({ error: 'Failed to load portfolio data' });
    }
  });

  function serveDocumentPdf(docType: 'cv' | 'resume', req: Request, res: Response) {
    const row = db
      .prepare('SELECT filename, original_name FROM documents WHERE doc_type = ?')
      .get(docType) as { filename: string; original_name: string } | undefined;

    if (!row) {
      res.status(404).json({
        error: `${docType === 'cv' ? 'CV' : 'Resume'} document is currently unavailable.`,
      });
      return;
    }

    const safePath = resolveSafeUploadPath(row.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({
        error: `${docType === 'cv' ? 'CV' : 'Resume'} file could not be found on the server.`,
      });
      return;
    }

    const downloadFilename = docType === 'cv' ? 'Shayan-Khan-CV.pdf' : 'Shayan-Khan-Resume.pdf';
    const isDownload = req.query.download === '1' || req.query.download === 'true';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Disposition',
      `${isDownload ? 'attachment' : 'inline'}; filename="${downloadFilename}"`
    );
    res.sendFile(safePath);
  }

  // Canonical public PDF routes synchronized with persistent DB/uploads storage
  app.get('/files/Shayan-Khan-CV.pdf', (req: Request, res: Response) => {
    serveDocumentPdf('cv', req, res);
  });

  app.get('/files/Shayan-Khan-Resume.pdf', (req: Request, res: Response) => {
    serveDocumentPdf('resume', req, res);
  });

  // Public PDF view & download API alias for CV and Resume (no dummy fallback)
  app.get('/api/documents/:type', (req: Request, res: Response) => {
    const docType = req.params.type;
    if (docType !== 'cv' && docType !== 'resume') {
      res.status(404).json({ error: 'Document type not found.' });
      return;
    }
    serveDocumentPdf(docType, req, res);
  });

  app.post('/api/contact', (req: Request, res: Response) => {
    try {
      const { name, email, subject, message } = req.body ?? {};
      const cleanName = typeof name === 'string' ? name.trim() : '';
      const cleanEmail = typeof email === 'string' ? email.trim() : '';
      const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
      const cleanMessage = typeof message === 'string' ? message.trim() : '';

      if (
        !cleanName ||
        cleanName.length > 120 ||
        !cleanEmail ||
        cleanEmail.length > 180 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
        !cleanSubject ||
        cleanSubject.length > 200 ||
        !cleanMessage ||
        cleanMessage.length > 4000
      ) {
        res.status(400).json({
          error: 'Please provide a valid name, email address, subject, and message.',
        });
        return;
      }

      const result = db
        .prepare(
          'INSERT INTO contact_messages (name, email, subject, message, is_read, status) VALUES (?, ?, ?, ?, 0, ?)'
        )
        .run(cleanName, cleanEmail, cleanSubject, cleanMessage, 'new');

      logActivity('Received', 'message', `${cleanName} — ${cleanSubject}`);

      res.status(201).json({
        ok: true,
        id: Number(result.lastInsertRowid),
      });
    } catch (error) {
      console.error('Contact submission failed:', error);
      res.status(500).json({ error: 'Failed to save your message. Please try again.' });
    }
  });

  // ============================================================================
  // ADMIN AUTHENTICATION API
  // ============================================================================
  app.get('/api/admin/auth/status', (req: Request, res: Response) => {
    const admin = getAuthenticatedAdmin(req);
    const envAdmin = getEnvAdminCredentials();
    const claimed = hasClaimedAdmin();
    res.json({
      authenticated: Boolean(admin),
      needsSetup: !envAdmin && !claimed,
      envConfigured: Boolean(envAdmin),
      admin: admin ? { email: admin.email } : null,
    });
  });

  app.post('/api/admin/auth/setup', verifyCsrf, (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    const envAdmin = getEnvAdminCredentials();
    if (envAdmin || hasClaimedAdmin()) {
      res.status(403).json({ error: 'Admin account is already configured.' });
      return;
    }

    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 180) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (cleanPassword.length < 8 || cleanPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    try {
      const hashed = hashPassword(cleanPassword);
      db.prepare('INSERT INTO admin_users (email, password_hash) VALUES (?, ?)').run(
        cleanEmail,
        hashed
      );
      resetRateLimit(ip);
      issueSessionCookie(res, cleanEmail);
      logActivity('Created', 'auth', `Admin account claimed (${cleanEmail})`);
      res.status(201).json({ ok: true, admin: { email: cleanEmail } });
    } catch (error) {
      console.error('Admin setup failed:', error);
      res.status(500).json({ error: 'Failed to create admin account.' });
    }
  });

  app.post('/api/admin/auth/login', verifyCsrf, (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }

    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanPassword) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const envAdmin = getEnvAdminCredentials();
    if (envAdmin) {
      const emailMatches = cleanEmail === envAdmin.email.toLowerCase();
      const inputHash = crypto.createHash('sha256').update(cleanPassword).digest();
      const envHash = crypto.createHash('sha256').update(envAdmin.password).digest();
      const passwordMatches = crypto.timingSafeEqual(inputHash, envHash);

      if (!emailMatches || !passwordMatches) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      resetRateLimit(ip);
      issueSessionCookie(res, envAdmin.email);
      res.json({ ok: true, admin: { email: envAdmin.email } });
      return;
    }

    const userRow = db
      .prepare('SELECT email, password_hash FROM admin_users WHERE lower(email) = ?')
      .get(cleanEmail) as { email: string; password_hash: string } | undefined;

    if (!userRow || !verifyPassword(cleanPassword, userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    resetRateLimit(ip);
    issueSessionCookie(res, userRow.email);
    res.json({ ok: true, admin: { email: userRow.email } });
  });

  app.post('/api/admin/auth/logout', verifyCsrf, (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ============================================================================
  // PROTECTED ADMIN ROUTES
  // ============================================================================
  app.use('/api/admin', requireAdminAuth, verifyCsrf);

  app.get('/api/admin/dashboard', (_req: AuthRequest, res: Response) => {
    try {
      const projectStats = db
        .prepare(
          'SELECT COUNT(*) as total, SUM(CASE WHEN featured = 1 THEN 1 ELSE 0 END) as featured, SUM(CASE WHEN visible = 1 THEN 1 ELSE 0 END) as visible FROM projects'
        )
        .get() as { total: number; featured: number | null; visible: number | null };

      const skillCount = (
        db.prepare('SELECT COUNT(*) as count FROM skills').get() as { count: number }
      ).count;
      const expCount = (
        db.prepare('SELECT COUNT(*) as count FROM experiences').get() as { count: number }
      ).count;
      const certCount = (
        db.prepare('SELECT COUNT(*) as count FROM certifications').get() as { count: number }
      ).count;
      const eduCount = (
        db.prepare('SELECT COUNT(*) as count FROM education').get() as { count: number }
      ).count;
      const socialCount = (
        db.prepare('SELECT COUNT(*) as count FROM social_links').get() as { count: number }
      ).count;
      const mediaCount = (
        db.prepare('SELECT COUNT(*) as count FROM media_assets').get() as { count: number }
      ).count;
      const msgStats = db
        .prepare(
          'SELECT COUNT(*) as total, SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread FROM contact_messages'
        )
        .get() as { total: number; unread: number | null };

      const skillsByCategory = db
        .prepare('SELECT category, COUNT(*) as count FROM skills GROUP BY category ORDER BY count DESC')
        .all() as Array<{ category: string; count: number }>;

      const projectsByCategory = db
        .prepare('SELECT category, COUNT(*) as count FROM projects GROUP BY category ORDER BY count DESC')
        .all() as Array<{ category: string; count: number }>;

      const recentActivity = db
        .prepare('SELECT id, action, entity_type, entity_label, created_at FROM activity_logs ORDER BY id DESC LIMIT 12')
        .all() as Array<{
        id: number;
        action: string;
        entity_type: string;
        entity_label: string;
        created_at: string;
      }>;

      const settingsRow = db
        .prepare('SELECT availability_text, updated_at FROM site_settings WHERE id = 1')
        .get() as { availability_text: string; updated_at: string };

      res.json({
        counts: {
          projects: projectStats.total,
          featuredProjects: projectStats.featured || 0,
          visibleProjects: projectStats.visible || 0,
          skills: skillCount,
          experiences: expCount,
          certifications: certCount,
          education: eduCount,
          socialLinks: socialCount,
          media: mediaCount,
          messages: msgStats.total,
          unreadMessages: msgStats.unread || 0,
        },
        analytics: {
          skillsByCategory,
          projectsByCategory,
        },
        recentActivity,
        portfolioStatus: {
          state: 'Published & Live',
          availabilityText: settingsRow.availability_text,
          lastUpdated: settingsRow.updated_at,
        },
      });
    } catch (error) {
      console.error('Dashboard fetch failed:', error);
      res.status(500).json({ error: 'Failed to load dashboard overview' });
    }
  });

  // PROFILE
  app.get('/api/admin/profile', (_req: AuthRequest, res: Response) => {
    const row = db.prepare('SELECT * FROM profile WHERE id = 1').get() as Record<string, unknown>;
    res.json({ profile: mapProfileRow(row) });
  });

  app.put('/api/admin/profile', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const tagline = typeof body.tagline === 'string' ? body.tagline.trim() : '';
    const intro = typeof body.intro === 'string' ? body.intro.trim() : '';
    const avatarUrl = typeof body.avatarUrl === 'string' ? body.avatarUrl.trim() : '';

    if (!name || !tagline || !intro) {
      res.status(400).json({ error: 'Name, professional title, and introduction are required.' });
      return;
    }
    if (avatarUrl && !isSafeUrl(avatarUrl, true)) {
      res.status(400).json({ error: 'Avatar URL must use http, https, or an uploaded image path.' });
      return;
    }

    const initials =
      typeof body.initials === 'string' && body.initials.trim()
        ? body.initials.trim().slice(0, 4).toUpperCase()
        : name
            .split(/\s+/)
            .map((part: string) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

    const typingRoles = Array.isArray(body.typingRoles)
      ? body.typingRoles.map((r: unknown) => String(r).trim()).filter(Boolean)
      : [tagline];

    const programmingLanguages = Array.isArray(body.programmingLanguages)
      ? body.programmingLanguages.map((l: { label?: unknown; primary?: unknown }) => ({
          label: String(l?.label || '').trim(),
          primary: Boolean(l?.primary),
        }))
      : [];

    db.prepare(`
      UPDATE profile SET
        initials = ?, name = ?, tagline = ?, typing_roles_json = ?, intro = ?,
        about_headline = ?, about_p1 = ?, about_p2 = ?, avatar_url = ?,
        location = ?, short_location = ?, university = ?, university_short = ?,
        availability_status = ?, core_expertise = ?, programming_languages_json = ?,
        interests = ?, updated_at = datetime('now')
      WHERE id = 1
    `).run(
      initials,
      name,
      tagline,
      JSON.stringify(typingRoles.length > 0 ? typingRoles : [tagline]),
      intro,
      String(body.aboutHeadline || '').trim(),
      String(body.aboutP1 || '').trim(),
      String(body.aboutP2 || '').trim(),
      avatarUrl,
      String(body.location || '').trim(),
      String(body.shortLocation || '').trim(),
      String(body.university || '').trim(),
      String(body.universityShort || '').trim(),
      String(body.availabilityStatus || '').trim(),
      String(body.coreExpertise || '').trim(),
      JSON.stringify(programmingLanguages.filter((l: { label: string }) => l.label)),
      String(body.interests || '').trim()
    );

    logActivity('Updated', 'profile', name);
    const updated = db.prepare('SELECT * FROM profile WHERE id = 1').get() as Record<string, unknown>;
    res.json({ profile: mapProfileRow(updated) });
  });

  // SKILLS CRUD
  app.get('/api/admin/skills', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM skills ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ skills: rows.map(mapSkillRow) });
  });

  app.post('/api/admin/skills', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : 'Frontend';
    if (!name) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }

    const usedIn = Array.isArray(body.usedIn)
      ? body.usedIn.map((u: unknown) => String(u).trim()).filter(Boolean)
      : [];
    const reposCount = Math.max(0, Number(body.repos) || 1);
    const widthVal = typeof body.width === 'string' && body.width.trim() ? body.width.trim() : '75%';

    const result = db
      .prepare(
        `INSERT INTO skills (name, category, repos_count, used_in_json, proficiency_width, icon, in_cloud, in_home, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        category,
        reposCount,
        JSON.stringify(usedIn),
        widthVal,
        String(body.icon || 'code').trim(),
        body.inCloud === false ? 0 : 1,
        body.inHome === false ? 0 : 1,
        Number(body.sortOrder) || 0
      );

    logActivity('Created', 'skill', name);
    const row = db
      .prepare('SELECT * FROM skills WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ skill: mapSkillRow(row) });
  });

  app.put('/api/admin/skills/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM skills WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Skill not found.' });
      return;
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }

    const usedIn = Array.isArray(body.usedIn)
      ? body.usedIn.map((u: unknown) => String(u).trim()).filter(Boolean)
      : [];

    db.prepare(
      `UPDATE skills SET name = ?, category = ?, repos_count = ?, used_in_json = ?, proficiency_width = ?, icon = ?, in_cloud = ?, in_home = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      name,
      String(body.category || 'Frontend').trim(),
      Math.max(0, Number(body.repos) || 0),
      JSON.stringify(usedIn),
      String(body.width || '75%').trim(),
      String(body.icon || 'code').trim(),
      body.inCloud === false ? 0 : 1,
      body.inHome === false ? 0 : 1,
      Number(body.sortOrder) || 0,
      id
    );

    logActivity('Updated', 'skill', name);
    const updated = db.prepare('SELECT * FROM skills WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ skill: mapSkillRow(updated) });
  });

  app.delete('/api/admin/skills/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT name FROM skills WHERE id = ?').get(id) as
      | { name: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Skill not found.' });
      return;
    }
    db.prepare('DELETE FROM skills WHERE id = ?').run(id);
    logActivity('Deleted', 'skill', existing.name);
    res.json({ ok: true });
  });

  // PROJECTS CRUD
  app.get('/api/admin/projects', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM projects ORDER BY sort_order ASC, updated_at DESC, id DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({ projects: rows.map(mapProjectRow) });
  });

  app.post('/api/admin/projects', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!name || !description) {
      res.status(400).json({ error: 'Project name and description are required.' });
      return;
    }

    const htmlUrl = String(body.html_url || '').trim();
    const homepage = String(body.homepage || '').trim();
    const imageUrl = String(body.imageUrl || '').trim();

    if (
      (htmlUrl && !isSafeUrl(htmlUrl)) ||
      (homepage && !isSafeUrl(homepage)) ||
      (imageUrl && !isSafeUrl(imageUrl, true))
    ) {
      res.status(400).json({ error: 'Invalid URL scheme in repository, demo, or image URL.' });
      return;
    }

    const features = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : [];
    const tech = Array.isArray(body.tech)
      ? body.tech.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    const updatedAt =
      typeof body.updated_at === 'string' && body.updated_at.trim()
        ? body.updated_at.trim()
        : new Date().toISOString().slice(0, 10);

    const result = db
      .prepare(
        `INSERT INTO projects (
          name, category, language, description, problem, solution, features_json,
          architecture, tech_json, status, html_url, homepage, image_url,
          stargazers_count, forks_count, updated_at, featured, visible, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        String(body.category || 'TypeScript').trim(),
        String(body.language || 'TypeScript').trim(),
        description,
        String(body.problem || '').trim(),
        String(body.solution || '').trim(),
        JSON.stringify(features),
        String(body.architecture || '').trim(),
        JSON.stringify(tech),
        String(body.status || 'Completed').trim(),
        htmlUrl,
        homepage,
        imageUrl,
        Math.max(0, Number(body.stargazers_count) || 0),
        Math.max(0, Number(body.forks_count) || 0),
        updatedAt,
        body.featured ? 1 : 0,
        body.visible === false ? 0 : 1,
        Number(body.sortOrder) || 0
      );

    logActivity('Created', 'project', name);
    const row = db
      .prepare('SELECT * FROM projects WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ project: mapProjectRow(row) });
  });

  app.put('/api/admin/projects/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!name || !description) {
      res.status(400).json({ error: 'Project name and description are required.' });
      return;
    }

    const htmlUrl = String(body.html_url || '').trim();
    const homepage = String(body.homepage || '').trim();
    const imageUrl = String(body.imageUrl || '').trim();
    if (
      (htmlUrl && !isSafeUrl(htmlUrl)) ||
      (homepage && !isSafeUrl(homepage)) ||
      (imageUrl && !isSafeUrl(imageUrl, true))
    ) {
      res.status(400).json({ error: 'Invalid URL scheme in repository, demo, or image URL.' });
      return;
    }

    const features = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : [];
    const tech = Array.isArray(body.tech)
      ? body.tech.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    const updatedAt =
      typeof body.updated_at === 'string' && body.updated_at.trim()
        ? body.updated_at.trim()
        : new Date().toISOString().slice(0, 10);

    db.prepare(
      `UPDATE projects SET
        name = ?, category = ?, language = ?, description = ?, problem = ?, solution = ?,
        features_json = ?, architecture = ?, tech_json = ?, status = ?, html_url = ?,
        homepage = ?, image_url = ?, stargazers_count = ?, forks_count = ?, updated_at = ?,
        featured = ?, visible = ?, sort_order = ?
      WHERE id = ?`
    ).run(
      name,
      String(body.category || 'TypeScript').trim(),
      String(body.language || 'TypeScript').trim(),
      description,
      String(body.problem || '').trim(),
      String(body.solution || '').trim(),
      JSON.stringify(features),
      String(body.architecture || '').trim(),
      JSON.stringify(tech),
      String(body.status || 'Completed').trim(),
      htmlUrl,
      homepage,
      imageUrl,
      Math.max(0, Number(body.stargazers_count) || 0),
      Math.max(0, Number(body.forks_count) || 0),
      updatedAt,
      body.featured ? 1 : 0,
      body.visible === false ? 0 : 1,
      Number(body.sortOrder) || 0,
      id
    );

    logActivity('Updated', 'project', name);
    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ project: mapProjectRow(updated) });
  });

  app.delete('/api/admin/projects/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT name FROM projects WHERE id = ?').get(id) as
      | { name: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    logActivity('Deleted', 'project', existing.name);
    res.json({ ok: true });
  });

  // EXPERIENCES CRUD
  app.get('/api/admin/experiences', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM experiences ORDER BY sort_order ASC, id DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({ experiences: rows.map(mapExperienceRow) });
  });

  app.post('/api/admin/experiences', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const role = typeof body.role === 'string' ? body.role.trim() : '';
    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    if (!role || !organization) {
      res.status(400).json({ error: 'Role and organization are required.' });
      return;
    }

    const bullets = Array.isArray(body.bullets)
      ? body.bullets.map((b: unknown) => String(b).trim()).filter(Boolean)
      : [];
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];

    const result = db
      .prepare(
        `INSERT INTO experiences (role, organization, period, location_and_type, bullets_json, tags_json, accent, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        role,
        organization,
        String(body.period || '').trim(),
        String(body.locationAndType || '').trim(),
        JSON.stringify(bullets),
        JSON.stringify(tags),
        body.accent === 'secondary' ? 'secondary' : 'primary',
        Number(body.sortOrder) || 0
      );

    logActivity('Created', 'experience', `${role} (${organization})`);
    const row = db
      .prepare('SELECT * FROM experiences WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ experience: mapExperienceRow(row) });
  });

  app.put('/api/admin/experiences/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM experiences WHERE id = ?').get(id)) {
      res.status(404).json({ error: 'Experience entry not found.' });
      return;
    }

    const body = req.body ?? {};
    const role = typeof body.role === 'string' ? body.role.trim() : '';
    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    if (!role || !organization) {
      res.status(400).json({ error: 'Role and organization are required.' });
      return;
    }

    const bullets = Array.isArray(body.bullets)
      ? body.bullets.map((b: unknown) => String(b).trim()).filter(Boolean)
      : [];
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];

    db.prepare(
      `UPDATE experiences SET role = ?, organization = ?, period = ?, location_and_type = ?, bullets_json = ?, tags_json = ?, accent = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      role,
      organization,
      String(body.period || '').trim(),
      String(body.locationAndType || '').trim(),
      JSON.stringify(bullets),
      JSON.stringify(tags),
      body.accent === 'secondary' ? 'secondary' : 'primary',
      Number(body.sortOrder) || 0,
      id
    );

    logActivity('Updated', 'experience', `${role} (${organization})`);
    const updated = db.prepare('SELECT * FROM experiences WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ experience: mapExperienceRow(updated) });
  });

  app.delete('/api/admin/experiences/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT role FROM experiences WHERE id = ?').get(id) as
      | { role: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Experience entry not found.' });
      return;
    }
    db.prepare('DELETE FROM experiences WHERE id = ?').run(id);
    logActivity('Deleted', 'experience', existing.role);
    res.json({ ok: true });
  });

  // CERTIFICATIONS CRUD
  app.get('/api/admin/certifications', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM certifications ORDER BY sort_order ASC, id DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({ certifications: rows.map(mapCertificationRow) });
  });

  app.post('/api/admin/certifications', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';
    if (!title || !issuer) {
      res.status(400).json({ error: 'Certification title and issuer are required.' });
      return;
    }

    const verificationUrl = String(body.verificationUrl || '').trim();
    const imageUrl = String(body.imageUrl || '').trim();
    if (
      (verificationUrl && !isSafeUrl(verificationUrl)) ||
      (imageUrl && !isSafeUrl(imageUrl, true))
    ) {
      res.status(400).json({ error: 'Invalid verification or certificate image URL.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO certifications (category, icon, title, issuer, issue_date, description, status, credential_id, verification_url, image_url, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(body.category || 'Web & Office').trim(),
        String(body.icon || 'workspace_premium').trim(),
        title,
        issuer,
        String(body.issueDate || '').trim(),
        String(body.description || '').trim(),
        String(body.status || 'Completed').trim(),
        String(body.credentialId || 'On Request').trim(),
        verificationUrl,
        imageUrl,
        Number(body.sortOrder) || 0
      );

    logActivity('Created', 'certification', title);
    const row = db
      .prepare('SELECT * FROM certifications WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ certification: mapCertificationRow(row) });
  });

  app.put('/api/admin/certifications/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM certifications WHERE id = ?').get(id)) {
      res.status(404).json({ error: 'Certification not found.' });
      return;
    }

    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';
    if (!title || !issuer) {
      res.status(400).json({ error: 'Certification title and issuer are required.' });
      return;
    }

    const verificationUrl = String(body.verificationUrl || '').trim();
    const imageUrl = String(body.imageUrl || '').trim();
    if (
      (verificationUrl && !isSafeUrl(verificationUrl)) ||
      (imageUrl && !isSafeUrl(imageUrl, true))
    ) {
      res.status(400).json({ error: 'Invalid verification or certificate image URL.' });
      return;
    }

    db.prepare(
      `UPDATE certifications SET category = ?, icon = ?, title = ?, issuer = ?, issue_date = ?, description = ?, status = ?, credential_id = ?, verification_url = ?, image_url = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      String(body.category || 'Web & Office').trim(),
      String(body.icon || 'workspace_premium').trim(),
      title,
      issuer,
      String(body.issueDate || '').trim(),
      String(body.description || '').trim(),
      String(body.status || 'Completed').trim(),
      String(body.credentialId || 'On Request').trim(),
      verificationUrl,
      imageUrl,
      Number(body.sortOrder) || 0,
      id
    );

    logActivity('Updated', 'certification', title);
    const updated = db.prepare('SELECT * FROM certifications WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ certification: mapCertificationRow(updated) });
  });

  app.delete('/api/admin/certifications/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT title FROM certifications WHERE id = ?').get(id) as
      | { title: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Certification not found.' });
      return;
    }
    db.prepare('DELETE FROM certifications WHERE id = ?').run(id);
    logActivity('Deleted', 'certification', existing.title);
    res.json({ ok: true });
  });

  // EDUCATION CRUD
  app.get('/api/admin/education', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM education ORDER BY sort_order ASC, id DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({ education: rows.map(mapEducationRow) });
  });

  app.post('/api/admin/education', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
    const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
    if (!degree || !institution) {
      res.status(400).json({ error: 'Degree/qualification and institution are required.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO education (icon, degree, institution, dates, details, status, highlight, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(body.icon || 'school').trim(),
        degree,
        institution,
        String(body.dates || '').trim(),
        String(body.details || '').trim(),
        String(body.status || 'Completed').trim(),
        body.highlight ? 1 : 0,
        Number(body.sortOrder) || 0
      );

    logActivity('Created', 'education', degree);
    const row = db
      .prepare('SELECT * FROM education WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ education: mapEducationRow(row) });
  });

  app.put('/api/admin/education/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM education WHERE id = ?').get(id)) {
      res.status(404).json({ error: 'Education record not found.' });
      return;
    }

    const body = req.body ?? {};
    const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
    const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
    if (!degree || !institution) {
      res.status(400).json({ error: 'Degree/qualification and institution are required.' });
      return;
    }

    db.prepare(
      `UPDATE education SET icon = ?, degree = ?, institution = ?, dates = ?, details = ?, status = ?, highlight = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      String(body.icon || 'school').trim(),
      degree,
      institution,
      String(body.dates || '').trim(),
      String(body.details || '').trim(),
      String(body.status || 'Completed').trim(),
      body.highlight ? 1 : 0,
      Number(body.sortOrder) || 0,
      id
    );

    logActivity('Updated', 'education', degree);
    const updated = db.prepare('SELECT * FROM education WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ education: mapEducationRow(updated) });
  });

  app.delete('/api/admin/education/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT degree FROM education WHERE id = ?').get(id) as
      | { degree: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Education record not found.' });
      return;
    }
    db.prepare('DELETE FROM education WHERE id = ?').run(id);
    logActivity('Deleted', 'education', existing.degree);
    res.json({ ok: true });
  });

  // SOCIAL LINKS CRUD
  app.get('/api/admin/social-links', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM social_links ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ socialLinks: rows.map(mapSocialLinkRow) });
  });

  app.post('/api/admin/social-links', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const platform = typeof body.platform === 'string' ? body.platform.trim().toLowerCase() : '';
    const label = typeof body.label === 'string' ? body.label.trim() : '';
    let url = typeof body.url === 'string' ? body.url.trim() : '';
    let displayValue = typeof body.displayValue === 'string' ? body.displayValue.trim() : '';

    if (!platform || !label || !displayValue) {
      res.status(400).json({ error: 'Platform, label, and display value are required.' });
      return;
    }

    if (platform === 'whatsapp') {
      const normalized = normalizeWhatsAppNumber(displayValue);
      displayValue = normalized.display;
      url = normalized.url;
    }

    if (!url || !isSafeUrl(url)) {
      res.status(400).json({ error: 'Please provide a valid http, https, or mailto URL.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO social_links (platform, label, url, display_value, icon, visible, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        platform,
        label,
        url,
        displayValue,
        String(body.icon || 'link').trim(),
        body.visible === false ? 0 : 1,
        Number(body.sortOrder) || 0
      );

    logActivity('Created', 'social', label);
    const row = db
      .prepare('SELECT * FROM social_links WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ socialLink: mapSocialLinkRow(row) });
  });

  app.put('/api/admin/social-links/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM social_links WHERE id = ?').get(id)) {
      res.status(404).json({ error: 'Social link not found.' });
      return;
    }

    const body = req.body ?? {};
    const platform = typeof body.platform === 'string' ? body.platform.trim().toLowerCase() : '';
    const label = typeof body.label === 'string' ? body.label.trim() : '';
    let url = typeof body.url === 'string' ? body.url.trim() : '';
    let displayValue = typeof body.displayValue === 'string' ? body.displayValue.trim() : '';

    if (!platform || !label || !displayValue) {
      res.status(400).json({ error: 'Platform, label, and display value are required.' });
      return;
    }

    if (platform === 'whatsapp') {
      const normalized = normalizeWhatsAppNumber(displayValue);
      displayValue = normalized.display;
      url = normalized.url;
      db.prepare('UPDATE site_settings SET whatsapp_number = ?, whatsapp_url = ? WHERE id = 1').run(
        displayValue,
        url
      );
    }

    if (!url || !isSafeUrl(url)) {
      res.status(400).json({ error: 'Please provide a valid http, https, or mailto URL.' });
      return;
    }

    db.prepare(
      `UPDATE social_links SET platform = ?, label = ?, url = ?, display_value = ?, icon = ?, visible = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      platform,
      label,
      url,
      displayValue,
      String(body.icon || 'link').trim(),
      body.visible === false ? 0 : 1,
      Number(body.sortOrder) || 0,
      id
    );

    logActivity('Updated', 'social', label);
    const updated = db.prepare('SELECT * FROM social_links WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ socialLink: mapSocialLinkRow(updated) });
  });

  app.delete('/api/admin/social-links/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT label FROM social_links WHERE id = ?').get(id) as
      | { label: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Social link not found.' });
      return;
    }
    db.prepare('DELETE FROM social_links WHERE id = ?').run(id);
    logActivity('Deleted', 'social', existing.label);
    res.json({ ok: true });
  });

  // CONTACT MESSAGES MANAGEMENT
  app.get('/api/admin/messages', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM contact_messages ORDER BY id DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({
      messages: rows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        email: String(r.email),
        subject: String(r.subject),
        message: String(r.message),
        isRead: Boolean(r.is_read),
        status: String(r.status || 'new'),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.patch('/api/admin/messages/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }

    const body = req.body ?? {};
    const isRead = body.isRead !== undefined ? (body.isRead ? 1 : 0) : Number(existing.is_read);
    const allowedStatuses = new Set(['new', 'in_progress', 'replied', 'archived']);
    const status =
      typeof body.status === 'string' && allowedStatuses.has(body.status)
        ? body.status
        : String(existing.status);

    db.prepare('UPDATE contact_messages SET is_read = ?, status = ? WHERE id = ?').run(
      isRead,
      status,
      id
    );

    const updated = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({
      message: {
        id: Number(updated.id),
        name: String(updated.name),
        email: String(updated.email),
        subject: String(updated.subject),
        message: String(updated.message),
        isRead: Boolean(updated.is_read),
        status: String(updated.status),
        createdAt: String(updated.created_at),
      },
    });
  });

  app.delete('/api/admin/messages/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT subject FROM contact_messages WHERE id = ?').get(id) as
      | { subject: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
    logActivity('Deleted', 'message', existing.subject);
    res.json({ ok: true });
  });

  // MEDIA LIBRARY & IMAGE UPLOADS
  app.get('/api/admin/media', (_req: AuthRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM media_assets ORDER BY id DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({
      media: rows.map((r) => ({
        id: Number(r.id),
        filename: String(r.filename),
        originalName: String(r.original_name),
        mimeType: String(r.mime_type),
        sizeBytes: Number(r.size_bytes),
        category: String(r.category),
        url: String(r.url),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post(
    '/api/admin/media/upload',
    (req: Request, res: Response, next: NextFunction) => {
      uploadMiddleware.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'File upload rejected.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    (req: AuthRequest, res: Response) => {
      if (!req.file) {
        res.status(400).json({ error: 'No image file provided.' });
        return;
      }
      try {
        const category =
          typeof req.body?.category === 'string' &&
          ['profile', 'project', 'certificate', 'other'].includes(req.body.category)
            ? req.body.category
            : 'other';

        const saved = saveValidatedImage(req.file.buffer, req.file.mimetype);
        const result = db
          .prepare(
            `INSERT INTO media_assets (filename, original_name, mime_type, size_bytes, category, url)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(
            saved.filename,
            req.file.originalname.slice(0, 180),
            saved.mimeType,
            req.file.size,
            category,
            saved.url
          );

        logActivity('Uploaded', 'media', req.file.originalname);
        const row = db
          .prepare('SELECT * FROM media_assets WHERE id = ?')
          .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
        res.status(201).json({
          media: {
            id: Number(row.id),
            filename: String(row.filename),
            originalName: String(row.original_name),
            mimeType: String(row.mime_type),
            sizeBytes: Number(row.size_bytes),
            category: String(row.category),
            url: String(row.url),
            createdAt: String(row.created_at),
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Invalid image upload.';
        res.status(400).json({ error: message });
      }
    }
  );

  app.post(
    '/api/admin/media/:id/replace',
    (req: Request, res: Response, next: NextFunction) => {
      uploadMiddleware.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'File upload rejected.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    (req: AuthRequest, res: Response) => {
      const id = Number(req.params.id);
      const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as
        | { id: number; filename: string; url: string }
        | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Media item not found.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No replacement image file provided.' });
        return;
      }

      try {
        const saved = saveValidatedImage(req.file.buffer, req.file.mimetype);
        deleteUploadFile(existing.filename);

        db.prepare(
          `UPDATE media_assets SET filename = ?, original_name = ?, mime_type = ?, size_bytes = ?, url = ?
           WHERE id = ?`
        ).run(
          saved.filename,
          req.file.originalname.slice(0, 180),
          saved.mimeType,
          req.file.size,
          saved.url,
          id
        );

        // Update references to the replaced URL
        db.prepare('UPDATE profile SET avatar_url = ? WHERE avatar_url = ?').run(
          saved.url,
          existing.url
        );
        db.prepare('UPDATE projects SET image_url = ? WHERE image_url = ?').run(
          saved.url,
          existing.url
        );
        db.prepare('UPDATE certifications SET image_url = ? WHERE image_url = ?').run(
          saved.url,
          existing.url
        );

        logActivity('Replaced', 'media', req.file.originalname);
        const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as Record<
          string,
          unknown
        >;
        res.json({
          media: {
            id: Number(updated.id),
            filename: String(updated.filename),
            originalName: String(updated.original_name),
            mimeType: String(updated.mime_type),
            sizeBytes: Number(updated.size_bytes),
            category: String(updated.category),
            url: String(updated.url),
            createdAt: String(updated.created_at),
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Invalid replacement image.';
        res.status(400).json({ error: message });
      }
    }
  );

  app.delete('/api/admin/media/:id', (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db
      .prepare('SELECT filename, original_name, url FROM media_assets WHERE id = ?')
      .get(id) as { filename: string; original_name: string; url: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }

    deleteUploadFile(existing.filename);
    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
    db.prepare('UPDATE projects SET image_url = ? WHERE image_url = ?').run('', existing.url);
    db.prepare('UPDATE certifications SET image_url = ? WHERE image_url = ?').run('', existing.url);

    logActivity('Deleted', 'media', existing.original_name);
    res.json({ ok: true });
  });

  // WEBSITE SETTINGS
  app.get('/api/admin/settings', (_req: AuthRequest, res: Response) => {
    const row = db.prepare('SELECT * FROM site_settings WHERE id = 1').get() as Record<
      string,
      unknown
    >;
    res.json({ settings: mapSettingsRow(row) });
  });

  app.put('/api/admin/settings', (req: AuthRequest, res: Response) => {
    const body = req.body ?? {};
    const siteTitle = typeof body.siteTitle === 'string' ? body.siteTitle.trim() : '';
    const siteDescription =
      typeof body.siteDescription === 'string' ? body.siteDescription.trim() : '';
    const contactEmail = typeof body.contactEmail === 'string' ? body.contactEmail.trim() : '';
    const rawWhatsapp = typeof body.whatsappNumber === 'string' ? body.whatsappNumber.trim() : '';

    if (!siteTitle || !siteDescription || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({
        error: 'Website title, description, and a valid contact email are required.',
      });
      return;
    }

    const wa = normalizeWhatsAppNumber(rawWhatsapp || '03282305784');

    db.prepare(`
      UPDATE site_settings SET
        site_title = ?, site_description = ?, seo_keywords = ?, og_title = ?,
        og_description = ?, contact_email = ?, whatsapp_number = ?, whatsapp_url = ?,
        github_handle = ?, member_since = ?, footer_bio = ?, copyright_name = ?,
        availability_text = ?, updated_at = datetime('now')
      WHERE id = 1
    `).run(
      siteTitle,
      siteDescription,
      String(body.seoKeywords || '').trim(),
      String(body.ogTitle || siteTitle).trim(),
      String(body.ogDescription || siteDescription).trim(),
      contactEmail,
      wa.display,
      wa.url,
      String(body.githubHandle || 'Shayan-SE84').trim(),
      String(body.memberSince || 'Member since Mar 2026').trim(),
      String(body.footerBio || '').trim(),
      String(body.copyrightName || 'Shayan Khan').trim(),
      String(body.availabilityText || '').trim()
    );

    // Sync WhatsApp & Email social links automatically if present
    db.prepare('UPDATE social_links SET display_value = ?, url = ? WHERE platform = ?').run(
      wa.display,
      wa.url,
      'whatsapp'
    );
    db.prepare('UPDATE social_links SET display_value = ?, url = ? WHERE platform = ?').run(
      contactEmail,
      `mailto:${contactEmail}`,
      'email'
    );

    logActivity('Updated', 'settings', 'Website & SEO Settings');
    const updated = db.prepare('SELECT * FROM site_settings WHERE id = 1').get() as Record<
      string,
      unknown
    >;
    res.json({ settings: mapSettingsRow(updated) });
  });

  // ============================================================================
  // CV & RESUME DOCUMENTS MANAGEMENT (INDEPENDENT STORAGE)
  // ============================================================================
  app.get('/api/admin/documents', (_req: AuthRequest, res: Response) => {
    res.json({ documents: getDocumentsMap() });
  });

  app.post(
    '/api/admin/documents/:type/upload',
    (req: Request, res: Response, next: NextFunction) => {
      const docType = req.params.type;
      if (docType !== 'cv' && docType !== 'resume') {
        res.status(400).json({ error: 'Document type must be "cv" or "resume".' });
        return;
      }
      pdfUploadMiddleware.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'PDF upload rejected.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    (req: AuthRequest, res: Response) => {
      const docType = req.params.type as 'cv' | 'resume';
      if (!req.file) {
        res.status(400).json({ error: 'Please select a PDF file to upload.' });
        return;
      }

      try {
        const saved = saveValidatedPdf(req.file.buffer, docType);
        const existing = db
          .prepare('SELECT filename FROM documents WHERE doc_type = ?')
          .get(docType) as { filename: string } | undefined;

        if (existing && existing.filename !== saved.filename) {
          deleteUploadFile(existing.filename);
        }

        const customTitle =
          typeof req.body?.title === 'string' && req.body.title.trim()
            ? req.body.title.trim().slice(0, 100)
            : docType === 'cv'
              ? 'Curriculum Vitae (CV)'
              : 'Professional Resume';

        const originalName = req.file.originalname.slice(0, 180) || `${docType}.pdf`;

        db.prepare(`
          INSERT INTO documents (doc_type, title, original_name, filename, mime_type, size_bytes, updated_at)
          VALUES (?, ?, ?, ?, 'application/pdf', ?, datetime('now'))
          ON CONFLICT(doc_type) DO UPDATE SET
            title = excluded.title,
            original_name = excluded.original_name,
            filename = excluded.filename,
            mime_type = excluded.mime_type,
            size_bytes = excluded.size_bytes,
            updated_at = datetime('now')
        `).run(docType, customTitle, originalName, saved.filename, saved.sizeBytes);

        logActivity(
          existing ? 'Replaced' : 'Uploaded',
          'document',
          `${docType.toUpperCase()} (${originalName})`
        );

        const row = db
          .prepare('SELECT * FROM documents WHERE doc_type = ?')
          .get(docType) as Record<string, unknown>;
        res.status(201).json({ document: mapDocumentRow(row), documents: getDocumentsMap() });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Invalid PDF document.';
        res.status(400).json({ error: message });
      }
    }
  );

  app.delete('/api/admin/documents/:type', (req: AuthRequest, res: Response) => {
    const docType = req.params.type;
    if (docType !== 'cv' && docType !== 'resume') {
      res.status(400).json({ error: 'Document type must be "cv" or "resume".' });
      return;
    }

    const existing = db
      .prepare('SELECT filename, original_name FROM documents WHERE doc_type = ?')
      .get(docType) as { filename: string; original_name: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: `No ${docType.toUpperCase()} file is currently stored.` });
      return;
    }

    deleteUploadFile(existing.filename);
    db.prepare('DELETE FROM documents WHERE doc_type = ?').run(docType);
    logActivity('Deleted', 'document', `${docType.toUpperCase()} (${existing.original_name})`);
    res.json({ ok: true, documents: getDocumentsMap() });
  });

  // Catch-all 404 for unknown /api routes
  app.all('/api/*splat', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // ============================================================================
  // VITE / PRODUCTION STATIC SPA SERVING
  // ============================================================================
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
