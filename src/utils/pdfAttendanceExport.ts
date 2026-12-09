import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Ensemble, Student, EnsembleAttendanceRecord } from '../types';

/**
 * Generates and downloads a clean, professional PDF attendance sheet for an ensemble.
 */
export const exportEnsembleAttendancePdf = (
  ensemble: Ensemble,
  students: Student[],
  schoolName: string = 'Özel Bilim & Sanat Koleji',
  teacherName: string = 'Müzik Zümre Başkanlığı'
) => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  // Safe Turkish characters transliteration for standard jsPDF fonts
  const trToEn = (text: string = ''): string => {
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

  // Get active ensemble members who participate in the ensemble (Katılmıyor olanlar yoklamada listelenmez)
  const memberSet = new Set(ensemble.studentIds || []);
  students.forEach((s) => {
    if (s.assignedEnsembleIds?.includes(ensemble.id)) {
      memberSet.add(s.id);
    }
  });

  const memberStudents = students.filter((s) => {
    if (!memberSet.has(s.id)) return false;
    const part =
      ensemble.studentParticipation?.[s.id] ||
      (ensemble.studentRoles?.[s.id] === 'Hayır' ? 'Hayır' : 'Evet');
    return part !== 'Hayır';
  });
  const attendanceList: EnsembleAttendanceRecord[] = ensemble.attendanceHistory || [];

  // Sort attendance dates ascending
  const sortedAttendances = [...attendanceList].sort((a, b) => a.date.localeCompare(b.date));

  // Document Header
  doc.setFontSize(16);
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text(trToEn(schoolName.toUpperCase()), 14, 15);

  doc.setFontSize(12);
  doc.setTextColor(79, 70, 229); // indigo-600
  doc.text(trToEn(`${ensemble.name} - DERS & PROVA YOKLAMA CIZELGESI`), 14, 22);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  const dateStr = new Date().toLocaleDateString('tr-TR');
  doc.text(
    trToEn(
      `Rapor Tarihi: ${dateStr} | Toplam Uye: ${memberStudents.length} | Yapilan Prova: ${sortedAttendances.length} | Prova Gunu: ${ensemble.rehearsalDay} ${ensemble.rehearsalTime}`
    ),
    14,
    28
  );

  // Table Columns
  // Fixed cols: No, Ad Soyad, Enstruman/Rol, ...dates (up to 10), Geldi, Gelmedi, Oran %
  const dateCols = sortedAttendances.map((att) => {
    const parts = att.date.split('-');
    const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : att.date;
    return trToEn(formattedDate);
  });

  const headRow = [
    'No',
    'Ogrenci Adi Soyadi',
    'Sinif',
    'Rol / Enstruman',
    ...dateCols,
    'Geldi',
    'Gelmedi',
    'Devam %'
  ];

  const bodyRows = memberStudents.map((student) => {
    const role = ensemble.studentRoles?.[student.id] || student.instrumentInfo?.instrumentName || 'Uye';
    
    let attendedCount = 0;
    let absentCount = 0;

    const dateStatuses = sortedAttendances.map((att) => {
      const status = att.records[student.id];
      if (status === 'geldi') {
        attendedCount++;
        return 'G';
      } else if (status === 'gelmedi') {
        absentCount++;
        return 'Y'; // Yok
      } else if (status === 'izinli') {
        return 'I'; // Izinli
      } else if (status === 'raporlu') {
        return 'R'; // Raporlu
      } else if (status === 'gec') {
        attendedCount++;
        return 'Gc';
      }
      return '-';
    });

    const totalSessions = sortedAttendances.length;
    const rate = totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : 100;

    return [
      student.studentNumber,
      trToEn(student.fullName),
      student.grade,
      trToEn(role),
      ...dateStatuses,
      attendedCount.toString(),
      absentCount.toString(),
      `%${rate}`
    ];
  });

  autoTable(doc, {
    startY: 32,
    head: [headRow],
    body: bodyRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2,
      halign: 'center',
      valign: 'middle'
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 45, halign: 'left' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 32, halign: 'left' }
    },
    didParseCell: (data) => {
      // Highlight absent cells in soft red
      if (data.section === 'body' && data.column.index >= 4 && data.column.index < 4 + dateCols.length) {
        if (data.cell.raw === 'Y') {
          data.cell.styles.textColor = [225, 29, 72]; // rose-600
          data.cell.styles.fontStyle = 'bold';
        } else if (data.cell.raw === 'G') {
          data.cell.styles.textColor = [16, 185, 129]; // emerald-500
          data.cell.styles.fontStyle = 'bold';
        } else if (data.cell.raw === 'I' || data.cell.raw === 'R') {
          data.cell.styles.textColor = [217, 119, 6]; // amber-600
        }
      }
    }
  });

  // Footer / Signatures
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 12 : 180;
  
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    trToEn('Not: G = Derse/Provaya Katildi | Y = Gelmedi (Yoklama Kaydi) | I = Izinli | R = Raporlu | Gc = Gec Katildi'),
    14,
    finalY
  );

  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn('Muzik Bolumu ve Zumre Baskanligi'), 220, finalY + 8);
  doc.text(trToEn(teacherName), 220, finalY + 14);
  doc.text('Imza: .......................................', 220, finalY + 22);

  // Save the PDF
  const filename = `${ensemble.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_yoklama_raporu.pdf`;
  doc.save(filename);
};

/**
 * Formats a clean WhatsApp / Email text summary of an attendance record or overall ensemble status.
 * Can generate a full report, present-only list, or absent-only list.
 */
export const formatAttendanceTextReport = (
  ensemble: Ensemble,
  students: Student[],
  specificRecord?: EnsembleAttendanceRecord,
  reportType: 'all' | 'present' | 'absent' = 'all'
): string => {
  if (specificRecord) {
    const attended: string[] = [];
    const absent: string[] = [];
    const excused: string[] = [];

    const memberMap = new Map(students.map((s) => [s.id, s]));

    Object.entries(specificRecord.records).forEach(([stdId, status]) => {
      // Katılmıyor (Hayır) olarak işaretlenen öğrenciler yoklamada listelenmez
      const part =
        ensemble.studentParticipation?.[stdId] ||
        (ensemble.studentRoles?.[stdId] === 'Hayır' ? 'Hayır' : 'Evet');
      if (part === 'Hayır') return;

      const std = memberMap.get(stdId);
      const numPart = std?.studentNumber ? ` (#${std.studentNumber})` : '';
      const name = std ? `${std.fullName}${numPart} [${std.grade || 'Üye'}]` : 'Öğrenci';
      if (status === 'geldi' || status === 'gec') {
        attended.push(status === 'gec' ? `${name} (Geç Katıldı)` : name);
      } else if (status === 'gelmedi') {
        absent.push(name);
      } else if (status === 'izinli' || status === 'raporlu') {
        excused.push(`${name} (${status === 'raporlu' ? 'Raporlu' : 'İzinli'})`);
      }
    });

    const attachmentSection = (specificRecord.songTitle || specificRecord.attachmentName)
      ? `\n📑 *Çalışılan Eser / Nota:* ${specificRecord.songTitle || specificRecord.topic}` +
        (specificRecord.attachmentName ? ` (${specificRecord.attachmentName})` : '')
      : '';

    const teacherEvaluation = specificRecord.generalNote
      ? `\n\n📝 *Öğretmen Değerlendirmesi / Yorumu:*\n${specificRecord.generalNote}`
      : '';

    // Targeted: Only Present Students
    if (reportType === 'present') {
      return `🎵 *${ensemble.name.toUpperCase()} - DERS BİLGİLENDİRMESİ*\n\n` +
        `📅 *Ders Tarihi:* ${specificRecord.date}\n` +
        `📌 *İşlenen Konu:* ${specificRecord.topic || 'Genel Prova'}` +
        attachmentSection +
        teacherEvaluation +
        `\n\nİyi çalışmalar dileriz.`;
    }

    // Targeted: Only Absent Students
    if (reportType === 'absent') {
      return `🎵 *${ensemble.name.toUpperCase()} - DERS VE DEVAMSIZLIK BİLGİLENDİRMESİ*\n\n` +
        `📅 *Ders Tarihi:* ${specificRecord.date}\n` +
        `📌 *İşlenen Konu:* ${specificRecord.topic || 'Genel Prova'}` +
        attachmentSection +
        teacherEvaluation +
        `\n\nİyi çalışmalar dileriz.`;
    }

    // Standard Parent Message: Only Date, Topic, and Teacher Evaluation (No attendance lists, no portal footer)
    return `🎵 *${ensemble.name.toUpperCase()} - DERS BİLGİLENDİRMESİ*\n\n` +
      `📅 *Ders Tarihi:* ${specificRecord.date}\n` +
      `📌 *İşlenen Konu:* ${specificRecord.topic || 'Belirtilmedi'}` +
      attachmentSection +
      teacherEvaluation +
      `\n\nİyi çalışmalar dileriz.`;
  }

  // Overall attendance overview
  return `🎵 *${ensemble.name.toUpperCase()} - DERS VE PROVA YOKLAMA ÇİZELGESİ*\n` +
    `Toplam Yapılan Prova Sayısı: ${ensemble.attendanceHistory?.length || 0}\n` +
    `Topluluk Üye Sayısı: ${ensemble.studentIds?.length || 0}\n` +
    `Prova Günü & Saati: ${ensemble.rehearsalDay} ${ensemble.rehearsalTime}\n` +
    `Konum: ${ensemble.location}\n\n` +
    `Detaylı PDF yoklama dökümü sistemden indirilmiştir.`;
};
