import type { LucideIcon } from "lucide-react";

export type UserRole = "NASABAH" | "PETUGAS" | "ADMIN";

export interface SidebarMenuItem {
  icon: LucideIcon;
  label: string;
  href: string;
}

export interface SidebarMenuGroup {
  group: string;
  items: SidebarMenuItem[];
}

export interface SidebarProfile {
  fullName?: string;
  role?: UserRole | string;
  unitName?: string;
}

export interface SidebarProps {
  isMobile?: boolean;
  onClose?: () => void;
  profile?: SidebarProfile;
}
