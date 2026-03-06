import "dotenv/config";
import { query, withTransaction } from "./db/pool";
import { processTask } from "./processors";
import { PoolClient } from "pg";

const POLL_INTERVAL_MS = parseInt(process.env.WORKER_POLL_INTERVAL_MS || "2000", 10);

interface Task {
  id: string;
  queue_name: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
}

async function claimNextTask(): Promise<Task | null> {
  const rows = await query<Task>(`
    UPDATE tasks
    SET status='processing', started_at=NOW(), attempts=attempts+1
    WHERE id = (
      SELECT id FROM tasks
      WHERE status='pending' AND run_at <= NOW()
      ORDER BY priority DESC, run_at ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING *
  `);
  return rows[0] ?? null;
}

async function finishTask(
  client: PoolClient,
  taskId: string,
  success: boolean,
  output: unknown,
  errorMsg: string | undefined,
  attempts: number,
  maxAttempts: number
): Promise<void> {
  if (!success && attempts < maxAttempts) {
    const backoffSecs = Math.pow(2, attempts) * 5;
    await client.query(
      "UPDATE tasks SET status='pending', error=$1, run_at=NOW()+($2::int * interval '1 second') WHERE id=$3",
      [errorMsg ?? null, backoffSecs, taskId]
    );
  } else {
    const finalStatus = success ? "completed" : "failed";
    await client.query(
      "UPDATE tasks SET status=$1, finished_at=NOW(), error=$2 WHERE id=$3",
      [finalStatus, errorMsg ?? null, taskId]
    );
  }
}

async function tick(): Promise<void> {
  const task = await claimNextTask();
  if (!task) return;

  try {
    const result = await processTask(task.queue_name, task.payload);
    await withTransaction(async (client) => {
      await finishTask(
        client,
        task.id,
        result.success,
        result.output,
        result.error,
        task.attempts,
        task.max_attempts
      );
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await withTransaction(async (client) => {
      await finishTask(client, task.id, false, undefined, msg, task.attempts, task.max_attempts);
    });
  }
}

async function run(): Promise<void> {
  while (true) {
    await tick().catch(() => {});
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

run();
