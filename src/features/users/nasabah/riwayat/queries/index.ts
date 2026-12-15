import { db } from "@/db";
import { sql } from "drizzle-orm";
import type { RiwayatQueryInput } from "../schema";

const toNum = (v: unknown): number => {
  if (v === null || v === undefined) return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
};

export type RiwayatItem =
  | {
      jenis: "SETOR";
      id_setor: string;
      waktu: Date;
      synced_at: Date | null;
      is_offline_sync: boolean;
      total_rp: number;
      alasan_batal: string;
      is_cancelled: boolean;
      catatan_petugas: string;
      metode_bayar: string;
      tipe_setoran: string;
      detail_items: Array<{
        nama_barang_snapshot: string;
        berat: number;
        harga_deal: number;
        total_rp: number;
        tipe_setoran: string;
        kategori_utama: string;
      }>;
    }
  | {
      jenis: "TARIK";
      id: string;
      id_tarik: string;
      waktu: Date;
      synced_at: Date | null;
      is_offline_sync: boolean;
      catatan_tarik: string | null;
      jumlah_tarik: number;
      status: string;
    };

export type RiwayatResult = {
  data: RiwayatItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type SetorRow = {
  id_setor: string;
  waktu: Date;
  synced_at: Date | null;
  is_offline_sync: boolean;
  total_rp: string;
  alasan_batal: string;
  is_cancelled: boolean;
  catatan_petugas: string;
  metode_bayar: string;
  tipe_setoran: string;
};

type DetailRow = {
  setor_id: string;
  nama_barang_snapshot: string;
  berat: string;
  harga_deal: string;
  total_rp: string;
  tipe_setoran: string;
  kategori_utama: string;
};

type TarikRow = {
  id_tarik: string;
  waktu: Date;
  synced_at: Date | null;
  is_offline_sync: boolean;
  catatan_tarik: string | null;
  jumlah_tarik: string;
  status: string;
};

type ExecResult<T> = { rows: T[] };

const buildIdList = (ids: string[]): string =>
  `(${ids.map((id) => `'${id.replace(/'/g, "''")}'`).join(",")})`;

async function fetchSetor(
  nasabahId: number,
  limit: number,
  offset: number,
): Promise<{ rows: SetorRow[]; total: number }> {
  const [rowsRes, countRes] = await Promise.all([
    db.execute<SetorRow>(sql`
      SELECT id_setor, waktu, synced_at, is_offline_sync, total_rp, alasan_batal,
             is_cancelled, catatan_petugas, metode_bayar, tipe_setoran
      FROM transaksi_setor
      WHERE nasabah_id = ${nasabahId}
      ORDER BY waktu DESC
      LIMIT ${limit} OFFSET ${offset}
    `),
    db.execute<{ total: number }>(sql`
      SELECT COUNT(*)::int AS total
      FROM transaksi_setor
      WHERE nasabah_id = ${nasabahId}
    `),
  ]);
  return { rows: rowsRes.rows, total: toNum(countRes.rows[0]?.total) };
}

async function fetchTarik(
  nasabahId: number,
  limit: number,
  offset: number,
): Promise<{ rows: TarikRow[]; total: number }> {
  const [rowsRes, countRes] = await Promise.all([
    db.execute<TarikRow>(sql`
      SELECT id_tarik, waktu, synced_at, is_offline_sync, catatan_tarik,
             jumlah_tarik, status
      FROM transaksi_tarik
      WHERE nasabah_id = ${nasabahId}
      ORDER BY waktu DESC
      LIMIT ${limit} OFFSET ${offset}
    `),
    db.execute<{ total: number }>(sql`
      SELECT COUNT(*)::int AS total
      FROM transaksi_tarik
      WHERE nasabah_id = ${nasabahId}
    `),
  ]);
  return { rows: rowsRes.rows, total: toNum(countRes.rows[0]?.total) };
}

type DetailMap = Map<string, DetailRow[]>;

async function fetchDetails(setorIds: string[]): Promise<DetailMap> {
  const map: DetailMap = new Map();
  if (setorIds.length === 0) return map;
  const res = await db.execute<DetailRow>(sql`
    SELECT ds.setor_id, ds.nama_barang_snapshot, ds.berat, ds.harga_deal,
           ds.total_rp, ds.tipe_setoran, ms.kategori_utama
    FROM detail_setor ds
    JOIN master_sampah ms ON ds.barang_id = ms.id_barang
    WHERE ds.setor_id IN ${sql.raw(buildIdList(setorIds))}
  `);
  for (const row of res.rows) {
    const arr = map.get(row.setor_id) ?? [];
    arr.push(row);
    map.set(row.setor_id, arr);
  }
  return map;
}


function mapSetor(
  row: SetorRow,
  details: DetailRow[],
): Extract<RiwayatItem, { jenis: "SETOR" }> {
  return {
    jenis: "SETOR",
    id_setor: row.id_setor,
    waktu: row.waktu,
    synced_at: row.synced_at ?? null,
    is_offline_sync: Boolean(row.is_offline_sync),
    total_rp: toNum(row.total_rp),
    alasan_batal: row.alasan_batal,
    is_cancelled: row.is_cancelled,
    catatan_petugas: row.catatan_petugas,
    metode_bayar: row.metode_bayar,
    tipe_setoran: row.tipe_setoran,
    detail_items: details.map((d) => ({
      nama_barang_snapshot: d.nama_barang_snapshot,
      berat: toNum(d.berat),
      harga_deal: toNum(d.harga_deal),
      total_rp: toNum(d.total_rp),
      tipe_setoran: d.tipe_setoran,
      kategori_utama: d.kategori_utama,
    })),
  };
}

function mapTarik(
  row: TarikRow,
): Extract<RiwayatItem, { jenis: "TARIK" }> {
  return {
    jenis: "TARIK",
    id: row.id_tarik,
    id_tarik: row.id_tarik,
    waktu: row.waktu,
    synced_at: row.synced_at ?? null,
    is_offline_sync: Boolean(row.is_offline_sync),
    catatan_tarik: row.catatan_tarik,
    jumlah_tarik: toNum(row.jumlah_tarik),
    status: row.status,
  };
}

export async function getNasabahHistory(
  nasabahId: number,
  input: RiwayatQueryInput,
): Promise<RiwayatResult> {
  const { type, page, limit } = input;
  const offset = (page - 1) * limit;

  if (type === "SETOR") {
    const { rows, total } = await fetchSetor(nasabahId, limit, offset);
    const details = await fetchDetails(rows.map((r) => r.id_setor));
    const data = rows.map((r) => mapSetor(r, details.get(r.id_setor) ?? []));
    return {
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  if (type === "TARIK") {
    const { rows, total } = await fetchTarik(nasabahId, limit, offset);
    return {
      data: rows.map(mapTarik),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // SEMUA — union + sort + paginate di SQL
  const [unionRes, totalRes] = await Promise.all([
    db.execute<{ jenis: "SETOR" | "TARIK"; id: string; waktu: Date }>(sql`
      SELECT 'SETOR'::text AS jenis, ts.id_setor AS id, ts.waktu
      FROM transaksi_setor ts
      WHERE ts.nasabah_id = ${nasabahId}
      UNION ALL
      SELECT 'TARIK'::text AS jenis, tt.id_tarik AS id, tt.waktu
      FROM transaksi_tarik tt
      WHERE tt.nasabah_id = ${nasabahId}
      ORDER BY waktu DESC
      LIMIT ${limit} OFFSET ${offset}
    `),
    db.execute<{ total: number }>(sql`
      SELECT (
        (SELECT COUNT(*) FROM transaksi_setor WHERE nasabah_id = ${nasabahId}) +
        (SELECT COUNT(*) FROM transaksi_tarik WHERE nasabah_id = ${nasabahId})
      )::int AS total
    `),
  ]);

  const setorIds = unionRes.rows
    .filter((r) => r.jenis === "SETOR")
    .map((r) => r.id);
  const tarikIds = unionRes.rows
    .filter((r) => r.jenis === "TARIK")
    .map((r) => r.id);

  const setorFullRes: ExecResult<SetorRow> =
    setorIds.length === 0
      ? { rows: [] }
      : await db.execute<SetorRow>(sql`
          SELECT id_setor, waktu, synced_at, is_offline_sync, total_rp,
                 alasan_batal, is_cancelled, catatan_petugas, metode_bayar,
                 tipe_setoran
          FROM transaksi_setor
          WHERE id_setor IN ${sql.raw(buildIdList(setorIds))}
        `);

  const tarikFullRes: ExecResult<TarikRow> =
    tarikIds.length === 0
      ? { rows: [] }
      : await db.execute<TarikRow>(sql`
          SELECT id_tarik, waktu, synced_at, is_offline_sync, catatan_tarik,
                 jumlah_tarik, status
          FROM transaksi_tarik
          WHERE id_tarik IN ${sql.raw(buildIdList(tarikIds))}
        `);

  const detailsMap = await fetchDetails(setorIds);

  const setorMap = new Map(setorFullRes.rows.map((r) => [r.id_setor, r]));
  const tarikMap = new Map(tarikFullRes.rows.map((r) => [r.id_tarik, r]));

  const data: RiwayatItem[] = [];
  for (const row of unionRes.rows) {
    if (row.jenis === "SETOR") {
      const s = setorMap.get(row.id);
      if (s) data.push(mapSetor(s, detailsMap.get(s.id_setor) ?? []));
    } else {
      const t = tarikMap.get(row.id);
      if (t) data.push(mapTarik(t));
    }
  }

  const total = toNum(totalRes.rows[0]?.total);
  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
