CREATE TYPE "public"."JenisKelamin" AS ENUM('LAKI_LAKI', 'PEREMPUAN');--> statement-breakpoint
CREATE TYPE "public"."KategoriUtama" AS ENUM('PLASTIK', 'LOGAM', 'KERTAS', 'LAINNYA', 'CAMPURAN', 'PRESS');--> statement-breakpoint
CREATE TYPE "public"."MetodeBayar" AS ENUM('TABUNG', 'JUAL_LANGSUNG');--> statement-breakpoint
CREATE TYPE "public"."Peran" AS ENUM('ADMIN', 'PETUGAS', 'NASABAH');--> statement-breakpoint
CREATE TYPE "public"."StatusTarik" AS ENUM('PENDING', 'SUKSES', 'DITOLAK', 'DIBATALKAN');--> statement-breakpoint
CREATE TYPE "public"."TipeSetoran" AS ENUM('OCEAN_DEBRIS', 'COMMUNITY');--> statement-breakpoint
CREATE TABLE "detail_setor" (
	"id" serial PRIMARY KEY NOT NULL,
	"setor_id" varchar(30) NOT NULL,
	"barang_id" integer NOT NULL,
	"nama_barang_snapshot" varchar(100) NOT NULL,
	"berat" numeric(10, 2) NOT NULL,
	"harga_deal" numeric(15, 2) NOT NULL,
	"total_rp" numeric(15, 2) NOT NULL,
	"tipe_setoran" "TipeSetoran" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "harga_lokal_unit" (
	"id_harga_lokal" serial PRIMARY KEY NOT NULL,
	"barang_id" integer NOT NULL,
	"bank_sampah_id" integer NOT NULL,
	"harga_lokal" numeric(15, 2) NOT NULL,
	CONSTRAINT "harga_lokal_unit_barang_id_bank_sampah_id_key" UNIQUE("barang_id","bank_sampah_id")
);
--> statement-breakpoint
CREATE TABLE "history_harga" (
	"id_history" serial PRIMARY KEY NOT NULL,
	"barang_id" integer NOT NULL,
	"bank_sampah_id" integer,
	"harga_lama" numeric(15, 2) NOT NULL,
	"harga_baru" numeric(15, 2) NOT NULL,
	"diubah_oleh" integer NOT NULL,
	"waktu_perubahan" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "log_aktivitas" (
	"id_log" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"aksi" varchar(255) NOT NULL,
	"detail" text NOT NULL,
	"payload_json" json,
	"waktu" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "master_sampah" (
	"id_barang" serial PRIMARY KEY NOT NULL,
	"kategori_utama" "KategoriUtama" NOT NULL,
	"nama_barang" varchar(100) NOT NULL,
	"keterangan_pusat" text NOT NULL,
	"harga_pusat" numeric(15, 2) NOT NULL,
	"batas_atas" numeric(15, 2) NOT NULL,
	"batas_bawah" numeric(15, 2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saldo_adjustment" (
	"id_adjustment" varchar(50) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nasabah_id" integer NOT NULL,
	"petugas_id" integer NOT NULL,
	"bank_sampah_id" integer NOT NULL,
	"jenis_aksi" varchar(10) NOT NULL,
	"nominal" numeric(15, 2) NOT NULL,
	"saldo_lama" numeric(15, 2) NOT NULL,
	"saldo_baru" numeric(15, 2) NOT NULL,
	"alasan_edit" text NOT NULL,
	"waktu" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaksi_setor" (
	"id_setor" varchar(30) PRIMARY KEY NOT NULL,
	"nasabah_id" integer NOT NULL,
	"petugas_id" integer NOT NULL,
	"tipe_setoran" "TipeSetoran" NOT NULL,
	"metode_bayar" "MetodeBayar" DEFAULT 'TABUNG' NOT NULL,
	"total_rp" numeric(15, 2) NOT NULL,
	"is_cancelled" boolean DEFAULT false NOT NULL,
	"alasan_batal" text DEFAULT '' NOT NULL,
	"catatan_petugas" text NOT NULL,
	"waktu" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaksi_tarik" (
	"id_tarik" varchar(20) PRIMARY KEY NOT NULL,
	"nasabah_id" integer NOT NULL,
	"petugas_id" integer NOT NULL,
	"jumlah_tarik" numeric(15, 2) NOT NULL,
	"status" "StatusTarik" NOT NULL,
	"catatan_tarik" text,
	"alasan_batal" text DEFAULT '' NOT NULL,
	"waktu" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unit_bank_sampah" (
	"id_unit" serial PRIMARY KEY NOT NULL,
	"nama_unit" varchar(50) NOT NULL,
	"alamat_unit" text NOT NULL,
	CONSTRAINT "unit_bank_sampah_nama_unit_unique" UNIQUE("nama_unit")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id_user" serial PRIMARY KEY NOT NULL,
	"nickname" varchar(20) NOT NULL,
	"nama_lengkap" varchar(100) NOT NULL,
	"nik" varchar(16),
	"jenis_kelamin" "JenisKelamin" NOT NULL,
	"peran" "Peran" NOT NULL,
	"bank_sampah_id" integer,
	"desa" text,
	"alamat" text,
	"total_saldo" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"pin_hash" varchar(255) NOT NULL,
	"wrong_pin_count" integer DEFAULT 0 NOT NULL,
	"last_wrong_pin_time" timestamp,
	"is_blocked" boolean DEFAULT false NOT NULL,
	"must_change_pin" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"created_by" integer,
	CONSTRAINT "users_nickname_unique" UNIQUE("nickname"),
	CONSTRAINT "users_nik_unique" UNIQUE("nik")
);
--> statement-breakpoint
ALTER TABLE "detail_setor" ADD CONSTRAINT "detail_setor_setor_id_transaksi_setor_id_setor_fk" FOREIGN KEY ("setor_id") REFERENCES "public"."transaksi_setor"("id_setor") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detail_setor" ADD CONSTRAINT "detail_setor_barang_id_master_sampah_id_barang_fk" FOREIGN KEY ("barang_id") REFERENCES "public"."master_sampah"("id_barang") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_lokal_unit" ADD CONSTRAINT "harga_lokal_unit_barang_id_master_sampah_id_barang_fk" FOREIGN KEY ("barang_id") REFERENCES "public"."master_sampah"("id_barang") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_lokal_unit" ADD CONSTRAINT "harga_lokal_unit_bank_sampah_id_unit_bank_sampah_id_unit_fk" FOREIGN KEY ("bank_sampah_id") REFERENCES "public"."unit_bank_sampah"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_harga" ADD CONSTRAINT "history_harga_barang_id_master_sampah_id_barang_fk" FOREIGN KEY ("barang_id") REFERENCES "public"."master_sampah"("id_barang") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_harga" ADD CONSTRAINT "history_harga_bank_sampah_id_unit_bank_sampah_id_unit_fk" FOREIGN KEY ("bank_sampah_id") REFERENCES "public"."unit_bank_sampah"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_harga" ADD CONSTRAINT "history_harga_diubah_oleh_users_id_user_fk" FOREIGN KEY ("diubah_oleh") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "log_aktivitas" ADD CONSTRAINT "log_aktivitas_user_id_users_id_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saldo_adjustment" ADD CONSTRAINT "saldo_adjustment_nasabah_id_users_id_user_fk" FOREIGN KEY ("nasabah_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saldo_adjustment" ADD CONSTRAINT "saldo_adjustment_petugas_id_users_id_user_fk" FOREIGN KEY ("petugas_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_setor" ADD CONSTRAINT "transaksi_setor_nasabah_id_users_id_user_fk" FOREIGN KEY ("nasabah_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_setor" ADD CONSTRAINT "transaksi_setor_petugas_id_users_id_user_fk" FOREIGN KEY ("petugas_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_tarik" ADD CONSTRAINT "transaksi_tarik_nasabah_id_users_id_user_fk" FOREIGN KEY ("nasabah_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_tarik" ADD CONSTRAINT "transaksi_tarik_petugas_id_users_id_user_fk" FOREIGN KEY ("petugas_id") REFERENCES "public"."users"("id_user") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_bank_sampah_id_unit_bank_sampah_id_unit_fk" FOREIGN KEY ("bank_sampah_id") REFERENCES "public"."unit_bank_sampah"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "log_aktivitas_user_id_idx" ON "log_aktivitas" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "log_aktivitas_waktu_idx" ON "log_aktivitas" USING btree ("waktu");--> statement-breakpoint
CREATE INDEX "master_sampah_kategori_utama_idx" ON "master_sampah" USING btree ("kategori_utama");--> statement-breakpoint
CREATE INDEX "master_sampah_is_active_idx" ON "master_sampah" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "saldo_adjustment_nasabah_id_idx" ON "saldo_adjustment" USING btree ("nasabah_id");--> statement-breakpoint
CREATE INDEX "saldo_adjustment_petugas_id_idx" ON "saldo_adjustment" USING btree ("petugas_id");--> statement-breakpoint
CREATE INDEX "saldo_adjustment_bank_sampah_id_waktu_idx" ON "saldo_adjustment" USING btree ("bank_sampah_id","waktu");--> statement-breakpoint
CREATE INDEX "transaksi_setor_nasabah_id_idx" ON "transaksi_setor" USING btree ("nasabah_id");--> statement-breakpoint
CREATE INDEX "transaksi_setor_petugas_id_idx" ON "transaksi_setor" USING btree ("petugas_id");--> statement-breakpoint
CREATE INDEX "transaksi_setor_waktu_idx" ON "transaksi_setor" USING btree ("waktu");--> statement-breakpoint
CREATE INDEX "transaksi_tarik_nasabah_id_idx" ON "transaksi_tarik" USING btree ("nasabah_id");--> statement-breakpoint
CREATE INDEX "transaksi_tarik_status_idx" ON "transaksi_tarik" USING btree ("status");--> statement-breakpoint
CREATE INDEX "transaksi_tarik_petugas_id_waktu_idx" ON "transaksi_tarik" USING btree ("petugas_id","waktu");--> statement-breakpoint
CREATE INDEX "users_nickname_idx" ON "users" USING btree ("nickname");--> statement-breakpoint
CREATE INDEX "users_nik_idx" ON "users" USING btree ("nik");--> statement-breakpoint
CREATE INDEX "users_peran_idx" ON "users" USING btree ("peran");--> statement-breakpoint
CREATE INDEX "users_bank_sampah_id_idx" ON "users" USING btree ("bank_sampah_id");--> statement-breakpoint
CREATE INDEX "users_is_blocked_idx" ON "users" USING btree ("is_blocked");