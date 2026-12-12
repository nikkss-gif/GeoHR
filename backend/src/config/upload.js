import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

if (!fs.existsSync(env.uploadDir)) {
  fs.mkdirSync(env.uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const subDir = file.fieldname === 'avatar' ? 'avatars' : 'documents';
    const dest = path.join(env.uploadDir, subDir);
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48);
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${safeBase}-${unique}${ext}`);
  },
});

const allowedDocMimes = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
]);

const allowedImageMimes = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const uploadDocument = multer({
  storage,
  limits: { fileSize: env.maxFileSizeBytes },
  fileFilter: (req, file, cb) => {
    if (!allowedDocMimes.has(file.mimetype)) {
      return cb(new ApiError(400, 'Unsupported file type. Allowed: PDF, DOC, DOCX, PNG, JPG, WEBP, TXT, CSV.'));
    }
    cb(null, true);
  },
});

export const uploadAvatar = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!allowedImageMimes.has(file.mimetype)) {
      return cb(new ApiError(400, 'Avatar must be PNG, JPG, or WEBP image.'));
    }
    cb(null, true);
  },
});
