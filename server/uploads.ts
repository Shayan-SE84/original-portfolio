import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TO_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPG, PNG, WebP, and GIF images are allowed.'));
    }
  },
});

export const pdfUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max for PDF documents
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdfMime || (file.mimetype === 'application/octet-stream' && isPdfExt)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF documents (.pdf) are allowed.'));
    }
  },
});

export function detectImageExtension(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }
  // GIF: GIF87a or GIF89a
  const header6 = buffer.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return '.gif';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }

  return null;
}

export function isValidPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  // Standard PDF files begin with "%PDF-" (allow leading whitespace/BOM if any within first 16 bytes)
  const head = buffer.subarray(0, Math.min(16, buffer.length)).toString('ascii');
  return head.includes('%PDF-');
}

export function saveValidatedImage(
  buffer: Buffer,
  claimedMime: string
): { filename: string; url: string; mimeType: string } {
  const detectedExt = detectImageExtension(buffer);
  const expectedExt = ALLOWED_MIME_TO_EXT[claimedMime];
  if (!detectedExt || !expectedExt) {
    throw new Error('Uploaded file is not a valid JPG, PNG, WebP, or GIF image.');
  }

  const filename = `${crypto.randomUUID()}${detectedExt}`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }

  fs.writeFileSync(targetPath, buffer);
  return {
    filename,
    url: `/uploads/${filename}`,
    mimeType: claimedMime,
  };
}

export function saveValidatedPdf(
  buffer: Buffer,
  docType: 'cv' | 'resume'
): { filename: string; sizeBytes: number } {
  if (!isValidPdfBuffer(buffer)) {
    throw new Error('Uploaded file is not a valid PDF document.');
  }

  const filename = `${docType}-${crypto.randomUUID()}.pdf`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }

  fs.writeFileSync(targetPath, buffer);
  return {
    filename,
    sizeBytes: buffer.length,
  };
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return null;
  return resolved;
}

export function deleteUploadFile(filename: string): void {
  const resolved = resolveSafeUploadPath(filename);
  if (resolved && fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}
