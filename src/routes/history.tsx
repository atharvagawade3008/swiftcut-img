import { useState, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { History, Wand2, ArrowLeft, DownloadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { HistoryViewer } from "@/components/HistoryViewer";
import {
  getHistory,
  HistoryItem,
  getAutoDownloadPreference,
  setAutoDownloadPreference,
} from "@/lib/history-storage";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Processing History — SnapCut AI" },
      { name: "description", content: "View and download your previously processed transparent images." },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [autoDownload, setAutoDownload] = useState<boolean>(true);

  const refreshHistory = () => {
    setItems(getHistory());
  };

  useEffect(() => {
    refreshHistory();
    setAutoDownload(getAutoDownloadPreference());
  }, []);

  const handleToggleAutoDownload = (checked: boolean) => {
    setAutoDownload(checked);
    setAutoDownloadPreference(checked);
  };

  const handleSelectImage = (item: HistoryItem) => {
    navigate({ to: "/", search: { viewHistoryId: item.id } as any });
  };

  return (
    <div className="container-page py-10 md:py-16">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground mb-2 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Back to Uploader
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <History className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Processing History
                </h1>
                <p className="text-sm text-muted-foreground">
                  Your background-removed images saved in browser local storage.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-auto">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/60 bg-secondary/30 text-xs">
              <DownloadCloud className="h-4 w-4 text-primary" />
              <span className="font-medium text-foreground">Auto-download</span>
              <Switch
                checked={autoDownload}
                onCheckedChange={handleToggleAutoDownload}
                aria-label="Toggle auto-download"
                className="scale-90"
              />
            </div>

            <Link to="/" search={{ start: true }}>
              <Button size="sm" className="bg-gradient-brand shadow-glow h-9">
                <Wand2 className="h-4 w-4 mr-1.5" />
                Upload New Image
              </Button>
            </Link>
          </div>
        </div>

        {/* History content */}
        <HistoryViewer
          items={items}
          onRefresh={refreshHistory}
          onSelectImage={handleSelectImage}
          onGoToUpload={() => navigate({ to: "/" })}
        />
      </div>
    </div>
  );
}

export default HistoryPage;
