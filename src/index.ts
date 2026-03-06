import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import { migrate } from "./db/pool";
import documentsRouter from "./routes/documents";

const app = express();
const PORT = process.env.PORT || 6000;

app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.use("/api/documents", documentsRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ error: err.message });
});

async function boot(): Promise<void> {
  await migrate();
  app.listen(PORT, () => {});
}

boot();
