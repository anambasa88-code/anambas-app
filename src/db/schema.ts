import { pgTable, serial, varchar, text, decimal, integer, boolean, timestamp, json, index, unique, } from "drizzle-orm/pg-core";
import { jenisKelaminEnum, peranEnum, kategoriUtamaEnum, tipeSetoranEnum, statusTarikEnum, metodeBayarEnum, } from "./enums";
import { relations, sql } from "drizzle-orm";

// Tables
export const unitBankSampah = pgTable("unit_bank_sampah", {
  id_unit: serial("id_unit").primaryKey(),
  nama_unit: varchar("nama_unit", { length: 50 }).notNull().unique(),
  alamat_unit: text("alamat_unit").notNull(),
  updated_at: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

export const users = pgTable(
  "users",
  {
    id_user: serial("id_user").primaryKey(),
    nickname: varchar("nickname", { length: 20 }).notNull().unique(),
    nama_lengkap: varchar("nama_lengkap", { length: 100 }).notNull(),
    nik: varchar("nik", { length: 16 }).unique(),
    jenis_kelamin: jenisKelaminEnum("jenis_kelamin").notNull(),
    peran: peranEnum("peran").notNull(),
    bank_sampah_id: integer("bank_sampah_id").references(
      () => unitBankSampah.id_unit
    ),
    desa: text("desa"),
    alamat: text("alamat"),
    total_saldo: decimal("total_saldo", { precision: 15, scale: 2 })
      .default("0.00")
      .notNull(),
    pin_hash: varchar("pin_hash", { length: 255 }).notNull(),
    wrong_pin_count: integer("wrong_pin_count").default(0).notNull(),
    last_wrong_pin_time: timestamp("last_wrong_pin_time", { mode: "date" }),
    is_blocked: boolean("is_blocked").default(false).notNull(),
    must_change_pin: boolean("must_change_pin").default(false).notNull(),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { mode: "date" })
      .defaultNow()
      .notNull(),
    updated_at: timestamp("updated_at", { mode: "date" })
      .defaultNow()
      .notNull(),
    created_by: integer("created_by"),
  },
  (table) => [
    index("users_nickname_idx").on(table.nickname),
    index("users_nik_idx").on(table.nik),
    index("users_peran_idx").on(table.peran),
    index("users_bank_sampah_id_idx").on(table.bank_sampah_id),
    index("users_is_blocked_idx").on(table.is_blocked),
    index("users_updated_at_idx").on(table.updated_at),
  ]
);

export const masterSampah = pgTable(
  "master_sampah",
  {
    id_barang: serial("id_barang").primaryKey(),
    kategori_utama: kategoriUtamaEnum("kategori_utama").notNull(),
    nama_barang: varchar("nama_barang", { length: 100 }).notNull(),
    keterangan_pusat: text("keterangan_pusat").notNull(),
    harga_pusat: decimal("harga_pusat", { precision: 15, scale: 2 }).notNull(),
    batas_atas: decimal("batas_atas", { precision: 15, scale: 2 }).notNull(),
    batas_bawah: decimal("batas_bawah", { precision: 15, scale: 2 }).notNull(),
    is_active: boolean("is_active").default(true).notNull(),
    updated_at: timestamp("updated_at", { mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("master_sampah_kategori_utama_idx").on(table.kategori_utama),
    index("master_sampah_is_active_idx").on(table.is_active),
    index("master_sampah_updated_at_idx").on(table.updated_at),
  ]
);

export const hargaLokalUnit = pgTable(
  "harga_lokal_unit",
  {
    id_harga_lokal: serial("id_harga_lokal").primaryKey(),
    barang_id: integer("barang_id")
      .notNull()
      .references(() => masterSampah.id_barang),
    bank_sampah_id: integer("bank_sampah_id")
      .notNull()
      .references(() => unitBankSampah.id_unit),
    harga_lokal: decimal("harga_lokal", { precision: 15, scale: 2 }).notNull(),
    updated_at: timestamp("updated_at", { mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("harga_lokal_unit_barang_id_bank_sampah_id_key").on(
      table.barang_id,
      table.bank_sampah_id
    ),
    index("harga_lokal_unit_bank_sampah_id_idx").on(table.bank_sampah_id),
    index("harga_lokal_unit_updated_at_idx").on(table.updated_at),
  ]
);

export const historyHarga = pgTable(
  "history_harga",
  {
    id_history: serial("id_history").primaryKey(),
    barang_id: integer("barang_id")
      .notNull()
      .references(() => masterSampah.id_barang),
    bank_sampah_id: integer("bank_sampah_id").references(
      () => unitBankSampah.id_unit
    ),
    harga_lama: decimal("harga_lama", { precision: 15, scale: 2 }).notNull(),
    harga_baru: decimal("harga_baru", { precision: 15, scale: 2 }).notNull(),
    diubah_oleh: integer("diubah_oleh")
      .notNull()
      .references(() => users.id_user),
    waktu_perubahan: timestamp("waktu_perubahan", { mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("history_harga_barang_id_idx").on(table.barang_id),
    index("history_harga_bank_sampah_id_idx").on(table.bank_sampah_id),
    index("history_harga_waktu_perubahan_idx").on(table.waktu_perubahan),
  ]
);

export const transaksiSetor = pgTable(
  "transaksi_setor",
  {
    id_setor: varchar("id_setor", { length: 30 }).primaryKey(),
    client_tx_id: varchar("client_tx_id", { length: 64 }).unique(),
    nasabah_id: integer("nasabah_id")
      .notNull()
      .references(() => users.id_user),
    petugas_id: integer("petugas_id")
      .notNull()
      .references(() => users.id_user),
    tipe_setoran: tipeSetoranEnum("tipe_setoran").notNull(),
    metode_bayar: metodeBayarEnum("metode_bayar")
      .default("TABUNG")
      .notNull(),
    total_rp: decimal("total_rp", { precision: 15, scale: 2 }).notNull(),
    is_cancelled: boolean("is_cancelled").default(false).notNull(),
    alasan_batal: text("alasan_batal").default("").notNull(),
    catatan_petugas: text("catatan_petugas").notNull(),
    is_offline_sync: boolean("is_offline_sync").default(false).notNull(),
    // Waktu aktual transaksi dibuat di perangkat lapangan (online maupun offline)
    waktu: timestamp("waktu", { mode: "date" }).defaultNow().notNull(),
    // Waktu transaksi masuk / tercatat di database server
    synced_at: timestamp("synced_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("transaksi_setor_nasabah_id_idx").on(table.nasabah_id),
    index("transaksi_setor_petugas_id_idx").on(table.petugas_id),
    index("transaksi_setor_waktu_idx").on(table.waktu),
    index("transaksi_setor_synced_at_idx").on(table.synced_at),
  ]
);

export const detailSetor = pgTable(
  "detail_setor",
  {
    id: serial("id").primaryKey(),
    setor_id: varchar("setor_id", { length: 30 })
      .notNull()
      .references(() => transaksiSetor.id_setor),
    barang_id: integer("barang_id")
      .notNull()
      .references(() => masterSampah.id_barang),
    nama_barang_snapshot: varchar("nama_barang_snapshot", {
      length: 100,
    }).notNull(),
    berat: decimal("berat", { precision: 10, scale: 2 }).notNull(),
    harga_deal: decimal("harga_deal", { precision: 15, scale: 2 }).notNull(),
    total_rp: decimal("total_rp", { precision: 15, scale: 2 }).notNull(),
    tipe_setoran: tipeSetoranEnum("tipe_setoran").notNull(),
  },
  (table) => [
    index("detail_setor_setor_id_idx").on(table.setor_id),
    index("detail_setor_barang_id_idx").on(table.barang_id),
  ]
);

export const transaksiTarik = pgTable(
  "transaksi_tarik",
  {
    id_tarik: varchar("id_tarik", { length: 20 }).primaryKey(),
    client_tx_id: varchar("client_tx_id", { length: 64 }).unique(),
    nasabah_id: integer("nasabah_id")
      .notNull()
      .references(() => users.id_user),
    petugas_id: integer("petugas_id")
      .notNull()
      .references(() => users.id_user),
    jumlah_tarik: decimal("jumlah_tarik", { precision: 15, scale: 2 }).notNull(),
    status: statusTarikEnum("status").notNull(),
    catatan_tarik: text("catatan_tarik"),
    alasan_batal: text("alasan_batal").default("").notNull(),
    is_offline_sync: boolean("is_offline_sync").default(false).notNull(),
    // Waktu aktual transaksi dibuat di perangkat lapangan (online maupun offline)
    waktu: timestamp("waktu", { mode: "date" }).defaultNow().notNull(),
    // Waktu transaksi masuk / tercatat di database server
    synced_at: timestamp("synced_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("transaksi_tarik_nasabah_id_idx").on(table.nasabah_id),
    index("transaksi_tarik_status_idx").on(table.status),
    index("transaksi_tarik_petugas_id_waktu_idx").on(
      table.petugas_id,
      table.waktu
    ),
    index("transaksi_tarik_synced_at_idx").on(table.synced_at),
  ]
);

export const logAktivitas = pgTable(
  "log_aktivitas",
  {
    id_log: serial("id_log").primaryKey(),
    user_id: integer("user_id")
      .notNull()
      .references(() => users.id_user),
    aksi: varchar("aksi", { length: 255 }).notNull(),
    detail: text("detail").notNull(),
    payload_json: json("payload_json"),
    waktu: timestamp("waktu", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("log_aktivitas_user_id_idx").on(table.user_id),
    index("log_aktivitas_waktu_idx").on(table.waktu),
  ]
);

export const saldoAdjustment = pgTable(
  "saldo_adjustment",
  {
    id_adjustment: varchar("id_adjustment", { length: 50 })
      .default(sql`gen_random_uuid()`)
      .primaryKey(),
    client_tx_id: varchar("client_tx_id", { length: 64 }).unique(),
    nasabah_id: integer("nasabah_id")
      .notNull()
      .references(() => users.id_user),
    petugas_id: integer("petugas_id")
      .notNull()
      .references(() => users.id_user),
    bank_sampah_id: integer("bank_sampah_id").notNull(),
    jenis_aksi: varchar("jenis_aksi", { length: 10 }).notNull(),
    nominal: decimal("nominal", { precision: 15, scale: 2 }).notNull(),
    saldo_lama: decimal("saldo_lama", { precision: 15, scale: 2 }).notNull(),
    saldo_baru: decimal("saldo_baru", { precision: 15, scale: 2 }).notNull(),
    alasan_edit: text("alasan_edit").notNull(),
    is_offline_sync: boolean("is_offline_sync").default(false).notNull(),
    // Waktu aktual adjustment dibuat di perangkat lapangan
    waktu: timestamp("waktu", { mode: "date" }).defaultNow().notNull(),
    // Waktu adjustment masuk / tercatat di database server
    synced_at: timestamp("synced_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("saldo_adjustment_nasabah_id_idx").on(table.nasabah_id),
    index("saldo_adjustment_petugas_id_idx").on(table.petugas_id),
    index("saldo_adjustment_bank_sampah_id_waktu_idx").on(
      table.bank_sampah_id,
      table.waktu
    ),
    index("saldo_adjustment_synced_at_idx").on(table.synced_at),
  ]
);

// Relations
export const unitBankSampahRelations = relations(
  unitBankSampah,
  ({ many }) => ({
    hargaLokalUnit: many(hargaLokalUnit),
    historyHarga: many(historyHarga),
    users: many(users),
  })
);

export const usersRelations = relations(users, ({ one, many }) => ({
  unit: one(unitBankSampah, {
    fields: [users.bank_sampah_id],
    references: [unitBankSampah.id_unit],
  }),
  historyHargaPerubah: many(historyHarga, { relationName: "EditorHarga" }),
  logAktivitas: many(logAktivitas),
  transaksiSetorNasabah: many(transaksiSetor, { relationName: "SetorNasabah" }),
  transaksiSetorPetugas: many(transaksiSetor, { relationName: "SetorPetugas" }),
  transaksiTarikNasabah: many(transaksiTarik, { relationName: "TarikNasabah" }),
  transaksiTarikPetugas: many(transaksiTarik, { relationName: "TarikPetugas" }),
  adjustmentsDiterima: many(saldoAdjustment, {
    relationName: "NasabahAdjustments",
  }),
  adjustmentsDibuat: many(saldoAdjustment, {
    relationName: "PetugasAdjustments",
  }),
}));

export const masterSampahRelations = relations(masterSampah, ({ many }) => ({
  detailSetor: many(detailSetor),
  hargaLokalUnit: many(hargaLokalUnit),
  historyHarga: many(historyHarga),
}));

export const hargaLokalUnitRelations = relations(hargaLokalUnit, ({ one }) => ({
  unit: one(unitBankSampah, {
    fields: [hargaLokalUnit.bank_sampah_id],
    references: [unitBankSampah.id_unit],
  }),
  barang: one(masterSampah, {
    fields: [hargaLokalUnit.barang_id],
    references: [masterSampah.id_barang],
  }),
}));

export const historyHargaRelations = relations(historyHarga, ({ one }) => ({
  unit: one(unitBankSampah, {
    fields: [historyHarga.bank_sampah_id],
    references: [unitBankSampah.id_unit],
  }),
  barang: one(masterSampah, {
    fields: [historyHarga.barang_id],
    references: [masterSampah.id_barang],
  }),
  editor: one(users, {
    fields: [historyHarga.diubah_oleh],
    references: [users.id_user],
    relationName: "EditorHarga",
  }),
}));

export const transaksiSetorRelations = relations(
  transaksiSetor,
  ({ one, many }) => ({
    nasabah: one(users, {
      fields: [transaksiSetor.nasabah_id],
      references: [users.id_user],
      relationName: "SetorNasabah",
    }),
    petugas: one(users, {
      fields: [transaksiSetor.petugas_id],
      references: [users.id_user],
      relationName: "SetorPetugas",
    }),
    detailItems: many(detailSetor),
  })
);

export const detailSetorRelations = relations(detailSetor, ({ one }) => ({
  barang: one(masterSampah, {
    fields: [detailSetor.barang_id],
    references: [masterSampah.id_barang],
  }),
  transaksi: one(transaksiSetor, {
    fields: [detailSetor.setor_id],
    references: [transaksiSetor.id_setor],
  }),
}));

export const transaksiTarikRelations = relations(transaksiTarik, ({ one }) => ({
  nasabah: one(users, {
    fields: [transaksiTarik.nasabah_id],
    references: [users.id_user],
    relationName: "TarikNasabah",
  }),
  petugas: one(users, {
    fields: [transaksiTarik.petugas_id],
    references: [users.id_user],
    relationName: "TarikPetugas",
  }),
}));

export const logAktivitasRelations = relations(logAktivitas, ({ one }) => ({
  user: one(users, {
    fields: [logAktivitas.user_id],
    references: [users.id_user],
  }),
}));

export const saldoAdjustmentRelations = relations(
  saldoAdjustment,
  ({ one }) => ({
    nasabah: one(users, {
      fields: [saldoAdjustment.nasabah_id],
      references: [users.id_user],
      relationName: "NasabahAdjustments",
    }),
    petugas: one(users, {
      fields: [saldoAdjustment.petugas_id],
      references: [users.id_user],
      relationName: "PetugasAdjustments",
    }),
  })
);

export {
  jenisKelaminEnum,
  peranEnum,
  kategoriUtamaEnum,
  tipeSetoranEnum,
  statusTarikEnum,
  metodeBayarEnum,
  JENIS_KELAMIN_VALUES,
  PERAN_VALUES,
  KATEGORI_UTAMA_VALUES,
  TIPE_SETORAN_VALUES,
  STATUS_TARIK_VALUES,
  METODE_BAYAR_VALUES,
} from "./enums";
