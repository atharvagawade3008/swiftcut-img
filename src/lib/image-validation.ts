import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  formatBytes,
} from "./pricing";

export type ValidationResult = { ok: true } | { ok: false; code: string; message: string };

export const VALIDATION_MESSAGES = {
  FORMAT: "Please upload a JPG, PNG, or WEBP image.",
  SIZE: `This image is larger than the ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB limit. Please choose a smaller image.`,
  CORRUPT: "This file doesn't look like a valid image. Please choose another file.",
  EMPTY: "This file is empty. Please choose another image.",
};

function extensionOf(filename: string): string {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

/** Fast client-side checks for immediate feedback. Never the security boundary. */
export function validateFileBasics(file: File): ValidationResult {
  if (file.size === 0) return { ok: false, code: "EMPTY_FILE", message: VALIDATION_MESSAGES.EMPTY };
  if (file.size > MAX_FILE_SIZE_BYTES)
    return { ok: false, code: "FILE_TOO_LARGE", message: VALIDATION_MESSAGES.SIZE };
  const ext = extensionOf(file.name);
  const mimeOk = (ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type);
  const extOk = (ACCEPTED_EXTENSIONS as readonly string[]).includes(ext);
  if (!mimeOk || !extOk)
    return { ok: false, code: "UNSUPPORTED_FORMAT", message: VALIDATION_MESSAGES.FORMAT };
  return { ok: true };
}

/** Confirms the browser can actually decode the bytes (catches corrupt files). */
export async function validateDecodable(file: File): Promise<ValidationResult> {
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => (img.naturalWidth > 0 ? resolve() : reject(new Error("empty")));
      img.onerror = () => reject(new Error("decode"));
      img.src = url;
    });
    return { ok: true };
  } catch {
    return { ok: false, code: "CORRUPT_FILE", message: VALIDATION_MESSAGES.CORRUPT };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Content sniffing shared by client and server: never trust a browser MIME type. */
export function sniffImageFormat(bytes: Uint8Array): "png" | "jpeg" | "webp" | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  const riff = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  const webp = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
  if (riff === "RIFF" && webp === "WEBP") return "webp";
  return null;
}

export function describeFile(file: File): string {
  return `${file.name} · ${formatBytes(file.size)}`;
}
