/**
 * Turkish Case-Insensitive String Utilities
 * Solves Turkish I / ı and İ / i differences, diacritics (ş, ç, ğ, ö, ü)
 * and uppercase / lowercase differences across all operating systems and keyboards.
 */

export function foldTurkishAndAscii(str: string | undefined | null): string {
  if (!str) return '';
  return str
    .replace(/[İIıi]/g, 'i')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Şş]/g, 's')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function toTurkishLowerCase(str: string | undefined | null): string {
  if (!str) return '';
  return str
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLocaleLowerCase('tr-TR');
}

export function toTurkishUpperCase(str: string | undefined | null): string {
  if (!str) return '';
  return str
    .replace(/i/g, 'İ')
    .replace(/ı/g, 'I')
    .toLocaleUpperCase('tr-TR');
}

/**
 * Universal case-insensitive and diacritic-tolerant search matcher.
 * Matches regardless of uppercase/lowercase, Turkish 'I'/'İ'/'ı'/'i',
 * and ASCII transliterations (e.g. 'caglar' matches 'ÇAĞLAR', 'demir' matches 'DEMİR' or 'DEMIR').
 */
export function turkishIncludes(target: string | undefined | null, query: string | undefined | null): boolean {
  if (!target || !query) return false;
  const q = query.trim();
  if (!q) return true;

  // 1. Direct standard case-insensitive
  if (target.toLowerCase().includes(q.toLowerCase())) {
    return true;
  }

  // 2. Turkish locale case-insensitive
  const cleanTarget = toTurkishLowerCase(target);
  const cleanQuery = toTurkishLowerCase(q);
  if (cleanTarget.includes(cleanQuery)) {
    return true;
  }

  // 3. Folded (I/İ/ı/i, diacritics normalized)
  const foldedTarget = foldTurkishAndAscii(target);
  const foldedQuery = foldTurkishAndAscii(q);
  if (foldedTarget.includes(foldedQuery)) {
    return true;
  }

  return false;
}

/**
 * Normalizes phone strings by stripping all non-digits, and removes leading 90 or 0
 * to allow partial and flexible Turkish phone matching.
 * E.g. "+90 (532) 123 45 67", "05321234567", "532 123 4567" can all match query "532" or "12345".
 */
export function phoneMatches(targetPhone: string | undefined | null, query: string | undefined | null): boolean {
  if (!targetPhone || !query) return false;
  const qDigits = query.replace(/\D/g, '');
  if (!qDigits) {
    // If the query is not digits, also try a direct text match
    return turkishIncludes(targetPhone, query);
  }

  // If query is at least 3 digits, match digits-only
  const targetDigits = targetPhone.replace(/\D/g, '');
  if (!targetDigits) return false;

  // Direct substring check in target digits
  if (targetDigits.includes(qDigits)) {
    return true;
  }

  // Remove leading 90 or 0 for local comparison
  const normalize = (d: string) => {
    if (d.startsWith('90')) return d.slice(2);
    if (d.startsWith('0')) return d.slice(1);
    return d;
  };

  const normTarget = normalize(targetDigits);
  const normQuery = normalize(qDigits);

  if (normTarget && normQuery && normTarget.includes(normQuery)) {
    return true;
  }

  if (normTarget && qDigits && normTarget.includes(qDigits)) {
    return true;
  }

  return false;
}
