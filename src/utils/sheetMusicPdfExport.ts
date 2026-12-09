import jsPDF from 'jspdf';

export interface SheetMusicPdfOptions {
  title: string;
  composer?: string;
  ensembleName?: string;
  targetGrade?: string;
  category?: string;
  teacherNote?: string;
  studentName?: string;
  fileUrl?: string;
  fileType?: string;
  fileName?: string;
  dateStr?: string;
  schoolName?: string;
  departmentName?: string;
}

export interface GeneratedPdfResult {
  fileName: string;
  blob: Blob;
  file: File;
  dataUrl: string;
  download: () => void;
}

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

/**
 * Builds and returns a jsPDF instance for a sheet music document / score.
 */
export async function generateSheetMusicPdf(options: SheetMusicPdfOptions): Promise<GeneratedPdfResult> {
  const {
    title,
    composer,
    ensembleName,
    targetGrade,
    category = 'Nota Partisyonu & Calisma Odevi',
    teacherNote,
    studentName,
    fileUrl,
    fileType,
    fileName,
    dateStr = new Date().toLocaleDateString('tr-TR'),
    schoolName = 'ARMONI MUZIK AKADEMISI & TED KOLEJI',
    departmentName = 'Muzik ve Sahne Sanatlari Zumre Baskanligi'
  } = options;

  const safeBaseName = (title || fileName || 'nota_belgesi')
    .toLowerCase()
    .replace(/[^a-z0-9]/gi, '_');
  const safeFileName = `${safeBaseName}.pdf`;

  // If already a PDF URL/data URL and has no sheet transformation needed:
  if (fileUrl && (fileType === 'pdf' || fileName?.toLowerCase().endsWith('.pdf') || fileUrl.startsWith('data:application/pdf'))) {
    // If it's a data URL, we can convert it to blob
    let blob: Blob;
    if (fileUrl.startsWith('data:')) {
      const parts = fileUrl.split(',');
      const byteString = atob(parts[1]);
      const mime = parts[0].split(':')[1].split(';')[0];
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      blob = new Blob([ab], { type: mime });
    } else {
      try {
        const res = await fetch(fileUrl);
        blob = await res.blob();
      } catch {
        blob = new Blob([fileUrl], { type: 'application/pdf' });
      }
    }
    const file = new File([blob], safeFileName, { type: 'application/pdf' });
    const download = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = safeFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    return {
      fileName: safeFileName,
      blob,
      file,
      dataUrl: fileUrl,
      download
    };
  }

  // Create jsPDF instance
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 12;
  const printableWidth = pageWidth - margin * 2;

  // Header Box
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, 8, printableWidth, 24, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, 8, printableWidth, 24, 'S');

  // Title in header
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn(schoolName.toUpperCase()), margin + 4, 16);

  doc.setFontSize(8.5);
  doc.setTextColor(79, 70, 229);
  doc.text(trToEn(departmentName), margin + 4, 23);

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(`Tarih: ${dateStr}`), pageWidth - margin - 42, 16);
  doc.text(trToEn(`Tur: ${category}`), pageWidth - margin - 42, 23);

  // Student specific banner if present
  let currentY = 35;
  if (studentName) {
    doc.setFillColor(238, 242, 255);
    doc.rect(margin, currentY, printableWidth, 10, 'F');
    doc.setDrawColor(199, 210, 254);
    doc.rect(margin, currentY, printableWidth, 10, 'S');

    doc.setFontSize(9);
    doc.setTextColor(67, 56, 202);
    doc.text(trToEn(`Ogrenci / Veli: ${studentName}`), margin + 4, currentY + 6.5);
    currentY += 13;
  }

  // Song Title & Metadata Banner
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, currentY, printableWidth, 16, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, currentY, printableWidth, 16, 'S');

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn(title), margin + 4, currentY + 7);

  const subDetails = [
    composer ? `Besteci/Duzenleme: ${composer}` : null,
    ensembleName ? `Topluluk/Etut: ${ensembleName}` : null,
    targetGrade ? `Sinif: ${targetGrade}` : null,
    fileName ? `Dosya: ${fileName}` : null
  ].filter(Boolean).join('  |  ');

  if (subDetails) {
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(trToEn(subDetails), margin + 4, currentY + 13);
  }
  currentY += 19;

  // Teacher Note Box if present
  if (teacherNote && teacherNote.trim()) {
    doc.setFillColor(254, 252, 232);
    doc.rect(margin, currentY, printableWidth, 14, 'F');
    doc.setDrawColor(254, 240, 138);
    doc.rect(margin, currentY, printableWidth, 14, 'S');

    doc.setFontSize(7.5);
    doc.setTextColor(161, 98, 7);
    const noteText = trToEn(`OGRETMEN NOTU & YONERGE: ${teacherNote}`);
    doc.text(noteText, margin + 3, currentY + 6, {
      maxWidth: printableWidth - 6
    });
    currentY += 17;
  }

  // Check if image score is present
  const isImage = fileUrl && (
    fileUrl.startsWith('data:image/') ||
    fileType === 'image' ||
    /\.(png|jpe?g|webp|jfif|bmp)$/i.test(fileName || '') ||
    /\.(png|jpe?g|webp|jfif|bmp)$/i.test(fileUrl)
  );

  if (isImage && fileUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        if (!fileUrl.startsWith('data:')) {
          image.crossOrigin = 'anonymous';
        }
        image.onload = () => resolve(image);
        image.onerror = (err) => {
          // If crossOrigin failed, try without crossOrigin
          if (image.crossOrigin) {
            const retryImg = new Image();
            retryImg.onload = () => resolve(retryImg);
            retryImg.onerror = (e) => reject(e);
            retryImg.src = fileUrl;
          } else {
            reject(err);
          }
        };
        image.src = fileUrl;
      });

      const imgWidth = img.naturalWidth || img.width || 800;
      const imgHeight = img.naturalHeight || img.height || 600;
      const aspectRatio = imgWidth / (imgHeight || 1);

      const availableHeight = pageHeight - currentY - 14; // 14mm for footer
      let targetW = printableWidth;
      let targetH = targetW / aspectRatio;

      if (targetH > availableHeight) {
        targetH = availableHeight;
        targetW = targetH * aspectRatio;
      }

      const imgX = margin + (printableWidth - targetW) / 2;
      const format = (fileUrl.startsWith('data:image/png') || fileName?.toLowerCase().endsWith('.png')) ? 'PNG' : 'JPEG';

      try {
        doc.addImage(img, format, imgX, currentY, targetW, targetH);
        currentY += targetH + 3;
      } catch {
        // Fallback drawing if format conversion fails
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(`Nota Belgesi: ${fileName || title}`), margin, currentY + 10);
        currentY += 15;
      }
    } catch {
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(trToEn(`Nota Belgesi: ${fileName || title}`), margin, currentY + 10);
      currentY += 15;
    }
  } else {
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(trToEn('Bu eser notasi/partisyonu okul muzik arsivine kayitli olup ogrencilerimizin calismasi amaciyla paylasilmistir.'), margin, currentY + 10);
    currentY += 20;
  }

  // Footer
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
  doc.text(trToEn(`${schoolName} - Muzik Egitim ve Repertuvar Sistemi`), margin, pageHeight - 6);
  doc.text(trToEn(`Sayfa 1 / 1`), pageWidth - margin - 20, pageHeight - 6);

  const blob = doc.output('blob');
  const file = new File([blob], safeFileName, { type: 'application/pdf' });
  const dataUrl = doc.output('datauristring');

  const download = () => {
    doc.save(safeFileName);
  };

  return {
    fileName: safeFileName,
    blob,
    file,
    dataUrl,
    download
  };
}

/**
 * Converts any sheet music document, score image, or assigned archive piece
 * into a professional music department PDF and triggers the download.
 */
export async function exportSheetMusicAsPdf(options: SheetMusicPdfOptions): Promise<string> {
  const result = await generateSheetMusicPdf(options);
  result.download();
  return result.fileName;
}
