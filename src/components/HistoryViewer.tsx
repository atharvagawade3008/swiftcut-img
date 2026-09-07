import { useState } from "react";
import { Download, Trash2, Eye, Clock, Image as ImageIcon, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { HistoryItem, clearHistory, deleteHistoryItem } from "@/lib/history-storage";
import { formatBytes } from "@/lib/pricing";

interface HistoryViewerProps {
  items: HistoryItem[];
  onRefresh: () => void;
  onSelectImage?: (item: HistoryItem) => void;
  onGoToUpload?: () => void;
}

export function HistoryViewer({
  items,
  onRefresh,
  onSelectImage,
  onGoToUpload,
}: HistoryViewerProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = (item: HistoryItem) => {
    setDownloadingId(item.id);
    try {
      const a = document.createElement("a");
      a.href = item.resultDataUrl;
      const base = item.filename.replace(/\.[^.]+$/, "");
      a.download = `${base || "snapcut"}-transparent.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success("Downloaded image", { description: `${base}-transparent.png` });
    } catch {
      toast.error("Download failed. Please try again.");
    } finally {
      setTimeout(() => setDownloadingId(null), 500);
    }
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteHistoryItem(id);
    onRefresh();
    toast.info("Image removed from history");
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear your background removal history?")) {
      clearHistory();
      onRefresh();
      toast.info("History cleared");
    }
  };

  const formatDate = (ts: number) => {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (items.length === 0) {
    return (
      <Card className="p-12 text-center border-dashed border-2 border-border/80 bg-gradient-to-br from-card to-secondary/20">
        <div className="flex h-16 w-16 mx-auto mb-4 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ImageIcon className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">No images in history yet</h3>
        <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
          Images you process will be saved in your browser&apos;s local storage and appear here even after refreshing the page.
        </p>
        {onGoToUpload && (
          <Button onClick={onGoToUpload} className="bg-gradient-brand shadow-glow">
            <Sparkles className="h-4 w-4 mr-2" />
            Remove Background Now
          </Button>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <h3 className="text-lg font-semibold text-foreground">
            Processed History
          </h3>
          <Badge variant="secondary" className="px-2.5 py-0.5 text-xs font-semibold">
            {items.length} {items.length === 1 ? "image" : "images"}
          </Badge>
          <Badge variant="outline" className="text-xs text-muted-foreground border-border/60 hidden sm:inline-flex">
            Saved in local storage
          </Badge>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleClearAll}
          className="text-xs text-muted-foreground hover:text-destructive self-start sm:self-auto h-8"
        >
          <Trash2 className="h-3.5 w-3.5 mr-1.5" />
          Clear All History
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <Card
            key={item.id}
            className="group overflow-hidden border-border/70 hover:border-primary/40 hover:shadow-soft transition-all duration-200 flex flex-col"
          >
            {/* Checkerboard preview container */}
            <div
              className="aspect-[4/3] bg-checkerboard relative overflow-hidden flex items-center justify-center p-3 cursor-pointer group/preview"
              onClick={() => onSelectImage?.(item)}
              title="Click to view"
            >
              <img
                src={item.resultDataUrl}
                alt={item.filename}
                className="max-h-full max-w-full object-contain rounded-md transition-transform duration-200 group-hover/preview:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <span className="inline-flex items-center text-xs font-semibold text-foreground px-2.5 py-1 rounded-full bg-background shadow-soft border border-border/60">
                  <Eye className="h-3.5 w-3.5 mr-1.5 text-primary" />
                  View in Editor
                </span>
              </div>
            </div>

            {/* Meta info */}
            <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-card">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate" title={item.filename}>
                  {item.filename}
                </p>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDate(item.timestamp)}
                  </span>
                  {item.fileSize ? (
                    <>
                      <span>•</span>
                      <span>{formatBytes(item.fileSize)}</span>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                <Button
                  size="sm"
                  className="flex-1 h-8 text-xs bg-gradient-brand hover:opacity-90 shadow-sm"
                  disabled={downloadingId === item.id}
                  onClick={() => handleDownload(item)}
                >
                  {downloadingId === item.id ? (
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                  ) : (
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Download PNG
                </Button>
                {onSelectImage && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs px-2.5"
                    onClick={() => onSelectImage(item)}
                    title="Open in Viewer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => handleDelete(item.id, e)}
                  title="Remove from history"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default HistoryViewer;
