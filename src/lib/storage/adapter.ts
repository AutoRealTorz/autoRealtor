import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";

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

const ROOT = resolve(process.cwd(), "storage", "vault");

export function resolveStoragePath(key: string, root: string = ROOT): string {
  if (!key || key.includes("\0") || isAbsolute(key)) {
    throw new Error("Invalid storage key.");
  }
  const resolvedRoot = resolve(root);
  const resolved = resolve(resolvedRoot, key);
  const rel = relative(resolvedRoot, resolved);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error("Storage key is outside the vault.");
  }
  return resolved;
}

/** Local/demo vault. Swap for encrypted object storage in a Canadian region later. */
export class LocalDemoStorageAdapter implements DocumentStorageAdapter {
  id = "local-demo-vault";

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    void mimeType;
    const path = resolveStoragePath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }

  async get(key: string): Promise<StoredObject | null> {
    try {
      const bytes = await readFile(resolveStoragePath(key));
      return { key, bytes, mimeType: "application/octet-stream" };
    } catch {
      return null;
    }
  }
}

export function getDocumentStorage(): DocumentStorageAdapter {
  return new LocalDemoStorageAdapter();
}

export function vaultRoot(): string {
  return ROOT;
}
