import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  detailSetor,
  masterSampah,
  transaksiSetor,
  transaksiTarik,
  users,
} from "@/db/schema";
import type { DaftarTransaksiInput } from "../schema";

type Actor = { id_user: number; peran: string; bank_sampah_id: number | null };

export async function getTransaksiByUnit(
  input: DaftarTransaksiInput,
  actor: Actor,
) {
  const unitId = actor.bank_sampah_id;
  if (unitId == null) {
    return { data: [], total: 0, page: input.page, limit: input.limit };
  }

  const { page, limit, tipe, startDate, endDate, nasabahId, kategori, status } =
    input;
  const skip = (page - 1) * limit;

  // 1) Daftar nasabah unit + validasi kepemilikan nasabahId
  const nasabahRows = await db
    .select({ id_user: users.id_user })
    .from(users)
    .where(and(eq(users.bank_sampah_id, unitId), eq(users.peran, "NASABAH")));
  const unitNasabahIds = nasabahRows.map((r) => r.id_user);

  if (unitNasabahIds.length === 0) {
    return { data: [], total: 0, page, limit };
  }
  if (nasabahId && !unitNasabahIds.includes(nasabahId)) {
    return { data: [], total: 0, page, limit };
  }

  const scopedNasabahIds = nasabahId ? [nasabahId] : unitNasabahIds;
  const needSetor = tipe === "ALL" || tipe === "SETOR";
  const needTarik = tipe === "ALL" || tipe === "TARIK";

  // 2) Kondisi filter masing-masing tabel
  const setorConds = [inArray(transaksiSetor.nasabah_id, scopedNasabahIds)];
  if (startDate) setorConds.push(gte(transaksiSetor.waktu, new Date(startDate)));
  if (endDate) {
    setorConds.push(lte(transaksiSetor.waktu, new Date(endDate + "T23:59:59")));
  }
  if (status === "SUKSES") {
    setorConds.push(eq(transaksiSetor.is_cancelled, false));
  }
  if (status === "BATAL") {
    setorConds.push(eq(transaksiSetor.is_cancelled, true));
  }
  if (kategori !== "ALL") {
    setorConds.push(
      sql`exists (select 1 from ${detailSetor} d join ${masterSampah} m on m.id_barang = d.barang_id where d.setor_id = ${transaksiSetor.id_setor} and m.kategori_utama = ${kategori})`,
    );
  }

  const tarikConds = [inArray(transaksiTarik.nasabah_id, scopedNasabahIds)];
  if (startDate) tarikConds.push(gte(transaksiTarik.waktu, new Date(startDate)));
  if (endDate) {
    tarikConds.push(lte(transaksiTarik.waktu, new Date(endDate + "T23:59:59")));
  }
  if (status === "SUKSES") tarikConds.push(eq(transaksiTarik.status, "SUKSES"));
  if (status === "BATAL") {
    tarikConds.push(eq(transaksiTarik.status, "DIBATALKAN"));
  }

  // 3) UNION ALL + ORDER BY + LIMIT/OFFSET di PostgreSQL (hanya tarik ID untuk halaman ini)
  const parts = [];
  if (needSetor) {
    parts.push(
      sql`select ${transaksiSetor.id_setor}::text as id, 'SETOR'::text as jenis, ${transaksiSetor.waktu} as waktu from ${transaksiSetor} where ${and(...setorConds)}`,
    );
  }
  if (needTarik) {
    parts.push(
      sql`select ${transaksiTarik.id_tarik}::text as id, 'TARIK'::text as jenis, ${transaksiTarik.waktu} as waktu from ${transaksiTarik} where ${and(...tarikConds)}`,
    );
  }

  if (parts.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  const unionSql =
    parts.length === 2 ? sql`${parts[0]} union all ${parts[1]}` : parts[0];

  const pageResult = await db.execute<{
    id: string;
    jenis: "SETOR" | "TARIK";
    waktu: Date | string;
    total_count: number;
  }>(sql`
    select id, jenis, waktu, count(*) over()::int as total_count
    from (${unionSql}) as combined
    order by waktu desc
    limit ${limit} offset ${skip}
  `);

  const pageRows = pageResult.rows ?? [];

  const total = Number(pageRows[0]?.total_count ?? 0);
  if (pageRows.length === 0) {
    return { data: [], total, page, limit };
  }

  // 4) Ambil data lengkap hanya untuk max `limit` baris di halaman ini (termasuk audit sync)
  const setorIds = pageRows
    .filter((r) => r.jenis === "SETOR")
    .map((r) => r.id);
  const tarikIds = pageRows
    .filter((r) => r.jenis === "TARIK")
    .map((r) => r.id);

  const [setorRows, tarikRows, detailRows] = await Promise.all([
    setorIds.length
      ? db
          .select({
            id_setor: transaksiSetor.id_setor,
            nasabah_id: transaksiSetor.nasabah_id,
            petugas_id: transaksiSetor.petugas_id,
            tipe_setoran: transaksiSetor.tipe_setoran,
            metode_bayar: transaksiSetor.metode_bayar,
            total_rp: transaksiSetor.total_rp,
            is_cancelled: transaksiSetor.is_cancelled,
            alasan_batal: transaksiSetor.alasan_batal,
            catatan_petugas: transaksiSetor.catatan_petugas,
            waktu: transaksiSetor.waktu,
            synced_at: transaksiSetor.synced_at,
            is_offline_sync: transaksiSetor.is_offline_sync,
          })
          .from(transaksiSetor)
          .where(inArray(transaksiSetor.id_setor, setorIds))
      : Promise.resolve([]),
    tarikIds.length
      ? db
          .select({
            id_tarik: transaksiTarik.id_tarik,
            nasabah_id: transaksiTarik.nasabah_id,
            petugas_id: transaksiTarik.petugas_id,
            jumlah_tarik: transaksiTarik.jumlah_tarik,
            status: transaksiTarik.status,
            catatan_tarik: transaksiTarik.catatan_tarik,
            alasan_batal: transaksiTarik.alasan_batal,
            waktu: transaksiTarik.waktu,
            synced_at: transaksiTarik.synced_at,
            is_offline_sync: transaksiTarik.is_offline_sync,
          })
          .from(transaksiTarik)
          .where(inArray(transaksiTarik.id_tarik, tarikIds))
      : Promise.resolve([]),
    setorIds.length
      ? db
          .select({
            setor_id: detailSetor.setor_id,
            barang_id: detailSetor.barang_id,
            nama_barang_snapshot: detailSetor.nama_barang_snapshot,
            berat: detailSetor.berat,
            harga_deal: detailSetor.harga_deal,
            total_rp: detailSetor.total_rp,
            tipe_setoran: detailSetor.tipe_setoran,
            kategori_utama: masterSampah.kategori_utama,
          })
          .from(detailSetor)
          .innerJoin(
            masterSampah,
            eq(masterSampah.id_barang, detailSetor.barang_id),
          )
          .where(inArray(detailSetor.setor_id, setorIds))
      : Promise.resolve([]),
  ]);

  const setorMap = new Map(setorRows.map((s) => [String(s.id_setor), s]));
  const tarikMap = new Map(tarikRows.map((t) => [String(t.id_tarik), t]));

  const detailBySetor = new Map<string, typeof detailRows>();
  for (const d of detailRows) {
    const key = String(d.setor_id);
    const arr = detailBySetor.get(key) ?? [];
    arr.push(d);
    detailBySetor.set(key, arr);
  }

  // 5) Batch profil nasabah & petugas dari max `limit` transaksi
  const userIds = Array.from(
    new Set([
      ...setorRows.flatMap((x) => [x.nasabah_id, x.petugas_id]),
      ...tarikRows.flatMap((x) => [x.nasabah_id, x.petugas_id]),
    ]),
  );
  const userRows = userIds.length
    ? await db
        .select({
          id_user: users.id_user,
          nama_lengkap: users.nama_lengkap,
          nickname: users.nickname,
        })
        .from(users)
        .where(inArray(users.id_user, userIds))
    : [];
  const userMap = new Map(userRows.map((u) => [u.id_user, u]));

  // 6) Bentuk response sesuai urutan `pageRows` dari SQL
  const data = pageRows
    .map((row) => {
      if (row.jenis === "SETOR") {
        const s = setorMap.get(String(row.id));
        if (!s) return null;
        const nasabah = userMap.get(s.nasabah_id);
        const petugas = userMap.get(s.petugas_id);
        const items = (detailBySetor.get(String(s.id_setor)) ?? []).map(
          (d) => ({
            barang_id: d.barang_id,
            nama_barang_snapshot: d.nama_barang_snapshot,
            kategori_utama: d.kategori_utama,
            berat: d.berat,
            harga_deal: d.harga_deal,
            total_rp: d.total_rp,
            tipe_setoran: d.tipe_setoran,
          }),
        );
        return {
          ...s,
          jenis: "SETOR" as const,
          nasabah: nasabah
            ? {
                id_user: nasabah.id_user,
                nama_lengkap: nasabah.nama_lengkap,
                nickname: nasabah.nickname,
              }
            : null,
          petugas: petugas ? { nama_lengkap: petugas.nama_lengkap } : null,
          detail_items: items,
        };
      }

      const t = tarikMap.get(String(row.id));
      if (!t) return null;
      const nasabah = userMap.get(t.nasabah_id);
      const petugas = userMap.get(t.petugas_id);
      return {
        ...t,
        jenis: "TARIK" as const,
        nasabah: nasabah
          ? {
              id_user: nasabah.id_user,
              nama_lengkap: nasabah.nama_lengkap,
              nickname: nasabah.nickname,
            }
          : null,
        petugas: petugas ? { nama_lengkap: petugas.nama_lengkap } : null,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return { data, total, page, limit };
}
