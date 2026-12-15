export interface UnitBankSampahItem {
  id_unit: number;
  nama_unit: string;
  alamat_unit?: string | null;
  updated_at?: string;
}

export interface UnitBankSampahModalProps {
  isOpen: boolean;
  onClose: (shouldRefresh?: boolean) => void;
  editData?: UnitBankSampahItem | null;
}
