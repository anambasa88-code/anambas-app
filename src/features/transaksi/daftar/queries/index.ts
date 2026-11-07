import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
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

export async function getTransaksiByUnit(input: DaftarTransaksiInput, actor: Actor) {
  const unitId = actor.bank_sampah_id;
  if (unitId == null) {
    return { data: [], total: 0, page: input.page, limit: input.limit };
  }

  const { page, limit, tipe, startDate, endDate, nasabahId, kategori, status } = input;
  const skip = (page - 1) * limit;
  const windowEnd = skip + limit;

  // 1) Daftar nasabah unit
  const nasabahRows = await db
    .select({ id_user: users.id_user })
    .from(users)
    .where(and(eq(users.bank_sampah_id, unitId), eq(users.peran, "NASABAH")));
  const unitNasabahIds = nasabahRows.map((r) => r.id_user);

  if (unitNasabahIds.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  const scopedNasabahIds = nasabahId ? [nasabahId] : unitNasabahIds;

  // 2) Filter setor
  const setorConds = [inArray(transaksiSetor.nasabah_id, scopedNasabahIds)];
  if (startDate) setorConds.push(gte(transaksiSetor.waktu, new Date(startDate)));
  if (endDate) setorConds.push(lte(transaksiSetor.waktu, new Date(endDate + "T23:59:59")));
  if (status === "SUKSES") setorConds.push(eq(transaksiSetor.is_cancelled, false));
  if (status === "BATAL") setorConds.push(eq(transaksiSetor.is_cancelled, true));
  if (kategori !== "ALL") {
    setorConds.push(
      sql`exists (select 1 from ${detailSetor} d join ${masterSampah} m on m.id_barang = d.barang_id where d.setor_id = ${transaksiSetor.id_setor} and m.kategori_utama = ${kategori})`
    );
  }

  // 3) Filter tarik
  const tarikConds = [inArray(transaksiTarik.nasabah_id, scopedNasabahIds)];
  if (startDate) tarikConds.push(gte(transaksiTarik.waktu, new Date(startDate)));
  if (endDate) tarikConds.push(lte(transaksiTarik.waktu, new Date(endDate + "T23:59:59")));
  if (status === "SUKSES") tarikConds.push(eq(transaksiTarik.status, "SUKSES"));
  if (status === "BATAL") tarikConds.push(eq(transaksiTarik.status, "DIBATALKAN"));

  // 4) Count total
  const needSetor = tipe === "ALL" || tipe === "SETOR";
  const needTarik = tipe === "ALL" || tipe === "TARIK";

  const [countSetor, countTarik] = await Promise.all([
    needSetor
      ? db.select({ n: sql<number>`count(*)::int` }).from(transaksiSetor).where(and(...setorConds))
      : Promise.resolve([{ n: 0 }]),
    needTarik
      ? db.select({ n: sql<number>`count(*)::int` }).from(transaksiTarik).where(and(...tarikConds))
      : Promise.resolve([{ n: 0 }]),
  ]);

  const total = (countSetor[0]?.n ?? 0) + (countTarik[0]?.n ?? 0);
  if (total === 0) return { data: [], total: 0, page, limit };

  // 5) Ambil window teratas dari masing-masing tipe lalu gabung
  const [setorRows, tarikRows] = await Promise.all([
    needSetor
      ? db
          .select({
            id_setor: transaksiSetor.id_setor,
            nasabah_id: transaksiSetor.nasabah_id,
            petugas_id: transaksiSetor.petugas_id,
            tipe_setoran: transaksiSetor.tipe_setoran,
            metode_bayar: transaksiSetor.metode_bayar,
            total_rp: transaksiSetor.total_rp,
            is_cancelled: transaksiSetor.is_cancelled,
            catatan_petugas: transaksiSetor.catatan_petugas,
            waktu: transaksiSetor.waktu,
          })
          .from(transaksiSetor)
          .where(and(...setorConds))
          .orderBy(desc(transaksiSetor.waktu))
          .limit(windowEnd)
      : Promise.resolve([]),
    needTarik
      ? db
          .select({
            id_tarik: transaksiTarik.id_tarik,
            nasabah_id: transaksiTarik.nasabah_id,
            petugas_id: transaksiTarik.petugas_id,
            jumlah_tarik: transaksiTarik.jumlah_tarik,
            status: transaksiTarik.status,
            catatan_tarik: transaksiTarik.catatan_tarik,
            waktu: transaksiTarik.waktu,
          })
          .from(transaksiTarik)
          .where(and(...tarikConds))
          .orderBy(desc(transaksiTarik.waktu))
          .limit(windowEnd)
      : Promise.resolve([]),
  ]);

  const merged = [
    ...setorRows.map((s) => ({ ...s, jenis: "SETOR" as const })),
    ...tarikRows.map((t) => ({ ...t, jenis: "TARIK" as const })),
  ]
    .sort((a, b) => b.waktu.getTime() - a.waktu.getTime())
    .slice(skip, windowEnd);

  // 6) Batch: detail setor + kategori + profil user
  const setorIds = merged.filter((x) => x.jenis === "SETOR").map((x) => (x as any).id_setor);
  const detailRows = setorIds.length
    ? await db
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
        .innerJoin(masterSampah, eq(masterSampah.id_barang, detailSetor.barang_id))
        .where(inArray(detailSetor.setor_id, setorIds))
    : [];

  const detailBySetor = new Map<string, typeof detailRows>();
  for (const d of detailRows) {
    const arr = detailBySetor.get(d.setor_id) ?? [];
    arr.push(d);
    detailBySetor.set(d.setor_id, arr);
  }

  const userIds = Array.from(
    new Set(merged.flatMap((x) => [x.nasabah_id, x.petugas_id]))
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

  // 7) Bentuk response
  const data = merged.map((x) => {
    const nasabah = userMap.get(x.nasabah_id);
    const petugas = userMap.get(x.petugas_id);
    if (x.jenis === "SETOR") {
      const items = (detailBySetor.get((x as any).id_setor) ?? []).map((d) => ({
        barang_id: d.barang_id,
        nama_barang_snapshot: d.nama_barang_snapshot,
        kategori_utama: d.kategori_utama,
        berat: d.berat,
        harga_deal: d.harga_deal,
        total_rp: d.total_rp,
        tipe_setoran: d.tipe_setoran,
      }));
      return {
        ...x,
        nasabah: nasabah ? { nama_lengkap: nasabah.nama_lengkap, nickname: nasabah.nickname } : null,
        petugas: petugas ? { nama_lengkap: petugas.nama_lengkap } : null,
        detail_items: items,
      };
    }
    return {
      ...x,
      nasabah: nasabah ? { nama_lengkap: nasabah.nama_lengkap, nickname: nasabah.nickname } : null,
      petugas: petugas ? { nama_lengkap: petugas.nama_lengkap } : null,
    };
  });

  return { data, total, page, limit };
}