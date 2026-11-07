import { pgEnum } from "drizzle-orm/pg-core";

export const JENIS_KELAMIN_VALUES = [
    "LAKI_LAKI",
    "PEREMPUAN"
] as const;

export const PERAN_VALUES = [
    "ADMIN",
    "PETUGAS",
    "NASABAH"
] as const;


export const KATEGORI_UTAMA_VALUES = [
    "PLASTIK",
    "LOGAM",
    "KERTAS",
    "LAINNYA",
    "CAMPURAN",
    "PRESS",
] as const;

export const TIPE_SETORAN_VALUES = [
    "OCEAN_DEBRIS",
    "COMMUNITY"
] as const;

export const STATUS_TARIK_VALUES = [
    "PENDING",
    "SUKSES",
    "DITOLAK",
    "DIBATALKAN",
] as const;


export const METODE_BAYAR_VALUES = [
    "TABUNG",
    "JUAL_LANGSUNG"
] as const;

export const jenisKelaminEnum = pgEnum("JenisKelamin", JENIS_KELAMIN_VALUES);
export const peranEnum = pgEnum("Peran", PERAN_VALUES);
export const kategoriUtamaEnum = pgEnum("KategoriUtama", KATEGORI_UTAMA_VALUES);
export const tipeSetoranEnum = pgEnum("TipeSetoran", TIPE_SETORAN_VALUES);
export const statusTarikEnum = pgEnum("StatusTarik", STATUS_TARIK_VALUES);
export const metodeBayarEnum = pgEnum("MetodeBayar", METODE_BAYAR_VALUES);