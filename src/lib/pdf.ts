import type { Lang } from '../i18n/ui';

/** Public path of the generated CV PDF (see CLAUDE.md, section 4). */
export function pdfPath(lang: Lang): string {
  return `/cv/Nela_Wieder_CV_${lang.toUpperCase()}.pdf`;
}
