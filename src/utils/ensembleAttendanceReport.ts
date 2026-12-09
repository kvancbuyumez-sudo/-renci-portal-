import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { AttendanceStatus, Ensemble, EnsembleAttendanceRecord, Student } from '../types';
import { loadAppSettings } from './storage';
import { trToEn } from './ensembleRosterExport';

export type AttendanceReportFilter = 'all' | 'present' | 'absent' | 'excused';
export type AttendanceReportScope = 'overall' | string;

export interface SingleRecordReportRow {
  index: number;
  studentId: string;
  studentNumber: string;
  fullName: string;
  grade: string;
  role: string;
  status: AttendanceStatus | 'belirsiz';
  statusLabel: string;
  isPresent: boolean;
  isAbsent: boolean;
  isExcused: boolean;
  note: string;
  parentName: string;
  parentPhone: string;
}

export interface OverallAttendanceReportRow {
  index: number;
  studentId: string;
  studentNumber: string;
  fullName: string;
  grade: string;
  role: string;
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  attendanceRate: number;
  presentDates: string;
  absentDates: string;
  excusedDates: string;
  parentName: string;
  parentPhone: string;
}

export function getStatusLabel(status?: AttendanceStatus | 'belirsiz'): string {
  switch (status) {
    case 'geldi':
      return 'Geldi';
    case 'gec':
      return 'Geç Katıldı';
    case 'gelmedi':
      return 'Gelmedi';
    case 'izinli':
      return 'İzinli';
    case 'raporlu':
      return 'Raporlu';
    default:
      return 'Belirtilmedi';
  }
}

export function getActiveEnsembleParticipants(ensemble: Ensemble, students: Student[]): Student[] {
  const memberSet = new Set(ensemble.studentIds || []);
  students.forEach((s) => {
    if (s.assignedEnsembleIds?.includes(ensemble.id)) {
      memberSet.add(s.id);
    }
  });

  return students
    .filter((s) => {
      if (!memberSet.has(s.id)) return false;
      const part =
        ensemble.studentParticipation?.[s.id] ||
        (ensemble.studentRoles?.[s.id] === 'Hayır' ? 'Hayır' : 'Evet');
      return part !== 'Hayır';
    })
    .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'tr'));
}

/**
 * Builds filtered rows for a single attendance record date.
 */
export function buildSingleRecordAttendanceRows(
  ensemble: Ensemble,
  students: Student[],
  record: EnsembleAttendanceRecord,
  filter: AttendanceReportFilter = 'all',
  gradeFilter: string = 'all',
  searchQuery: string = ''
): SingleRecordReportRow[] {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const activeMembers = getActiveEnsembleParticipants(ensemble, students);

  // Include active members plus any student explicitly present in record.records
  const orderedIds = new Set<string>(activeMembers.map((s) => s.id));
  Object.keys(record.records || {}).forEach((id) => {
    const part =
      ensemble.studentParticipation?.[id] ||
      (ensemble.studentRoles?.[id] === 'Hayır' ? 'Hayır' : 'Evet');
    if (part !== 'Hayır') {
      orderedIds.add(id);
    }
  });

  const q = searchQuery.trim().toLocaleLowerCase('tr');

  const rawRows: SingleRecordReportRow[] = [];
  Array.from(orderedIds).forEach((stdId) => {
    const std = studentMap.get(stdId);
    const status: AttendanceStatus | 'belirsiz' = record.records?.[stdId] || 'belirsiz';
    const isPresent = status === 'geldi' || status === 'gec';
    const isAbsent = status === 'gelmedi';
    const isExcused = status === 'izinli' || status === 'raporlu';

    const grade = std?.grade || '-';
    if (gradeFilter !== 'all' && grade !== gradeFilter) return;

    const fullName = std?.fullName || 'Öğrenci';
    const studentNumber = std?.studentNumber || '-';

    if (q) {
      const matchesName = fullName.toLocaleLowerCase('tr').includes(q);
      const matchesNum = studentNumber.toLowerCase().includes(q);
      if (!matchesName && !matchesNum) return;
    }

    if (filter === 'present' && !isPresent) return;
    if (filter === 'absent' && !isAbsent) return;
    if (filter === 'excused' && !isExcused) return;

    rawRows.push({
      index: 0,
      studentId: stdId,
      studentNumber,
      fullName,
      grade,
      role:
        ensemble.studentRoles?.[stdId] && ensemble.studentRoles[stdId] !== 'Hayır'
          ? ensemble.studentRoles[stdId]
          : std?.instrumentInfo?.instrumentName || 'Üye',
      status,
      statusLabel: getStatusLabel(status),
      isPresent,
      isAbsent,
      isExcused,
      note: record.notes?.[stdId] || '',
      parentName:
        std?.parentInfo?.motherName ||
        std?.parentInfo?.fatherName ||
        '-',
      parentPhone:
        std?.parentInfo?.motherPhone ||
        std?.parentInfo?.fatherPhone ||
        '-'
    });
  });

  rawRows.sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
  return rawRows.map((row, idx) => ({ ...row, index: idx + 1 }));
}

/**
 * Builds aggregated overall attendance rows across all sessions of an ensemble.
 */
export function buildOverallAttendanceRows(
  ensemble: Ensemble,
  students: Student[],
  filter: AttendanceReportFilter = 'all',
  gradeFilter: string = 'all',
  searchQuery: string = ''
): OverallAttendanceReportRow[] {
  const activeMembers = getActiveEnsembleParticipants(ensemble, students);
  const history = [...(ensemble.attendanceHistory || [])].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const q = searchQuery.trim().toLocaleLowerCase('tr');

  const rawRows: OverallAttendanceReportRow[] = [];

  activeMembers.forEach((std) => {
    const grade = std.grade || '-';
    if (gradeFilter !== 'all' && grade !== gradeFilter) return;

    if (q) {
      const matchesName = (std.fullName || '').toLocaleLowerCase('tr').includes(q);
      const matchesNum = (std.studentNumber || '').toLowerCase().includes(q);
      if (!matchesName && !matchesNum) return;
    }

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    const presentDates: string[] = [];
    const absentDates: string[] = [];
    const excusedDates: string[] = [];

    history.forEach((rec) => {
      const st = rec.records?.[std.id];
      const parts = rec.date.split('-');
      const shortDate = parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : rec.date;
      if (st === 'geldi') {
        presentCount++;
        presentDates.push(shortDate);
      } else if (st === 'gec') {
        presentCount++;
        lateCount++;
        presentDates.push(`${shortDate} (Geç)`);
      } else if (st === 'gelmedi') {
        absentCount++;
        absentDates.push(shortDate);
      } else if (st === 'izinli' || st === 'raporlu') {
        excusedCount++;
        excusedDates.push(`${shortDate} (${st === 'raporlu' ? 'Raporlu' : 'İzinli'})`);
      }
    });

    if (filter === 'present' && presentCount === 0) return;
    if (filter === 'absent' && absentCount === 0) return;
    if (filter === 'excused' && excusedCount === 0) return;

    const totalSessions = history.length;
    const attendanceRate =
      totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 100;

    rawRows.push({
      index: 0,
      studentId: std.id,
      studentNumber: std.studentNumber || '-',
      fullName: std.fullName || 'Öğrenci',
      grade,
      role:
        ensemble.studentRoles?.[std.id] && ensemble.studentRoles[std.id] !== 'Hayır'
          ? ensemble.studentRoles[std.id]
          : std.instrumentInfo?.instrumentName || 'Üye',
      totalSessions,
      presentCount,
      lateCount,
      absentCount,
      excusedCount,
      attendanceRate,
      presentDates: presentDates.length > 0 ? presentDates.join(', ') : '-',
      absentDates: absentDates.length > 0 ? absentDates.join(', ') : '-',
      excusedDates: excusedDates.length > 0 ? excusedDates.join(', ') : '-',
      parentName:
        std.parentInfo?.motherName ||
        std.parentInfo?.fatherName ||
        '-',
      parentPhone:
        std.parentInfo?.motherPhone ||
        std.parentInfo?.fatherPhone ||
        '-'
    });
  });

  if (filter === 'absent') {
    rawRows.sort((a, b) => b.absentCount - a.absentCount || a.fullName.localeCompare(b.fullName, 'tr'));
  } else if (filter === 'present') {
    rawRows.sort((a, b) => b.presentCount - a.presentCount || a.fullName.localeCompare(b.fullName, 'tr'));
  } else {
    rawRows.sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
  }

  return rawRows.map((row, idx) => ({ ...row, index: idx + 1 }));
}

function getFilterTitleTr(filter: AttendanceReportFilter): string {
  switch (filter) {
    case 'present':
      return 'Derse Gelenler (Katılanlar)';
    case 'absent':
      return 'Derse Gelmeyenler (Devamsızlar)';
    case 'excused':
      return 'İzinli & Raporlu Öğrenciler';
    default:
      return 'Gelenler ve Gelmeyenler (Tüm Liste)';
  }
}

function sanitizeFilePart(text: string): string {
  return (text || 'rapor')
    .replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_-]/g, '_')
    .replace(/_+/g, '_');
}

export interface AttendanceExportParams {
  ensemble: Ensemble;
  students: Student[];
  schoolName?: string;
  scope: AttendanceReportScope;
  filter: AttendanceReportFilter;
  gradeFilter?: string;
  searchQuery?: string;
}

/**
 * Exports either a single-date or overall attendance report (Gelenler / Gelmeyenler) as Excel (.xlsx).
 */
export function exportAttendanceReportExcel({
  ensemble,
  students,
  schoolName = 'Özel Bilim & Sanat Koleji',
  scope,
  filter,
  gradeFilter = 'all',
  searchQuery = ''
}: AttendanceExportParams) {
  const wb = XLSX.utils.book_new();
  const cleanEnsemble = sanitizeFilePart(ensemble.name);
  const filterSlug =
    filter === 'present'
      ? 'Gelenler'
      : filter === 'absent'
      ? 'Gelmeyenler'
      : filter === 'excused'
      ? 'Izinliler'
      : 'Gelen_ve_Gelmeyenler';

  const record =
    scope !== 'overall'
      ? (ensemble.attendanceHistory || []).find((r) => r.id === scope)
      : undefined;

  if (record) {
    // Single rehearsal date export
    const rows = buildSingleRecordAttendanceRows(
      ensemble,
      students,
      record,
      filter,
      gradeFilter,
      searchQuery
    );

    const mapToExcelRow = (r: SingleRecordReportRow) => ({
      'Sıra No': r.index,
      'Okul No': r.studentNumber,
      'Öğrenci Adı Soyadı': r.fullName,
      'Sınıf': r.grade,
      'Rol / Enstrüman': r.role,
      'Yoklama Durumu': r.statusLabel,
      'Öğretmen Notu': r.note || '-',
      'Veli Adı Soyadı': r.parentName,
      'Veli Telefon': r.parentPhone
    });

    const mainSheetTitle =
      filter === 'present'
        ? 'Gelenler'
        : filter === 'absent'
        ? 'Gelmeyenler'
        : filter === 'excused'
        ? 'İzinli & Raporlu'
        : 'Tüm Yoklama';

    const mainRows = rows.map(mapToExcelRow);
    const wsMain = XLSX.utils.json_to_sheet(
      mainRows.length > 0
        ? mainRows
        : [{ 'Bilgi': 'Seçilen filtreye uygun kayıt bulunamadı.' }]
    );
    wsMain['!cols'] = [
      { wch: 8 },
      { wch: 10 },
      { wch: 28 },
      { wch: 10 },
      { wch: 20 },
      { wch: 16 },
      { wch: 26 },
      { wch: 24 },
      { wch: 18 }
    ];
    XLSX.utils.book_append_sheet(wb, wsMain, mainSheetTitle);

    // If 'all' filter, also append separate dedicated sheets for Gelenler & Gelmeyenler
    if (filter === 'all') {
      const presentRows = rows
        .filter((r) => r.isPresent)
        .map((r, i) => mapToExcelRow({ ...r, index: i + 1 }));
      const absentRows = rows
        .filter((r) => r.isAbsent)
        .map((r, i) => mapToExcelRow({ ...r, index: i + 1 }));
      const excusedRows = rows
        .filter((r) => r.isExcused)
        .map((r, i) => mapToExcelRow({ ...r, index: i + 1 }));

      const wsPresent = XLSX.utils.json_to_sheet(
        presentRows.length > 0 ? presentRows : [{ 'Bilgi': 'Gelen öğrenci kaydı yok.' }]
      );
      wsPresent['!cols'] = wsMain['!cols'];
      XLSX.utils.book_append_sheet(wb, wsPresent, 'Gelenler');

      const wsAbsent = XLSX.utils.json_to_sheet(
        absentRows.length > 0 ? absentRows : [{ 'Bilgi': 'Gelmeyen (devamsız) öğrenci yok.' }]
      );
      wsAbsent['!cols'] = wsMain['!cols'];
      XLSX.utils.book_append_sheet(wb, wsAbsent, 'Gelmeyenler');

      if (excusedRows.length > 0) {
        const wsExcused = XLSX.utils.json_to_sheet(excusedRows);
        wsExcused['!cols'] = wsMain['!cols'];
        XLSX.utils.book_append_sheet(wb, wsExcused, 'İzinli_Raporlu');
      }
    }

    // Summary Sheet
    const allRowsForSummary = buildSingleRecordAttendanceRows(
      ensemble,
      students,
      record,
      'all',
      gradeFilter,
      searchQuery
    );
    const total = allRowsForSummary.length;
    const pCount = allRowsForSummary.filter((r) => r.isPresent).length;
    const aCount = allRowsForSummary.filter((r) => r.isAbsent).length;
    const eCount = allRowsForSummary.filter((r) => r.isExcused).length;
    const summaryData = [
      { 'Başlık': 'Okul / Kurum', 'Değer': schoolName },
      { 'Başlık': 'Kulüp / Koro', 'Değer': ensemble.name },
      { 'Başlık': 'Yoklama Tarihi', 'Değer': record.date },
      { 'Başlık': 'Çalışılan Konu / Eser', 'Değer': record.topic || 'Genel Prova' },
      { 'Başlık': 'Genel Not', 'Değer': record.generalNote || '-' },
      { 'Başlık': 'Toplam Öğrenci', 'Değer': total },
      { 'Başlık': 'Gelen (Katılan)', 'Değer': pCount },
      { 'Başlık': 'Gelmeyen (Devamsız)', 'Değer': aCount },
      { 'Başlık': 'İzinli / Raporlu', 'Değer': eCount },
      { 'Başlık': 'Katılım Oranı', 'Değer': `%${total > 0 ? Math.round((pCount / total) * 100) : 0}` }
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch: 24 }, { wch: 44 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Yoklama Özeti');

    XLSX.writeFile(wb, `${cleanEnsemble}_Yoklama_${record.date}_${filterSlug}.xlsx`);
    return;
  }

  // Overall report across all sessions
  const rows = buildOverallAttendanceRows(
    ensemble,
    students,
    filter,
    gradeFilter,
    searchQuery
  );

  const overallExcelRows = rows.map((r) => ({
    'Sıra No': r.index,
    'Okul No': r.studentNumber,
    'Öğrenci Adı Soyadı': r.fullName,
    'Sınıf': r.grade,
    'Rol / Enstrüman': r.role,
    'Toplam Prova': r.totalSessions,
    'Geldi Sayısı': r.presentCount,
    'Gelmedi Sayısı': r.absentCount,
    'İzinli / Raporlu': r.excusedCount,
    'Devam Oranı (%)': `%${r.attendanceRate}`,
    'Geldiği Tarihler': r.presentDates,
    'Gelmediği Tarihler': r.absentDates,
    'Veli Adı Soyadı': r.parentName,
    'Veli Telefon': r.parentPhone
  }));

  const wsOverall = XLSX.utils.json_to_sheet(
    overallExcelRows.length > 0
      ? overallExcelRows
      : [{ 'Bilgi': 'Seçilen filtreye uygun kayıt bulunamadı.' }]
  );
  wsOverall['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 26 },
    { wch: 9 },
    { wch: 18 },
    { wch: 13 },
    { wch: 13 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
    { wch: 32 },
    { wch: 32 },
    { wch: 22 },
    { wch: 17 }
  ];
  XLSX.utils.book_append_sheet(wb, wsOverall, 'Genel Yoklama Raporu');

  // Add separate Gelenler and Gelmeyenler breakdown sheets when exporting overall
  if (filter === 'all' || filter === 'present') {
    const presentOnly = rows
      .filter((r) => r.presentCount > 0)
      .map((r, idx) => ({
        'Sıra No': idx + 1,
        'Okul No': r.studentNumber,
        'Öğrenci Adı Soyadı': r.fullName,
        'Sınıf': r.grade,
        'Geldi Sayısı': r.presentCount,
        'Devam Oranı (%)': `%${r.attendanceRate}`,
        'Katıldığı Tarihler': r.presentDates
      }));
    const wsPresent = XLSX.utils.json_to_sheet(
      presentOnly.length > 0 ? presentOnly : [{ 'Bilgi': 'Gelen öğrenci kaydı yok.' }]
    );
    wsPresent['!cols'] = [
      { wch: 8 },
      { wch: 10 },
      { wch: 28 },
      { wch: 10 },
      { wch: 14 },
      { wch: 15 },
      { wch: 45 }
    ];
    XLSX.utils.book_append_sheet(wb, wsPresent, 'Gelenler Özeti');
  }

  if (filter === 'all' || filter === 'absent') {
    const absentOnly = rows
      .filter((r) => r.absentCount > 0)
      .sort((a, b) => b.absentCount - a.absentCount)
      .map((r, idx) => ({
        'Sıra No': idx + 1,
        'Okul No': r.studentNumber,
        'Öğrenci Adı Soyadı': r.fullName,
        'Sınıf': r.grade,
        'Gelmedi Sayısı': r.absentCount,
        'Devam Oranı (%)': `%${r.attendanceRate}`,
        'Gelmediği Tarihler': r.absentDates,
        'Veli Adı': r.parentName,
        'Veli Telefon': r.parentPhone
      }));
    const wsAbsent = XLSX.utils.json_to_sheet(
      absentOnly.length > 0 ? absentOnly : [{ 'Bilgi': 'Hiç devamsızlığı olan öğrenci yok.' }]
    );
    wsAbsent['!cols'] = [
      { wch: 8 },
      { wch: 10 },
      { wch: 28 },
      { wch: 10 },
      { wch: 15 },
      { wch: 15 },
      { wch: 38 },
      { wch: 22 },
      { wch: 17 }
    ];
    XLSX.utils.book_append_sheet(wb, wsAbsent, 'Gelmeyenler Özeti');
  }

  // Date Matrix Sheet
  const sortedHistory = [...(ensemble.attendanceHistory || [])].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  if (sortedHistory.length > 0 && rows.length > 0) {
    const matrixRows = rows.map((r) => {
      const mRow: Record<string, string | number> = {
        'Okul No': r.studentNumber,
        'Öğrenci Adı Soyadı': r.fullName,
        'Sınıf': r.grade
      };
      sortedHistory.forEach((h) => {
        const st = h.records?.[r.studentId];
        mRow[h.date] = getStatusLabel(st);
      });
      mRow['Geldi'] = r.presentCount;
      mRow['Gelmedi'] = r.absentCount;
      mRow['Devam %'] = `%${r.attendanceRate}`;
      return mRow;
    });
    const wsMatrix = XLSX.utils.json_to_sheet(matrixRows);
    wsMatrix['!cols'] = [
      { wch: 10 },
      { wch: 26 },
      { wch: 9 },
      ...sortedHistory.map(() => ({ wch: 13 })),
      { wch: 8 },
      { wch: 9 },
      { wch: 10 }
    ];
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Tarih Matrisi');
  }

  const todayStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${cleanEnsemble}_Genel_Yoklama_${filterSlug}_${todayStr}.xlsx`);
}

/**
 * Exports either a single-date or overall attendance report (Gelenler / Gelmeyenler) as a clean PDF (.pdf).
 */
export function exportAttendanceReportPdf({
  ensemble,
  students,
  schoolName = 'Özel Bilim & Sanat Koleji',
  scope,
  filter,
  gradeFilter = 'all',
  searchQuery = ''
}: AttendanceExportParams) {
  const settings = loadAppSettings();
  const schoolDisplay = settings.schoolName || schoolName || 'Özel Bilim & Sanat Koleji';
  const teacherDisplay = settings.teacherName || 'Müzik Zümre Öğretmeni';
  const teacherTitle = settings.teacherTitle || 'Müzik Zümre Başkanı';
  const principalDisplay = settings.principalName || 'Okul Müdürü';
  const principalTitle = settings.principalTitle || 'Okul Müdürü';

  const record =
    scope !== 'overall'
      ? (ensemble.attendanceHistory || []).find((r) => r.id === scope)
      : undefined;

  const isOverall = !record;
  const doc = new jsPDF({
    orientation: isOverall ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const todayStr = new Date().toLocaleDateString('tr-TR');
  const cleanEnsemble = sanitizeFilePart(ensemble.name);
  const filterSlug =
    filter === 'present'
      ? 'Gelenler'
      : filter === 'absent'
      ? 'Gelmeyenler'
      : filter === 'excused'
      ? 'Izinliler'
      : 'Gelen_ve_Gelmeyenler';

  // Top color accent bar
  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolDisplay.toUpperCase()), 14, 14);

  doc.setFontSize(11);
  doc.setTextColor(37, 99, 235);
  doc.text(
    trToEn(`${ensemble.name.toUpperCase()} - ${getFilterTitleTr(filter).toUpperCase()}`),
    14,
    20
  );

  if (record) {
    const rows = buildSingleRecordAttendanceRows(
      ensemble,
      students,
      record,
      filter,
      gradeFilter,
      searchQuery
    );
    const allRows = buildSingleRecordAttendanceRows(
      ensemble,
      students,
      record,
      'all',
      gradeFilter,
      searchQuery
    );
    const pCount = allRows.filter((r) => r.isPresent).length;
    const aCount = allRows.filter((r) => r.isAbsent).length;
    const eCount = allRows.filter((r) => r.isExcused).length;
    const rate = allRows.length > 0 ? Math.round((pCount / allRows.length) * 100) : 0;

    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      trToEn(
        `Ders/Prova Tarihi: ${record.date} | Konu: ${record.topic || 'Genel Prova'} | Rapor Tarihi: ${todayStr}`
      ),
      14,
      25.5
    );

    // Summary Pill Banner
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, 29, pageWidth - 28, 9, 1.5, 1.5, 'F');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text(
      trToEn(
        `OZET: Toplam: ${allRows.length} Ogrenci  |  Gelen: ${pCount}  |  Gelmeyen: ${aCount}  |  Izinli/Raporlu: ${eCount}  |  Katilim Orani: %${rate}  |  Listelenen: ${rows.length}`
      ),
      17,
      34.8
    );

    const head = [['No', 'Okul No', 'Ogrenci Adi Soyadi', 'Sinif', 'Rol / Enstruman', 'Durum', 'Not / Veli']];
    const body = rows.map((r) => [
      r.index.toString(),
      r.studentNumber,
      trToEn(r.fullName),
      trToEn(r.grade),
      trToEn(r.role),
      trToEn(r.statusLabel),
      trToEn(r.note || (r.parentPhone !== '-' ? r.parentPhone : '-'))
    ]);

    autoTable(doc, {
      startY: 41,
      head,
      body,
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2
      },
      headStyles: {
        fillColor: [30, 58, 138],
        textColor: [255, 255, 255],
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { cellWidth: 9, halign: 'center' },
        1: { cellWidth: 16, halign: 'center' },
        2: { cellWidth: 44, fontStyle: 'bold' },
        3: { cellWidth: 16, halign: 'center' },
        4: { cellWidth: 32 },
        5: { cellWidth: 24, halign: 'center', fontStyle: 'bold' },
        6: { cellWidth: 'auto' }
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 5) {
          const val = String(data.cell.raw || '');
          if (val === 'Geldi' || val === 'Gec Katildi') {
            data.cell.styles.textColor = [5, 150, 105];
          } else if (val === 'Gelmedi') {
            data.cell.styles.textColor = [225, 29, 72];
          } else if (val === 'Izinli' || val === 'Raporlu') {
            data.cell.styles.textColor = [217, 119, 6];
          }
        }
      },
      margin: { left: 14, right: 14, bottom: 26 }
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 180;
    const signY = Math.min(finalY + 12, doc.internal.pageSize.getHeight() - 20);
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(trToEn(teacherDisplay), 18, signY);
    doc.text(trToEn(teacherTitle), 18, signY + 4);
    doc.text('Imza: ..........................', 18, signY + 9);

    doc.text(trToEn(principalDisplay), pageWidth - 65, signY);
    doc.text(trToEn(principalTitle), pageWidth - 65, signY + 4);
    doc.text('Onay / Muhur: ....................', pageWidth - 65, signY + 9);

    doc.save(`${cleanEnsemble}_Yoklama_${record.date}_${filterSlug}.pdf`);
    return;
  }

  // Overall landscape PDF
  const rows = buildOverallAttendanceRows(
    ensemble,
    students,
    filter,
    gradeFilter,
    searchQuery
  );
  const totalSessions = (ensemble.attendanceHistory || []).length;
  const avgRate =
    rows.length > 0
      ? Math.round(rows.reduce((sum, r) => sum + r.attendanceRate, 0) / rows.length)
      : 100;

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    trToEn(
      `Toplam Yapilan Prova: ${totalSessions} | Prova Zamani: ${ensemble.rehearsalDay || '-'} ${ensemble.rehearsalTime || ''} | Rapor Tarihi: ${todayStr}`
    ),
    14,
    25.5
  );

  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, 29, pageWidth - 28, 9, 1.5, 1.5, 'F');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(
    trToEn(
      `GENEL OZET: Listelenen Ogrenci: ${rows.length}  |  Ortalama Devam Orani: %${avgRate}  |  Filtre: ${getFilterTitleTr(filter)}`
    ),
    17,
    34.8
  );

  const head = [
    [
      'No',
      'Okul No',
      'Ogrenci Adi Soyadi',
      'Sinif',
      'Prova',
      'Geldi',
      'Gelmedi',
      'Izinli',
      'Oran %',
      'Geldigi Tarihler',
      'Gelmedigi Tarihler'
    ]
  ];
  const body = rows.map((r) => [
    r.index.toString(),
    r.studentNumber,
    trToEn(r.fullName),
    trToEn(r.grade),
    r.totalSessions.toString(),
    r.presentCount.toString(),
    r.absentCount.toString(),
    r.excusedCount.toString(),
    `%${r.attendanceRate}`,
    trToEn(r.presentDates),
    trToEn(r.absentDates)
  ]);

  autoTable(doc, {
    startY: 41,
    head,
    body,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 1.8,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 42, fontStyle: 'bold' },
      3: { cellWidth: 15, halign: 'center' },
      4: { cellWidth: 13, halign: 'center' },
      5: { cellWidth: 13, halign: 'center', fontStyle: 'bold', textColor: [5, 150, 105] },
      6: { cellWidth: 16, halign: 'center', fontStyle: 'bold', textColor: [225, 29, 72] },
      7: { cellWidth: 13, halign: 'center', textColor: [217, 119, 6] },
      8: { cellWidth: 15, halign: 'center', fontStyle: 'bold' },
      9: { cellWidth: 58 },
      10: { cellWidth: 58 }
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14, bottom: 26 }
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 165;
  const signY = Math.min(finalY + 10, doc.internal.pageSize.getHeight() - 18);
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(teacherDisplay), 18, signY);
  doc.text(trToEn(teacherTitle), 18, signY + 4);
  doc.text('Imza: ..........................', 18, signY + 9);

  doc.text(trToEn(principalDisplay), pageWidth - 70, signY);
  doc.text(trToEn(principalTitle), pageWidth - 70, signY + 4);
  doc.text('Onay / Muhur: ....................', pageWidth - 70, signY + 9);

  const fileDate = new Date().toISOString().split('T')[0];
  doc.save(`${cleanEnsemble}_Genel_Yoklama_${filterSlug}_${fileDate}.pdf`);
}
