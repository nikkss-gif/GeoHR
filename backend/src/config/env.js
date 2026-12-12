import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const parsedPort = Number.parseInt(process.env.PORT || '5000', 10);
const parsedMaxFileMb = Number.parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10);

export const env = {
  port: Number.isNaN(parsedPort) ? 5000 : parsedPort,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-fallback-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads'),
  maxFileSizeBytes: (Number.isNaN(parsedMaxFileMb) ? 10 : parsedMaxFileMb) * 1024 * 1024,
};

if (env.nodeEnv === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required in production.');
  }
}
