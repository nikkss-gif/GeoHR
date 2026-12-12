import fs from 'fs';
import path from 'path';
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const check = await prisma.$queryRawUnsafe(`SELECT to_regclass('public.job_openings')::text AS exists_flag;`);
  if (check?.[0]?.exists_flag) {
    console.log('Migration 20261212100000_multi_company_rbac already applied.');
    return;
  }

  const sqlPath = path.resolve(process.cwd(), 'prisma/migrations/20261212100000_multi_company_rbac/migration.sql');
  const raw = fs
    .readFileSync(sqlPath, 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/^--.*$/gm, '');

  const statements = raw
    .split(/;\s*\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    try {
      await prisma.$executeRawUnsafe(stmt);
    } catch (err) {
      const pgCode = err?.meta?.code;
      if (['42710', '42P07', '42701'].includes(pgCode)) {
        continue;
      }
      throw err;
    }
  }

  console.log(`Applied ${statements.length} DDL statements from 20261212100000_multi_company_rbac.`);
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
