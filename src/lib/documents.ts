import { sanitizeDownloadFilename } from "@/lib/input-safety";

export const ALLOWED_DOCUMENT_MIME = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
} as const;

export type AllowedDocumentMime = keyof typeof ALLOWED_DOCUMENT_MIME;

export function sniffDocumentMime(bytes: Buffer): AllowedDocumentMime | null {
  if (bytes.length >= 5 && bytes.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  return null;
}

export function looksLikeMarkup(bytes: Buffer): boolean {
  const head = bytes.subarray(0, 256).toString("utf8").trimStart().toLowerCase();
  return (
    head.startsWith("<!doctype") ||
    head.startsWith("<html") ||
    head.startsWith("<svg") ||
    head.startsWith("<?xml") ||
    head.includes("<script")
  );
}

export function validateUploadedDocument(input: {
  bytes: Buffer;
  declaredType: string;
  filename: string;
}): { ok: true; mimeType: AllowedDocumentMime; filename: string } | { ok: false; error: string } {
  if (looksLikeMarkup(input.bytes)) {
    return { ok: false, error: "HTML, SVG, and script files cannot be stored in the vault." };
  }
  const sniffed = sniffDocumentMime(input.bytes);
  if (!sniffed) {
    return { ok: false, error: "Attach a PDF, JPEG, or PNG file." };
  }
  const declared = input.declaredType.trim().toLowerCase();
  if (declared && declared !== "application/octet-stream" && declared !== sniffed) {
    return { ok: false, error: "The file type does not match the file contents." };
  }
  return { ok: true, mimeType: sniffed, filename: sanitizeDownloadFilename(input.filename) };
}

export function documentDownloadHeaders(filename: string, mimeType: string): Record<string, string> {
  const safeName = sanitizeDownloadFilename(filename);
  return {
    "Content-Type": mimeType,
    "Content-Disposition": `attachment; filename="${safeName}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };
}
