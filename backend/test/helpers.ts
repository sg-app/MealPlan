import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Pool } from 'pg';
import { runner } from 'node-pg-migrate';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface TestContext {
  app: ReturnType<typeof createApp>;
  pool: Pool;
  container: StartedPostgreSqlContainer;
  /** Beendet Pool und Container. */
  stop: () => Promise<void>;
}

/**
 * Startet eine isolierte PostgreSQL-Testdatenbank (Testcontainers),
 * wendet alle Migrationen an und liefert den Express-App-Context.
 */
export async function createTestContext(): Promise<TestContext> {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const connectionString = container.getConnectionUri();

  await runner({
    databaseUrl: connectionString,
    dir: path.resolve(__dirname, '../migrations'),
    direction: 'up',
    migrationsTable: 'pgmigrations',
  });

  const pool = new Pool({ connectionString });
  const app = createApp(pool);

  return {
    app,
    pool,
    container,
    stop: async () => {
      await pool.end();
      await container.stop();
    },
  };
}
