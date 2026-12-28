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

export function blobStorageConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.BLOB_READ_WRITE_TOKEN?.trim());
}

export const DEFAULT_S3_VAULT_BUCKET = "gondova-document-vault";

export function s3StorageConfigured(env: Record<string, string | undefined> = process.env): boolean {
  const accessKey = env.AWS_ACCESS_KEY_ID?.trim() || env.S3_ACCESS_KEY_ID?.trim();
  const secret = env.AWS_SECRET_ACCESS_KEY?.trim() || env.S3_SECRET_ACCESS_KEY?.trim();
  const bucket = s3Bucket(env);
  const endpoint = s3Endpoint(env);
  return Boolean(accessKey && secret && (bucket || endpoint));
}

export function s3Bucket(env: Record<string, string | undefined> = process.env): string | undefined {
  return env.S3_BUCKET?.trim() || env.AWS_S3_BUCKET?.trim() || env.NEON_STORAGE_BUCKET?.trim() || undefined;
}

export function s3Endpoint(env: Record<string, string | undefined> = process.env): string | undefined {
  return (
    env.S3_ENDPOINT?.trim() ||
    env.AWS_ENDPOINT_URL_S3?.trim() ||
    env.AWS_ENDPOINT_URL?.trim() ||
    env.NEON_STORAGE_ENDPOINT?.trim() ||
    undefined
  );
}

export function documentStorageBackend(
  env: Record<string, string | undefined> = process.env,
): "vercel-blob" | "s3" | "local" {
  if (blobStorageConfigured(env)) return "vercel-blob";
  if (s3StorageConfigured(env)) return "s3";
  return "local";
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

export class VercelBlobStorageAdapter implements DocumentStorageAdapter {
  id = "vercel-blob";

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    const { put } = await import("@vercel/blob");
    try {
      await put(key, bytes, {
        access: "private",
        contentType: mimeType,
        addRandomSuffix: false,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
    } catch {
      throw new DocumentStorageError();
    }
  }

  async get(key: string): Promise<StoredObject | null> {
    const { get } = await import("@vercel/blob");
    try {
      const result = await get(key, {
        access: "private",
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      const bytes = Buffer.from(await new Response(result.stream).arrayBuffer());
      return { key, bytes, mimeType: result.blob.contentType || "application/octet-stream" };
    } catch {
      return null;
    }
  }
}

async function streamToBuffer(body: unknown): Promise<Buffer> {
  if (!body) return Buffer.alloc(0);
  if (Buffer.isBuffer(body)) return body;
  if (body instanceof Uint8Array) return Buffer.from(body);
  if (typeof body === "object" && body !== null && "transformToByteArray" in body) {
    const bytes = await (body as { transformToByteArray: () => Promise<Uint8Array> }).transformToByteArray();
    return Buffer.from(bytes);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of body as AsyncIterable<Uint8Array>) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export class S3CompatibleStorageAdapter implements DocumentStorageAdapter {
  id = "s3-compatible";

  private async client() {
    const { S3Client } = await import("@aws-sdk/client-s3");
    const endpoint = s3Endpoint();
    return new S3Client({
      region: process.env.AWS_REGION?.trim() || process.env.S3_REGION?.trim() || "us-east-1",
      endpoint,
      forcePathStyle: Boolean(endpoint) || process.env.S3_FORCE_PATH_STYLE === "true",
      requestChecksumCalculation: "WHEN_REQUIRED",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim() || process.env.S3_ACCESS_KEY_ID?.trim() || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim() || process.env.S3_SECRET_ACCESS_KEY?.trim() || "",
      },
    });
  }

  private async resolveBucket(client: import("@aws-sdk/client-s3").S3Client): Promise<string> {
    const configured = s3Bucket();
    if (configured) return configured;
    const { CreateBucketCommand, ListBucketsCommand } = await import("@aws-sdk/client-s3");
    try {
      const listed = await client.send(new ListBucketsCommand({}));
      const names = (listed.Buckets ?? []).map((bucket) => bucket.Name).filter((name): name is string => Boolean(name));
      if (names.includes(DEFAULT_S3_VAULT_BUCKET)) return DEFAULT_S3_VAULT_BUCKET;
      if (names.length === 1) return names[0]!;
    } catch {
      // Fall through and try to create the default vault bucket.
    }
    await client.send(new CreateBucketCommand({ Bucket: DEFAULT_S3_VAULT_BUCKET }));
    return DEFAULT_S3_VAULT_BUCKET;
  }

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    try {
      const client = await this.client();
      const bucket = await this.resolveBucket(client);
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: bytes,
          ContentType: mimeType,
        }),
      );
    } catch {
      throw new DocumentStorageError();
    }
  }

  async get(key: string): Promise<StoredObject | null> {
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    try {
      const client = await this.client();
      const bucket = await this.resolveBucket(client);
      const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!result.Body) return null;
      return {
        key,
        bytes: await streamToBuffer(result.Body),
        mimeType: result.ContentType || "application/octet-stream",
      };
    } catch {
      return null;
    }
  }
}

export function getDocumentStorage(): DocumentStorageAdapter {
  const backend = documentStorageBackend();
  if (backend === "vercel-blob") return new VercelBlobStorageAdapter();
  if (backend === "s3") return new S3CompatibleStorageAdapter();
  return new LocalDemoStorageAdapter();
}

export function vaultRoot(): string {
  if (process.env.GONDOVA_VAULT_DIR?.trim()) {
    return resolve(process.env.GONDOVA_VAULT_DIR.trim());
  }
  if (isServerlessRuntime()) return SERVERLESS_ROOT;
  return LOCAL_ROOT;
}

export function documentVaultSummary(): string {
  const backend = documentStorageBackend();
  if (backend === "vercel-blob") {
    return "Uploads and views write an audit entry. Files are stored in persistent cloud object storage.";
  }
  if (backend === "s3") {
    return "Uploads and views write an audit entry. Files are stored in persistent S3-compatible object storage.";
  }
  if (isServerlessRuntime()) {
    return "Uploads and views write an audit entry. Cloud storage is not configured, so files on this host may be temporary.";
  }
  return "Uploads and views write an audit entry. Local development stores files on this machine.";
}
