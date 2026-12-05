"use client";

import { useState, useMemo } from "react";
import {
  Building2,
  Phone,
  User,
  MapPin,
  Search,
  ArrowUpRight,
  CheckCircle2,
  MessageCircle,
  Navigation,
  X,
  RotateCcw,
} from "lucide-react";

const BANKS_DATA = [
  {
    id: 1,
    name: "PDU KUALA MARAS",
    contact: "SYAIRUL",
    phone: "+62 821-7212-8384",
    address: "Kuala Maras",
    type: "PDU",
    status: "Aktif",
  },
  {
    id: 2,
    name: "PDU KIABU",
    contact: "RAZALI",
    phone: "+62 812-6733-1515",
    address: "Kiabu",
    type: "PDU",
    status: "Aktif",
  },
  {
    id: 3,
    name: "BANK SAMPAH TELAGA",
    contact: "HUSNI",
    phone: "+62 812-6163-9231",
    address: "Telaga",
    type: "Bank Sampah",
    status: "Aktif",
  },
  {
    id: 4,
    name: "BANK SAMPAH TELAGA KECIL",
    contact: "AGUS",
    phone: "+62 813-7803-5633",
    address: "Telaga Kecil",
    type: "Bank Sampah",
    status: "Aktif",
  },
  {
    id: 5,
    name: "BANK SAMPAH CANDI",
    contact: "GAYATRI / DINA",
    phone: "+62 821-7107-1588 / +62 823-6425-7306",
    address: "Candi",
    type: "Bank Sampah",
    status: "Aktif",
  },
  {
    id: 6,
    name: "BANK SAMPAH LANGIR",
    contact: "GAYATRI / AISYAH",
    phone: "+62 821-7107-1588 / +62 823-8993-9465",
    address: "Langir",
    type: "Bank Sampah",
    status: "Aktif",
  },
  {
    id: 7,
    name: "BANK SAMPAH PIASAN",
    contact: "IRWANTO",
    phone: "+62 812-6718-3055",
    address: "Piasan",
    type: "Bank Sampah",
    status: "Aktif",
  },
  {
    id: 8,
    name: "BANK SAMPAH LANDAK",
    contact: "RIO",
    phone: "+62 852-1182-5180",
    address: "Landak",
    type: "Bank Sampah",
    status: "Aktif",
  },
  {
    id: 9,
    name: "BANK SAMPAH KELILING PULAU MATAK",
    contact: "HENDRI",
    phone: "+62 852-6511-8877",
    address: "Pulau Matak",
    type: "Bank Sampah Keliling",
    status: "Aktif",
  },
  {
    id: 10,
    name: "BANK SAMPAH KELILING PULAU JEMAJA",
    contact: "HABIBI",
    phone: "+62 812-6842-9997",
    address: "Pulau Jemaja",
    type: "Bank Sampah Keliling",
    status: "Aktif",
  },
];

export default function KontakBankSampah() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedBankForModal, setSelectedBankForModal] = useState(null);

  const filteredBanks = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return BANKS_DATA.filter((bank) => {
      const matchesSearch =
        !query ||
        bank.name.toLowerCase().includes(query) ||
        bank.contact.toLowerCase().includes(query) ||
        bank.address.toLowerCase().includes(query);

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "pdu" && bank.type === "PDU") ||
        (activeFilter === "bank" && bank.type === "Bank Sampah") ||
        (activeFilter === "keliling" && bank.type === "Bank Sampah Keliling");

      return matchesSearch && matchesFilter;
    });
  }, [searchTerm, activeFilter]);

  const getTypeBadgeStyle = (type) => {
    if (type === "PDU") {
      return "bg-sky-50 text-sky-700 border-sky-200/80";
    }
    if (type === "Bank Sampah Keliling") {
      return "bg-amber-50 text-amber-700 border-amber-200/80";
    }
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
  };

  const parseContacts = (bank) => {
    const contacts = bank.contact.split(" / ");
    const phones = bank.phone.split(" / ");

    return contacts.map((name, index) => {
      const rawPhone = phones[index] ? phones[index].trim() : phones[0].trim();
      return {
        name: name.trim(),
        phone: rawPhone,
        cleanPhone: rawPhone.replace(/[^0-9]/g, ""),
      };
    });
  };

  const handleWaClick = (bank) => {
    const parsed = parseContacts(bank);
    if (parsed.length > 1) {
      setSelectedBankForModal({ ...bank, parsedContacts: parsed });
    } else {
      window.open(`https://wa.me/${parsed[0].cleanPhone}`, "_blank", "noopener,noreferrer");
    }
  };

  const filterOptions = [
    { key: "all", label: "Semua Unit", count: BANKS_DATA.length },
    { key: "pdu", label: "PDU", count: BANKS_DATA.filter((b) => b.type === "PDU").length },
    {
      key: "bank",
      label: "Bank Sampah",
      count: BANKS_DATA.filter((b) => b.type === "Bank Sampah").length,
    },
    {
      key: "keliling",
      label: "Unit Keliling",
      count: BANKS_DATA.filter((b) => b.type === "Bank Sampah Keliling").length,
    },
  ];

  const kpiStats = [
    { icon: Building2, label: "Total Unit Terdaftar", value: BANKS_DATA.length },
    {
      icon: CheckCircle2,
      label: "Unit Beroperasi",
      value: BANKS_DATA.filter((b) => b.status === "Aktif").length,
    },
    {
      icon: MapPin,
      label: "Lokasi Tetap",
      value: BANKS_DATA.filter((b) => b.type !== "Bank Sampah Keliling").length,
    },
    {
      icon: Navigation,
      label: "Layanan Keliling",
      value: BANKS_DATA.filter((b) => b.type === "Bank Sampah Keliling").length,
    },
  ];

  return (
    <section id="kontak-bank-sampah" className="py-20 sm:py-24 bg-slate-50/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 mb-3 shadow-2xs">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              Direktori Unit Layanan
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Jaringan & Kontak Bank Sampah
            </h2>
          </div>
          <p className="text-sm text-slate-500 max-w-md">
            Cari lokasi unit terdekat atau hubungi koordinator lapangan secara langsung melalui WhatsApp.
          </p>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {kpiStats.map((stat, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between"
            >
              <div>
                <div className="text-xs text-slate-500">{stat.label}</div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {stat.value}
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-600">
                <stat.icon className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar: Search + Category Filter */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 sm:p-4 shadow-2xs mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama unit, petugas, atau pulau/desa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {filterOptions.map((filter) => {
              const isSelected = activeFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setActiveFilter(filter.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span>{filter.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[11px] tabular-nums ${
                      isSelected
                        ? "bg-white/15 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Unit Grid */}
        {filteredBanks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBanks.map((bank) => {
              const isMultiContact = bank.contact.includes("/");

              return (
                <div
                  key={bank.id}
                  className="bg-white rounded-xl border border-slate-200/80 hover:border-slate-300 p-5 shadow-2xs transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Top Row: Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${getTypeBadgeStyle(
                          bank.type
                        )}`}
                      >
                        {bank.type}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {bank.status}
                      </span>
                    </div>

                    {/* Unit Title */}
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
                      {bank.name}
                    </h3>

                    {/* Metadata Rows */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2 text-xs sm:text-[13px] text-slate-600">
                      <div className="flex items-start gap-2.5">
                        <User className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="font-medium text-slate-800">{bank.contact}</span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Phone className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="tabular-nums break-all">{bank.phone}</span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span>{bank.address}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    type="button"
                    onClick={() => handleWaClick(bank)}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-emerald-600/20 bg-emerald-50/70 hover:bg-emerald-600 text-emerald-700 hover:text-white font-medium text-xs transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isMultiContact ? "Pilih Petugas WhatsApp" : "Hubungi via WhatsApp"}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-xl border border-slate-200/80 py-14 px-4 text-center shadow-2xs">
            <div className="w-11 h-11 mx-auto rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 mb-3">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Unit tidak ditemukan
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Tidak ada unit Bank Sampah yang cocok dengan kata kunci atau kategori yang dipilih.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setActiveFilter("all");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Atur Ulang Filter
            </button>
          </div>
        )}

        {/* Footer Counter */}
        {filteredBanks.length > 0 && (
          <div className="mt-6 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              Menampilkan <strong className="text-slate-800">{filteredBanks.length}</strong> dari{" "}
              <strong className="text-slate-800">{BANKS_DATA.length}</strong> unit terdaftar
            </span>
          </div>
        )}
      </div>

      {/* Modal Pemilihan Kontak Multi-Petugas */}
      {selectedBankForModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setSelectedBankForModal(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">
                  Pilih Kontak Petugas
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedBankForModal.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBankForModal(null)}
                aria-label="Tutup modal"
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mt-3 mb-4">
              Unit ini memiliki lebih dari satu koordinator aktif. Pilih petugas untuk memulai percakapan WhatsApp:
            </p>

            <div className="space-y-2.5">
              {selectedBankForModal.parsedContacts.map((contact, idx) => (
                <a
                  key={idx}
                  href={`https://wa.me/${contact.cleanPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSelectedBankForModal(null)}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {contact.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 text-xs sm:text-sm truncate">
                        {contact.name}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {contact.phone}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                    Chat
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelectedBankForModal(null)}
              className="mt-4 w-full py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium text-xs transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </section>
  );
}