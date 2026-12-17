/**
 * Browser-only background removal using @imgly/background-removal.
 * The model runs on the device (WASM + ONNX). No API key and no n8n needed.
 * The first run downloads the model from the imgly CDN; the browser caches it after that.
 */

export type RemovalProgress = (percent: number, message: string) => void;

export async function removeBackgroundLocally(
  file: File | Blob,
  onProgress?: RemovalProgress,
): Promise<Blob> {
  const { removeBackground } = await import("@imgly/background-removal");

  return removeBackground(file, {
    model: "isnet_fp16",
    output: { format: "image/png", quality: 1 },
    progress: (key, current, total) => {
      if (!onProgress || total <= 0) return;
      const ratio = Math.min(1, current / total);
      const [stage] = key.split(":");
      const message =
        stage === "fetch"
          ? "Loading AI model (first run only)..."
          : ratio < 0.5
            ? "Analyzing subject with AI..."
            : "Removing the background...";
      onProgress(Math.round(ratio * 100), message);
    },
  });
}
