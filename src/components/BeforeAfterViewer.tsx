import { Download, RefreshCw, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBytes, formatPrice, RESULT_RETENTION_HOURS } from "@/lib/pricing";
import { useEffect, useState } from "react";

interface BeforeAfterViewerProps {
  original: {
    url: string;
    name: string;
    size: number;
    width?: number;
    height?: number;
  };
  result: {
    dataUrl: string;
    blob?: Blob;
    jobId: string;
    creditsRemaining?: number;
  };
  expiresAt?: string | null;
  onDownload: () => Promise<void>;
  onReset: () => void;
  downloading: boolean;
}

export function BeforeAfterViewer({
  original,
  result,
  expiresAt,
  onDownload,
  onReset,
  downloading,
}: BeforeAfterViewerProps) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const expiresMs = expiresAt ? new Date(expiresAt).getTime() : null;
  const expired = expiresMs ? expiresMs <= now : false;
  const hoursLeft = expiresMs ? Math.max(0, Math.round((expiresMs - now) / 3_600_000)) : RESULT_RETENTION_HOURS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Badge variant="default" className="bg-success/10 text-success border-success/20">
            Processing complete
          </Badge>
          {result.creditsRemaining !== undefined && (
            <Badge variant="outline" className="text-xs">
              {result.creditsRemaining} credit{result.creditsRemaining === 1 ? "" : "s"} remaining
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          {expired ? (
            <span className="text-destructive">Result has expired</span>
          ) : (
            <span>Available for {hoursLeft} more hour{hoursLeft === 1 ? "" : "s"}</span>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="overflow-hidden border-border/60 shadow-soft">
          <div className="px-5 py-3 border-b border-border/60 flex items-center justify-between bg-secondary/30">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Original</p>
              <p className="text-sm font-medium text-foreground truncate max-w-[240px]">{original.name}</p>
            </div>
            <span className="text-xs text-muted-foreground">{formatBytes(original.size)}</span>
          </div>
          <div className="aspect-[4/3] bg-muted/30 flex items-center justify-center p-6">
            <img
              src={original.url}
              alt="Original image"
              className="max-h-full max-w-full rounded-lg object-contain shadow-lift"
            />
          </div>
        </Card>

        <Card className="overflow-hidden border-border/60 shadow-soft ring-2 ring-primary/10">
          <div className="px-5 py-3 border-b border-border/60 flex items-center justify-between bg-gradient-to-r from-primary/10 via-accent/5 to-brand-blue/10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gradient-brand">
                Background Removed
              </p>
              <p className="text-sm font-medium text-foreground">Transparent PNG</p>
            </div>
            <Badge variant="default" className="bg-gradient-brand text-primary-foreground border-0">
              Ready
            </Badge>
          </div>
          <div className="aspect-[4/3] bg-checkerboard flex items-center justify-center p-6">
            <img
              src={result.dataUrl}
              alt="Image with background removed"
              className="max-h-full max-w-full rounded-lg object-contain shadow-lift drop-shadow-xl"
            />
          </div>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
        <Button
          size="lg"
          onClick={onDownload}
          disabled={downloading || expired}
          className="bg-gradient-brand hover:opacity-90 shadow-glow text-base px-8 h-11"
        >
          <Download className="h-5 w-5" />
          {downloading ? "Preparing download..." : "Download PNG"}
        </Button>
        <Button size="lg" variant="outline" onClick={onReset} className="h-11 text-base px-8">
          <RefreshCw className="h-5 w-5" />
          Process Another Image
        </Button>
      </div>
    </div>
  );
}

export default BeforeAfterViewer;
