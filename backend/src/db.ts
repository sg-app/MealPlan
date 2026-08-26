import 'dotenv/config';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://mealplan:mealplan@localhost:5432/mealplan',
});

pool.on('error', (err) => {
  console.error('Unerwarteter Fehler im PostgreSQL-Pool', err);
});

export default pool;
