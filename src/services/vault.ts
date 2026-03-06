import fs from "fs";
import path from "path";
import { createHash } from "crypto";
import { v4 as uuidv4 } from "uuid";
import { encrypt, decrypt } from "./crypto";
import { query } from "../db/pool";

const STORAGE_PATH = process.env.STORAGE_PATH || "./uploads";

export interface DocumentRecord {
  id: string;
  owner_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  checksum: string;
  storage_path: string;
  encrypted: boolean;
  created_at: Date;
  updated_at: Date;
}

export async function storeDocument(
  ownerId: string,
  tempPath: string,
  originalName: string,
  contentType: string
): Promise<DocumentRecord> {
  const raw = fs.readFileSync(tempPath);
  const checksum = createHash("sha256").update(raw).digest("hex");
  const encryptedBuf = encrypt(raw);
  const destPath = path.join(STORAGE_PATH, `${uuidv4()}.enc`);
  fs.writeFileSync(destPath, encryptedBuf);
  fs.unlinkSync(tempPath);
  const rows = await query<DocumentRecord>(
    `INSERT INTO documents (owner_id,filename,content_type,size_bytes,checksum,storage_path,encrypted)
     VALUES ($1,$2,$3,$4,$5,$6,true) RETURNING *`,
    [ownerId, originalName, contentType, raw.length, checksum, destPath]
  );
  return rows[0];
}

export async function retrieveDocument(
  docId: string,
  ownerId: string
): Promise<{ record: DocumentRecord; content: Buffer }> {
  const rows = await query<DocumentRecord>(
    "SELECT * FROM documents WHERE id=$1 AND owner_id=$2",
    [docId, ownerId]
  );
  if (!rows.length) throw new Error("Document not found or access denied");
  const record = rows[0];
  const content = decrypt(fs.readFileSync(record.storage_path));
  return { record, content };
}

export async function listDocuments(ownerId: string): Promise<DocumentRecord[]> {
  return query<DocumentRecord>(
    "SELECT * FROM documents WHERE owner_id=$1 ORDER BY created_at DESC",
    [ownerId]
  );
}

export async function deleteDocument(docId: string, ownerId: string): Promise<void> {
  const rows = await query<DocumentRecord>(
    "DELETE FROM documents WHERE id=$1 AND owner_id=$2 RETURNING storage_path",
    [docId, ownerId]
  );
  if (!rows.length) throw new Error("Document not found or access denied");
  if (fs.existsSync(rows[0].storage_path)) fs.unlinkSync(rows[0].storage_path);
}
