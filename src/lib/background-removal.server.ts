/**
 * Server-only AI background-removal calls.
 * Sends the image in binary format to the n8n background-removal webhook:
 * https://atharvagawade30.app.n8n.cloud/webhook/remove-background
 *
 * Returns a foreground mask / processed transparent PNG data URL.
 */
import { sniffImageFormat } from "./image-validation";

const N8N_WEBHOOK_URL = "https://atharvagawade30.app.n8n.cloud/webhook/remove-background";
const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MASK_MODEL = "google/gemini-3.1-flash-image";

const MASK_PROMPT = [
  "Create a precise foreground segmentation mask for this image.",
  "Output an image with the SAME aspect ratio as the input.",
  "Every pixel belonging to the main subject (person, product or object in focus) must be pure white #FFFFFF.",
  "Every background pixel must be pure black #000000.",
  "Keep edges tight and accurate; soft grey is allowed only for fine edges such as hair or fur.",
  "Do not add text, borders, shadows, watermarks or any other content.",
].join(" ");

export class AiProcessingError extends Error {
  code: string;
  retryable: boolean;
  constructor(code: string, message: string, retryable = false) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}

/**
 * Sends image in binary format to n8n webhook https://atharvagawade30.app.n8n.cloud/webhook/remove-background
 */
async function removeBackgroundWithN8nWebhook(
  bytes: Uint8Array,
  mimeType: string,
  filename: string
): Promise<string | null> {
  console.log(`[snapcut] Sending binary image (${bytes.byteLength} bytes, ${mimeType}) to n8n webhook: ${N8N_WEBHOOK_URL}`);

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": mimeType,
        "Content-Length": bytes.byteLength.toString(),
        "X-Filename": filename,
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
      body: bytes,
    });

    if (!response.ok) {
      console.warn(`[snapcut] n8n webhook HTTP ${response.status}`);
      const errText = await response.text().catch(() => "");
      console.warn(`[snapcut] n8n webhook response text:`, errText);
      return null;
    }

    const contentType = response.headers.get("content-type") || "";
    const buffer = await response.arrayBuffer();
    const uint8 = new Uint8Array(buffer);
    const returnedFormat = sniffImageFormat(uint8);

    // 1. If binary image returned in response body
    if (returnedFormat || contentType.startsWith("image/") || contentType.includes("octet-stream")) {
      const base64 = Buffer.from(buffer).toString("base64");
      const outMime =
        returnedFormat === "jpg"
          ? "image/jpeg"
          : returnedFormat === "webp"
            ? "image/webp"
            : contentType.startsWith("image/")
              ? contentType
              : "image/png";
      return `data:${outMime};base64,${base64}`;
    }

    // 2. If text/JSON returned
    const text = new TextDecoder().decode(uint8).trim();
    if (!text) return null;

    const urlToDataUrl = async (url: string): Promise<string> => {
      try {
        console.log(`[snapcut] Fetching image from n8n returned URL: ${url}`);
        const res = await fetch(url);
        if (res.ok) {
          const buffer = await res.arrayBuffer();
          const imgUint8 = new Uint8Array(buffer);
          const returnedFormat = sniffImageFormat(imgUint8);
          const base64 = Buffer.from(buffer).toString("base64");
          const mime =
            returnedFormat === "jpg"
              ? "image/jpeg"
              : returnedFormat === "webp"
                ? "image/webp"
                : res.headers.get("content-type") || "image/png";
          return `data:${mime};base64,${base64}`;
        }
      } catch (err) {
        console.error("[snapcut] Error fetching image from n8n URL:", url, err);
      }
      return url;
    };

    try {
      const parsed = JSON.parse(text);
      const item = Array.isArray(parsed) ? parsed[0] : parsed;
      const dataObj = item?.json ?? item;

      const possibleUrl =
        dataObj?.url ||
        dataObj?.maskDataUrl ||
        dataObj?.resultDataUrl ||
        dataObj?.mask ||
        dataObj?.image ||
        dataObj?.data ||
        dataObj?.output ||
        dataObj?.binary?.data;

      if (typeof possibleUrl === "string") {
        const trimmed = possibleUrl.trim();
        if (trimmed.startsWith("data:image/")) return trimmed;
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
          return await urlToDataUrl(trimmed);
        }
        if (/^[A-Za-z0-9+/=]+$/.test(trimmed)) {
          return `data:image/png;base64,${trimmed}`;
        }
      }
    } catch {
      const trimmed = text.trim();
      if (trimmed.startsWith("data:image/")) return trimmed;
      if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
        return await urlToDataUrl(trimmed);
      }
      if (/^[A-Za-z0-9+/=]+$/.test(trimmed)) {
        return `data:image/png;base64,${trimmed}`;
      }
    }

    return null;
  } catch (error) {
    console.error("[snapcut] Error sending binary image to n8n webhook:", error);
    return null;
  }
}

export async function generateForegroundMask(
  imageDataUrl: string,
  imageBytes?: Uint8Array,
  format?: string | null,
  filename?: string,
): Promise<string> {
  // 1. Extract or use binary bytes
  let bytes = imageBytes;
  if (!bytes) {
    const commaIndex = imageDataUrl.indexOf(",");
    const base64 = commaIndex >= 0 ? imageDataUrl.slice(commaIndex + 1) : imageDataUrl;
    bytes = new Uint8Array(Buffer.from(base64, "base64"));
  }

  const detectedFormat = format || sniffImageFormat(bytes);
  const mimeType =
    detectedFormat === "jpeg" || detectedFormat === "jpg"
      ? "image/jpeg"
      : detectedFormat === "webp"
        ? "image/webp"
        : "image/png";

  const name = filename || "image.png";

  // 2. Send image in binary format to n8n webhook: https://atharvagawade30.app.n8n.cloud/webhook/remove-background
  const n8nResult = await removeBackgroundWithN8nWebhook(bytes, mimeType, name);
  if (n8nResult) {
    console.log("[snapcut] Successfully processed image via n8n webhook!");
    return n8nResult;
  }

  // 3. Fallback to AI gateway if n8n webhook is offline/unreachable/inactive
  console.log("[snapcut] Falling back to Lovable AI Gateway...");
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new AiProcessingError("AI_NOT_CONFIGURED", "Image processing is not configured.");

  let response: Response;
  try {
    response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey },
      body: JSON.stringify({
        model: MASK_MODEL,
        modalities: ["image", "text"],
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: MASK_PROMPT },
              { type: "image_url", image_url: { url: imageDataUrl } },
            ],
          },
        ],
      }),
    });
  } catch {
    throw new AiProcessingError("AI_UNREACHABLE", "The AI service is temporarily unavailable.", true);
  }

  if (!response.ok) {
    const status = response.status;
    let providerMessage = "";
    try {
      const body = (await response.json()) as { error?: { message?: string }; message?: string };
      providerMessage = body.error?.message ?? body.message ?? "";
    } catch {
      /* ignore body parse issues */
    }
    console.error("[snapcut] AI gateway error", status, providerMessage);

    if (status === 429)
      throw new AiProcessingError(
        "AI_RATE_LIMITED",
        "SnapCut AI is busy right now. Please try again in a moment.",
        true,
      );
    if (status === 402)
      throw new AiProcessingError(
        "AI_CREDITS_EXHAUSTED",
        providerMessage || "AI processing is temporarily unavailable. Please try again later.",
      );
    if (status === 403)
      throw new AiProcessingError(
        "AI_BLOCKED",
        "AI processing is currently disabled for this workspace.",
      );
    if (status >= 500)
      throw new AiProcessingError("AI_UPSTREAM", "The AI service had a problem. Please try again.", true);
    throw new AiProcessingError("AI_REQUEST_FAILED", "We couldn't process this image. Please try again.");
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { images?: Array<{ image_url?: { url?: string } }> } }>;
  };
  const maskUrl = payload.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!maskUrl || !maskUrl.startsWith("data:image")) {
    throw new AiProcessingError("AI_NO_RESULT", "The AI could not detect a subject in this image.");
  }
  return maskUrl;
}

