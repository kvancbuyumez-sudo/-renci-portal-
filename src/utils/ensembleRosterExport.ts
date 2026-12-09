import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Ensemble, Student } from '../types';
import { loadAppSettings } from './storage';

// Safe Turkish characters transliteration for standard jsPDF fonts
export const trToEn = (text: string = ''): string => {
  return text
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C');
};

export interface EnsembleMemberRosterItem {
  index: number;
  id: string;
  studentNumber: string;
  fullName: string;
  grade: string;
  gender: string; // 'Kız' | 'Erkek' | '-'
  uniformSize: string; // 'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL' | '-'
  participation: 'Evet' | 'Hayır'; // Katılım Durumu
  level: string; // 'Başlangıç' | 'Orta' | 'İleri'
  role: string;
  parentName: string;
  parentPhone: string;
  studentPhone: string;
  attendanceSummary: string;
}

export type EnsembleExportColumnKey =
  | 'index'
  | 'studentNumber'
  | 'fullName'
  | 'grade'
  | 'participation'
  | 'gender'
  | 'uniformSize'
  | 'level'
  | 'role'
  | 'parentName'
  | 'parentPhone'
  | 'studentPhone'
  | 'attendanceSummary'
  | 'signature';

export interface EnsembleColumnConfig {
  key: EnsembleExportColumnKey;
  label: string;
  shortLabel?: string;
  defaultSelected: boolean;
  excelWidth: number;
  pdfWidth?: number;
  align?: 'left' | 'center' | 'right';
  bold?: boolean;
}

export const ALL_ROSTER_COLUMNS: EnsembleColumnConfig[] = [
  { key: 'index', label: 'Sıra No', shortLabel: 'No', defaultSelected: true, excelWidth: 8, pdfWidth: 10, align: 'center' },
  { key: 'studentNumber', label: 'Okul No', shortLabel: 'Okul No', defaultSelected: true, excelWidth: 12, pdfWidth: 16, align: 'center' },
  { key: 'fullName', label: 'Adı Soyadı', shortLabel: 'Adı Soyadı', defaultSelected: true, excelWidth: 26, pdfWidth: 42, align: 'left', bold: true },
  { key: 'grade', label: 'Sınıfı', shortLabel: 'Sınıf', defaultSelected: true, excelWidth: 12, pdfWidth: 18, align: 'center' },
  { key: 'participation', label: 'Katılım Durumu', shortLabel: 'Katılım', defaultSelected: true, excelWidth: 16, pdfWidth: 20, align: 'center', bold: true },
  { key: 'gender', label: 'Cinsiyet', shortLabel: 'Cinsiyet', defaultSelected: true, excelWidth: 12, pdfWidth: 18, align: 'center' },
  { key: 'uniformSize', label: 'Beden (Kostüm)', shortLabel: 'Beden', defaultSelected: true, excelWidth: 16, pdfWidth: 18, align: 'center', bold: true },
  { key: 'level', label: 'Topluluk Seviyesi', shortLabel: 'Seviye', defaultSelected: false, excelWidth: 18, pdfWidth: 22, align: 'center' },
  { key: 'role', label: 'Rol / Ses Grubu', shortLabel: 'Rol / Ses', defaultSelected: true, excelWidth: 24, pdfWidth: 36, align: 'left' },
  { key: 'parentName', label: 'Veli Adı Soyadı', shortLabel: 'Veli Adı', defaultSelected: true, excelWidth: 24, pdfWidth: 34, align: 'left' },
  { key: 'parentPhone', label: 'Veli Telefonu', shortLabel: 'Veli Tel', defaultSelected: true, excelWidth: 18, pdfWidth: 28, align: 'center' },
  { key: 'studentPhone', label: 'Öğrenci Telefonu', shortLabel: 'Öğr. Tel', defaultSelected: false, excelWidth: 18, pdfWidth: 28, align: 'center' },
  { key: 'attendanceSummary', label: 'Prova Devam Durumu', shortLabel: 'Devam', defaultSelected: false, excelWidth: 20, pdfWidth: 28, align: 'center' },
  { key: 'signature', label: 'İmza / Not Alanı', shortLabel: 'İmza / Not', defaultSelected: false, excelWidth: 22, pdfWidth: 32, align: 'center' }
];

export const ROSTER_PRESETS: { id: string; label: string; icon: string; keys: EnsembleExportColumnKey[] }[] = [
  {
    id: 'all',
    label: 'Tümü (Eksiksiz)',
    icon: '✨',
    keys: ['index', 'studentNumber', 'fullName', 'grade', 'participation', 'gender', 'uniformSize', 'role', 'parentName', 'parentPhone']
  },
  {
    id: 'name_grade',
    label: 'Sadece İsim & Sınıf',
    icon: '📝',
    keys: ['index', 'studentNumber', 'fullName', 'grade', 'participation']
  },
  {
    id: 'sizes',
    label: 'Beden & Kostüm Siparişi',
    icon: '👕',
    keys: ['index', 'fullName', 'grade', 'participation', 'gender', 'uniformSize']
  },
  {
    id: 'parents',
    label: 'Veli & İletişim',
    icon: '📞',
    keys: ['index', 'fullName', 'grade', 'participation', 'parentName', 'parentPhone', 'studentPhone']
  },
  {
    id: 'attendance',
    label: 'Katılım & Yoklama Çizelgesi',
    icon: '✍️',
    keys: ['index', 'studentNumber', 'fullName', 'grade', 'participation', 'role', 'signature']
  },
  {
    id: 'roles',
    label: 'Rol & Katılım',
    icon: '🎭',
    keys: ['index', 'fullName', 'grade', 'participation', 'role']
  }
];

export interface EnsembleRosterSummary {
  total: number;
  attendingCount: number;
  notAttendingCount: number;
  femaleCount: number;
  maleCount: number;
  unspecifiedGenderCount: number;
  sizeCounts: {
    XXS: number;
    XS: number;
    S: number;
    M: number;
    L: number;
    XL: number;
    unspecified: number;
  };
}

/**
 * Returns strictly valid, existing students belonging to this ensemble.
 */
export const getEnsembleMembers = (ensemble: Ensemble, students: Student[]): Student[] => {
  if (!ensemble || !students) return [];
  const memberSet = new Set(ensemble.studentIds || []);
  students.forEach((s) => {
    if (s.assignedEnsembleIds?.includes(ensemble.id)) {
      memberSet.add(s.id);
    }
  });
  return students.filter((s) => memberSet.has(s.id));
};

/**
 * Normalizes member records for an ensemble with their size, gender, role and level.
 */
export const getEnsembleRosterItems = (
  ensemble: Ensemble,
  students: Student[]
): { items: EnsembleMemberRosterItem[]; summary: EnsembleRosterSummary } => {
  const memberStudents = [...getEnsembleMembers(ensemble, students)];

  // Sort by Grade and Name
  memberStudents.sort((a, b) => {
    const gradeCompare = a.grade.localeCompare(b.grade, 'tr');
    if (gradeCompare !== 0) return gradeCompare;
    return a.fullName.localeCompare(b.fullName, 'tr');
  });

  const sizeCounts = {
    XXS: 0,
    XS: 0,
    S: 0,
    M: 0,
    L: 0,
    XL: 0,
    unspecified: 0
  };

  let femaleCount = 0;
  let maleCount = 0;
  let unspecifiedGenderCount = 0;
  let attendingCount = 0;
  let notAttendingCount = 0;

  const history = ensemble.attendanceHistory || [];

  const items: EnsembleMemberRosterItem[] = memberStudents.map((student, idx) => {
    // Participation (Evet / Hayır)
    const participation: 'Evet' | 'Hayır' =
      ensemble.studentParticipation?.[student.id] ||
      (ensemble.studentRoles?.[student.id] === 'Hayır' ? 'Hayır' : 'Evet');
    if (participation === 'Evet') attendingCount++;
    else notAttendingCount++;

    // Gender
    const gender = ensemble.studentGenders?.[student.id] || student.gender || '';
    if (gender === 'Kız') femaleCount++;
    else if (gender === 'Erkek') maleCount++;
    else unspecifiedGenderCount++;

    // Size
    const uniformSize = ensemble.studentSizes?.[student.id] || student.uniformSize || '';
    if (uniformSize === 'XXS') sizeCounts.XXS++;
    else if (uniformSize === 'XS') sizeCounts.XS++;
    else if (uniformSize === 'S') sizeCounts.S++;
    else if (uniformSize === 'M') sizeCounts.M++;
    else if (uniformSize === 'L') sizeCounts.L++;
    else if (uniformSize === 'XL') sizeCounts.XL++;
    else sizeCounts.unspecified++;

    // Level & Role
    const rawRole = ensemble.studentRoles?.[student.id] || '';
    let level = 'Orta';
    let role = rawRole;
    if (rawRole === 'Başlangıç' || rawRole === 'Orta' || rawRole === 'İleri') {
      level = rawRole;
    } else if (rawRole) {
      level = 'Orta';
    }

    // Attendance
    let attended = 0;
    let missed = 0;
    history.forEach((h) => {
      const st = h.records[student.id];
      if (st === 'geldi' || st === 'gec') attended++;
      if (st === 'gelmedi') missed++;
    });
    const attendanceSummary = history.length > 0 ? `${attended} Geldi / ${missed} Yok` : '-';

    const parentName = student.parentInfo.motherName || student.parentInfo.fatherName || '-';
    const parentPhone = student.parentInfo.motherPhone || student.parentInfo.fatherPhone || '-';

    return {
      index: idx + 1,
      id: student.id,
      studentNumber: student.studentNumber,
      fullName: student.fullName,
      grade: student.grade,
      gender: gender || '-',
      uniformSize: uniformSize || '-',
      participation,
      level,
      role: role || (ensemble.type === 'koro' ? 'Koro Üyesi' : 'Topluluk Üyesi'),
      parentName,
      parentPhone,
      studentPhone: student.studentPhone || '-',
      attendanceSummary
    };
  });

  const summary: EnsembleRosterSummary = {
    total: items.length,
    attendingCount,
    notAttendingCount,
    femaleCount,
    maleCount,
    unspecifiedGenderCount,
    sizeCounts
  };

  return { items, summary };
};

/**
 * Helper to calculate distribution summary from any list of items.
 */
export const calculateRosterSummary = (items: EnsembleMemberRosterItem[]): EnsembleRosterSummary => {
  const sizeCounts = {
    XXS: 0,
    XS: 0,
    S: 0,
    M: 0,
    L: 0,
    XL: 0,
    unspecified: 0
  };

  let femaleCount = 0;
  let maleCount = 0;
  let unspecifiedGenderCount = 0;
  let attendingCount = 0;
  let notAttendingCount = 0;

  items.forEach((m) => {
    if (m.participation === 'Evet') attendingCount++;
    else if (m.participation === 'Hayır') notAttendingCount++;

    if (m.gender === 'Kız') femaleCount++;
    else if (m.gender === 'Erkek') maleCount++;
    else unspecifiedGenderCount++;

    if (m.uniformSize === 'XXS') sizeCounts.XXS++;
    else if (m.uniformSize === 'XS') sizeCounts.XS++;
    else if (m.uniformSize === 'S') sizeCounts.S++;
    else if (m.uniformSize === 'M') sizeCounts.M++;
    else if (m.uniformSize === 'L') sizeCounts.L++;
    else if (m.uniformSize === 'XL') sizeCounts.XL++;
    else sizeCounts.unspecified++;
  });

  return {
    total: items.length,
    attendingCount,
    notAttendingCount,
    femaleCount,
    maleCount,
    unspecifiedGenderCount,
    sizeCounts
  };
};

/**
 * Exports Ensemble members to a rich Excel spreadsheet (.xlsx).
 * Supports passing custom filtered items and selected columns.
 */
export const exportEnsembleMembersExcel = (
  ensemble: Ensemble,
  students: Student[],
  schoolName: string = 'Özel Bilim & Sanat Koleji',
  customItems?: EnsembleMemberRosterItem[],
  selectedColumnKeys?: EnsembleExportColumnKey[]
) => {
  const defaultRes = getEnsembleRosterItems(ensemble, students);
  const items = customItems || defaultRes.items;
  const summary = customItems ? calculateRosterSummary(customItems) : defaultRes.summary;

  // Filter columns based on user selection
  const activeColumns =
    selectedColumnKeys && selectedColumnKeys.length > 0
      ? ALL_ROSTER_COLUMNS.filter((c) => selectedColumnKeys.includes(c.key))
      : ALL_ROSTER_COLUMNS.filter((c) => c.defaultSelected);

  // Sheet 1: Main Member List with chosen columns
  const memberData = items.map((m, idx) => {
    const row: Record<string, any> = {};
    activeColumns.forEach((col) => {
      switch (col.key) {
        case 'index':
          row[col.label] = idx + 1;
          break;
        case 'studentNumber':
          row[col.label] = m.studentNumber;
          break;
        case 'fullName':
          row[col.label] = m.fullName;
          break;
        case 'grade':
          row[col.label] = m.grade;
          break;
        case 'participation':
          row[col.label] = m.participation;
          break;
        case 'gender':
          row[col.label] = m.gender;
          break;
        case 'uniformSize':
          row[col.label] = m.uniformSize;
          break;
        case 'level':
          row[col.label] = m.level;
          break;
        case 'role':
          row[col.label] = m.role;
          break;
        case 'parentName':
          row[col.label] = m.parentName;
          break;
        case 'parentPhone':
          row[col.label] = m.parentPhone;
          break;
        case 'studentPhone':
          row[col.label] = m.studentPhone;
          break;
        case 'attendanceSummary':
          row[col.label] = m.attendanceSummary;
          break;
        case 'signature':
          row[col.label] = '';
          break;
      }
    });
    return row;
  });

  const wb = XLSX.utils.book_new();
  const wsMembers = XLSX.utils.json_to_sheet(memberData);

  wsMembers['!cols'] = activeColumns.map((c) => ({ wch: c.excelWidth }));
  XLSX.utils.book_append_sheet(wb, wsMembers, 'Üye Listesi');

  // Sheet 2: Beden & Cinsiyet Dağılım Özeti (Terzi ve İdare Sipariş Tablosu)
  const summaryData = [
    { 'Kategori': 'TOPLAM ÜYE SAYISI', 'Değer': summary.total, 'Açıklama': `${ensemble.name} listelenen öğrenci sayısı` },
    { 'Kategori': 'Kız Öğrenci Sayısı', 'Değer': summary.femaleCount, 'Açıklama': `%${summary.total ? Math.round((summary.femaleCount / summary.total) * 100) : 0}` },
    { 'Kategori': 'Erkek Öğrenci Sayısı', 'Değer': summary.maleCount, 'Açıklama': `%${summary.total ? Math.round((summary.maleCount / summary.total) * 100) : 0}` },
    { 'Kategori': 'Cinsiyet Belirtilmemiş', 'Değer': summary.unspecifiedGenderCount, 'Açıklama': '-' },
    { 'Kategori': '---', 'Değer': '---', 'Açıklama': '---' },
    { 'Kategori': 'BEDEN: XXS', 'Değer': summary.sizeCounts.XXS, 'Açıklama': 'Sipariş / Kostüm Adedi' },
    { 'Kategori': 'BEDEN: XS', 'Değer': summary.sizeCounts.XS, 'Açıklama': 'Sipariş / Kostüm Adedi' },
    { 'Kategori': 'BEDEN: S', 'Değer': summary.sizeCounts.S, 'Açıklama': 'Sipariş / Kostüm Adedi' },
    { 'Kategori': 'BEDEN: M', 'Değer': summary.sizeCounts.M, 'Açıklama': 'Sipariş / Kostüm Adedi' },
    { 'Kategori': 'BEDEN: L', 'Değer': summary.sizeCounts.L, 'Açıklama': 'Sipariş / Kostüm Adedi' },
    { 'Kategori': 'BEDEN: XL', 'Değer': summary.sizeCounts.XL, 'Açıklama': 'Sipariş / Kostüm Adedi' },
    { 'Kategori': 'Beden Belirtilmemiş', 'Değer': summary.sizeCounts.unspecified, 'Açıklama': 'Beden seçimi bekleyen' }
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  wsSummary['!cols'] = [
    { wch: 25 },
    { wch: 12 },
    { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Beden & Cinsiyet Özeti');

  // Clean filename
  const cleanName = ensemble.name.replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_-]/g, '_');
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${cleanName}_Uye_Listesi_${dateStr}.xlsx`);
};

/**
 * Generates and downloads a clean, professional PDF roster with custom column filtering.
 * Uses global AppSettings signatures for Teacher and Principal.
 */
export const exportEnsembleMembersPdf = (
  ensemble: Ensemble,
  students: Student[],
  schoolName: string = 'Özel Bilim & Sanat Koleji',
  teacherName?: string,
  customItems?: EnsembleMemberRosterItem[],
  selectedColumnKeys?: EnsembleExportColumnKey[]
) => {
  const settings = loadAppSettings();
  const defaultRes = getEnsembleRosterItems(ensemble, students);
  const items = customItems || defaultRes.items;
  const summary = customItems ? calculateRosterSummary(customItems) : defaultRes.summary;

  const activeColumns =
    selectedColumnKeys && selectedColumnKeys.length > 0
      ? ALL_ROSTER_COLUMNS.filter((c) => selectedColumnKeys.includes(c.key))
      : ALL_ROSTER_COLUMNS.filter((c) => c.defaultSelected);

  const schoolDisplayName = settings.schoolName || schoolName || 'Özel Bilim & Sanat Koleji';
  const teacherDisplayName = settings.teacherName || teacherName || 'Müzik Zümre Öğretmeni';
  const teacherDisplayTitle = settings.teacherTitle || 'Müzik Zümre Öğretmeni / Orkestra Şefi';
  const principalDisplayName = settings.principalName || 'Okul Müdürü';
  const principalDisplayTitle = settings.principalTitle || 'Okul Müdürü';

  // Use portrait if 5 or fewer columns, landscape if 6 or more
  const isPortrait = activeColumns.length <= 5;
  const doc = new jsPDF({
    orientation: isPortrait ? 'portrait' : 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  // 1. Header Bar
  doc.setFillColor(30, 58, 138); // Navy blue
  doc.rect(0, 0, pageWidth, 5, 'F');

  // 2. Title & School Name
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolDisplayName.toUpperCase()), 14, 14);

  doc.setFontSize(11);
  doc.setTextColor(37, 99, 235); // Blue 600
  doc.text(trToEn(`${ensemble.name.toUpperCase()} - UYE LISTESI`), 14, 20);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    trToEn(
      `Prova: ${ensemble.rehearsalDay || '-'} (${ensemble.rehearsalTime || '-'}) | Yer: ${ensemble.location || '-'} | Tarih: ${dateStr} | Toplam: ${items.length} Ogrenci`
    ),
    14,
    25
  );

  // 3. Optional Size/Gender Summary Box if Beden or Cinsiyet is selected
  const hasUniformSize = activeColumns.some((c) => c.key === 'uniformSize');
  let startTableY = 28;

  if (hasUniformSize) {
    const boxY = 28;
    const boxH = 9;
    doc.setFillColor(254, 243, 199);
    doc.roundedRect(14, boxY, pageWidth - 28, boxH, 1.5, 1.5, 'F');
    doc.setFontSize(7.5);
    doc.setTextColor(180, 83, 9);
    doc.text(
      trToEn(
        `BEDEN DAGILIMI:  XXS: ${summary.sizeCounts.XXS}   XS: ${summary.sizeCounts.XS}   S: ${summary.sizeCounts.S}   M: ${summary.sizeCounts.M}   L: ${summary.sizeCounts.L}   XL: ${summary.sizeCounts.XL}   (Kiz: ${summary.femaleCount}, Erkek: ${summary.maleCount})`
      ),
      17,
      boxY + 5.5
    );
    startTableY = 40;
  }

  // 4. Dynamic Table Columns & Body
  const head = [activeColumns.map((c) => trToEn(c.shortLabel || c.label))];
  const body = items.map((m, idx) => {
    return activeColumns.map((col) => {
      switch (col.key) {
        case 'index':
          return idx + 1;
        case 'studentNumber':
          return m.studentNumber;
        case 'fullName':
          return trToEn(m.fullName);
        case 'grade':
          return trToEn(m.grade);
        case 'participation':
          return trToEn(m.participation);
        case 'gender':
          return trToEn(m.gender);
        case 'uniformSize':
          return m.uniformSize;
        case 'level':
          return trToEn(m.level);
        case 'role':
          return trToEn(m.role);
        case 'parentName':
          return trToEn(m.parentName);
        case 'parentPhone':
          return m.parentPhone;
        case 'studentPhone':
          return m.studentPhone;
        case 'attendanceSummary':
          return trToEn(m.attendanceSummary);
        case 'signature':
          return '';
        default:
          return '';
      }
    });
  });

  const columnStyles: Record<number, any> = {};
  activeColumns.forEach((c, idx) => {
    columnStyles[idx] = {
      halign: c.align || 'left',
      fontStyle: c.bold ? 'bold' : 'normal'
    };
    if (c.pdfWidth && activeColumns.length >= 7) {
      columnStyles[idx].cellWidth = c.pdfWidth;
    }
  });

  autoTable(doc, {
    head,
    body,
    startY: startTableY,
    theme: 'grid',
    styles: {
      fontSize: activeColumns.length > 8 ? 7.5 : 8.5,
      cellPadding: 2,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      textColor: [30, 41, 59]
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left'
    },
    columnStyles,
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    margin: { left: 14, right: 14, bottom: 25 }
  });

  // 5. Signatures at bottom - strictly using configured AppSettings
  const finalY = (doc as any).lastAutoTable?.finalY || 165;
  const signY = Math.min(finalY + 12, doc.internal.pageSize.getHeight() - 18);

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);

  doc.text(trToEn(teacherDisplayName), 20, signY);
  doc.text(trToEn(teacherDisplayTitle), 20, signY + 4);
  doc.text(trToEn('Imza / Kase: .........................'), 20, signY + 9);

  doc.text(trToEn(principalDisplayName), pageWidth - 70, signY);
  doc.text(trToEn(principalDisplayTitle), pageWidth - 70, signY + 4);
  doc.text(trToEn('Onay / Muhur: .........................'), pageWidth - 70, signY + 9);

  const cleanName = ensemble.name.replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_-]/g, '_');
  doc.save(`${cleanName}_Uye_Listesi_${dateStr}.pdf`);
};

/**
 * Prepares formatted text for WhatsApp sharing with custom filtered items support.
 */
export const generateEnsembleWhatsAppShareText = (
  ensemble: Ensemble,
  students: Student[],
  schoolName: string = 'Özel Bilim & Sanat Koleji',
  customItems?: EnsembleMemberRosterItem[]
): string => {
  const defaultRes = getEnsembleRosterItems(ensemble, students);
  const items = customItems || defaultRes.items;
  const summary = customItems ? calculateRosterSummary(customItems) : defaultRes.summary;

  let text = `🎶 *${schoolName.toUpperCase()}*\n`;
  text += `👥 *${ensemble.name}* Üye, Beden & Cinsiyet Çizelgesi\n`;
  text += `📅 Prova: ${ensemble.rehearsalDay || '-'} (${ensemble.rehearsalTime || '-'}) | Yer: ${ensemble.location || '-'}\n\n`;

  text += `📊 *GENEL DAĞILIM:*\n`;
  text += `• Toplam Üye: ${summary.total} Öğrenci\n`;
  text += `• Katılım Durumu: ✅ ${summary.attendingCount} Katılıyor (Evet), ❌ ${summary.notAttendingCount} Katılmıyor (Hayır)\n`;
  text += `• Cinsiyet: ${summary.femaleCount} Kız, ${summary.maleCount} Erkek\n\n`;

  text += `👕 *KOSTÜM / BEDEN DAĞILIMI:*\n`;
  text += `• XXS: ${summary.sizeCounts.XXS} Adet\n`;
  text += `• XS: ${summary.sizeCounts.XS} Adet\n`;
  text += `• S: ${summary.sizeCounts.S} Adet\n`;
  text += `• M: ${summary.sizeCounts.M} Adet\n`;
  text += `• L: ${summary.sizeCounts.L} Adet\n`;
  text += `• XL: ${summary.sizeCounts.XL} Adet\n`;
  if (summary.sizeCounts.unspecified > 0) {
    text += `• Belirtilmemiş: ${summary.sizeCounts.unspecified} Adet\n`;
  }

  text += `\n📋 *ÖĞRENCİ LİSTESİ:*\n`;
  items.forEach((m, idx) => {
    text += `${idx + 1}. #${m.studentNumber} ${m.fullName} (${m.grade}) | Katılım: ${m.participation} | Cinsiyet: ${m.gender} | Beden: ${m.uniformSize} | Veli Tel: ${m.parentPhone}\n`;
  });

  return text;
};

/**
 * Prepares mailto URL for sending via email with custom filtered items support.
 */
export const generateEnsembleEmailShare = (
  ensemble: Ensemble,
  students: Student[],
  schoolName: string = 'Özel Bilim & Sanat Koleji',
  customItems?: EnsembleMemberRosterItem[]
): string => {
  const subject = encodeURIComponent(`${schoolName} - ${ensemble.name} Üye, Beden ve Cinsiyet Listesi`);
  const bodyText = generateEnsembleWhatsAppShareText(ensemble, students, schoolName, customItems);
  return `mailto:?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
};
