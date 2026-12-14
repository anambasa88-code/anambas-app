const wibDateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function parseDbDate(dateInput: unknown): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return Number.isNaN(dateInput.getTime()) ? null : dateInput;
  }

  const raw = String(dateInput).trim();
  if (!raw) return null;

  const hasTimezone = /(Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  const normalized = hasTimezone ? raw : `${raw.replace(" ", "T")}Z`;

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatWaktuWIB(dateInput: unknown): string {
  const parsed = parseDbDate(dateInput);
  if (!parsed) return "-";
  return `${wibDateTimeFormatter.format(parsed).replace(/\./g, ":")} WIB`;
}

