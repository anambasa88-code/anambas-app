"use client";

import { useMemo } from "react";
import {
  X,
  ShoppingCart,
  MessageSquare,
  Wallet,
  AlertTriangle,
  Save,
  Scale,
} from "lucide-react";
import CartItemRow from "./CartItemRow";

const formatRp = (num) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

export default function Cart({
  mode = "drawer",
  isOpen = false,
  onClose = () => {},
  cart,
  onRemoveItem,
  metodeBayar,
  onMetodeBayarChange,
  catatan,
  onCatatanChange,
  totalTransaksi,
  onCheckout,
  loading,
}) {
  const safeCart = Array.isArray(cart) ? cart : [];

  if (mode === "panel") {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <CartContent
          mode="panel"
          cart={safeCart}
          onRemoveItem={onRemoveItem}
          metodeBayar={metodeBayar}
          onMetodeBayarChange={onMetodeBayarChange}
          catatan={catatan}
          onCatatanChange={onCatatanChange}
          totalTransaksi={totalTransaksi}
          onCheckout={onCheckout}
          loading={loading}
        />
      </div>
    );
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs transition-opacity"
          onClick={onClose}
        />
      )}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 rounded-t-2xl shadow-xl transition-transform duration-300 ${
          isOpen ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="w-9 h-1 bg-slate-200 dark:bg-slate-700 rounded-full" />
        </div>
        <CartContent
          mode="drawer"
          onClose={onClose}
          cart={safeCart}
          onRemoveItem={onRemoveItem}
          metodeBayar={metodeBayar}
          onMetodeBayarChange={onMetodeBayarChange}
          catatan={catatan}
          onCatatanChange={onCatatanChange}
          totalTransaksi={totalTransaksi}
          onCheckout={onCheckout}
          loading={loading}
        />
      </div>
    </>
  );
}

function CartContent({
  mode,
  onClose,
  cart,
  onRemoveItem,
  metodeBayar,
  onMetodeBayarChange,
  catatan,
  onCatatanChange,
  totalTransaksi,
  onCheckout,
  loading,
}) {
  const totalBerat = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item?.berat || 0), 0),
    [cart]
  );

  return (
    <div className={`flex flex-col ${mode === "drawer" ? "max-h-[85vh]" : ""}`}>
      {/* Header Keranjang */}
      <div className="px-4 md:px-5 py-3.5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <ShoppingCart size={15} />
          </div>
          <div>
            <h3 className="text-[13px] font-bold text-slate-900 dark:text-white leading-tight">
              Keranjang Setoran
            </h3>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              {cart.length} jenis &middot;{" "}
              {totalBerat.toLocaleString("id-ID", {
                maximumFractionDigits: 2,
              })}{" "}
              kg
            </p>
          </div>
        </div>

        {mode === "drawer" && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Daftar Item Keranjang */}
      <div
        className={`overflow-y-auto flex-1 px-4 md:px-5 divide-y divide-slate-100 dark:divide-slate-800/80 ${
          mode === "panel" ? "max-h-60" : ""
        }`}
      >
        {cart.length === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-2.5">
              <ShoppingCart size={18} />
            </div>
            <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
              Keranjang masih kosong
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Pilih jenis sampah dari katalog untuk mulai menimbang.
            </p>
          </div>
        ) : (
          cart.map((item, idx) => (
            <CartItemRow
              key={`${item.barang_id}-${idx}`}
              item={item}
              onRemove={() => onRemoveItem(idx)}
            />
          ))
        )}
      </div>

      {/* Form Metode Bayar, Catatan & Ringkasan */}
      <div className="px-4 md:px-5 pb-5 pt-3.5 space-y-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/60 shrink-0">
        {/* Catatan Petugas */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <MessageSquare size={12} className="text-slate-400" />
            Catatan Petugas (Opsional)
          </label>
          <textarea
            value={catatan}
            onChange={(e) => onCatatanChange(e.target.value)}
            maxLength={250}
            placeholder="Contoh: Sampah bersih, sudah dipilah..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg px-3 py-2 text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 min-h-[48px] resize-none transition-all"
          />
        </div>

        {/* Metode Pembayaran */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Wallet size={12} className="text-slate-400" />
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-2 p-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 rounded-lg gap-1">
            {[
              {
                key: "TABUNG",
                label: "Tabung Saldo",
                sub: "Masuk rekening nasabah",
                activeClass:
                  "text-emerald-700 dark:text-emerald-400",
              },
              {
                key: "JUAL_LANGSUNG",
                label: "Jual Langsung",
                sub: "Dibayar tunai di tempat",
                activeClass:
                  "text-sky-700 dark:text-sky-400",
              },
            ].map((m) => {
              const isSelected = metodeBayar === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => onMetodeBayarChange(m.key)}
                  className={`py-2 px-2 rounded-md text-center transition-all duration-150 ${
                    isSelected
                      ? "bg-white dark:bg-slate-900 shadow-2xs border border-slate-200/80 dark:border-slate-700"
                      : "border border-transparent hover:bg-white/50 dark:hover:bg-slate-800"
                  }`}
                >
                  <p
                    className={`text-[11px] font-semibold ${
                      isSelected
                        ? m.activeClass
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {m.label}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {m.sub}
                  </p>
                </button>
              );
            })}
          </div>

          {metodeBayar === "JUAL_LANGSUNG" && (
            <div className="flex items-start gap-2 p-2.5 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg">
              <AlertTriangle
                size={13}
                className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
              />
              <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                Saldo nasabah{" "}
                <span className="font-semibold">tidak akan bertambah</span> di
                aplikasi karena dibayar tunai langsung.
              </p>
            </div>
          )}
        </div>

        {/* Ringkasan & Tombol Simpan */}
        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Scale size={12} /> Total Berat
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {totalBerat.toLocaleString("id-ID", {
                maximumFractionDigits: 2,
              })}{" "}
              kg
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
              Total Setoran
            </span>
            <span className="text-[18px] font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
              {formatRp(totalTransaksi)}
            </span>
          </div>

          <button
            type="button"
            onClick={onCheckout}
            disabled={cart.length === 0 || loading}
            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl text-[13px] font-semibold shadow-2xs transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Simpan Setoran</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}