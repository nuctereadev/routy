import pg from 'pg';

const { Pool } = pg;

let pool;
export function getPool() {
  if (pool) return pool;
  const cs = process.env.DATABASE_URL;
  if (!cs) throw new Error('DATABASE_URL is not set');
  pool = new Pool({
    connectionString: cs,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000
  });
  return pool;
}

export async function q(text, params = []) {
  const p = getPool();
  return p.query(text, params);
}
