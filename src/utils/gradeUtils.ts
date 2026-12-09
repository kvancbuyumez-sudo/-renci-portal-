import { Student } from '../types';

export const GRADE_LEVELS = [
  'Okul Öncesi',
  '1. Sınıf',
  '2. Sınıf',
  '3. Sınıf',
  '4. Sınıf',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf',
  'Lise Hazırlık',
  '9. Sınıf',
  '10. Sınıf',
  '11. Sınıf',
  '12. Sınıf'
];

export const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const ALL_PRESET_GRADES: string[] = [
  'Okul Öncesi - A',
  'Okul Öncesi - B',
  'Okul Öncesi - C',
  'Okul Öncesi - D',
  'Okul Öncesi - E',
  '1-A', '1-B', '1-C', '1-D', '1-E',
  '2-A', '2-B', '2-C', '2-D', '2-E',
  '3-A', '3-B', '3-C', '3-D', '3-E',
  '4-A', '4-B', '4-C', '4-D', '4-E',
  '5-A', '5-B', '5-C', '5-D', '5-E',
  '6-A', '6-B', '6-C', '6-D', '6-E',
  '7-A', '7-B', '7-C', '7-D', '7-E',
  '8-A', '8-B', '8-C', '8-D', '8-E',
  'Hazırlık - A', 'Hazırlık - B',
  '9-A', '9-B', '9-C', '9-D', '9-E',
  '10-A', '10-B', '10-C', '10-D', '10-E',
  '11-A', '11-B', '11-C', '11-D', '11-E',
  '12-A', '12-B', '12-C', '12-D', '12-E'
];

export function getGradeWeight(gradeStr: string): number {
  if (!gradeStr) return 999;
  const normalized = gradeStr.trim().toLowerCase();

  // Okul Öncesi / Anaokulu / Kreş / Minikler
  if (
    normalized.includes('öncesi') ||
    normalized.includes('anaokul') ||
    normalized.includes('kreş') ||
    normalized.includes('mini')
  ) {
    // Strip the prefix words to isolate the branch letter accurately
    const branchPart = normalized
      .replace(/okul\s*öncesi/gi, '')
      .replace(/anaokulu?/gi, '')
      .replace(/kreş/gi, '')
      .replace(/mini(kler)?/gi, '')
      .trim();

    // Look for isolated branch letter (A, B, C, Ç, D, E, F)
    const letterMatch = branchPart.match(/([a-zğüşıöç])/i);
    let sub = 0;
    if (letterMatch && letterMatch[1]) {
      const char = letterMatch[1].toUpperCase();
      // Map Turkish letters to ascending decimal index
      const order = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H'];
      const idx = order.indexOf(char);
      sub = (idx >= 0 ? idx + 1 : char.charCodeAt(0) - 64) * 0.01;
    }
    return 0 + sub;
  }

  if (normalized.includes('hazırlık') || normalized.includes('prep')) {
    return 8.5;
  }

  // Extract leading number (e.g. '1-A', '2/B', '10-C', '12 D')
  const match = normalized.match(/^(\d+)/) || normalized.match(/(\d+)/);
  if (match) {
    const num = parseInt(match[1], 10);
    let sub = 0;
    // Extract section letter from remaining text
    const remainder = normalized.replace(match[0], '').trim();
    const letterMatch = remainder.match(/([a-zğüşıöç])/i);
    if (letterMatch && letterMatch[1]) {
      const char = letterMatch[1].toUpperCase();
      const order = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H'];
      const idx = order.indexOf(char);
      sub = (idx >= 0 ? idx + 1 : char.charCodeAt(0) - 64) * 0.01;
    }
    return num + sub;
  }

  return 50;
}

/**
 * Sorts an array of grade / class names in natural educational order:
 * Okul Öncesi A, Okul Öncesi B ... 1-A, 1-B ... 8-B ... 12-E
 */
export function sortGradeList(grades: string[]): string[] {
  return [...grades].sort((a, b) => {
    const wA = getGradeWeight(a);
    const wB = getGradeWeight(b);
    if (wA !== wB) return wA - wB;
    return a.localeCompare(b, 'tr', { numeric: true, sensitivity: 'base' });
  });
}

function parseStudentNumber(numStr: string): number {
  if (!numStr) return 999999;
  const digits = numStr.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 999999;
}

export function sortStudents(
  students: Student[],
  sortBy:
    | 'grade-asc'
    | 'grade_asc'
    | 'grade-desc'
    | 'grade_desc'
    | 'number-asc'
    | 'num_asc'
    | 'number-desc'
    | 'num_desc'
    | 'name-asc'
    | 'name_asc'
    | 'name-desc'
    | 'name_desc' = 'grade-asc'
): Student[] {
  return [...students].sort((a, b) => {
    // Sınıf ve sınıf içinde numara sırası (Küçükten büyüğe)
    if (sortBy === 'grade-asc' || sortBy === 'grade_asc') {
      const weightA = getGradeWeight(a.grade);
      const weightB = getGradeWeight(b.grade);
      if (weightA !== weightB) {
        return weightA - weightB;
      }
      // Sınıf aynı ise: Sınıf içinde okul numarası sırasına göre
      const numA = parseStudentNumber(a.studentNumber);
      const numB = parseStudentNumber(b.studentNumber);
      if (numA !== numB) {
        return numA - numB;
      }
      const numCompare = a.studentNumber.localeCompare(b.studentNumber, 'tr', { numeric: true });
      if (numCompare !== 0) return numCompare;
      return a.fullName.localeCompare(b.fullName, 'tr');
    }

    if (sortBy === 'grade-desc' || sortBy === 'grade_desc') {
      const weightA = getGradeWeight(a.grade);
      const weightB = getGradeWeight(b.grade);
      if (weightA !== weightB) {
        return weightB - weightA;
      }
      const numA = parseStudentNumber(a.studentNumber);
      const numB = parseStudentNumber(b.studentNumber);
      if (numA !== numB) {
        return numA - numB;
      }
      return a.fullName.localeCompare(b.fullName, 'tr');
    }

    if (sortBy === 'number-asc' || sortBy === 'num_asc') {
      const numA = parseStudentNumber(a.studentNumber);
      const numB = parseStudentNumber(b.studentNumber);
      if (numA !== numB) return numA - numB;
      return a.studentNumber.localeCompare(b.studentNumber, 'tr', { numeric: true });
    }

    if (sortBy === 'number-desc' || sortBy === 'num_desc') {
      const numA = parseStudentNumber(a.studentNumber);
      const numB = parseStudentNumber(b.studentNumber);
      if (numA !== numB) return numB - numA;
      return b.studentNumber.localeCompare(a.studentNumber, 'tr', { numeric: true });
    }

    if (sortBy === 'name-asc' || sortBy === 'name_asc') {
      return a.fullName.localeCompare(b.fullName, 'tr');
    }

    if (sortBy === 'name-desc' || sortBy === 'name_desc') {
      return b.fullName.localeCompare(a.fullName, 'tr');
    }

    // Default fallback: Sınıf ve sınıf içinde numara sırası
    const weightA = getGradeWeight(a.grade);
    const weightB = getGradeWeight(b.grade);
    if (weightA !== weightB) return weightA - weightB;
    return parseStudentNumber(a.studentNumber) - parseStudentNumber(b.studentNumber);
  });
}
