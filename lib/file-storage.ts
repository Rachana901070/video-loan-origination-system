import { mkdir, writeFile, readFile, unlink, readdir } from "fs/promises";
import { join } from "path";
import { encrypt, decrypt } from "@/lib/encryption";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "./uploads";
const FILE_EXTENSIONS: Record<string, string> = {
  "application/xml": ".xml",
  "text/xml": ".xml",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/jpg": ".jpg",
};

export interface StoredFile {
  fileId: string;
  originalName: string;
  mimeType: string;
  path: string;
  size: number;
}

export async function storeFile(
  sessionId: string,
  buffer: Buffer,
  mimeType: string
): Promise<StoredFile> {
  await mkdir(join(UPLOAD_DIR, sessionId), { recursive: true });

  const ext = FILE_EXTENSIONS[mimeType] ?? ".bin";
  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const filename = `${fileId}${ext}`;
  const path = join(UPLOAD_DIR, sessionId, filename);

  const encrypted = encrypt(buffer);
  await writeFile(path, encrypted);

  return {
    fileId,
    originalName: filename,
    mimeType,
    path,
    size: encrypted.length,
  };
}

export async function retrieveFile(sessionId: string, fileId: string): Promise<Buffer | null> {
  try {
    const dir = join(UPLOAD_DIR, sessionId);
    const files = await readdir(dir);
    const match = files.find((f) => f.startsWith(fileId));
    if (!match) return null;
    const encrypted = await readFile(join(dir, match));
    return decrypt(encrypted);
  } catch {
    return null;
  }
}

export async function deleteSessionFiles(sessionId: string): Promise<void> {
  try {
    const dir = join(UPLOAD_DIR, sessionId);
    const files = await readdir(dir);
    await Promise.all(files.map((f) => unlink(join(dir, f))));
  } catch {
    // no files to delete
  }
}
