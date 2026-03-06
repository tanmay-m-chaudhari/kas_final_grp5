import { Pool, PoolClient } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export async function query<T extends object = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const client: PoolClient = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result.rows as T[];
  } finally {
    client.release();
  }
}

export async function migrate(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS task_queues (
      id          SERIAL PRIMARY KEY,
      name        VARCHAR(128) NOT NULL UNIQUE,
      concurrency INT NOT NULL DEFAULT 1,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      queue_name   VARCHAR(128) NOT NULL REFERENCES task_queues(name) ON DELETE CASCADE,
      payload      JSONB NOT NULL DEFAULT '{}',
      status       VARCHAR(20) NOT NULL DEFAULT 'pending',
      priority     INT NOT NULL DEFAULT 0,
      attempts     INT NOT NULL DEFAULT 0,
      max_attempts INT NOT NULL DEFAULT 3,
      run_at       TIMESTAMPTZ DEFAULT NOW(),
      started_at   TIMESTAMPTZ,
      finished_at  TIMESTAMPTZ,
      error        TEXT,
      created_at   TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await query(`
    CREATE INDEX IF NOT EXISTS tasks_queue_status_idx
      ON tasks (queue_name, status, priority DESC, run_at)
  `);
}

export default pool;
