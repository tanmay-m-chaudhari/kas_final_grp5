import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

export async function query<T extends object = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const client = await pool.connect();
  try {
    const res = await client.query(text, params);
    return res.rows as T[];
  } finally {
    client.release();
  }
}

export async function migrate(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS documents (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id     VARCHAR(128) NOT NULL,
      filename     VARCHAR(512) NOT NULL,
      content_type VARCHAR(128) NOT NULL,
      size_bytes   BIGINT NOT NULL,
      checksum     VARCHAR(64) NOT NULL,
      storage_path TEXT NOT NULL,
      encrypted    BOOLEAN NOT NULL DEFAULT TRUE,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      updated_at   TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await query(
    "CREATE INDEX IF NOT EXISTS documents_owner_idx ON documents (owner_id)"
  );
}

export default pool;
