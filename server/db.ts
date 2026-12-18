import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'portfolio.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS system_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS revoked_sessions (
    jti TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    initials TEXT NOT NULL,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    typing_roles_json TEXT NOT NULL,
    intro TEXT NOT NULL,
    about_headline TEXT NOT NULL,
    about_p1 TEXT NOT NULL,
    about_p2 TEXT NOT NULL,
    avatar_url TEXT NOT NULL,
    location TEXT NOT NULL,
    short_location TEXT NOT NULL,
    university TEXT NOT NULL,
    university_short TEXT NOT NULL,
    availability_status TEXT NOT NULL,
    core_expertise TEXT NOT NULL,
    programming_languages_json TEXT NOT NULL,
    interests TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    repos_count INTEGER NOT NULL DEFAULT 1,
    used_in_json TEXT NOT NULL DEFAULT '[]',
    proficiency_width TEXT NOT NULL DEFAULT '70%',
    icon TEXT NOT NULL DEFAULT 'code',
    in_cloud INTEGER NOT NULL DEFAULT 1,
    in_home INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    language TEXT NOT NULL,
    description TEXT NOT NULL,
    problem TEXT NOT NULL DEFAULT '',
    solution TEXT NOT NULL DEFAULT '',
    features_json TEXT NOT NULL DEFAULT '[]',
    architecture TEXT NOT NULL DEFAULT '',
    tech_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'Completed',
    html_url TEXT NOT NULL DEFAULT '',
    homepage TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    stargazers_count INTEGER NOT NULL DEFAULT 0,
    forks_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS experiences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    organization TEXT NOT NULL,
    period TEXT NOT NULL,
    location_and_type TEXT NOT NULL,
    bullets_json TEXT NOT NULL DEFAULT '[]',
    tags_json TEXT NOT NULL DEFAULT '[]',
    accent TEXT NOT NULL DEFAULT 'primary',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'workspace_premium',
    title TEXT NOT NULL,
    issuer TEXT NOT NULL,
    issue_date TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Completed',
    credential_id TEXT NOT NULL DEFAULT 'On Request',
    verification_url TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS education (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    icon TEXT NOT NULL DEFAULT 'school',
    degree TEXT NOT NULL,
    institution TEXT NOT NULL,
    dates TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'In Progress',
    highlight INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS social_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,
    label TEXT NOT NULL,
    url TEXT NOT NULL,
    display_value TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'link',
    visible INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    site_title TEXT NOT NULL,
    site_description TEXT NOT NULL,
    seo_keywords TEXT NOT NULL,
    og_title TEXT NOT NULL,
    og_description TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    whatsapp_url TEXT NOT NULL,
    github_handle TEXT NOT NULL,
    member_since TEXT NOT NULL,
    footer_bio TEXT NOT NULL,
    copyright_name TEXT NOT NULL,
    availability_text TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS media_assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL UNIQUE,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    url TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_label TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS documents (
    doc_type TEXT PRIMARY KEY CHECK (doc_type IN ('cv', 'resume')),
    title TEXT NOT NULL,
    original_name TEXT NOT NULL,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT 'application/pdf',
    size_bytes INTEGER NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export function logActivity(action: string, entityType: string, entityLabel: string): void {
  try {
    db.prepare(
      'INSERT INTO activity_logs (action, entity_type, entity_label) VALUES (?, ?, ?)'
    ).run(action, entityType, entityLabel);
  } catch (err) {
    console.error('Activity log failed:', err);
  }
}

function seedInitialData(): void {
  const alreadySeeded = db
    .prepare('SELECT value FROM system_meta WHERE key = ?')
    .get('seeded_v1') as { value: string } | undefined;

  if (alreadySeeded) return;

  const avatarUrl = '/src/assets/shayan_avatar.png';

  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT OR REPLACE INTO profile (
        id, initials, name, tagline, typing_roles_json, intro,
        about_headline, about_p1, about_p2, avatar_url, location, short_location,
        university, university_short, availability_status, core_expertise,
        programming_languages_json, interests
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'SK',
      'Shayan Khan',
      'Software Engineering Student',
      JSON.stringify([
        'Software Engineering Student',
        'Full-Stack Web Developer',
        'TypeScript & React Builder',
        'Cybersecurity Enthusiast',
      ]),
      'Software Engineering student at Muhammad Ali Jinnah University (MAJU) building modern, responsive full-stack web applications with TypeScript, React, and Tailwind CSS—while exploring cybersecurity and open-source development.',
      'Building practical web applications with a security-first mindset.',
      'I am Shayan Khan, an aspiring Software Engineer currently pursuing my degree in Software Engineering at Muhammad Ali Jinnah University (MAJU) in Karachi. My foundation in web technologies began at Aptech, where I learned HTML, CSS, JavaScript, Bootstrap, and MySQL alongside office automation tools.',
      'Beyond university coursework, I build full-stack TypeScript and React projects—ranging from restaurant ordering interfaces to AI-powered chatbots—and completed a beginner-friendly Cybersecurity & Ethical Hacking course at NED Academy. My goal is to engineer clean, reliable software and contribute to impactful open-source and production web products.',
      avatarUrl,
      'Karachi, Pakistan',
      'Karachi',
      'Muhammad Ali Jinnah University (MAJU)',
      'MAJU',
      'Open to Internships & Projects',
      'Full-stack TypeScript & React web apps, responsive Tailwind CSS interfaces, Express.js backends, and Gemini API integrations.',
      JSON.stringify([
        { label: 'TypeScript', primary: true },
        { label: 'JavaScript', primary: true },
        { label: 'HTML5', primary: false },
        { label: 'CSS3', primary: false },
        { label: 'SQL (MySQL)', primary: false },
      ]),
      'Modern Frontend Architecture, AI-assisted Web Apps, Open-Source Collaboration, and Cybersecurity & Ethical Hacking.'
    );

    db.prepare(`
      INSERT OR REPLACE INTO site_settings (
        id, site_title, site_description, seo_keywords, og_title, og_description,
        contact_email, whatsapp_number, whatsapp_url, github_handle, member_since,
        footer_bio, copyright_name, availability_text
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'Shayan Khan — Software Engineer & Full-Stack Developer',
      'Personal developer portfolio of Shayan Khan — Software Engineering student at Muhammad Ali Jinnah University, full-stack web developer, and cybersecurity enthusiast.',
      'Shayan Khan, Software Engineer, Full-Stack Developer, TypeScript, React, MAJU, Karachi, Portfolio',
      'Shayan Khan — Developer Portfolio',
      "Explore Shayan Khan's projects, technical skills, education, and credentials.",
      'shayankhan.1946a@gmail.com',
      '03282305784',
      'https://wa.me/923282305784',
      'Shayan-SE84',
      'Member since Mar 2026',
      'Software Engineering student at MAJU building full-stack web applications and exploring cybersecurity.',
      'Shayan Khan',
      'Software Engineering Student · Karachi'
    );

    const insertSkill = db.prepare(`
      INSERT INTO skills (name, category, repos_count, used_in_json, proficiency_width, icon, in_cloud, in_home, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const initialSkills: Array<[string, string, number, string[], string, string, number, number, number]> = [
      ['TypeScript', 'Frontend', 4, ['Zaiqa-Flame-Web', 'Story_1', 'chatbot', 'pizza-web'], '92%', 'code', 1, 1, 1],
      ['React & Vite', 'Frontend', 3, ['Zaiqa-Flame-Web', 'chatbot', 'pizza-web'], '80%', 'web', 1, 1, 2],
      ['Tailwind CSS', 'Frontend', 3, ['Zaiqa-Flame-Web', 'chatbot', 'pizza-web'], '80%', 'palette', 1, 1, 3],
      ['HTML5, CSS3 & Bootstrap', 'Frontend', 3, ['Portfolio', 'shayan-portfolio', 'Aptech'], '75%', 'html', 1, 1, 4],
      ['Express.js & Node.js', 'Backend', 3, ['Zaiqa-Flame-Web', 'chatbot', 'pizza-web'], '75%', 'dns', 1, 1, 5],
      ['Google Gemini API (@google/genai)', 'AI', 3, ['Zaiqa-Flame-Web', 'chatbot', 'pizza-web'], '75%', 'auto_awesome', 1, 1, 6],
      ['MySQL', 'Backend', 1, ['Aptech Curriculum'], '48%', 'database', 1, 1, 7],
      ['Git, GitHub & VS Code', 'Tools', 8, ['All 8 Repositories'], '96%', 'terminal', 1, 1, 8],
      ['Cybersecurity & Ethical Hacking', 'Tools', 2, ['Key-logger', 'NED Academy'], '60%', 'shield', 1, 1, 9],
      ['JavaScript', 'Frontend', 5, ['shayan-portfolio', 'Aptech', 'Web Projects'], '85%', 'javascript', 1, 0, 10],
    ];
    for (const s of initialSkills) {
      insertSkill.run(s[0], s[1], s[2], JSON.stringify(s[3]), s[4], s[5], s[6], s[7], s[8]);
    }

    const insertProject = db.prepare(`
      INSERT INTO projects (
        name, category, language, description, problem, solution, features_json,
        architecture, tech_json, status, html_url, homepage, image_url,
        stargazers_count, forks_count, updated_at, featured, visible, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const initialProjects = [
      {
        name: 'Zaiqa-Flame-Web',
        category: 'AI & Full-Stack',
        language: 'TypeScript',
        description:
          'Full-stack restaurant web application powered by React, TypeScript, Tailwind CSS, Express.js, and Google Gemini API.',
        problem:
          'Modern food ordering sites need fast, responsive menus paired with interactive customer assistance.',
        solution:
          'Built a Vite + React + TypeScript frontend backed by Express.js and Gemini AI integration, deployed live on Vercel.',
        features: [
          'Responsive restaurant UI',
          'Express.js backend API',
          'Google Gemini AI integration',
          'Live Vercel deployment',
        ],
        architecture:
          'React 19 + Vite + Tailwind CSS client communicating with an Express.js + @google/genai server.',
        tech: ['TypeScript', 'React', 'Tailwind CSS', 'Express.js', '@google/genai'],
        status: 'Live Demo',
        html_url: 'https://github.com/Shayan-SE84/Zaiqa-Flame-Web',
        homepage: 'https://zaiqa-flame-web.vercel.app',
        updated_at: '2026-11-13',
        featured: 1,
        sort_order: 1,
      },
      {
        name: 'Story_1',
        category: 'TypeScript',
        language: 'TypeScript',
        description: 'Interactive TypeScript web application deployed live on Vercel.',
        problem: 'Delivering a clean, fast-loading interactive web experience using strict TypeScript.',
        solution: 'Engineered a modular TypeScript application with production deployment on Vercel.',
        features: ['TypeScript architecture', 'Production Vercel hosting', 'Responsive layout'],
        architecture: 'Modular TypeScript frontend deployed via Vercel CI.',
        tech: ['TypeScript', 'Vercel'],
        status: 'Live Demo',
        html_url: 'https://github.com/Shayan-SE84/Story_1',
        homepage: 'https://story-1-ashy.vercel.app',
        updated_at: '2026-11-10',
        featured: 1,
        sort_order: 2,
      },
      {
        name: 'chatbot',
        category: 'AI & Full-Stack',
        language: 'TypeScript',
        description:
          'AI conversational assistant with code syntax highlighting using Google Gemini API, React, Express, and PrismJS.',
        problem:
          'Developers need clear, syntax-highlighted responses when asking technical questions to an AI assistant.',
        solution:
          'Combined @google/genai and Express.js with a React + PrismJS interface for formatted code rendering.',
        features: [
          'Gemini API conversational flow',
          'PrismJS code block highlighting',
          'Express.js API proxy',
          'Tailwind CSS styling',
        ],
        architecture:
          'React + TypeScript + PrismJS frontend paired with Express.js + @google/genai backend.',
        tech: ['TypeScript', 'React', 'PrismJS', 'Express.js', '@google/genai'],
        status: 'Completed',
        html_url: 'https://github.com/Shayan-SE84/chatbot',
        homepage: '',
        updated_at: '2026-10-30',
        featured: 1,
        sort_order: 3,
      },
      {
        name: 'pizza-web',
        category: 'AI & Full-Stack',
        language: 'TypeScript',
        description:
          'Interactive pizza ordering web application built with React, TypeScript, Tailwind CSS, Express, and Gemini API.',
        problem: 'Creating an engaging menu browsing and ordering flow for a specialty food brand.',
        solution: 'Developed a responsive React + Tailwind CSS storefront with Express backend support.',
        features: ['Interactive menu UI', 'TypeScript components', 'Express + Gemini API setup'],
        architecture: 'Vite + React + Tailwind CSS frontend with Express.js server.',
        tech: ['TypeScript', 'React', 'Tailwind CSS', 'Express.js'],
        status: 'Completed',
        html_url: 'https://github.com/Shayan-SE84/pizza-web',
        homepage: '',
        updated_at: '2026-09-30',
        featured: 1,
        sort_order: 4,
      },
      {
        name: 'Key-logger',
        category: 'Cybersecurity',
        language: 'Security Study',
        description:
          'Educational cybersecurity repository exploring endpoint input monitoring concepts from ethical hacking coursework.',
        problem:
          'Understanding how keylogging mechanisms operate in order to detect and defend against them.',
        solution: 'Studied and documented input capture behavior in a controlled educational environment.',
        features: ['Security research focus', 'Defensive awareness'],
        architecture: 'Standalone educational security study repository.',
        tech: ['Cybersecurity', 'Ethical Hacking'],
        status: 'Educational',
        html_url: 'https://github.com/Shayan-SE84/Key-logger',
        homepage: '',
        updated_at: '2026-10-21',
        featured: 0,
        sort_order: 5,
      },
      {
        name: 'Portfolio',
        category: 'HTML',
        language: 'HTML',
        description: 'My first HTML and CSS personal portfolio project.',
        problem: 'Establishing an initial web presence to showcase foundational frontend skills.',
        solution: 'Built a semantic HTML portfolio page from scratch.',
        features: ['Semantic HTML5', 'Personal introduction layout'],
        architecture: 'Static HTML & CSS website.',
        tech: ['HTML5', 'CSS3'],
        status: 'Archived',
        html_url: 'https://github.com/Shayan-SE84/Portfolio',
        homepage: '',
        updated_at: '2026-06-09',
        featured: 0,
        sort_order: 6,
      },
      {
        name: 'shayan-portfolio',
        category: 'HTML',
        language: 'Web',
        description: 'Personal portfolio iteration exploring layout and presentation.',
        problem: 'Iterating on developer portfolio structure and responsive sections.',
        solution: 'Created a dedicated repository for portfolio experimentation.',
        features: ['Portfolio layout', 'Responsive sections'],
        architecture: 'Web frontend repository.',
        tech: ['HTML', 'CSS', 'JavaScript'],
        status: 'Completed',
        html_url: 'https://github.com/Shayan-SE84/shayan-portfolio',
        homepage: '',
        updated_at: '2026-06-09',
        featured: 0,
        sort_order: 7,
      },
      {
        name: 'Shayan-SE84',
        category: 'HTML',
        language: 'Markdown',
        description:
          'Aspiring Software Engineer | Web Development & Ethical Hacking (Cybersecurity) Enthusiast — GitHub Profile README.',
        problem: 'Presenting verified education, skills, and GitHub activity clearly on my GitHub profile.',
        solution:
          'Authored a structured profile README with MAJU, Aptech, and NED Academy credentials.',
        features: ['Verified bio & education', 'Skill badges', 'GitHub profile overview'],
        architecture: 'GitHub special profile README repository.',
        tech: ['Markdown', 'GitHub'],
        status: 'Active',
        html_url: 'https://github.com/Shayan-SE84/Shayan-SE84',
        homepage: '',
        updated_at: '2026-03-14',
        featured: 0,
        sort_order: 8,
      },
    ];

    for (const p of initialProjects) {
      insertProject.run(
        p.name,
        p.category,
        p.language,
        p.description,
        p.problem,
        p.solution,
        JSON.stringify(p.features),
        p.architecture,
        JSON.stringify(p.tech),
        p.status,
        p.html_url,
        p.homepage,
        '',
        0,
        0,
        p.updated_at,
        p.featured,
        1,
        p.sort_order
      );
    }

    const insertExp = db.prepare(`
      INSERT INTO experiences (role, organization, period, location_and_type, bullets_json, tags_json, accent, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertExp.run(
      'Full-Stack Web Project Builder',
      'Independent & Open-Source Projects (GitHub)',
      '2026 – Present',
      'Karachi, Pakistan · Project-Based',
      JSON.stringify([
        'Built and deployed Zaiqa-Flame-Web and Story_1 to Vercel using TypeScript, React, Vite, and Tailwind CSS.',
        'Integrated Express.js backends and Google Gemini API (@google/genai) across interactive web apps including an AI chatbot with PrismJS syntax highlighting.',
        'Maintained 8 public repositories covering frontend UI, full-stack web apps, and cybersecurity exploration.',
      ]),
      JSON.stringify(['TypeScript', 'React', 'Tailwind CSS', 'Express.js', 'Gemini API']),
      'primary',
      1
    );

    insertExp.run(
      'Cybersecurity & Ethical Hacking Trainee',
      'NED Academy',
      'Completed Course',
      'Karachi, Pakistan · Technical Training',
      JSON.stringify([
        'Completed foundational training in ethical hacking concepts, threat awareness, and defensive security practices.',
        'Explored input monitoring mechanics in the Key-logger educational repository to understand endpoint security risks.',
      ]),
      JSON.stringify(['Cybersecurity', 'Ethical Hacking']),
      'secondary',
      2
    );

    const insertCert = db.prepare(`
      INSERT INTO certifications (category, icon, title, issuer, issue_date, description, status, credential_id, verification_url, image_url, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertCert.run(
      'Cybersecurity',
      'security',
      'Beginner-Friendly Cybersecurity & Ethical Hacking',
      'NED Academy',
      '2026',
      'Completed foundational cybersecurity and ethical hacking coursework covering security fundamentals and defensive awareness.',
      'Completed',
      'On Request',
      '',
      '',
      1
    );

    insertCert.run(
      'Web & Office',
      'workspace_premium',
      'Web Development & Office Automation',
      'Aptech',
      '2025',
      'Hands-on training in HTML, CSS, JavaScript, Bootstrap, MySQL, and Office Automation (Word, PowerPoint, Excel).',
      'Completed',
      'On Request',
      '',
      '',
      2
    );

    const insertEdu = db.prepare(`
      INSERT INTO education (icon, degree, institution, dates, details, status, highlight, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertEdu.run(
      'school',
      'Bachelor of Science in Software Engineering',
      'Muhammad Ali Jinnah University (MAJU)',
      '2025 – Present',
      'Karachi, Pakistan · Focus on Software Engineering, Web Development & Programming',
      'In Progress',
      1,
      1
    );

    insertEdu.run(
      'terminal',
      'Web Development & Office Automation',
      'Aptech',
      'Completed',
      'HTML, CSS, JavaScript, Bootstrap, MySQL, Word, PowerPoint, Excel',
      'Completed',
      0,
      2
    );

    const insertSocial = db.prepare(`
      INSERT INTO social_links (platform, label, url, display_value, icon, visible, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertSocial.run('github', 'GitHub', 'https://github.com/Shayan-SE84', 'github.com/Shayan-SE84', 'code', 1, 1);
    insertSocial.run(
      'linkedin',
      'LinkedIn',
      'https://linkedin.com/in/shayan-khan-684b063b5',
      'linkedin.com/in/shayan-khan-684b063b5',
      'person',
      1,
      2
    );
    insertSocial.run(
      'email',
      'Email',
      'mailto:shayankhan.1946a@gmail.com',
      'shayankhan.1946a@gmail.com',
      'mail',
      1,
      3
    );
    insertSocial.run(
      'whatsapp',
      'WhatsApp',
      'https://wa.me/923282305784',
      '03282305784',
      'chat',
      1,
      4
    );

    db.prepare('INSERT INTO system_meta (key, value) VALUES (?, ?)').run('seeded_v1', 'true');
    logActivity('Initialized', 'system', 'Portfolio Database Seeded');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('Failed to seed initial portfolio data:', err);
  }
}

seedInitialData();

function seedInitialDocuments(): void {
  const alreadySeeded = db
    .prepare('SELECT value FROM system_meta WHERE key = ?')
    .get('seeded_documents_v1') as { value: string } | undefined;

  const uploadDir = path.join(DATA_DIR, 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const initialDocs: Array<{
    docType: 'cv' | 'resume';
    title: string;
    originalName: string;
    sourceRelPath: string;
    targetFilename: string;
  }> = [
    {
      docType: 'cv',
      title: 'Curriculum Vitae (CV)',
      originalName: 'Shayan-Khan-CV.pdf',
      sourceRelPath: 'public/assets/aistudio/Converted_DOC-20261110-WA0003_1__24526e05.pdf',
      targetFilename: 'cv-shayan-khan.pdf',
    },
    {
      docType: 'resume',
      title: 'Professional Resume',
      originalName: 'Shayan-Khan-Resume.pdf',
      sourceRelPath: 'public/assets/aistudio/Converted_DOC-20261110-WA0004_1___1__ff3b6e9a.pdf',
      targetFilename: 'resume-shayan-khan.pdf',
    },
  ];

  if (!alreadySeeded) {
    const insertDoc = db.prepare(`
      INSERT OR REPLACE INTO documents (doc_type, title, original_name, filename, mime_type, size_bytes)
      VALUES (?, ?, ?, ?, 'application/pdf', ?)
    `);

    for (const doc of initialDocs) {
      const srcPath = path.resolve(process.cwd(), doc.sourceRelPath);
      const destPath = path.join(uploadDir, doc.targetFilename);
      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
        const stats = fs.statSync(destPath);
        insertDoc.run(doc.docType, doc.title, doc.originalName, doc.targetFilename, stats.size);
      }
    }

    db.prepare('INSERT OR REPLACE INTO system_meta (key, value) VALUES (?, ?)').run(
      'seeded_documents_v1',
      'true'
    );
  }

  const migratedNames = db
    .prepare('SELECT value FROM system_meta WHERE key = ?')
    .get('seeded_documents_names_v2') as { value: string } | undefined;

  if (!migratedNames) {
    db.prepare(
      'UPDATE documents SET original_name = ? WHERE doc_type = ? AND original_name LIKE ?'
    ).run('Shayan-Khan-CV.pdf', 'cv', 'Converted_DOC-20261110-WA0003%');
    db.prepare(
      'UPDATE documents SET original_name = ? WHERE doc_type = ? AND original_name LIKE ?'
    ).run('Shayan-Khan-Resume.pdf', 'resume', 'Converted_DOC-20261110-WA0004%');
    db.prepare('INSERT OR REPLACE INTO system_meta (key, value) VALUES (?, ?)').run(
      'seeded_documents_names_v2',
      'true'
    );
  }
}

seedInitialDocuments();

export function normalizeWhatsAppNumber(raw: string): { display: string; url: string } {
  const cleaned = raw.trim();
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) {
    return { display: '03282305784', url: 'https://wa.me/923282305784' };
  }
  // Display local format if 03... or strip duplicate parenthesis
  const display = cleaned.replace(/\s*\([^)]*\)/g, '').trim() || digits;
  let intlDigits = digits;
  if (digits.startsWith('0') && digits.length === 11) {
    intlDigits = '92' + digits.slice(1);
  } else if (!digits.startsWith('92') && digits.length === 10) {
    intlDigits = '92' + digits;
  }
  return {
    display,
    url: `https://wa.me/${intlDigits}`,
  };
}

export function isSafeUrl(url: string, allowRelativeUpload = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (
    allowRelativeUpload &&
    (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/'))
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}
