ALTER TABLE "harga_lokal_unit" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "master_sampah" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "saldo_adjustment" ADD COLUMN "client_tx_id" varchar(64);--> statement-breakpoint
ALTER TABLE "saldo_adjustment" ADD COLUMN "is_offline_sync" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "saldo_adjustment" ADD COLUMN "synced_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "transaksi_setor" ADD COLUMN "client_tx_id" varchar(64);--> statement-breakpoint
ALTER TABLE "transaksi_setor" ADD COLUMN "is_offline_sync" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "transaksi_setor" ADD COLUMN "synced_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "transaksi_tarik" ADD COLUMN "client_tx_id" varchar(64);--> statement-breakpoint
ALTER TABLE "transaksi_tarik" ADD COLUMN "is_offline_sync" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "transaksi_tarik" ADD COLUMN "synced_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "unit_bank_sampah" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE INDEX "detail_setor_setor_id_idx" ON "detail_setor" USING btree ("setor_id");--> statement-breakpoint
CREATE INDEX "detail_setor_barang_id_idx" ON "detail_setor" USING btree ("barang_id");--> statement-breakpoint
CREATE INDEX "harga_lokal_unit_bank_sampah_id_idx" ON "harga_lokal_unit" USING btree ("bank_sampah_id");--> statement-breakpoint
CREATE INDEX "harga_lokal_unit_updated_at_idx" ON "harga_lokal_unit" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "history_harga_barang_id_idx" ON "history_harga" USING btree ("barang_id");--> statement-breakpoint
CREATE INDEX "history_harga_bank_sampah_id_idx" ON "history_harga" USING btree ("bank_sampah_id");--> statement-breakpoint
CREATE INDEX "history_harga_waktu_perubahan_idx" ON "history_harga" USING btree ("waktu_perubahan");--> statement-breakpoint
CREATE INDEX "master_sampah_updated_at_idx" ON "master_sampah" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "saldo_adjustment_synced_at_idx" ON "saldo_adjustment" USING btree ("synced_at");--> statement-breakpoint
CREATE INDEX "transaksi_setor_synced_at_idx" ON "transaksi_setor" USING btree ("synced_at");--> statement-breakpoint
CREATE INDEX "transaksi_tarik_synced_at_idx" ON "transaksi_tarik" USING btree ("synced_at");--> statement-breakpoint
CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");--> statement-breakpoint
ALTER TABLE "saldo_adjustment" ADD CONSTRAINT "saldo_adjustment_client_tx_id_unique" UNIQUE("client_tx_id");--> statement-breakpoint
ALTER TABLE "transaksi_setor" ADD CONSTRAINT "transaksi_setor_client_tx_id_unique" UNIQUE("client_tx_id");--> statement-breakpoint
ALTER TABLE "transaksi_tarik" ADD CONSTRAINT "transaksi_tarik_client_tx_id_unique" UNIQUE("client_tx_id");