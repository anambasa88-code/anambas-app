import {
  getPendingTransactions,
  removeTransaction,
  markTransactionError,
  type OfflineTxType,
} from "./offlineQueue";

export const OFFLINE_QUEUE_EVENT = "offline-queue-updated";
export const OFFLINE_SYNC_COMPLETED_EVENT = "offline-sync-completed";

export interface SyncResult {
  syncedCount: number;
  remainingCount: number;
}

const ENDPOINT_MAP: Record<OfflineTxType, string> = {
  SETOR: "/api/transaksi/setor",
  TARIK: "/api/transaksi/tarik",
  ADJUSTMENT: "/api/management/edit-saldo",
};

let isSyncing = false;

export function notifyOfflineQueueUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OFFLINE_QUEUE_EVENT));
  }
}

function notifySyncCompleted(syncedCount: number): void {
  if (typeof window !== "undefined" && syncedCount > 0) {
    window.dispatchEvent(
      new CustomEvent(OFFLINE_SYNC_COMPLETED_EVENT, { detail: { syncedCount } }),
    );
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
      const txType: OfflineTxType = tx.type ?? "SETOR";
      const endpoint = ENDPOINT_MAP[txType] ?? ENDPOINT_MAP.SETOR;
      const bodyPayload = tx.payload ?? (tx as unknown as Record<string, unknown>);

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Idempotency-Key": String(tx.localId),
          },
          body: JSON.stringify({
            ...bodyPayload,
            client_tx_id: String(tx.localId),
            waktu: tx.timestamp,
          }),
        });

        if (response.ok) {
          await removeTransaction(tx.localId);
          syncedCount += 1;
          notifyOfflineQueueUpdated();
        } else if (response.status === 401 || response.status === 403) {
          break;
        } else {
          const errData = await response.json().catch(() => null);
          const msg =
            errData?.message || errData?.error || `HTTP ${response.status}`;
          await markTransactionError(tx.localId, String(msg));
        }
      } catch {
        break;
      }
    }
  } finally {
    isSyncing = false;
  }

  const remaining = await getPendingTransactions();
  const remainingCount = Array.isArray(remaining) ? remaining.length : 0;
  notifyOfflineQueueUpdated();
  notifySyncCompleted(syncedCount);

  return { syncedCount, remainingCount };
}
