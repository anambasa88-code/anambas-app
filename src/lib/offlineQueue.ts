import { openDB, type IDBPDatabase } from "idb";

const DB_NAME = "bank-sampah-offline-db";
const DB_VERSION = 4;

export const STORE_QUEUE = "setor-queue";
export const STORE_NASABAH = "data-nasabah";
export const STORE_HARGA = "data-harga-lokal";

export type OfflineTxType = "SETOR" | "TARIK" | "ADJUSTMENT";

export interface OfflineQueueItem<TPayload = Record<string, unknown>> {
  localId: string;
  type: OfflineTxType;
  timestamp: string;
  payload: TPayload;
  lastError?: string;
}

async function initDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: "localId" });
      }
      if (!db.objectStoreNames.contains(STORE_NASABAH)) {
        db.createObjectStore(STORE_NASABAH, { keyPath: "id_user" });
      }
      if (!db.objectStoreNames.contains(STORE_HARGA)) {
        db.createObjectStore(STORE_HARGA, { keyPath: "id_barang" });
      }
    },
  });
}

async function updateLocalBackupCount(db: IDBPDatabase): Promise<void> {
  if (typeof window === "undefined") return;
  const allItems = await db.getAll(STORE_QUEUE);
  localStorage.setItem("offline-transaction-queue", JSON.stringify(allItems));
}

export async function queueTransaction<TPayload = Record<string, unknown>>(
  data: TPayload,
  type: OfflineTxType = "SETOR",
  existingLocalId?: string,
): Promise<OfflineQueueItem<TPayload>> {
  const db = await initDB();
  const item: OfflineQueueItem<TPayload> = {
    localId: existingLocalId || crypto.randomUUID(),
    type,
    timestamp: new Date().toISOString(),
    payload: data,
  };

  const tx = db.transaction(STORE_QUEUE, "readwrite");
  await tx.objectStore(STORE_QUEUE).put(item);
  await tx.done;

  await updateLocalBackupCount(db);
  return item;
}

export async function getPendingTransactions(): Promise<OfflineQueueItem[]> {
  const db = await initDB();
  const items = (await db.getAll(STORE_QUEUE)) as OfflineQueueItem[];
  return items.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );
}

export async function markTransactionError(
  localId: string,
  errorMessage: string,
): Promise<void> {
  const db = await initDB();
  const tx = db.transaction(STORE_QUEUE, "readwrite");
  const store = tx.objectStore(STORE_QUEUE);
  const existing = (await store.get(localId)) as OfflineQueueItem | undefined;
  if (existing) {
    existing.lastError = errorMessage;
    await store.put(existing);
  }
  await tx.done;
  await updateLocalBackupCount(db);
}

export async function removeTransaction(localId: string): Promise<void> {
  const db = await initDB();
  const tx = db.transaction(STORE_QUEUE, "readwrite");
  await tx.objectStore(STORE_QUEUE).delete(localId);
  await tx.done;

  await updateLocalBackupCount(db);
}

export async function saveMasterData<T>(
  storeName: typeof STORE_NASABAH | typeof STORE_HARGA,
  dataArray: T[],
): Promise<void> {
  const db = await initDB();
  const tx = db.transaction(storeName, "readwrite");
  const store = tx.objectStore(storeName);

  await store.clear();
  for (const item of dataArray) {
    await store.put(item);
  }
  await tx.done;
}

export async function getMasterData<T>(
  storeName: typeof STORE_NASABAH | typeof STORE_HARGA,
): Promise<T[]> {
  const db = await initDB();
  return (await db.getAll(storeName)) as T[];
}
