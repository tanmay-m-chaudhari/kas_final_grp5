import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import { migrate } from "./db/pool";
import queuesRouter from "./routes/queues";
import tasksRouter from "./routes/tasks";

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(express.json({ limit: "512kb" }));

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", ts: new Date().toISOString() });
});

app.use("/api/queues", queuesRouter);
app.use("/api/queues/:queueName/tasks", tasksRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ error: err.message || "Internal server error" });
});

async function boot(): Promise<void> {
  await migrate();
  app.listen(PORT, () => {});
}

boot();
