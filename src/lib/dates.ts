import type { Lang } from '../i18n/ui';

const locales: Record<Lang, string> = { pl: 'pl-PL', en: 'en-GB' };

/** Formats "2023-09" as "wrz 2023" (pl) or "Sep 2023" (en). */
export function formatYearMonth(value: string, lang: Lang): string {
  const [year, month] = value.split('-').map(Number);
  if (year === undefined || month === undefined) {
    throw new Error(`Invalid year-month value: ${value}`);
  }
  return new Intl.DateTimeFormat(locales[lang], { month: 'short', year: 'numeric' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

export function formatRange(start: string, end: string | null, lang: Lang, present: string) {
  return `${formatYearMonth(start, lang)} – ${end === null ? present : formatYearMonth(end, lang)}`;
}
