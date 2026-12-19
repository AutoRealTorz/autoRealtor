import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export type StoredObject = {
  key: string;
  bytes: Buffer;
  mimeType: string;
};

export interface DocumentStorageAdapter {
  id: string;
  put(key: string, bytes: Buffer, mimeType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
}

const ROOT = join(process.cwd(), "storage", "vault");

/** Local/demo vault. Swap for encrypted object storage in a Canadian region later. */
export class LocalDemoStorageAdapter implements DocumentStorageAdapter {
  id = "local-demo-vault";

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    void mimeType;
    const path = join(ROOT, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }

  async get(key: string): Promise<StoredObject | null> {
    try {
      const bytes = await readFile(join(ROOT, key));
      return { key, bytes, mimeType: "application/octet-stream" };
    } catch {
      return null;
    }
  }
}

export function getDocumentStorage(): DocumentStorageAdapter {
  return new LocalDemoStorageAdapter();
}
