import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ENCRYPTION_KEY = process.env.FILE_ENCRYPTION_KEY ?? "0123456789abcdef0123456789abcdef";
const ALGORITHM = "aes-256-gcm";

export function encrypt(buffer: Buffer): Buffer {
  const iv = randomBytes(16);
  const key = Buffer.from(ENCRYPTION_KEY, "hex").slice(0, 32);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]);
}

export function decrypt(data: Buffer): Buffer {
  const iv = data.subarray(0, 16);
  const authTag = data.subarray(16, 32);
  const encrypted = data.subarray(32);
  const key = Buffer.from(ENCRYPTION_KEY, "hex").slice(0, 32);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}
