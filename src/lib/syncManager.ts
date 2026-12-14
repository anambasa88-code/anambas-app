import { getPendingTransactions, removeTransaction } from "./offlineQueue";

export const OFFLINE_QUEUE_EVENT = "offline-queue-updated";

export interface SyncResult {
  syncedCount: number;
  remainingCount: number;
}

let isSyncing = false;

export function notifyOfflineQueueUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OFFLINE_QUEUE_EVENT));
  }
}

function getAuthToken(): string | null {
  if (typeof document === "undefined") return null;
  const cookieToken = document.cookie
    .split("; ")
    .find((row) => row.startsWith("bs_token="))
    ?.split("=")[1];
  return cookieToken || localStorage.getItem("bs_token") || null;
}

export async function syncPendingTransactions(): Promise<SyncResult> {
  if (isSyncing || typeof window === "undefined") {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const pending = await getPendingTransactions();
  if (!Array.isArray(pending) || pending.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const token = getAuthToken();
  if (!token) {
    return { syncedCount: 0, remainingCount: pending.length };
  }

  isSyncing = true;
  let syncedCount = 0;

  try {
    for (const tx of pending) {
      const { localId, timestamp, ...payload } = tx;

      try {
        const response = await fetch("/api/transaksi/setor", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Idempotency-Key": String(localId),
          },
          body: JSON.stringify(payload),
        });

        if (response.ok) {
          await removeTransaction(localId);
          syncedCount += 1;
          notifyOfflineQueueUpdated();
        } else if (response.status === 401 || response.status === 403) {
          // Hentikan loop jika sesi login habis agar tidak memicu percobaan berulang
          break;
        }
      } catch {
        // Koneksi terputus di tengah sinkronisasi -> hentikan sisa antrean dengan aman
        break;
      }
    }
  } finally {
    isSyncing = false;
  }

  const remaining = await getPendingTransactions();
  const remainingCount = Array.isArray(remaining) ? remaining.length : 0;
  notifyOfflineQueueUpdated();

  return { syncedCount, remainingCount };
}
