import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL database via Prisma.');
  } catch (err) {
    console.error('Database connection failed:', err.message);
  }

  const server = app.listen(env.port, () => {
    console.log(`GeoPlanet Inventory API listening on http://localhost:${env.port}`);
    console.log(`Swagger Docs available at http://localhost:${env.port}/api-docs`);
  });

  const shutdown = async () => {
    console.log('Shutting down HTTP server...');
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap();
