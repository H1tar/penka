import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/config/env";

/**
 * Úložiště souborů. Dnes lokální disk; pro S3/R2 stačí napsat další implementaci
 * se stejným rozhraním a vybrat ji v `getStorage()`.
 */
export interface FileStorage {
  put(data: Buffer, ext: string): Promise<string>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

class LocalDiskStorage implements FileStorage {
  constructor(private root: string) {}
  private resolve(key: string) {
    if (!/^[a-z0-9/-]+\.[a-z0-9]+$/.test(key)) throw new Error("Neplatný klíč souboru");
    return path.join(this.root, key);
  }
  async put(data: Buffer, ext: string) {
    const now = new Date();
    const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
    const full = this.resolve(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
    return key;
  }
  async get(key: string) {
    return readFile(this.resolve(key));
  }
  async remove(key: string) {
    await unlink(this.resolve(key)).catch(() => {});
  }
}

let instance: FileStorage | null = null;
export function getStorage(): FileStorage {
  instance ??= new LocalDiskStorage(path.resolve(env.UPLOAD_DIR));
  return instance;
}

/** Ověří skutečný typ souboru podle prvních bajtů (nevěříme hlavičce od klienta). */
export function sniffImage(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  const brand = buf.toString("ascii", 4, 12);
  if (/^ftyp(heic|heix|mif1|msf1|heis)/.test(brand)) return { mime: "image/heic", ext: "heic" };
  return null;
}
