const ISO_DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const FR_DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/**
 * Formats an ISO date string ('YYYY-MM-DD' or ISO timestamp) as 'jj/mm/aaaa'.
 * Returns `fallback` when empty or missing.
 */
export function formatDateFr(
  value: string | null | undefined,
  fallback = '—'
): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return fallback;

  const isoMatch = trimmed.match(ISO_DATE_PREFIX_RE);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }

  if (FR_DATE_RE.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const yyyy = parsed.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  return trimmed;
}

/**
 * Progressively formats numeric keystrokes into 'jj/mm/aaaa'.
 */
export function maskFrenchDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Validates a complete 'jj/mm/aaaa' string against real calendar days
 * and converts it to canonical ISO 'YYYY-MM-DD'. Returns null if incomplete/invalid.
 */
export function parseFrenchDateToIso(displayValue: string): string | null {
  const match = displayValue.trim().match(FR_DATE_RE);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) {
    return null;
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
