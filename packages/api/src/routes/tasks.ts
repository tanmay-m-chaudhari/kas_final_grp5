import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { query } from "../db/pool";
import { validate } from "../middleware/validate";

const router = Router({ mergeParams: true });

const EnqueueSchema = z.object({
  payload: z.record(z.unknown()).default({}),
  priority: z.number().int().min(0).max(100).default(0),
  max_attempts: z.number().int().min(1).max(10).default(3),
  run_at: z.string().datetime().optional(),
});

interface Task {
  id: string;
  queue_name: string;
  payload: Record<string, unknown>;
  status: string;
  priority: number;
  attempts: number;
  max_attempts: number;
  run_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
  error: string | null;
  created_at: Date;
}

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, limit = "50", offset = "0" } = req.query as Record<string, string>;
    const queueName = req.params.queueName;
    let sql = "SELECT * FROM tasks WHERE queue_name=$1";
    const params: unknown[] = [queueName];
    if (status) {
      params.push(status);
      sql += ` AND status=$${params.length}`;
    }
    sql += ` ORDER BY priority DESC, run_at ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));
    const tasks = await query<Task>(sql, params);
    res.json({ data: tasks, limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
  } catch (err) {
    next(err);
  }
});

router.post("/", validate(EnqueueSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const queueName = req.params.queueName;
    const existing = await query("SELECT name FROM task_queues WHERE name=$1", [queueName]);
    if (!existing.length) {
      res.status(404).json({ error: "Queue not found" });
      return;
    }
    const { payload, priority, max_attempts, run_at } = req.body as z.infer<typeof EnqueueSchema>;
    const rows = await query<Task>(
      "INSERT INTO tasks (queue_name,payload,priority,max_attempts,run_at) VALUES ($1,$2,$3,$4,$5) RETURNING *",
      [queueName, JSON.stringify(payload), priority, max_attempts, run_at ?? new Date()]
    );
    res.status(202).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get("/:taskId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await query<Task>(
      "SELECT * FROM tasks WHERE id=$1 AND queue_name=$2",
      [req.params.taskId, req.params.queueName]
    );
    if (!rows.length) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete("/:taskId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await query<Task>(
      "DELETE FROM tasks WHERE id=$1 AND queue_name=$2 AND status IN ('pending','failed') RETURNING id",
      [req.params.taskId, req.params.queueName]
    );
    if (!rows.length) {
      res.status(404).json({ error: "Task not found or not cancellable" });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
