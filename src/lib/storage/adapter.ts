import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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

export class DocumentStorageError extends Error {
  constructor(message = "Document storage is unavailable on this host. Try again later, or email hello@gondova.ca.") {
    super(message);
    this.name = "DocumentStorageError";
  }
}

const LOCAL_ROOT = resolve(process.cwd(), "storage", "vault");
const SERVERLESS_ROOT = resolve(tmpdir(), "gondova-vault");

export function isServerlessRuntime(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.VERCEL || env.AWS_LAMBDA_FUNCTION_NAME || env.GONDOVA_FORCE_TMP_VAULT === "true");
}

export function resolveStoragePath(key: string, root: string = vaultRoot()): string {
  if (!key || key.includes("\0") || isAbsolute(key)) {
    throw new Error("Invalid storage key.");
  }
  const resolvedRoot = resolve(/* turbopackIgnore: true */ root);
  const resolved = resolve(/* turbopackIgnore: true */ resolvedRoot, key);
  const rel = relative(resolvedRoot, resolved);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error("Storage key is outside the vault.");
  }
  return resolved;
}

function candidateRoots(): string[] {
  const roots = [vaultRoot()];
  if (!roots.includes(LOCAL_ROOT)) roots.push(LOCAL_ROOT);
  if (!roots.includes(SERVERLESS_ROOT)) roots.push(SERVERLESS_ROOT);
  return roots;
}

/** Local/demo vault. Vercel uses /tmp because the rest of the filesystem is read-only. */
export class LocalDemoStorageAdapter implements DocumentStorageAdapter {
  id = "local-demo-vault";

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    void mimeType;
    const roots = candidateRoots();
    let lastError: unknown;
    for (const root of roots) {
      try {
        const path = resolveStoragePath(key, root);
        await mkdir(/* turbopackIgnore: true */ dirname(path), { recursive: true });
        await writeFile(/* turbopackIgnore: true */ path, bytes);
        return;
      } catch (error) {
        lastError = error;
      }
    }
    void lastError;
    throw new DocumentStorageError();
  }

  async get(key: string): Promise<StoredObject | null> {
    for (const root of candidateRoots()) {
      try {
        const bytes = await readFile(/* turbopackIgnore: true */ resolveStoragePath(key, root));
        return { key, bytes, mimeType: "application/octet-stream" };
      } catch {
        // Try the next vault root. Missing files are reported as metadata-only.
      }
    }
    return null;
  }
}

export function getDocumentStorage(): DocumentStorageAdapter {
  return new LocalDemoStorageAdapter();
}

export function vaultRoot(): string {
  if (process.env.GONDOVA_VAULT_DIR?.trim()) {
    return resolve(process.env.GONDOVA_VAULT_DIR.trim());
  }
  if (isServerlessRuntime()) return SERVERLESS_ROOT;
  return LOCAL_ROOT;
}
