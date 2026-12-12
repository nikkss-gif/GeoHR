import fs from 'fs';
import path from 'path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const dataDir = path.resolve(process.cwd(), 'prisma/.pgdata');
const migrationsDir = path.resolve(process.cwd(), 'prisma/migrations');
const port = Number.parseInt(process.env.PG_LOCAL_PORT || '5432', 10);

async function ensureMigrations(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS "_local_migrations" (
      "name" TEXT PRIMARY KEY,
      "applied_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const appliedRes = await db.query(`SELECT "name" FROM "_local_migrations";`);
  const applied = new Set((appliedRes.rows || []).map((r) => r.name));

  // If users table already existed before _local_migrations tracking, mark 20261212000000_init applied
  const usersCheck = await db.query(`SELECT to_regclass('public.users') AS exists_flag;`);
  if (usersCheck.rows?.[0]?.exists_flag && !applied.has('20261212000000_init')) {
    await db.query(`INSERT INTO "_local_migrations" ("name") VALUES ('20261212000000_init') ON CONFLICT DO NOTHING;`);
    applied.add('20261212000000_init');
  }

  if (!fs.existsSync(migrationsDir)) return;

  const folders = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const folder of folders) {
    if (applied.has(folder)) continue;
    const sqlPath = path.join(migrationsDir, folder, 'migration.sql');
    if (!fs.existsSync(sqlPath)) continue;
    const rawSql = fs.readFileSync(sqlPath, 'utf8').replace(/^\uFEFF/, '');
    await db.exec(rawSql);
    await db.query(`INSERT INTO "_local_migrations" ("name") VALUES ($1) ON CONFLICT DO NOTHING;`, [folder]);
    console.log(`Applied migration: ${folder}`);
  }
}

async function main() {
  const db = new PGlite(dataDir);
  await db.waitReady;
  await ensureMigrations(db);

  const server = new PGLiteSocketServer({
    db,
    port,
    host: '127.0.0.1',
  });

  await server.start();
  console.log(`Local PostgreSQL (PGlite) listening on 127.0.0.1:${port}`);
  console.log(`Data directory: ${dataDir}`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start local PostgreSQL server:', err);
  process.exit(1);
});
