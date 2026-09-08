import { useCallback, useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  X,
  Sparkles,
  AlertCircle,
  Image as ImageIcon,
  Trash2,
  Wand2,
  Clipboard,
  History,
  DownloadCloud,
  LogIn,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useLocation, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { validateFileBasics, validateDecodable, describeFile } from "@/lib/image-validation";
import { ACCEPTED_EXTENSIONS, ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_BYTES, formatBytes } from "@/lib/pricing";
import {
  startBackgroundRemoval,
  finalizeBackgroundRemoval,
  getResultDownloadUrl,
  ProcessingError,
} from "@/lib/processing.functions";
import {
  getHistory,
  saveHistoryItem,
  getLastResult,
  setLastResult,
  getAutoDownloadPreference,
  setAutoDownloadPreference,
  compressImageThumbnail,
  HistoryItem,
  getGuestUsageCount,
  incrementGuestUsageCount,
} from "@/lib/history-storage";
import { BeforeAfterViewer } from "./BeforeAfterViewer";
import { HistoryViewer } from "./HistoryViewer";
import { cn } from "@/lib/utils";

type SelectedMeta = { file: File; previewUrl: string; width?: number; height?: number };

type DropzoneState =
  | { kind: "idle" }
  | ({ kind: "selected" } & SelectedMeta)
  | ({ kind: "processing"; progress: number; message: string } & SelectedMeta)
  | {
      kind: "success";
      file: File;
      previewUrl: string;
      resultDataUrl: string;
      blob: Blob;
      jobId: string;
      width?: number;
      height?: number;
      creditsRemaining?: number;
      expiresAt?: string | null;
    }
  | { kind: "error"; file?: File; message: string; code: string }
  | ({ kind: "signin_gate" } & SelectedMeta);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image decode"));
    img.src = src;
  });
}

function buildSelected(
  base: { file: File; previewUrl: string },
  dims?: { width: number; height: number },
): SelectedMeta {
  if (dims) return { ...base, width: dims.width, height: dims.height };
  return base;
}

export function UploadDropzone({ autoFocus = false }: { autoFocus?: boolean }) {
  const { user, loading: authLoading } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const location = useLocation({ select: (l) => l.search }) as { viewHistoryId?: string; start?: unknown };
  const [state, setState] = useState<DropzoneState>({ kind: "idle" });
  const [dragOver, setDragOver] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<"uploader" | "history">("uploader");
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [autoDownload, setAutoDownload] = useState<boolean>(true);

  // Load history, auto-download settings, and restore last active result on mount / refresh
  useEffect(() => {
    const history = getHistory();
    setHistoryItems(history);
    setAutoDownload(getAutoDownloadPreference());

    // Restore last active background-removed image from local storage so it remains visible after refresh
    const last = getLastResult();
    if (last && last.resultDataUrl) {
      (async () => {
        try {
          const res = await fetch(last.resultDataUrl);
          const blob = await res.blob();
          const file = new File([blob], last.filename, { type: "image/png" });
          setState({
            kind: "success",
            file,
            previewUrl: last.originalUrl || last.resultDataUrl,
            resultDataUrl: last.resultDataUrl,
            blob,
            jobId: last.id,
            ...(last.width ? { width: last.width } : {}),
            ...(last.height ? { height: last.height } : {}),
          });
        } catch (err) {
          console.warn("[snapcut] unable to restore last result from local storage", err);
        }
      })();
    }
  }, []);

  const handleSelectHistoryItem = async (item: HistoryItem) => {
    try {
      const res = await fetch(item.resultDataUrl);
      const blob = await res.blob();
      const file = new File([blob], item.filename, { type: "image/png" });
      setLastResult(item);
      setState({
        kind: "success",
        file,
        previewUrl: item.originalUrl || item.resultDataUrl,
        resultDataUrl: item.resultDataUrl,
        blob,
        jobId: item.id,
        ...(item.width ? { width: item.width } : {}),
        ...(item.height ? { height: item.height } : {}),
      });
      setActiveTab("uploader");
      toast.info(`Opened "${item.filename}" from history`);
    } catch {
      toast.error("Could not load image from history");
    }
  };

  // Open history item if linked via URL search param
  useEffect(() => {
    if (location?.viewHistoryId) {
      const items = getHistory();
      const target = items.find((i) => i.id === location.viewHistoryId);
      if (target) {
        handleSelectHistoryItem(target);
      }
    }
  }, [location?.viewHistoryId]);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoFocus]);

  const previewUrl =
    state.kind === "selected" || state.kind === "processing" || state.kind === "success"
      ? state.previewUrl
      : undefined;

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const acceptAttr = [
    ...Array.from(ACCEPTED_MIME_TYPES),
    ...Array.from(ACCEPTED_EXTENSIONS).map((e) => `.${e}`),
  ].join(",");

  const readDimensions = (url: string): Promise<{ width: number; height: number }> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("decode"));
      img.src = url;
    });

  const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error ?? new Error("read"));
      reader.readAsDataURL(file);
    });

  const handleFile = useCallback(async (file: File) => {
    const basic = validateFileBasics(file);
    if (!basic.ok) {
      setState({ kind: "error", message: basic.message, code: basic.code });
      toast.error(basic.message);
      return;
    }
    const decodable = await validateDecodable(file);
    if (!decodable.ok) {
      setState({ kind: "error", file, message: decodable.message, code: decodable.code });
      toast.error(decodable.message);
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    try {
      const dims = await readDimensions(previewUrl);
      setState({ kind: "selected", ...buildSelected({ file, previewUrl }, dims) });
    } catch {
      setState({ kind: "selected", ...buildSelected({ file, previewUrl }) });
    }
  }, []);

  // Support direct paste (Ctrl+V) anywhere on page
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const items = e.clipboardData?.items;
      let pastedFile: File | null = null;

      if (items) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              const ext = item.type.split("/")[1] || "png";
              const name =
                file.name && file.name !== "image.png"
                  ? file.name
                  : `pasted-image-${Date.now()}.${ext}`;
              pastedFile = new File([file], name, { type: file.type });
              break;
            }
          }
        }
      }

      if (!pastedFile && e.clipboardData?.files && e.clipboardData.files.length > 0) {
        const file = e.clipboardData.files[0];
        if (file.type.startsWith("image/")) {
          pastedFile = file;
        }
      }

      if (pastedFile) {
        e.preventDefault();
        toast.info("Image pasted from clipboard!", {
          description: pastedFile.name,
        });
        handleFile(pastedFile);
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [handleFile]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onClickInput = () => inputRef.current?.click();

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const onRemoveFile = () => {
    if (state.kind === "selected" || state.kind === "processing" || state.kind === "success") {
      URL.revokeObjectURL(state.previewUrl);
    }
    setLastResult(null);
    setState({ kind: "idle" });
  };

  const applyMaskToImage = async (
    imageDataUrl: string,
    maskDataUrl: string,
  ): Promise<{ dataUrl: string; blob: Blob }> => {
    const imageEl = await loadImage(imageDataUrl);
    const maskEl = await loadImage(maskDataUrl);
    const width = imageEl.naturalWidth || maskEl.naturalWidth;
    const height = imageEl.naturalHeight || maskEl.naturalHeight;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas not supported");

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = width;
    maskCanvas.height = height;
    const mctx = maskCanvas.getContext("2d");
    if (!mctx) throw new Error("canvas not supported");
    mctx.drawImage(maskEl, 0, 0, width, height);
    const maskData = mctx.getImageData(0, 0, width, height).data;

    // Detect whether maskEl is an already-transparent/cutout image vs a B&W mask
    let transparentPixelCount = 0;
    let coloredPixelCount = 0;
    const totalPixels = maskData.length / 4;
    const step = Math.max(1, Math.floor(totalPixels / 2000));

    for (let i = 0; i < maskData.length; i += step * 4) {
      const r = maskData[i]!;
      const g = maskData[i + 1]!;
      const b = maskData[i + 2]!;
      const a = maskData[i + 3]!;

      if (a < 250) {
        transparentPixelCount++;
      }
      if (Math.abs(r - g) > 12 || Math.abs(g - b) > 12 || Math.abs(r - b) > 12) {
        coloredPixelCount++;
      }
    }

    const sampledTotal = Math.floor(totalPixels / step);
    const isAlreadyCutout = transparentPixelCount > sampledTotal * 0.005 || coloredPixelCount > sampledTotal * 0.005;

    ctx.clearRect(0, 0, width, height);

    if (isAlreadyCutout) {
      // n8n or the service returned an ALREADY-processed transparent/cutout PNG image!
      ctx.drawImage(maskEl, 0, 0, width, height);
    } else {
      // It is a Black & White segmentation mask
      ctx.drawImage(imageEl, 0, 0, width, height);
      const output = ctx.getImageData(0, 0, width, height);
      for (let i = 0; i < maskData.length; i += 4) {
        const lum = (maskData[i]! + maskData[i + 1]! + maskData[i + 2]!) / 3;
        output.data[i + 3] = Math.round(lum);
      }
      ctx.putImageData(output, 0, 0);
    }

    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
    });
    return { dataUrl: canvas.toDataURL("image/png"), blob };
  };

  const onStartProcessing = async () => {
    if (state.kind !== "selected") return;

    // Guest quota check — allow 1 free image, then require sign-in
    if (!user) {
      const used = getGuestUsageCount();
      if (used >= 1) {
        setState({ ...state, kind: "signin_gate" });
        toast.info("Sign in to process more images", {
          description: "You've used your 1 free image. Sign in for unlimited access.",
        });
        return;
      }
    }

    const baseState: SelectedMeta = state;
    const { file, previewUrl, width, height } = baseState;
    setState({
      kind: "processing",
      ...baseState,
      progress: 8,
      message: "Uploading image...",
    });

    let progressInterval: ReturnType<typeof setInterval> | null = null;
    try {
      progressInterval = setInterval(() => {
        setState((prev) =>
          prev.kind === "processing"
            ? {
                ...prev,
                progress: Math.min(prev.progress + (prev.progress < 55 ? 4 : prev.progress < 85 ? 1 : 0.3), 92),
                message:
                  prev.progress < 30
                    ? "Uploading image..."
                    : prev.progress < 60
                      ? "Analyzing subject with AI..."
                      : prev.progress < 85
                        ? "AI is removing the background..."
                        : "Finalizing transparent PNG...",
              }
            : prev,
        );
      }, 220);

      const imageDataUrl = await fileToDataUrl(file);
      const apiInput =
        width !== undefined && height !== undefined
          ? { filename: file.name, size: file.size, width, height, imageDataUrl }
          : { filename: file.name, size: file.size, imageDataUrl };
      const result = await startBackgroundRemoval({ data: apiInput });

      setState((prev) =>
        prev.kind === "processing" ? { ...prev, progress: 94, message: "Composing transparent result..." } : prev,
      );

      const { dataUrl, blob } = await applyMaskToImage(imageDataUrl, result.maskDataUrl);
      const finalized = await finalizeBackgroundRemoval({
        data: { jobId: result.jobId, resultDataUrl: dataUrl },
      });

      clearInterval(progressInterval);
      progressInterval = null;

      const successState = {
        kind: "success" as const,
        file,
        previewUrl,
        resultDataUrl: dataUrl,
        blob,
        jobId: result.jobId,
        ...(finalized.expiresAt !== null && finalized.expiresAt !== undefined
          ? { expiresAt: finalized.expiresAt }
          : {}),
      };
      if (width !== undefined) (successState as any).width = width;
      if (height !== undefined) (successState as any).height = height;
      if (result.creditsRemaining !== undefined)
        (successState as any).creditsRemaining = result.creditsRemaining;
      
      // 1. Immediately switch state to success so BeforeAfterViewer shows side-by-side view
      setState(successState as DropzoneState);
      setActiveTab("uploader");

      // 2. Automatically download transparent PNG at the exact same time
      if (autoDownload) {
        try {
          const downloadUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = downloadUrl;
          const base = file.name.replace(/\.[^.]+$/, "");
          a.download = `${base || "snapcut"}-transparent.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);
          toast.success("Background removed & downloaded!", {
            description: `${base}-transparent.png saved automatically.`,
          });
        } catch (err) {
          console.error("[snapcut] auto-download error:", err);
          toast.success("Background removed", { description: "Your transparent PNG is ready to download." });
        }
      } else {
        toast.success("Background removed", { description: "Your transparent PNG is ready to download." });
      }

      // 3. Compress original image to lightweight thumbnail so original image is ALWAYS preserved for side-by-side view
      try {
        // If guest, record usage AFTER successful processing
        if (!user) {
          incrementGuestUsageCount();
        }
        const compressedOriginal = await compressImageThumbnail(imageDataUrl, 600);
        const historyItem: HistoryItem = {
          id: result.jobId || crypto.randomUUID(),
          filename: file.name,
          timestamp: Date.now(),
          originalUrl: compressedOriginal,
          resultDataUrl: dataUrl,
          fileSize: file.size,
          ...(width !== undefined ? { width } : {}),
          ...(height !== undefined ? { height } : {}),
        };
        saveHistoryItem(historyItem);
        setHistoryItems(getHistory());
      } catch (err) {
        console.warn("[snapcut] error saving to history:", err);
      }
    } catch (error) {
      if (progressInterval) clearInterval(progressInterval);
      const code = error instanceof ProcessingError ? error.code : "PROCESSING_FAILED";
      const message =
        error instanceof ProcessingError
          ? error.message
          : "We couldn't remove the background from this image. Please try again.";
      setState({ kind: "error", file, message, code });
      toast.error(message);
    }
  };

  const onDownload = async () => {
    if (state.kind !== "success") return;
    setDownloading(true);
    try {
      try {
        const { url } = await getResultDownloadUrl({ data: { jobId: state.jobId } });
        const a = document.createElement("a");
        a.href = url;
        const base = state.file.name.replace(/\.[^.]+$/, "");
        a.download = `${base || "snapcut"}-transparent.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      } catch {
        const fallbackUrl = URL.createObjectURL(state.blob);
        const a = document.createElement("a");
        a.href = fallbackUrl;
        const base = state.file.name.replace(/\.[^.]+$/, "");
        a.download = `${base || "snapcut"}-transparent.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(fallbackUrl), 1500);
      }
    } catch {
      toast.error("Download failed", { description: "Please try again in a moment." });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        className="hidden sr-only"
        onChange={onInputChange}
        aria-hidden={state.kind !== "idle"}
      />

      {/* Tabs and Auto-download toggle controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-auto">
          <TabsList className="bg-secondary/60 p-1 border border-border/60 rounded-xl h-11">
            <TabsTrigger
              value="uploader"
              className="rounded-lg px-4 py-2 text-sm font-medium gap-2 data-[state=active]:bg-background data-[state=active]:shadow-soft cursor-pointer"
            >
              <Wand2 className="h-4 w-4 text-primary" />
              Remove Background
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="rounded-lg px-4 py-2 text-sm font-medium gap-2 data-[state=active]:bg-background data-[state=active]:shadow-soft cursor-pointer"
            >
              <History className="h-4 w-4 text-primary" />
              History
              {historyItems.length > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                  {historyItems.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Auto-download switch */}
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-card border border-border/60 shadow-soft text-xs self-start sm:self-auto">
          <DownloadCloud className="h-4 w-4 text-primary shrink-0" />
          <div className="flex flex-col">
            <span className="font-semibold text-foreground leading-tight">Auto-download</span>
            <span className="text-[10px] text-muted-foreground">Save PNG immediately</span>
          </div>
          <Switch
            checked={autoDownload}
            onCheckedChange={(checked) => {
              setAutoDownload(checked);
              setAutoDownloadPreference(checked);
              toast.info(checked ? "Auto-download enabled" : "Auto-download disabled");
            }}
            aria-label="Toggle auto-download"
            className="ml-2 scale-90"
          />
        </div>
      </div>

      {activeTab === "history" ? (
        <HistoryViewer
          items={historyItems}
          onRefresh={() => setHistoryItems(getHistory())}
          onSelectImage={handleSelectHistoryItem}
          onGoToUpload={() => setActiveTab("uploader")}
        />
      ) : (
        <>
          {state.kind === "idle" && (
        <Card
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={onClickInput}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClickInput();
            }
          }}
          className={cn(
            "group relative w-full cursor-pointer overflow-hidden border-2 border-dashed transition-all",
            "bg-gradient-to-br from-card via-card to-primary/[0.02]",
            dragOver
              ? "border-primary ring-4 ring-primary/10 scale-[1.005] shadow-glow"
              : "border-border/80 hover:border-primary/40 hover:bg-primary/[0.015] hover:shadow-soft",
          )}
        >
          <div className="absolute inset-0 bg-veil opacity-60 pointer-events-none" />
          <div className="relative flex flex-col items-center justify-center py-16 px-6 md:py-20 md:px-10 text-center">
            <div
              className={cn(
                "relative mb-6 flex h-20 w-20 items-center justify-center rounded-3xl transition-all",
                dragOver
                  ? "bg-gradient-brand shadow-glow scale-110"
                  : "bg-primary/10 group-hover:bg-primary/15 group-hover:scale-105",
              )}
            >
              <UploadCloud
                className={cn(
                  "h-10 w-10 transition-colors",
                  dragOver ? "text-white" : "text-primary group-hover:text-primary",
                )}
                strokeWidth={1.8}
              />
              {dragOver && (
                <Sparkles className="absolute -top-2 -right-2 h-6 w-6 text-white drop-shadow animate-pulse" />
              )}
            </div>

            <h3 className="text-xl md:text-2xl font-semibold tracking-tight text-foreground mb-2">
              Drag &amp; drop your image here
            </h3>
            <p className="text-muted-foreground mb-6 text-sm md:text-base">
              or <span className="text-primary font-medium underline-offset-2 group-hover:underline">choose a file</span>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary border border-border/60">
                <ImageIcon className="h-3.5 w-3.5" />
                JPG, PNG, WEBP
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary border border-border/60">
                Max {formatBytes(MAX_FILE_SIZE_BYTES)}
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium">
                <Clipboard className="h-3.5 w-3.5" />
                Paste image (Ctrl + V)
              </div>
            </div>
          </div>
        </Card>
      )}

      {state.kind === "selected" && (
        <Card className="overflow-hidden border-border/60 shadow-soft">
          <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between bg-secondary/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                <ImageIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{state.file.name}</p>
                <p className="text-xs text-muted-foreground">{describeFile(state.file)}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveFile();
              }}
              aria-label="Remove file"
              className="text-muted-foreground hover:text-destructive shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-6 p-6">
            <div className="aspect-[4/3] bg-checkerboard rounded-xl border border-border/60 flex items-center justify-center overflow-hidden">
              <img
                src={state.previewUrl}
                alt="Uploaded preview"
                className="max-h-full max-w-full object-contain rounded-lg shadow-soft"
              />
            </div>
            <div className="flex flex-col justify-center gap-5">
              <div>
                <h4 className="text-lg font-semibold text-foreground mb-1">Ready to process</h4>
                <p className="text-sm text-muted-foreground">
                  SnapCut AI will detect the subject and remove the background in seconds.
                </p>
              </div>
              <ul className="space-y-2">
                {[
                  "AI-powered subject detection",
                  "Clean transparent PNG output",
                  "1 free image — no account needed",
                  "Instant high-quality cutout",
                ].map((i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    {i}
                  </li>
                ))}
              </ul>
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button
                  size="lg"
                  onClick={onStartProcessing}
                  className="bg-gradient-brand hover:opacity-90 shadow-glow text-base h-11"
                >
                  <Wand2 className="h-5 w-5" />
                  Remove Background
                </Button>
                <Button size="lg" variant="outline" onClick={onClickInput} className="h-11">
                  Change Image
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {state.kind === "processing" && (
        <Card className="overflow-hidden border-border/60 shadow-soft ring-2 ring-primary/10">
          <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between bg-gradient-to-r from-primary/10 via-accent/5 to-brand-blue/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-brand shrink-0">
                <Sparkles className="h-5 w-5 text-white animate-pulse" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{state.file.name}</p>
                <p className="text-xs text-muted-foreground">{state.message}</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-gradient-brand">{Math.round(state.progress)}%</span>
          </div>

          <div className="grid md:grid-cols-2 gap-6 p-6">
            <div className="aspect-[4/3] bg-checkerboard rounded-xl border border-border/60 flex items-center justify-center overflow-hidden relative">
              <img
                src={state.previewUrl}
                alt="Uploaded preview"
                className="max-h-full max-w-full object-contain rounded-lg opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/30 via-transparent to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-full overflow-hidden pointer-events-none rounded-xl">
                <div
                  className="h-full bg-gradient-brand opacity-20 animate-sweep origin-left"
                  style={{ width: `${Math.min(state.progress, 100)}%` }}
                />
              </div>
            </div>
            <div className="flex flex-col justify-center gap-6">
              <div>
                <h4 className="text-lg font-semibold text-foreground mb-1 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                  AI is removing the background...
                </h4>
                <p className="text-sm text-muted-foreground">
                  This usually takes a few seconds depending on image size and complexity.
                </p>
              </div>
              <Progress value={state.progress} className="h-2 bg-secondary" />
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                Do not close this tab while processing is running.
              </div>
              <Button size="lg" variant="outline" className="w-fit h-11" disabled>
                <X className="h-4 w-4 mr-2" />
                Processing in progress
              </Button>
            </div>
          </div>
        </Card>
      )}

      {state.kind === "success" && (
        <BeforeAfterViewer
          original={{
            url: state.previewUrl,
            name: state.file.name,
            size: state.file.size,
            ...(state.width !== undefined && state.height !== undefined
              ? { width: state.width, height: state.height }
              : {}),
          }}
          result={{
            dataUrl: state.resultDataUrl,
            blob: state.blob,
            jobId: state.jobId,
            ...(state.creditsRemaining !== undefined ? { creditsRemaining: state.creditsRemaining } : {}),
          }}
          {...(state.expiresAt !== undefined ? { expiresAt: state.expiresAt } : {})}
          onDownload={onDownload}
          onReset={onRemoveFile}
          downloading={downloading}
        />
      )}

      {state.kind === "error" && (
        <Card className="overflow-hidden border-destructive/30 shadow-soft">
          <div className="px-6 py-4 border-b border-destructive/20 flex items-center justify-between bg-destructive/5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive shrink-0">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-destructive">Processing failed</p>
                <p className="text-xs text-muted-foreground">{state.code}</p>
              </div>
            </div>
            {state.file && (
              <p className="text-xs text-muted-foreground truncate max-w-[180px]">{state.file.name}</p>
            )}
          </div>
          <div className="p-8 flex flex-col items-center text-center gap-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground mb-1">We couldn&apos;t finish that image</h4>
              <p className="text-sm text-muted-foreground max-w-md">{state.message}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button size="lg" variant="outline" onClick={onClickInput} className="h-11">
                <UploadCloud className="h-4 w-4 mr-2" />
                Change Image
              </Button>
              <Button
                size="lg"
                onClick={onStartProcessing}
                disabled={!state.file}
                className="h-11 bg-gradient-brand hover:opacity-90 shadow-glow"
              >
                Try Again
              </Button>
            </div>
          </div>
        </Card>
      )}

      {state.kind === "signin_gate" && (
        <Card className="overflow-hidden border-primary/30 shadow-soft">
          <div className="px-6 py-4 border-b border-primary/20 flex items-center justify-between bg-primary/5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                <Lock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">Sign In Required</p>
                <p className="text-xs text-muted-foreground">Free Guest Quota Reached (1/1 image used)</p>
              </div>
            </div>
            {state.file && (
              <p className="text-xs text-muted-foreground truncate max-w-[180px]">{state.file.name}</p>
            )}
          </div>
          <div className="p-8 flex flex-col items-center text-center gap-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <LogIn className="h-7 w-7" />
            </div>
            <div>
              <h4 className="text-xl font-bold text-foreground mb-2">Sign in to process more photos</h4>
              <p className="text-sm text-muted-foreground max-w-md">
                You have used your 1 free background removal without signing in. Create a free account or sign in to process unlimited photos!
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button size="lg" variant="outline" onClick={onRemoveFile} className="h-11">
                Cancel
              </Button>
              <Button size="lg" asChild className="h-11 bg-gradient-brand hover:opacity-90 shadow-glow font-semibold">
                <Link to="/login">
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In / Create Account
                </Link>
              </Button>
            </div>
          </div>
        </Card>
      )}
        </>
      )}
    </div>
  );
}

export default UploadDropzone;
