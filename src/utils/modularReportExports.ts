import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Student, Ensemble } from '../types';
import { loadAppSettings, getActiveSchoolName } from './storage';
import { trToEn } from './pdfTalentMapExport';

/**
 * 1. PARENT MEETINGS (Veli Görüşmeleri Raporu)
 */
export const exportParentMeetingsPdf = (students: Student[], filterTitle: string = 'Tüm Sınıflar') => {
  const settings = loadAppSettings();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  doc.setFillColor(15, 118, 110); // Teal 700
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Veli Gorusmeleri ve Rehberlik Takip Raporu (${filterTitle})`), 14, 22);

  const flatMeetings: Array<{
    studentNumber: string;
    fullName: string;
    grade: string;
    date: string;
    person: string;
    topic: string;
    summary: string;
    actions: string;
  }> = [];

  students.forEach((s) => {
    (s.parentMeetings || []).forEach((m) => {
      flatMeetings.push({
        studentNumber: s.studentNumber || '-',
        fullName: s.fullName,
        grade: s.grade || '-',
        date: m.date,
        person: m.person || 'Veli',
        topic: m.topic || 'Genel Müziksel Gelişim',
        summary: m.discussionSummary || '-',
        actions: m.actionDecisions || '-'
      });
    });
  });

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Görüşme Kaydı: ${flatMeetings.length}`, pageWidth - 14, 22, { align: 'right' });

  const tableData = flatMeetings.map((m, idx) => [
    idx + 1,
    m.date,
    m.studentNumber,
    m.fullName,
    m.grade,
    m.person,
    m.topic,
    m.summary,
    m.actions
  ]);

  autoTable(doc, {
    startY: 28,
    head: [['No', 'Tarih', 'Okul No', 'Öğrenci', 'Sınıf', 'Görüşülen Kişi', 'Görüşme Konusu', 'Görüşme Özeti & Notlar', 'Alınan Kararlar']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59], valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 32, fontStyle: 'bold' },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 20 },
      6: { cellWidth: 40, fontStyle: 'bold' },
      7: { cellWidth: 62 },
      8: { cellWidth: 55 }
    },
    didDrawPage: (data) => {
      const pageCount = doc.internal.pages.length - 1;
      if (data.pageNumber === pageCount) {
        const bottomY = doc.internal.pageSize.getHeight() - 22;
        doc.setFontSize(9);
        doc.text(settings.teacherName || 'Müzik Zümre Öğretmeni', 25, bottomY);
        doc.text(settings.principalName || 'Okul Müdürü', pageWidth - 70, bottomY);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Veli_Gorusmeleri_Raporu_${dateFile}.pdf`);
};

export const exportParentMeetingsExcel = (students: Student[]) => {
  const wb = XLSX.utils.book_new();
  const rows: Array<Record<string, unknown>> = [];
  let idx = 1;

  students.forEach((s) => {
    (s.parentMeetings || []).forEach((m) => {
      rows.push({
        'Sıra No': idx++,
        'Görüşme Tarihi': m.date,
        'Okul No': s.studentNumber,
        'Öğrenci Adı Soyadı': s.fullName,
        'Sınıf': s.grade,
        'Görüşülen Kişi': m.person,
        'Görüşme Konusu': m.topic,
        'Görüşme Özeti': m.discussionSummary,
        'Alınan Kararlar': m.actionDecisions,
        'Veliyle Paylaşıldı': m.sharedWithParent ? 'Evet' : 'Hayır'
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Veli Görüşmeleri');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Veli_Gorusmeleri_Listesi_${dateFile}.xlsx`);
};

/**
 * 2. GENDER & DEMOGRAPHICS (Kız / Erkek Dağılımı ve Beden Raporu)
 */
export const exportGenderDistributionPdf = (students: Student[], filterTitle: string = 'Tüm Sınıflar') => {
  const settings = loadAppSettings();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  doc.setFillColor(219, 39, 119); // Pink 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Ogrenci Cinsiyet (Kiz/Erkek) ve Kostum Beden Dagilimi (${filterTitle})`), 14, 22);

  const femaleCount = students.filter((s) => s.gender === 'Kız').length;
  const maleCount = students.filter((s) => s.gender === 'Erkek').length;
  const unspecified = students.length - femaleCount - maleCount;

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Kız: ${femaleCount} (%${students.length ? Math.round((femaleCount / students.length) * 100) : 0}) | Erkek: ${maleCount} (%${students.length ? Math.round((maleCount / students.length) * 100) : 0}) | Toplam: ${students.length}`, 14, 30);

  const tableData = students.map((s, idx) => [
    idx + 1,
    s.studentNumber || '-',
    s.fullName,
    s.grade || '-',
    s.gender || 'Belirtilmedi',
    s.uniformSize || 'Belirtilmedi',
    s.instrumentInfo?.playsInstrument ? s.instrumentInfo.instrumentName : 'Müzik Dersi',
    s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone || '-'
  ]);

  autoTable(doc, {
    startY: 35,
    head: [['No', 'Okul No', 'Öğrenci Adı Soyadı', 'Sınıf', 'Cinsiyet', 'Kostüm Bedeni', 'Çaldığı Enstrüman', 'Veli İletişim']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [219, 39, 119], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59], valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 45, fontStyle: 'bold' },
      3: { cellWidth: 18, halign: 'center' },
      4: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 32 },
      7: { cellWidth: 25 }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Cinsiyet_ve_Beden_Dagilimi_Raporu_${dateFile}.pdf`);
};

export const exportGenderDistributionExcel = (students: Student[], ensembles: Ensemble[] = []) => {
  const wb = XLSX.utils.book_new();
  const rows = students.map((s, idx) => ({
    'Sıra No': idx + 1,
    'Okul No': s.studentNumber || '',
    'Öğrenci Adı Soyadı': s.fullName,
    'Sınıf': s.grade || '',
    'Cinsiyet': s.gender || 'Belirtilmedi',
    'Kostüm / Beden': s.uniformSize || 'Belirtilmedi',
    'Enstrüman': s.instrumentInfo?.playsInstrument ? s.instrumentInfo.instrumentName : 'Yok',
    'Kulüpler': (s.assignedEnsembleIds || [])
      .map((id) => {
        const ens = ensembles.find((e) => e.id === id);
        return ens?.name || (id === 'ens-koro' ? 'Okul Korosu' : id === 'ens-orkestra' ? 'Çoksesli Orkestra' : id === 'ens-keman' ? 'Keman Grubu' : id === 'ens-gitar' ? 'Gitar Topluluğu' : id === 'ens-davul' ? 'Ritm Grubu' : id);
      })
      .filter(Boolean)
      .join(', ') || 'Yok',
    'Veli Telefon': s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone || ''
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Cinsiyet ve Beden');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Cinsiyet_ve_Beden_Dagilimi_${dateFile}.xlsx`);
};

/**
 * 3. CLUB TASKS & CLASS BREAKDOWN (Kulüp Görevleri ve Hangi Sınıfta Oldukları Raporu)
 */
export const exportClubRosterPdf = (
  ensembles: Ensemble[],
  students: Student[],
  filterTitle: string = 'Tüm Kulüpler'
) => {
  const settings = loadAppSettings();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Muzik Kulupleri, Topluluk Gorev Dagilimi ve Sinif Listesi (${filterTitle})`), 14, 22);

  // Flat club tasks
  const flatClubMembers: Array<{
    ensembleName: string;
    ensembleType: string;
    studentNumber: string;
    fullName: string;
    grade: string;
    gender: string;
    role: string;
    instrument: string;
  }> = [];

  ensembles.forEach((ens) => {
    (ens.studentIds || []).forEach((stId) => {
      const student = students.find((s) => s.id === stId);
      if (student) {
        flatClubMembers.push({
          ensembleName: ens.name,
          ensembleType: ens.type,
          studentNumber: student.studentNumber || '-',
          fullName: student.fullName,
          grade: student.grade || '-',
          gender: student.gender || '-',
          role: ens.studentRoles?.[student.id] || 'Topluluk Üyesi',
          instrument: student.instrumentInfo?.playsInstrument ? (student.instrumentInfo.instrumentName || 'Enstrüman') : '-'
        });
      }
    });
  });

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Kulüp Görevi / Üye: ${flatClubMembers.length}`, pageWidth - 14, 22, { align: 'right' });

  const tableData = flatClubMembers.map((m, idx) => [
    idx + 1,
    m.ensembleName,
    m.studentNumber,
    m.fullName,
    m.grade,
    m.gender,
    m.role,
    m.instrument
  ]);

  autoTable(doc, {
    startY: 28,
    head: [['No', 'Kulüp / Topluluk Adı', 'Okul No', 'Öğrenci Adı Soyadı', 'Sınıf', 'Cinsiyet', 'Kulüp Görevi / Pozisyonu', 'Çaldığı Enstrüman']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59], valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 45, fontStyle: 'bold' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 40, fontStyle: 'bold' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 55, fontStyle: 'bold', textColor: [4, 120, 87] },
      7: { cellWidth: 40 }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Kulup_Gorevleri_ve_Sinif_Dagilimi_${dateFile}.pdf`);
};

export const exportClubRosterExcel = (ensembles: Ensemble[], students: Student[]) => {
  const wb = XLSX.utils.book_new();
  const rows: Array<Record<string, unknown>> = [];
  let idx = 1;

  ensembles.forEach((ens) => {
    (ens.studentIds || []).forEach((stId) => {
      const student = students.find((s) => s.id === stId);
      if (student) {
        rows.push({
          'Sıra No': idx++,
          'Kulüp / Topluluk Adı': ens.name,
          'Topluluk Türü': ens.type,
          'Okul No': student.studentNumber,
          'Öğrenci Adı Soyadı': student.fullName,
          'Sınıfı': student.grade,
          'Cinsiyeti': student.gender || 'Belirtilmedi',
          'Kulüpteki Görevi': ens.studentRoles?.[student.id] || 'Üye',
          'Enstrümanı': student.instrumentInfo?.playsInstrument ? student.instrumentInfo.instrumentName : 'Yok',
          'Veli Telefon': student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || ''
        });
      }
    });
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Kulüp Görevleri');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Kulup_Gorevleri_ve_Sinif_Dagilimi_${dateFile}.xlsx`);
};

/**
 * 4. ETÜT / EK ÇALIŞMA RAPORU (Öğrenci Ek Çalışmaları ve Gelişimleri)
 */
export const exportExtraWorkSessionsPdf = (students: Student[], filterTitle: string = 'Tüm Sınıflar') => {
  const settings = loadAppSettings();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  doc.setFillColor(79, 70, 229); // Indigo 600
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Ogrenci Muzik Etutleri & Ek Calisma Takip Raporu (${filterTitle})`), 14, 22);

  const flatSessions: Array<{
    date: string;
    studentNumber: string;
    fullName: string;
    grade: string;
    topic: string;
    duration: string;
    content: string;
    outcome: string;
  }> = [];

  students.forEach((s) => {
    (s.extraWorkSessions || []).forEach((ew) => {
      flatSessions.push({
        date: ew.date,
        studentNumber: s.studentNumber || '-',
        fullName: s.fullName,
        grade: s.grade || '-',
        topic: ew.topic,
        duration: ew.durationMinutes ? `${ew.durationMinutes} dk` : '-',
        content: ew.contentNotes || '-',
        outcome: ew.outcome || '-'
      });
    });
  });

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tarih: ${dateStr} | Toplam Etüt Kaydı: ${flatSessions.length}`, pageWidth - 14, 22, { align: 'right' });

  const tableData = flatSessions.map((es, idx) => [
    idx + 1,
    es.date,
    es.studentNumber,
    es.fullName,
    es.grade,
    es.duration,
    es.topic,
    es.content,
    es.outcome
  ]);

  autoTable(doc, {
    startY: 28,
    head: [['No', 'Tarih', 'Okul No', 'Öğrenci Adı Soyadı', 'Sınıf', 'Süre', 'Etüt / Çalışma Konusu', 'Çalışma İçeriği', 'Sonuç & Hedef']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59], valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 35, fontStyle: 'bold' },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 14, halign: 'center' },
      6: { cellWidth: 45, fontStyle: 'bold' },
      7: { cellWidth: 65 },
      8: { cellWidth: 50 }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Ogrenci_Etut_ve_Ek_Calisma_Raporu_${dateFile}.pdf`);
};
