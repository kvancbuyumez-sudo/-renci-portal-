import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Student, Ensemble, WeeklyScheduleSlot, ParentMeetingRecord } from '../types';
import { loadAppSettings, getActiveSchoolName, getActiveSchoolLogo } from './storage';

/**
 * Transliterates Turkish characters for standard jsPDF fonts (Helvetica) to prevent garbled text.
 */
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

/**
 * Filter students playing instruments
 */
export const filterInstrumentStudents = (
  students: Student[],
  filterGrade: string = 'all',
  filterInstrument: string = 'all',
  filterStatus: string = 'all',
  searchQuery: string = ''
) => {
  return students.filter((s) => {
    // Must strictly play instrument (enstrüman çalıyor tiki işaretli)
    const plays = Boolean(s.instrumentInfo?.playsInstrument);
    if (!plays) return false;

    if (filterGrade !== 'all' && s.grade !== filterGrade) return false;

    if (filterInstrument !== 'all') {
      const inst = (s.instrumentInfo?.instrumentName || '').toLowerCase();
      if (!inst.includes(filterInstrument.toLowerCase())) return false;
    }

    if (filterStatus !== 'all') {
      const status = s.instrumentInfo?.lessonStatus || s.lessonStatus || 'Devam Ediyor';
      if (status !== filterStatus) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.fullName.toLowerCase().includes(q);
      const matchNo = (s.studentNumber || '').includes(q);
      const matchInst = (s.instrumentInfo?.instrumentName || '').toLowerCase().includes(q);
      const matchSongs = (s.instrumentInfo?.repertoireSongs || []).some((r) =>
        r.title.toLowerCase().includes(q)
      );
      if (!matchName && !matchNo && !matchInst && !matchSongs) return false;
    }

    return true;
  });
};

/**
 * EXPORT 1: Instrument & Repertoire PDF (Öğrenci & Çaldığı Şarkılar Raporu)
 */
export const exportInstrumentRepertoirePdf = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Top header bar
  doc.setFillColor(30, 58, 138); // Blue 900
  doc.rect(0, 0, pageWidth, 5, 'F');

  const schoolDisplayName = getActiveSchoolName(settings.schoolName);

  // School Logo from Homepage / Settings
  const activeLogo = getActiveSchoolLogo();
  if (activeLogo) {
    try {
      const format = activeLogo.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(activeLogo, format, pageWidth - 26, 8, 14, 14);
    } catch {}
  }

  // Title
  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolDisplayName).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Enstrumana Devam Eden Ogrenciler ve Repertuvar / Sarki Listesi Raporu (${filterTitle})`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(`Tarih: ${dateStr} | Toplam Enstruman Ogrencisi: ${students.length}`), activeLogo ? pageWidth - 30 : pageWidth - 14, 22, {
    align: 'right'
  });

  // Table Data
  const tableData = students.map((s, idx) => {
    const songs = (s.instrumentInfo?.repertoireSongs || [])
      .map((song) => song.title)
      .filter(Boolean)
      .join(', ');

    return [
      idx + 1,
      s.studentNumber || '-',
      trToEn(s.fullName),
      trToEn(s.grade || '-'),
      trToEn(s.instrumentInfo?.instrumentName || '-'),
      trToEn(s.instrumentInfo?.level || 'Orta'),
      trToEn(s.instrumentInfo?.lessonStatus || 'Devam Ediyor'),
      trToEn(s.instrumentInfo?.instructorName || s.instrumentInfo?.institution || 'Muzik Zumresi'),
      trToEn(songs || 'Henuz sarki eklenmemis'),
      trToEn(s.instrumentInfo?.notes || '-')
    ];
  });

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Okul No',
        'Ogrenci Adi Soyadi',
        'Sinif',
        'Enstruman',
        'Duzey',
        'Devam Durumu',
        'Egitmen / Kurum',
        'Caldigi Sarkilar / Eserler',
        'Zumre Notu'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left'
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 35, fontStyle: 'bold' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 24, fontStyle: 'bold', textColor: [29, 78, 216] },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' },
      7: { cellWidth: 28 },
      8: { cellWidth: 62 },
      9: { cellWidth: 38 }
    },
    didDrawPage: (data) => {
      // Signature section on bottom of final page
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        // Teacher signature (Left)
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.teacherName || 'Muzik Zumre Ogretmeni'), 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.teacherTitle || 'Muzik Zumre Baskani'), 25, bottomY + 5);
        doc.text(trToEn('Imza / Kase: .......................................'), 25, bottomY + 11);

        // Principal signature (Right)
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.principalName || 'Okul Muduru'), pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.principalTitle || 'Okul Muduru'), pageWidth - 70, bottomY + 5);
        doc.text(trToEn('Onay / Muhur: ............................'), pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Enstruman_ve_Repertuvar_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 1.1: Dedicated PDF Report for students with active continuing instrument education ("Devam Ediyor") and their pieces
 */
export const exportActiveStudentsRepertoirePdf = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const schoolDisplayName = getActiveSchoolName(settings.schoolName);

  // Filter strictly to students with "Devam Ediyor" status who play instruments
  const activeStudents = students.filter((s) => {
    const plays = Boolean(s.instrumentInfo?.playsInstrument);
    const status = s.instrumentInfo?.lessonStatus || s.lessonStatus || 'Devam Ediyor';
    return plays && status === 'Devam Ediyor';
  });

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Top header emerald bar
  doc.setFillColor(5, 150, 105); // Emerald 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  // School Logo from Homepage / Settings
  const activeLogo = getActiveSchoolLogo();
  if (activeLogo) {
    try {
      const format = activeLogo.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(activeLogo, format, pageWidth - 26, 8, 14, 14);
    } catch {}
  }

  // Title: EXACT School Name on top left
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolDisplayName).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105);
  doc.text(trToEn(`ENSTRUMAN EGITIMI "DEVAM EDEN" OGRENCILER VE CALDIKLARI ESERLER RAPORU (${filterTitle})`), 14, 22);

  let totalSongsCount = 0;
  activeStudents.forEach((s) => {
    totalSongsCount += (s.instrumentInfo?.repertoireSongs || []).length;
  });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(`Tarih: ${dateStr} | Aktif Devam Eden: ${activeStudents.length} Ogrenci | Toplam Eser: ${totalSongsCount}`), activeLogo ? pageWidth - 30 : pageWidth - 14, 22, {
    align: 'right'
  });

  // Table Data
  const tableData = activeStudents.map((s, idx) => {
    const songs = (s.instrumentInfo?.repertoireSongs || [])
      .map((song) => song.title)
      .filter(Boolean)
      .join(', ');

    return [
      idx + 1,
      s.studentNumber || '-',
      trToEn(s.fullName),
      trToEn(s.grade || '-'),
      trToEn(s.instrumentInfo?.instrumentName || '-'),
      trToEn(s.instrumentInfo?.level || 'Orta'),
      'DEVAM EDIYOR',
      trToEn(s.instrumentInfo?.instructorName || s.instrumentInfo?.institution || 'Muzik Zumresi'),
      trToEn(songs || 'Henuz sarki eklenmemis'),
      trToEn(s.instrumentInfo?.notes || '-')
    ];
  });

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Okul No',
        'Ogrenci Adi Soyadi',
        'Sinif',
        'Enstruman',
        'Duzey',
        'Ders Durumu',
        'Egitmen / Kurum',
        'Caldigi Sarkilar / Repertuvar',
        'Zumre / Brans Notu'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left'
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 35, fontStyle: 'bold' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 24, fontStyle: 'bold', textColor: [5, 150, 105] },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 22, halign: 'center', fontStyle: 'bold', textColor: [4, 120, 87] },
      7: { cellWidth: 28 },
      8: { cellWidth: 62 },
      9: { cellWidth: 38 }
    },
    didDrawPage: (data) => {
      // Signature section on bottom of final page
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        // Teacher signature (Left)
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.teacherName || 'Muzik Zumre Ogretmeni'), 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.teacherTitle || 'Muzik Zumre Baskani'), 25, bottomY + 5);
        doc.text(trToEn('Imza / Kase: .......................................'), 25, bottomY + 11);

        // Principal signature (Right)
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.principalName || 'Okul Muduru'), pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.principalTitle || 'Okul Muduru'), pageWidth - 70, bottomY + 5);
        doc.text(trToEn('Onay / Muhur: ............................'), pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Devam_Eden_Ogrencilerin_Caldigi_Eserler_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 1.1A: Single Student Repertoire & Instrument PDF Report (Bireysel Öğrenci Eserler Raporu)
 */
export const exportSingleStudentRepertoirePdf = (student: Student) => {
  const settings = loadAppSettings();
  const schoolDisplayName = getActiveSchoolName(settings.schoolName);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Top header navy bar
  doc.setFillColor(30, 58, 138); // Blue 900
  doc.rect(0, 0, pageWidth, 5, 'F');

  // Central School Logo from Homepage / Settings
  const activeLogo = getActiveSchoolLogo();
  if (activeLogo) {
    try {
      const isJpeg = activeLogo.includes('image/jpeg') || activeLogo.includes('image/jpg');
      doc.addImage(activeLogo, isJpeg ? 'JPEG' : 'PNG', pageWidth - 26, 8, 14, 14);
    } catch {
      try {
        doc.addImage(activeLogo, 'JPEG', pageWidth - 26, 8, 14, 14);
      } catch {}
    }
  }

  // Title: EXACT School Name on top
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolDisplayName).toUpperCase(), 14, 14);

  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235); // Blue 600
  doc.text(trToEn('BIREYSEL OGRENCI ENSTRUMAN VE CALDIGI ESERLER RAPORU'), 14, 20);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    trToEn(`Tarih: ${dateStr} | Belge No: REP-${student.studentNumber || '00'}-${Date.now().toString().slice(-4)}`),
    activeLogo ? pageWidth - 30 : pageWidth - 14,
    20,
    { align: 'right' }
  );

  // Student Info Box
  doc.setFillColor(248, 250, 252); // Slate 50
  doc.setDrawColor(226, 232, 240); // Slate 200
  doc.roundedRect(14, 26, pageWidth - 28, 38, 3, 3, 'FD');

  // Left column: Student identity
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn(`Ogrenci Adi Soyadi: ${student.fullName}`), 18, 33);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(trToEn(`Okul No: ${student.studentNumber || '-'}`), 18, 39);
  doc.text(trToEn(`Sinif / Sube: ${student.grade || '-'}`), 18, 45);
  doc.text(trToEn(`Cinsiyet: ${student.gender || 'Belirtilmedi'}`), 18, 51);
  if (student.studentPhone) {
    doc.text(trToEn(`Iletisim Tel: ${student.studentPhone}`), 18, 57);
  }

  // Right column: Instrument & training status
  const plays = Boolean(student.instrumentInfo?.playsInstrument);
  const instName = plays ? (student.instrumentInfo?.instrumentName || 'Enstruman') : 'Enstruman Calmiyor';
  const lessonStatus = plays
    ? (student.instrumentInfo?.lessonStatus || student.lessonStatus || 'Devam Ediyor')
    : '-';
  const level = plays ? (student.instrumentInfo?.level || 'Baslangic') : '-';
  const instructor = plays
    ? (student.instrumentInfo?.instructorName || student.instrumentInfo?.institution || 'Muzik Zumresi')
    : '-';
  const experience = plays ? `${student.instrumentInfo?.experienceYears || 1} Yil` : '-';

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 58, 138);
  doc.text(trToEn(`Enstruman: ${instName}`), 110, 33);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(trToEn(`Egitim Durumu: ${lessonStatus.toUpperCase()}`), 110, 39);
  doc.text(trToEn(`Duzey / Seviye: ${level}`), 110, 45);
  doc.text(trToEn(`Egitmen / Kurum: ${instructor}`), 110, 51);
  doc.text(
    trToEn(`Deneyim: ${experience} | Calgisi: ${student.instrumentInfo?.hasOwnInstrument ? 'Var' : 'Yok'}`),
    110,
    57
  );

  // Section Header: Eserler Listesi
  const songs = student.instrumentInfo?.repertoireSongs || [];
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn(`Ogrencinin Caldigi Sarkilar & Eser Repertuvari (${songs.length} Eser)`), 14, 70);

  const songsTableData =
    songs.length > 0
      ? songs.map((s, idx) => [
          idx + 1,
          trToEn(s.title || '-'),
          trToEn(s.composer || '-'),
          trToEn(s.notes || '-'),
          s.fileUrl ? trToEn(`Ekli (${s.fileType || 'Belge'})`) : trToEn('Ek Yok')
        ])
      : [
          [
            '-',
            trToEn('Kayitli sarkisi / eseri henuz eklenmemistir.'),
            '-',
            trToEn('Ogrenci profilinden caldigi eserler ve notalar eklenebilir.'),
            '-'
          ]
        ];

  autoTable(doc, {
    startY: 74,
    head: [
      [
        'No',
        'Eser / Parca Adi',
        'Besteci / Sanatci',
        'Calisma & Prova Notu',
        'Nota Belgesi'
      ]
    ],
    body: songsTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left'
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 55, fontStyle: 'bold', textColor: [29, 78, 216] },
      2: { cellWidth: 38 },
      3: { cellWidth: 55 },
      4: { cellWidth: 24, halign: 'center' }
    }
  });

  let currentY = (doc as any).lastAutoTable.finalY + 8;

  // Teacher notes block if available
  if (student.instrumentInfo?.notes || student.generalNotes) {
    if (currentY > pageHeight - 55) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(trToEn('Muzik Zumresi & Ogretmen Degerlendirme Notu:'), 14, currentY);

    const noteText = trToEn(student.instrumentInfo?.notes || student.generalNotes || '');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const splitNote = doc.splitTextToSize(noteText, pageWidth - 28);
    doc.text(splitNote, 14, currentY + 5);
    currentY += splitNote.length * 4 + 8;
  }

  // Signature Block on bottom
  const bottomY = Math.max(currentY + 10, pageHeight - 32);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(settings.teacherName || 'Muzik Zumre Ogretmeni'), 20, bottomY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(settings.teacherTitle || 'Muzik Zumre Baskani'), 20, bottomY + 5);
  doc.text(trToEn('Imza / Kase: .......................................'), 20, bottomY + 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(settings.principalName || 'Okul Muduru'), pageWidth - 70, bottomY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(settings.principalTitle || 'Okul Muduru'), pageWidth - 70, bottomY + 5);
  doc.text(trToEn('Onay / Muhur: ............................'), pageWidth - 70, bottomY + 11);

  const cleanName = trToEn(student.fullName).replace(/\s+/g, '_');
  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`${student.studentNumber || 'Ogrenci'}_${cleanName}_Eserler_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 1.1B: Dedicated Class / Lesson Repertoire PDF (O Derste Enstrüman Çalanların ve Eserlerinin Raporu)
 */
export const exportLessonInstrumentRepertoirePdf = (
  slot: WeeklyScheduleSlot,
  studentsInLesson: Student[]
) => {
  const settings = loadAppSettings();
  const schoolDisplayName = getActiveSchoolName(settings.schoolName);

  // Filter only students in this lesson who play an instrument
  const instrumentalists = studentsInLesson.filter(
    (s) => Boolean(s.instrumentInfo?.playsInstrument)
  );

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Top header teal bar
  doc.setFillColor(13, 148, 136); // Teal 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  // Title: EXACT School Name on top left
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolDisplayName).toUpperCase(), 14, 15);

  const lessonName = slot.classNameOrGrade || 'Muzik Dersi';
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(13, 148, 136);
  doc.text(trToEn(`${lessonName} - DERSINDE ENSTRUMAN CALAN OGRENCILER VE CALDIKLARI ESERLER RAPORU`), 14, 22);

  let totalSongsCount = 0;
  instrumentalists.forEach((s) => {
    totalSongsCount += (s.instrumentInfo?.repertoireSongs || []).length;
  });

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    trToEn(
      `Ders Gunu/Saati: ${slot.day} ${slot.startTime}-${slot.endTime} | Derslik: ${slot.classroom || 'Muzik Atolyesi'} | Enstrumanci: ${instrumentalists.length} Ogrenci | Toplam Eser: ${totalSongsCount}`
    ),
    pageWidth - 14,
    22,
    { align: 'right' }
  );

  // Table Data
  const tableData =
    instrumentalists.length > 0
      ? instrumentalists.map((s, idx) => {
          const songs = (s.instrumentInfo?.repertoireSongs || [])
            .map((song) => song.title)
            .filter(Boolean)
            .join(', ');
          const status = s.instrumentInfo?.lessonStatus || s.lessonStatus || 'Devam Ediyor';

          return [
            idx + 1,
            s.studentNumber || '-',
            trToEn(s.fullName),
            trToEn(s.gender || '-'),
            trToEn(s.grade || '-'),
            trToEn(s.instrumentInfo?.instrumentName || '-'),
            trToEn(status.toUpperCase()),
            trToEn(s.instrumentInfo?.level || 'Orta'),
            trToEn(s.instrumentInfo?.instructorName || s.instrumentInfo?.institution || 'Muzik Zumresi'),
            trToEn(songs || 'Henuz eser eklenmemis'),
            trToEn(s.instrumentInfo?.notes || '-')
          ];
        })
      : [
          [
            '-',
            '-',
            trToEn('Bu derste kayitli enstruman calan ogrenci bulunmamaktadir.'),
            '-',
            '-',
            '-',
            '-',
            '-',
            '-',
            '-',
            '-'
          ]
        ];

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Okul No',
        'Ogrenci Adi Soyadi',
        'Cinsiyet',
        'Sinif',
        'Enstruman',
        'Ders Durumu',
        'Duzey',
        'Egitmen / Kurum',
        'Caldigi Sarkilar / Repertuvar',
        'Zumre / Brans Notu'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [13, 148, 136],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left'
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 14, halign: 'center' },
      2: { cellWidth: 32, fontStyle: 'bold' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 12, halign: 'center' },
      5: { cellWidth: 22, fontStyle: 'bold', textColor: [13, 148, 136] },
      6: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      7: { cellWidth: 16, halign: 'center' },
      8: { cellWidth: 26 },
      9: { cellWidth: 62 },
      10: { cellWidth: 35 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.teacherName || 'Muzik Zumre Ogretmeni'), 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.teacherTitle || 'Muzik Zumre Baskani'), 25, bottomY + 5);
        doc.text(trToEn('Imza / Kase: .......................................'), 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.principalName || 'Okul Muduru'), pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.principalTitle || 'Okul Muduru'), pageWidth - 70, bottomY + 5);
        doc.text(trToEn('Onay / Muhur: ............................'), pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  const cleanLesson = trToEn(slot.classNameOrGrade || 'Muzik_Dersi').replace(/[\s\-_/.]/g, '_');
  doc.save(`Ders_${cleanLesson}_Enstruman_ve_Eser_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 1.2: Instrument & Repertoire Excel (Tüm Enstrüman Öğrencileri)
 */
export const exportInstrumentRepertoireExcel = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const wb = XLSX.utils.book_new();
  const rows = students.map((s, idx) => {
    const songs = (s.instrumentInfo?.repertoireSongs || [])
      .map((song) => song.title)
      .filter(Boolean)
      .join(', ');

    return {
      'Sıra No': idx + 1,
      'Okul No': s.studentNumber || '',
      'Öğrenci Adı Soyadı': s.fullName,
      'Sınıf': s.grade || '',
      'Enstrüman': s.instrumentInfo?.instrumentName || '',
      'Enstrüman Düzeyi': s.instrumentInfo?.level || '',
      'Kursa Devam Durumu': s.instrumentInfo?.lessonStatus || 'Devam Ediyor',
      'Eğitmen / Okul Dışı Kurum': s.instrumentInfo?.instructorName || s.instrumentInfo?.institution || '',
      'Çaldığı Şarkılar ve Eserler': songs || 'Kayıtlı eser yok',
      'Şarkı Sayısı': s.instrumentInfo?.repertoireSongs?.length || 0,
      'Kendine Ait Enstrüman': s.instrumentInfo?.hasOwnInstrument ? 'Var' : 'Yok',
      'Deneyim Yılı': s.instrumentInfo?.experienceYears || '',
      'Öğretmen / Zümre Notu': s.instrumentInfo?.notes || ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 25 },
    { wch: 10 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 45 },
    { wch: 12 },
    { wch: 15 },
    { wch: 12 },
    { wch: 30 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Enstrüman & Repertuvar');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Enstruman_ve_Sarki_Repertuvar_Listesi_${dateFile}.xlsx`);
};

/**
 * EXPORT 1.3: Dedicated Excel Report for continuing students and pieces
 */
export const exportActiveStudentsRepertoireExcel = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const activeStudents = students.filter((s) => {
    const plays = s.instrumentInfo?.playsInstrument || Boolean(s.instrumentInfo?.instrumentName);
    const status = s.lessonStatus || s.instrumentInfo?.lessonStatus || 'Devam Ediyor';
    return plays && status === 'Devam Ediyor';
  });

  const wb = XLSX.utils.book_new();
  const rows = activeStudents.map((s, idx) => {
    const songs = (s.instrumentInfo?.repertoireSongs || [])
      .map((song) => song.title)
      .filter(Boolean)
      .join(', ');

    return {
      'Sıra No': idx + 1,
      'Okul No': s.studentNumber || '',
      'Öğrenci Adı Soyadı': s.fullName,
      'Sınıf': s.grade || '',
      'Enstrüman': s.instrumentInfo?.instrumentName || '',
      'Enstrüman Düzeyi': s.instrumentInfo?.level || '',
      'Ders Durumu': 'Devam Ediyor',
      'Eğitmen / Okul Dışı Kurum': s.instrumentInfo?.instructorName || s.instrumentInfo?.institution || 'Müzik Zümresi',
      'Çaldığı Şarkılar ve Eserler': songs || 'Kayıtlı eser yok',
      'Eser Adedi': s.instrumentInfo?.repertoireSongs?.length || 0,
      'Deneyim Yılı': s.instrumentInfo?.experienceYears || '',
      'Öğretmen Notu': s.instrumentInfo?.notes || ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 25 },
    { wch: 10 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 50 },
    { wch: 12 },
    { wch: 14 },
    { wch: 30 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Devam Edenlerin Eserleri');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Devam_Edenlerin_Caldigi_Eserler_${dateFile}.xlsx`);
};

/**
 * WhatsApp share text for Repertoire
 */
export const generateInstrumentRepertoireWhatsApp = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const schoolDisplayName = getActiveSchoolName(settings.schoolName);
  let text = `🎶 *${schoolDisplayName.toUpperCase()}* 🎶\n`;
  text += `📋 *Enstrümana Devam Eden Öğrenciler & Repertuvar Raporu (${filterTitle})*\n`;
  text += `📅 Tarih: ${new Date().toLocaleDateString('tr-TR')}\n`;
  text += `👥 Toplam Öğrenci: ${students.length}\n`;
  text += `------------------------------------\n\n`;

  students.forEach((s, idx) => {
    const songs = (s.instrumentInfo?.repertoireSongs || [])
      .map((r) => r.title)
      .filter(Boolean)
      .join(', ');

    text += `*${idx + 1}. ${s.fullName}* (#${s.studentNumber || '-'} - ${s.grade || '-'})\n`;
    text += `   🎸 Enstrüman: *${s.instrumentInfo?.instrumentName || '-'}* (${s.instrumentInfo?.level || 'Orta'})\n`;
    text += `   📌 Durum: ${s.instrumentInfo?.lessonStatus || 'Devam Ediyor'}\n`;
    text += `   🎵 Çaldığı Şarkılar: ${songs || 'Henüz eklenmedi'}\n\n`;
  });

  text += `------------------------------------\n`;
  text += `Hazırlayan: ${settings.teacherName || 'Müzik Zümre Öğretmeni'} (${settings.teacherTitle || 'Müzik Öğretmeni'})\n`;
  text += `Onaylayan: ${settings.principalName || 'Okul Müdürü'} (${settings.principalTitle || 'Müdür'})\n`;

  return text;
};

/**
 * WhatsApp share text specifically for active continuing students and repertoire
 */
export const generateActiveStudentsRepertoireWhatsApp = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const schoolDisplayName = getActiveSchoolName(settings.schoolName);
  const activeStudents = students.filter((s) => {
    const plays = s.instrumentInfo?.playsInstrument || Boolean(s.instrumentInfo?.instrumentName);
    const status = s.lessonStatus || s.instrumentInfo?.lessonStatus || 'Devam Ediyor';
    return plays && status === 'Devam Ediyor';
  });

  let totalSongsCount = 0;
  activeStudents.forEach((s) => {
    totalSongsCount += (s.instrumentInfo?.repertoireSongs || []).length;
  });

  let text = `🎶 *${schoolDisplayName.toUpperCase()}* 🎶\n`;
  text += `🟢 *ENSTRÜMAN EĞİTİMİ DEVAM EDENLER VE ÇALDIKLARI ESERLER RAPORU (${filterTitle})*\n`;
  text += `📅 Tarih: ${new Date().toLocaleDateString('tr-TR')}\n`;
  text += `👥 Aktif Devam Eden: ${activeStudents.length} Öğrenci | Toplam Eser: ${totalSongsCount}\n`;
  text += `------------------------------------\n\n`;

  activeStudents.forEach((s, idx) => {
    const songs = (s.instrumentInfo?.repertoireSongs || [])
      .map((r) => r.title)
      .filter(Boolean)
      .join(', ');

    text += `*${idx + 1}. ${s.fullName}* (${s.grade || '-'} - #${s.studentNumber || '-'})\n`;
    text += `   🎸 Enstrüman: *${s.instrumentInfo?.instrumentName || '-'}* (${s.instrumentInfo?.level || 'Orta'}) • 🟢 Devam Ediyor\n`;
    text += `   🎵 Çaldığı Eserler: *${songs || 'Henüz eser eklenmedi'}*\n\n`;
  });

  text += `------------------------------------\n`;
  text += `Müzik Zümre Başkanlığı - ${schoolDisplayName}\n`;
  return text;
};

/**
 * EXPORT 2: Parent Directory PDF (Veli İletişim & Rehber Raporu)
 */
export const exportParentDirectoryPdf = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Ogrenci & Veli Iletisim Rehberi Raporu (${filterTitle})`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Öğrenci: ${students.length}`, pageWidth - 14, 22, {
    align: 'right'
  });

  const tableData = students.map((s, idx) => [
    idx + 1,
    s.studentNumber || '-',
    s.fullName,
    s.grade || '-',
    s.parentInfo?.motherName || '-',
    s.parentInfo?.motherPhone || '-',
    s.parentInfo?.fatherName || '-',
    s.parentInfo?.fatherPhone || '-',
    s.parentInfo?.motherEmail || s.parentInfo?.fatherEmail || '-',
    s.parentInfo?.emergencyNote || s.generalNotes || '-'
  ]);

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Okul No',
        'Öğrenci Adı Soyadı',
        'Sınıf',
        'Anne Adı',
        'Anne Telefon',
        'Baba Adı',
        'Baba Telefon',
        'Veli E-posta',
        'Acil Durum / Rehberlik Notu'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 38, fontStyle: 'bold' },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 28 },
      5: { cellWidth: 26, fontStyle: 'bold' },
      6: { cellWidth: 28 },
      7: { cellWidth: 26, fontStyle: 'bold' },
      8: { cellWidth: 36 },
      9: { cellWidth: 44 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Veli_Iletisim_ve_Rehber_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 2.2: Parent Directory Excel
 */
export const exportParentDirectoryExcel = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const wb = XLSX.utils.book_new();
  const rows = students.map((s, idx) => ({
    'Sıra No': idx + 1,
    'Okul No': s.studentNumber || '',
    'Öğrenci Adı Soyadı': s.fullName,
    'Sınıf': s.grade || '',
    'Anne Adı': s.parentInfo?.motherName || '',
    'Anne Telefonu': s.parentInfo?.motherPhone || '',
    'Anne Mesleği': s.parentInfo?.motherJob || '',
    'Anne E-posta': s.parentInfo?.motherEmail || '',
    'Baba Adı': s.parentInfo?.fatherName || '',
    'Baba Telefonu': s.parentInfo?.fatherPhone || '',
    'Baba Mesleği': s.parentInfo?.fatherJob || '',
    'Baba E-posta': s.parentInfo?.fatherEmail || '',
    'Acil Durum Notu': s.parentInfo?.emergencyNote || '',
    'Öğrenci Genel Notu': s.generalNotes || ''
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 25 },
    { wch: 10 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
    { wch: 25 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
    { wch: 25 },
    { wch: 30 },
    { wch: 30 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Veli Rehberi');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Veli_Iletisim_Rehberi_${dateFile}.xlsx`);
};

/**
 * EXPORT 3: Music Skills Assessment PDF (Yetenek ve Kulak Değerlendirme Raporu)
 */
export const exportSkillsAssessmentPdf = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(124, 58, 237); // Purple 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Muziksel Yetenek ve Kulak Degerlendirme Sonuc Cizelgesi (${filterTitle})`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Öğrenci: ${students.length}`, pageWidth - 14, 22, {
    align: 'right'
  });

  const tableData = students.map((s, idx) => {
    const sc = s.musicSkills;
    const singlePitch = sc?.singlePitchScore ?? sc?.rhythmScore ?? 0;
    const twoPitch = sc?.twoPitchScore ?? sc?.pitchDiscriminationScore ?? 0;
    const rhythm = sc?.rhythmRepetitionScore ?? sc?.solfegeScore ?? 0;
    const melody = sc?.melodyRepetitionScore ?? sc?.vocalAccuracyScore ?? 0;
    const inst = sc?.instrumentScore ?? 0;
    const avg = Math.round((singlePitch + twoPitch + rhythm + melody + inst) / 5);

    return [
      idx + 1,
      s.studentNumber || '-',
      s.fullName,
      s.grade || '-',
      singlePitch,
      twoPitch,
      rhythm,
      melody,
      inst,
      avg,
      sc?.recommendations || s.instrumentInfo?.instrumentName || '-'
    ];
  });

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Okul No',
        'Öğrenci Adı Soyadı',
        'Sınıf',
        'Tek Ses (100)',
        '2 Ses (100)',
        'Ritm Tekrarı',
        'Ezgi Tekrarı',
        'Çalgı Düzeyi',
        'Genel Ort.',
        'Zümre Kulüp & Enstrüman Önerisi'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [109, 40, 217],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 42, fontStyle: 'bold' },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 20, halign: 'center' },
      6: { cellWidth: 20, halign: 'center' },
      7: { cellWidth: 20, halign: 'center' },
      8: { cellWidth: 20, halign: 'center' },
      9: { cellWidth: 20, halign: 'center', fontStyle: 'bold', textColor: [124, 58, 237] },
      10: { cellWidth: 64 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Muziksel_Yetenek_ve_Kulak_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 4: Weekly Lessons & Schedule PDF (Haftalık Ders Akışı & Kazanım Raporu)
 */
export const exportWeeklySchedulePdf = (
  slots: WeeklyScheduleSlot[],
  schoolName: string = 'Özel Bilim & Sanat Koleji'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(217, 119, 6); // Amber 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text('Müzik Bölümü Haftalık Ders & Prova Programı Raporu', 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Ders Saati: ${slots.length}`, pageWidth - 14, 22, {
    align: 'right'
  });

  const dayOrder: Record<string, number> = {
    Pazartesi: 1,
    Salı: 2,
    Çarşamba: 3,
    Perşembe: 4,
    Cuma: 5,
    Cumartesi: 6,
    Pazar: 7
  };

  const sortedSlots = [...slots].sort((a, b) => {
    const dDiff = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
    if (dDiff !== 0) return dDiff;
    return (a.startTime || '').localeCompare(b.startTime || '');
  });

  const tableData = sortedSlots.map((slot, idx) => [
    idx + 1,
    slot.day,
    `${slot.startTime} - ${slot.endTime}`,
    slot.classNameOrGrade,
    slot.subject,
    slot.classroom || settings.musicRoom || 'Müzik Atölyesi',
    slot.subject ? `${slot.classNameOrGrade} - ${slot.subject}` : '-'
  ]);

  autoTable(doc, {
    startY: 28,
    head: [['No', 'Gün', 'Saat Aralığı', 'Sınıf / Topluluk', 'İşlenen Ders / Konu', 'Derslik / Salon', 'Açıklama / Kazanım']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [180, 83, 9],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 24, fontStyle: 'bold' },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 40, fontStyle: 'bold' },
      4: { cellWidth: 60 },
      5: { cellWidth: 40 },
      6: { cellWidth: 66 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Haftalik_Ders_Programi_Raporu_${dateFile}.pdf`);
};

/**
 * EXPORT 5: Parent Meetings PDF (Veli Görüşmeleri ve İletişim Raporu)
 */
export const exportParentMeetingsPdf = (
  meetings: Array<{ student: Student; meeting: ParentMeetingRecord }>,
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Veli Gorusmeleri & Iletisim Takip Raporu (${filterTitle})`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Görüşme Kaydı: ${meetings.length}`, pageWidth - 14, 22, {
    align: 'right'
  });

  const tableData = meetings.map((item, idx) => [
    idx + 1,
    item.meeting.date || '-',
    item.student.fullName,
    item.student.grade || '-',
    item.meeting.person || 'Veli',
    item.student.parentInfo?.motherPhone || item.student.parentInfo?.fatherPhone || '-',
    item.meeting.topic || '-',
    item.meeting.discussionSummary || '-',
    item.meeting.actionDecisions || '-'
  ]);

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Tarih',
        'Öğrenci',
        'Sınıf',
        'Görüşülen',
        'İletişim Tel',
        'Görüşme Konusu',
        'Görüşme Özeti & Notlar',
        'Alınan Kararlar & Eylemler'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [14, 116, 144], // Cyan / Teal 700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 32, fontStyle: 'bold' },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 26 },
      6: { cellWidth: 38 },
      7: { cellWidth: 55 },
      8: { cellWidth: 50 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Veli_Gorusmeleri_Raporu_${dateFile}.pdf`);
};

export const exportParentMeetingsExcel = (
  meetings: Array<{ student: Student; meeting: ParentMeetingRecord }>,
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const wb = XLSX.utils.book_new();
  const rows = meetings.map((item, idx) => ({
    'Sıra No': idx + 1,
    'Tarih': item.meeting.date,
    'Saat': item.meeting.time || '',
    'Öğrenci No': item.student.studentNumber,
    'Öğrenci Adı Soyadı': item.student.fullName,
    'Sınıfı': item.student.grade,
    'Görüşülen Kişi': item.meeting.person,
    'Anne Tel': item.student.parentInfo?.motherPhone || '',
    'Baba Tel': item.student.parentInfo?.fatherPhone || '',
    'Konu': item.meeting.topic,
    'Görüşme Özeti': item.meeting.discussionSummary,
    'Alınan Kararlar': item.meeting.actionDecisions,
    'Veliye İletildi': item.meeting.sharedWithParent ? 'Evet' : 'Hayır'
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Veli Görüşmeleri');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Veli_Gorusmeleri_${dateFile}.xlsx`);
};

/**
 * EXPORT 6: Gender Distribution PDF (Kız / Erkek Öğrenci Dağılımı ve Cinsiyet Analizi)
 */
export const exportGenderDistributionPdf = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(219, 39, 119); // Pink / Rose
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Ogrenci Cinsiyet Dagilimi ve Sinif Bazli Analiz Raporu (${filterTitle})`), 14, 22);

  const total = students.length;
  const girls = students.filter((s) => s.gender === 'Kız').length;
  const boys = students.filter((s) => s.gender === 'Erkek').length;
  const unspecified = total - girls - boys;

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam: ${total} (Kız: ${girls} - %${total ? Math.round((girls/total)*100) : 0}, Erkek: ${boys} - %${total ? Math.round((boys/total)*100) : 0})`, pageWidth - 14, 22, {
    align: 'right'
  });

  // Calculate grade rows
  const gradeMap: Record<string, { total: number; girls: number; boys: number }> = {};
  students.forEach((s) => {
    const gr = s.grade || 'Belirtilmemiş';
    if (!gradeMap[gr]) gradeMap[gr] = { total: 0, girls: 0, boys: 0 };
    gradeMap[gr].total += 1;
    if (s.gender === 'Kız') gradeMap[gr].girls += 1;
    else if (s.gender === 'Erkek') gradeMap[gr].boys += 1;
  });

  const gradeTableData = Object.entries(gradeMap)
    .sort(([a], [b]) => a.localeCompare(b, 'tr'))
    .map(([grade, data], idx) => {
      const girlPct = data.total > 0 ? Math.round((data.girls / data.total) * 100) : 0;
      const boyPct = data.total > 0 ? Math.round((data.boys / data.total) * 100) : 0;
      return [
        idx + 1,
        grade,
        data.total,
        `${data.girls} (%${girlPct})`,
        `${data.boys} (%${boyPct})`
      ];
    });

  autoTable(doc, {
    startY: 28,
    head: [['No', 'Sınıf / Şube', 'Toplam Öğrenci', 'Kız Öğrenci (Oran)', 'Erkek Öğrenci (Oran)']],
    body: gradeTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [190, 24, 93], // Rose 700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [30, 41, 59],
      valign: 'middle',
      halign: 'center'
    },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 50, fontStyle: 'bold', halign: 'left' },
      2: { cellWidth: 35 },
      3: { cellWidth: 45, textColor: [190, 24, 93], fontStyle: 'bold' },
      4: { cellWidth: 45, textColor: [29, 78, 216], fontStyle: 'bold' }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Cinsiyet_Dagilimi_Raporu_${dateFile}.pdf`);
};

export const exportGenderDistributionExcel = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const wb = XLSX.utils.book_new();

  const gradeMap: Record<string, { total: number; girls: number; boys: number }> = {};
  students.forEach((s) => {
    const gr = s.grade || 'Belirtilmemiş';
    if (!gradeMap[gr]) gradeMap[gr] = { total: 0, girls: 0, boys: 0 };
    gradeMap[gr].total += 1;
    if (s.gender === 'Kız') gradeMap[gr].girls += 1;
    else if (s.gender === 'Erkek') gradeMap[gr].boys += 1;
  });

  const rows = Object.entries(gradeMap)
    .sort(([a], [b]) => a.localeCompare(b, 'tr'))
    .map(([grade, data], idx) => ({
      'Sıra No': idx + 1,
      'Sınıf': grade,
      'Toplam Öğrenci': data.total,
      'Kız Sayısı': data.girls,
      'Kız Oranı (%)': data.total > 0 ? Math.round((data.girls / data.total) * 100) : 0,
      'Erkek Sayısı': data.boys,
      'Erkek Oranı (%)': data.total > 0 ? Math.round((data.boys / data.total) * 100) : 0
    }));

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Cinsiyet Dağılımı');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Cinsiyet_Dagilimi_${dateFile}.xlsx`);
};

/**
 * EXPORT 7: Club Roles & Class Distribution PDF (Kulüp Görevleri & Kulüplerin Sınıf Dağılımı)
 */
export const exportClubRolesPdf = (
  ensembles: Ensemble[],
  students: Student[],
  filterTitle: string = 'Tüm Kulüpler'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Kulup Gorevleri ve Kuluplerin Sinif Dagilimi Raporu (${filterTitle})`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Topluluk/Kulüp: ${ensembles.length}`, pageWidth - 14, 22, {
    align: 'right'
  });

  const studentMap = new Map(students.map((s) => [s.id, s]));

  const tableData: any[] = [];
  let rowIdx = 1;

  ensembles.forEach((ens) => {
    // Determine class breakdown for this ensemble
    const ensStudents = (ens.studentIds || [])
      .map((id) => studentMap.get(id))
      .filter((s): s is Student => Boolean(s));

    const classCounts: Record<string, number> = {};
    ensStudents.forEach((s) => {
      const g = s.grade || 'Belirtilmemiş';
      classCounts[g] = (classCounts[g] || 0) + 1;
    });

    const classDistributionStr = Object.entries(classCounts)
      .sort(([a], [b]) => a.localeCompare(b, 'tr'))
      .map(([gr, cnt]) => `${gr} (${cnt})`)
      .join(', ');

    ensStudents.forEach((st) => {
      const role = ens.studentRoles?.[st.id] || 'Kulüp Üyesi';
      tableData.push([
        rowIdx++,
        ens.name,
        ens.conductorOrLeader || 'Müzik Zümresi',
        classDistributionStr || 'Belirtilmemiş',
        st.studentNumber || '-',
        st.fullName,
        st.grade || '-',
        st.gender || '-',
        role,
        ens.rehearsalDay && ens.rehearsalTime ? `${ens.rehearsalDay} ${ens.rehearsalTime}` : ens.location || '-'
      ]);
    });
  });

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Kulüp / Topluluk',
        'Yönetici / Şef',
        'Kulübün Sınıf Dağılımı (Özet)',
        'Okul No',
        'Öğrenci Adı Soyadı',
        'Sınıfı',
        'Cinsiyet',
        'Kulüp Görevi / Rolü',
        'Çalışma Günü / Yeri'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [5, 150, 105], // Emerald 600
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 32, fontStyle: 'bold' },
      2: { cellWidth: 26 },
      3: { cellWidth: 45, fontSize: 7.5 },
      4: { cellWidth: 16, halign: 'center' },
      5: { cellWidth: 32, fontStyle: 'bold' },
      6: { cellWidth: 15, halign: 'center' },
      7: { cellWidth: 16, halign: 'center' },
      8: { cellWidth: 38, fontStyle: 'bold', textColor: [5, 150, 105] },
      9: { cellWidth: 38 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Kulup_Gorevleri_ve_Sinif_Dagilimi_${dateFile}.pdf`);
};

export const exportClubRolesExcel = (
  ensembles: Ensemble[],
  students: Student[],
  filterTitle: string = 'Tüm Kulüpler'
) => {
  const wb = XLSX.utils.book_new();
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const rows: any[] = [];
  let rowIdx = 1;

  ensembles.forEach((ens) => {
    const ensStudents = (ens.studentIds || [])
      .map((id) => studentMap.get(id))
      .filter((s): s is Student => Boolean(s));

    ensStudents.forEach((st) => {
      rows.push({
        'Sıra No': rowIdx++,
        'Kulüp / Topluluk Adı': ens.name,
        'Topluluk Türü': ens.type,
        'Yönetici / Şef': ens.conductorOrLeader || '',
        'Öğrenci No': st.studentNumber,
        'Öğrenci Adı Soyadı': st.fullName,
        'Öğrenci Sınıfı': st.grade,
        'Cinsiyet': st.gender || '',
        'Kulüp Görevi / Rolü': ens.studentRoles?.[st.id] || 'Kulüp Üyesi',
        'Beden / Kostüm': ens.studentSizes?.[st.id] || st.uniformSize || '',
        'Çalışma Günü': ens.rehearsalDay || '',
        'Çalışma Saati': ens.rehearsalTime || '',
        'Çalışma Yeri': ens.location || ''
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Kulüp Görevleri ve Sınıflar');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Kulup_Gorevleri_ve_Siniflar_${dateFile}.xlsx`);
};

/**
 * EXPORT 8: Master Consolidated School Analysis PDF (Toplu Kapsamlı Tüm Bilgiler Raporu)
 */
export const exportConsolidatedMasterPdf = (
  students: Student[],
  ensembles: Ensemble[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  doc.setFillColor(79, 70, 229); // Indigo 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Kapsamli Toplu Analiz ve Tum Ogrenci Bilgileri Raporu (${filterTitle})`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Öğrenci: ${students.length}`, pageWidth - 14, 22, {
    align: 'right'
  });

  const ensembleMap = new Map(ensembles.map((e) => [e.id, e]));

  const tableData = students.map((s, idx) => {
    const pieces = (s.instrumentInfo?.repertoireSongs || []).map((p) => p.title).join(', ');
    const meetingCount = (s.parentMeetings || []).length;
    const studentEnsembles = (s.assignedEnsembleIds || [])
      .map((id) => {
        const ens = ensembleMap.get(id);
        if (!ens) return '';
        const role = ens.studentRoles?.[s.id];
        return role ? `${ens.name} (${role})` : ens.name;
      })
      .filter(Boolean)
      .join(', ');

    return [
      idx + 1,
      s.studentNumber || '-',
      s.fullName,
      s.grade || '-',
      s.gender || '-',
      s.instrumentInfo?.playsInstrument ? `${s.instrumentInfo.instrumentName} (${s.instrumentInfo.level || 'Orta'})` : 'Yok',
      pieces || '-',
      studentEnsembles || '-',
      meetingCount > 0 ? `${meetingCount} Görüşme` : '-',
      s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone || '-'
    ];
  });

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Okul No',
        'Adı Soyadı',
        'Sınıf',
        'Cinsiyet',
        'Enstrüman',
        'Çaldığı Eserler',
        'Kulüp ve Görevleri',
        'Veli Görüşmesi',
        'Veli İletişim'
      ]
    ],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [67, 56, 202], // Indigo 700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 32, fontStyle: 'bold' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 15, halign: 'center' },
      5: { cellWidth: 30 },
      6: { cellWidth: 55 },
      7: { cellWidth: 50 },
      8: { cellWidth: 22, halign: 'center' },
      9: { cellWidth: 26 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 25;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.teacherTitle || 'Müzik Zümre Başkanı', 25, bottomY + 5);
        doc.text('İmza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(settings.principalTitle || 'Okul Müdürü', pageWidth - 70, bottomY + 5);
        doc.text('Onay / Mühür: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Toplu_Tum_Bilgiler_Raporu_${dateFile}.pdf`);
};

export const exportConsolidatedMasterExcel = (
  students: Student[],
  ensembles: Ensemble[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const wb = XLSX.utils.book_new();
  const ensembleMap = new Map(ensembles.map((e) => [e.id, e]));

  const rows = students.map((s, idx) => {
    const pieces = (s.instrumentInfo?.repertoireSongs || []).map((p) => p.title).join(', ');
    const meetingCount = (s.parentMeetings || []).length;
    const studentEnsembles = (s.assignedEnsembleIds || [])
      .map((id) => {
        const ens = ensembleMap.get(id);
        if (!ens) return '';
        const role = ens.studentRoles?.[s.id];
        return role ? `${ens.name} (${role})` : ens.name;
      })
      .filter(Boolean)
      .join(', ');

    return {
      'Sıra No': idx + 1,
      'Öğrenci No': s.studentNumber,
      'Adı Soyadı': s.fullName,
      'Sınıf': s.grade,
      'Cinsiyet': s.gender || '',
      'Beden': s.uniformSize || '',
      'Enstrüman': s.instrumentInfo?.instrumentName || '',
      'Enstrüman Düzeyi': s.instrumentInfo?.level || '',
      'Devam Durumu': s.instrumentInfo?.lessonStatus || '',
      'Çaldığı Eserler': pieces,
      'Kulüp & Topluluk Görevleri': studentEnsembles,
      'Veli Görüşme Sayısı': meetingCount,
      'Anne Adı': s.parentInfo?.motherName || '',
      'Anne Tel': s.parentInfo?.motherPhone || '',
      'Baba Adı': s.parentInfo?.fatherName || '',
      'Baba Tel': s.parentInfo?.fatherPhone || ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Toplu Rapor');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Toplu_Tum_Bilgiler_${dateFile}.xlsx`);
};

