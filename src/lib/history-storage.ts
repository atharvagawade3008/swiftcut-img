export interface HistoryItem {
  id: string;
  filename: string;
  timestamp: number;
  originalUrl?: string;
  resultDataUrl: string;
  fileSize?: number;
  width?: number;
  height?: number;
}

const HISTORY_KEY = "snapcut_history";
const AUTO_DOWNLOAD_KEY = "snapcut_auto_download";
const LAST_RESULT_KEY = "snapcut_last_result";
const MAX_HISTORY_ITEMS = 20;

export function getHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as HistoryItem[];
  } catch (err) {
    console.error("[history-storage] Failed to parse history:", err);
    return [];
  }
}

export function saveHistoryItem(item: HistoryItem): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const existing = getHistory();
    const updated = [item, ...existing.filter((i) => i.id !== item.id)];

    let itemsToSave = updated.slice(0, MAX_HISTORY_ITEMS);
    while (itemsToSave.length > 0) {
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(itemsToSave));
        localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(item));
        break;
      } catch {
        if (itemsToSave.length > 1) {
          itemsToSave.pop();
        } else {
          // If single item exceeds storage, drop originalUrl to save space
          itemsToSave = [{ ...item, originalUrl: undefined }];
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(itemsToSave));
            localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(itemsToSave[0]));
          } catch {
            console.warn("[history-storage] LocalStorage is full, unable to save item");
          }
          break;
        }
      }
    }
    return itemsToSave;
  } catch (err) {
    console.error("[history-storage] Failed to save history item:", err);
    return [];
  }
}

export function deleteHistoryItem(id: string): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const existing = getHistory();
    const updated = existing.filter((i) => i.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    const last = getLastResult();
    if (last?.id === id) {
      localStorage.removeItem(LAST_RESULT_KEY);
    }
    return updated;
  } catch (err) {
    console.error("[history-storage] Failed to delete history item:", err);
    return [];
  }
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(LAST_RESULT_KEY);
  } catch (err) {
    console.error("[history-storage] Failed to clear history:", err);
  }
}

export function getLastResult(): HistoryItem | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_RESULT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as HistoryItem;
  } catch {
    return null;
  }
}

export function setLastResult(item: HistoryItem | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!item) {
      localStorage.removeItem(LAST_RESULT_KEY);
    } else {
      localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(item));
    }
  } catch {
    /* ignore storage errors */
  }
}

export function getAutoDownloadPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = localStorage.getItem(AUTO_DOWNLOAD_KEY);
    if (raw === null) return true;
    return raw === "true";
  } catch {
    return true;
  }
}

export function setAutoDownloadPreference(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTO_DOWNLOAD_KEY, String(enabled));
  } catch (err) {
    console.error("[history-storage] Failed to save auto-download preference:", err);
  }
}

/**
 * Creates a lightweight compressed JPEG thumbnail for storage in localStorage
 * so original images are never lost on refresh while staying well within storage quotas.
 */
// ---------------------------------------------------------------------------
// Guest free-usage quota (1 image without sign-in)
// ---------------------------------------------------------------------------
const GUEST_USAGE_KEY = "snapcut_guest_usage";

export function getGuestUsageCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    return parseInt(localStorage.getItem(GUEST_USAGE_KEY) ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

export function incrementGuestUsageCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const next = getGuestUsageCount() + 1;
    localStorage.setItem(GUEST_USAGE_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

export function resetGuestUsageCount(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(GUEST_USAGE_KEY);
  } catch {
    /* ignore */
  }
}

export async function compressImageThumbnail(dataUrl: string, maxDim = 600): Promise<string> {
  if (typeof window === "undefined") return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w <= 0 || h <= 0) return resolve(dataUrl);

      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }

      try {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(dataUrl);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

