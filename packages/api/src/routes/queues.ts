import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { query } from "../db/pool";
import { validate } from "../middleware/validate";

const router = Router();

const CreateQueueSchema = z.object({
  name: z.string().regex(/^[a-z0-9_-]+$/).min(1).max(128),
  concurrency: z.number().int().min(1).max(50).default(1),
});

interface TaskQueue {
  id: number;
  name: string;
  concurrency: number;
  created_at: Date;
}

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const queues = await query<TaskQueue>(
      "SELECT q.*, COUNT(t.id) FILTER (WHERE t.status='pending') AS pending_count FROM task_queues q LEFT JOIN tasks t ON t.queue_name=q.name GROUP BY q.id ORDER BY q.name"
    );
    res.json({ data: queues });
  } catch (err) {
    next(err);
  }
});

router.post("/", validate(CreateQueueSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, concurrency } = req.body as z.infer<typeof CreateQueueSchema>;
    const rows = await query<TaskQueue>(
      "INSERT INTO task_queues (name, concurrency) VALUES ($1,$2) ON CONFLICT (name) DO UPDATE SET concurrency=$2 RETURNING *",
      [name, concurrency]
    );
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete("/:name", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await query<TaskQueue>(
      "DELETE FROM task_queues WHERE name=$1 RETURNING name",
      [req.params.name]
    );
    if (!rows.length) {
      res.status(404).json({ error: "Queue not found" });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
