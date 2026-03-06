import { Router, Request, Response, NextFunction } from "express";
import { upload } from "../middleware/upload";
import { storeDocument, retrieveDocument, listDocuments, deleteDocument } from "../services/vault";

const router = Router();

router.post("/", upload.single("file"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    const ownerId = (req.headers["x-owner-id"] as string) || "anonymous";
    const doc = await storeDocument(ownerId, req.file.path, req.file.originalname, req.file.mimetype);
    res.status(201).json({
      id: doc.id,
      filename: doc.filename,
      size_bytes: doc.size_bytes,
      checksum: doc.checksum,
      created_at: doc.created_at,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req.headers["x-owner-id"] as string) || "anonymous";
    const docs = await listDocuments(ownerId);
    res.json({
      data: docs.map((d) => ({
        id: d.id,
        filename: d.filename,
        content_type: d.content_type,
        size_bytes: d.size_bytes,
        created_at: d.created_at,
      })),
      total: docs.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req.headers["x-owner-id"] as string) || "anonymous";
    const { record, content } = await retrieveDocument(req.params.id, ownerId);
    res.setHeader("Content-Type", record.content_type);
    res.setHeader("Content-Disposition", `attachment; filename="${record.filename}"`);
    res.send(content);
  } catch (err) {
    if (err instanceof Error && err.message.includes("not found")) {
      res.status(404).json({ error: err.message });
      return;
    }
    next(err);
  }
});

router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req.headers["x-owner-id"] as string) || "anonymous";
    await deleteDocument(req.params.id, ownerId);
    res.status(204).send();
  } catch (err) {
    if (err instanceof Error && err.message.includes("not found")) {
      res.status(404).json({ error: err.message });
      return;
    }
    next(err);
  }
});

export default router;
