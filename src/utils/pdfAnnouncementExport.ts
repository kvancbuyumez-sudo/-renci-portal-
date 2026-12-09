import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface AnnouncementExportOptions {
  schoolName?: string;
  departmentName?: string;
  subject: string;
  body: string;
  recipientStudentNames?: string[];
  attachedFiles?: { name: string; type?: string }[];
  dateStr?: string;
  teacherName?: string;
}

/**
 * Generates and downloads an official music department announcement / sheet music delivery letter PDF.
 */
export const exportAnnouncementPdf = ({
  schoolName = 'Özel Bilim & Sanat Koleji',
  departmentName = 'Müzik ve Sahne Sanatları Zümre Başkanlığı',
  subject,
  body,
  recipientStudentNames = [],
  attachedFiles = [],
  dateStr = new Date().toLocaleDateString('tr-TR'),
  teacherName = 'Müzik Zümre Öğretmenliği'
}: AnnouncementExportOptions) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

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

  // Header Box
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 12, 182, 28, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, 12, 182, 28, 'S');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(schoolName.toUpperCase()), 18, 22);

  doc.setFontSize(10);
  doc.setTextColor(79, 70, 229);
  doc.text(trToEn(departmentName), 18, 29);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(`Tarih: ${dateStr}`), 150, 22);
  doc.text(trToEn(`Resmi Duyuru & Nota Evraki`), 150, 29);

  // Subject
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn(`KONU: ${subject}`), 14, 48);

  // Target Recipient notice
  if (recipientStudentNames.length > 0) {
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const namesStr = recipientStudentNames.slice(0, 8).join(', ') + (recipientStudentNames.length > 8 ? ` ve diger ${recipientStudentNames.length - 8} ogrenci...` : '');
    doc.text(trToEn(`Ilgili Ogrenciler: ${namesStr}`), 14, 55);
  }

  // Body text
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  
  const splitBody = doc.splitTextToSize(trToEn(body), 182);
  doc.text(splitBody, 14, 65);

  let cursorY = 65 + splitBody.length * 6;

  // Attached files section
  if (attachedFiles.length > 0) {
    cursorY += 6;
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(trToEn('EKLENEN NOTALAR VE PARTISYONLAR:'), 14, cursorY);
    cursorY += 4;

    const fileRows = attachedFiles.map((f, i) => [
      (i + 1).toString(),
      trToEn(f.name),
      f.type ? trToEn(f.type.toUpperCase()) : 'NOTA BELGESI'
    ]);

    autoTable(doc, {
      startY: cursorY,
      head: [['#', 'Dosya / Nota Adi', 'Tur']],
      body: fileRows,
      theme: 'striped',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [79, 70, 229] },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 130 },
        2: { cellWidth: 42, halign: 'center' }
      }
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cursorY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 12 : cursorY + 25;
  } else {
    cursorY += 20;
  }

  // Signature Block
  if (cursorY > 240) {
    doc.addPage();
    cursorY = 30;
  }

  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn('Bilgilerinize arz ve rica olunur.'), 14, cursorY);
  
  doc.text(trToEn(schoolName), 130, cursorY + 10);
  doc.text(trToEn(departmentName), 130, cursorY + 16);
  doc.text(trToEn(teacherName), 130, cursorY + 22);
  doc.text('Imza: ...........................................', 130, cursorY + 30);

  // Download PDF
  const filename = `muzik_duyuru_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
};
