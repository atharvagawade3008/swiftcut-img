/**
 * Server-only AI background-removal call (Lovable AI Gateway).
 * Returns a foreground/background mask that the client applies to the original
 * image to produce a real transparent PNG. Credentials never leave the server.
 */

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

export async function generateForegroundMask(imageDataUrl: string): Promise<string> {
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
