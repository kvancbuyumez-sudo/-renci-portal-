import { ArchiveItem } from '../types';
import jsPDF from 'jspdf';
import { renderPdfPageToDataUrl } from './pdfRenderUtils';

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Trigger download for an archive item (original file or annotated canvas).
 */
export function downloadArchiveFile(item: ArchiveItem, canvasDataUrl?: string) {
  const link = document.createElement('a');
  const urlToDownload = canvasDataUrl || item.fileUrl;

  let ext = 'pdf';
  if (item.fileType === 'excel') ext = 'xlsx';
  else if (item.fileType === 'word') ext = 'docx';
  else if (item.fileType === 'ppt' || item.fileType === 'pptx') ext = 'pptx';
  else if (item.fileType === 'image') ext = 'png';
  else if (item.fileType === 'audio') ext = 'mp3';
  else if (item.fileName && item.fileName.includes('.')) {
    ext = item.fileName.split('.').pop() || 'pdf';
  }

  const safeTitle = (item.title || item.fileName || 'arsiv_materyali')
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöç]/gi, '_');

  link.download = canvasDataUrl ? `${safeTitle}_ogretmen_notlu.png` : `${safeTitle}.${ext}`;
  link.href = urlToDownload;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Print the archive sheet music or document cleanly on a single page
 * and close the print window automatically after confirmation/cancellation.
 */
export function printArchiveDocument(item: ArchiveItem, imageToPrint?: string) {
  const src = imageToPrint || item.annotatedCanvasData || item.thumbnailUrl || item.fileUrl || '';

  const printWindow = window.open('', '_blank', 'width=900,height=800');
  if (!printWindow) {
    return;
  }

  const isImgUrl = (url: string) =>
    url.startsWith('data:image') ||
    /\.(png|jpe?g|webp|gif|bmp|jfif)($|\?)/i.test(url) ||
    url.includes('images.unsplash.com');

  const isImage = isImgUrl(src);
  const isPdfDataUrl =
    !isImage &&
    src.startsWith('data:') &&
    (src.startsWith('data:application/pdf') ||
      item.fileType === 'pdf' ||
      (item.fileName || '').toLowerCase().endsWith('.pdf'));

  const writePrintableHtml = (resolvedSrc: string, resolvedIsImage: boolean) => {
    const safeTitle = escapeHtml(item.title || 'Nota');
    const safeCategory = escapeHtml(item.category || '');
    const metaParts = [
      item.authorOrComposer ? `Besteci / Düzenleme: ${escapeHtml(item.authorOrComposer)}` : '',
      item.targetGrade ? `Sınıf: ${escapeHtml(item.targetGrade)}` : '',
      item.ensembleName ? `Kulüp: ${escapeHtml(item.ensembleName)}` : ''
    ]
      .filter(Boolean)
      .join(' • ');

    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${safeTitle} - Yazdır</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 6mm;
            }
            * {
              box-sizing: border-box;
            }
            html, body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              margin: 0;
              padding: 0;
              width: 100%;
              color: #0f172a;
              background: #f8fafc;
            }
            .no-print-bar {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
              padding: 10px 16px;
              background: #0f172a;
              color: #ffffff;
              font-size: 13px;
            }
            .no-print-actions {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            .btn {
              border: 0;
              border-radius: 8px;
              padding: 7px 14px;
              font-size: 12px;
              font-weight: 700;
              cursor: pointer;
            }
            .btn-print {
              background: #2563eb;
              color: #ffffff;
            }
            .btn-close {
              background: #334155;
              color: #e2e8f0;
            }
            .print-sheet {
              display: grid;
              grid-template-rows: auto minmax(0, 1fr) auto;
              width: 100%;
              max-width: 210mm;
              height: calc(100vh - 56px);
              margin: 8px auto;
              padding: 12px 16px;
              background: #ffffff;
              border-radius: 10px;
              box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
              overflow: hidden;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              gap: 12px;
              border-bottom: 1.5px solid #0f172a;
              padding-bottom: 6px;
              margin-bottom: 8px;
            }
            .title {
              font-size: 16px;
              font-weight: 700;
              margin: 0;
              line-height: 1.25;
            }
            .meta {
              font-size: 11px;
              color: #475569;
              margin-top: 2px;
            }
            .category-badge {
              font-size: 10px;
              font-weight: 700;
              background: #f1f5f9;
              padding: 4px 9px;
              border-radius: 6px;
              border: 1px solid #cbd5e1;
              white-space: nowrap;
            }
            .score-container {
              min-height: 0;
              min-width: 0;
              width: 100%;
              height: 100%;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
            }
            img.score-image {
              max-width: 100%;
              max-height: 100%;
              width: auto;
              height: auto;
              object-fit: contain;
              display: block;
            }
            .footer {
              margin-top: 6px;
              font-size: 9px;
              color: #64748b;
              display: flex;
              justify-content: space-between;
              border-top: 1px solid #e2e8f0;
              padding-top: 4px;
            }
            @media print {
              .no-print {
                display: none !important;
              }
              html, body {
                width: 100% !important;
                height: 97vh !important;
                max-height: 97vh !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden !important;
                background: #ffffff !important;
              }
              .print-sheet {
                width: 100% !important;
                max-width: 100% !important;
                height: 97vh !important;
                max-height: 97vh !important;
                margin: 0 !important;
                padding: 0 !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                overflow: hidden !important;
                page-break-inside: avoid !important;
                break-inside: avoid !important;
                page-break-after: avoid !important;
                break-after: avoid !important;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print no-print-bar">
            <span><strong>${safeTitle}</strong> • Yazdırma Önizleme</span>
            <div class="no-print-actions">
              <button type="button" class="btn btn-print" onclick="window.print()">Yazdır</button>
              <button type="button" class="btn btn-close" onclick="window.close()">Kapat</button>
            </div>
          </div>

          <div class="print-sheet">
            <div class="header">
              <div>
                <h1 class="title">${safeTitle}</h1>
                ${metaParts ? `<div class="meta">${metaParts}</div>` : ''}
              </div>
              ${safeCategory ? `<div class="category-badge">${safeCategory}</div>` : ''}
            </div>

            <div class="score-container">
              ${
                resolvedIsImage
                  ? `<img src="${resolvedSrc}" class="score-image" alt="${safeTitle}" />`
                  : `<p style="padding: 32px; border: 1px dashed #94a3b8; border-radius: 8px; font-size: 13px; text-align: center;">
                      <strong>${escapeHtml(item.fileName || item.title)}</strong><br/>
                      Bu belge (${escapeHtml((item.fileType || 'dosya').toUpperCase())}) formatındadır. Tarayıcıdan yazdırmak için belgenin orijinalini indirip açabilirsiniz.
                    </p>`
              }
            </div>

            <div class="footer">
              <span>TED Koleji Müzik Bölümü & Koro/Orkestra Arşivi</span>
              <span>Tarih: ${new Date().toLocaleDateString('tr-TR')}</span>
            </div>
          </div>

          <script>
            (function() {
              var printTriggered = false;
              var windowClosed = false;

              function safeClose() {
                if (windowClosed) return;
                windowClosed = true;
                try {
                  window.close();
                } catch (e) {}
              }

              window.addEventListener('afterprint', function() {
                setTimeout(safeClose, 150);
              });
              window.onafterprint = function() {
                setTimeout(safeClose, 150);
              };

              if (window.matchMedia) {
                var mql = window.matchMedia('print');
                var onMediaChange = function(e) {
                  if (!e.matches && printTriggered) {
                    setTimeout(safeClose, 200);
                  }
                };
                if (mql && mql.addEventListener) {
                  mql.addEventListener('change', onMediaChange);
                } else if (mql && mql.addListener) {
                  mql.addListener(onMediaChange);
                }
              }

              function startPrint() {
                if (printTriggered) return;
                printTriggered = true;
                try { window.focus(); } catch (e) {}
                setTimeout(function() {
                  var beforePrint = Date.now();
                  window.print();
                  var elapsed = Date.now() - beforePrint;
                  if (elapsed > 500) {
                    setTimeout(safeClose, 200);
                  }
                }, 150);
              }

              window.onload = function() {
                var img = document.querySelector('img.score-image');
                if (img && !img.complete) {
                  var fallbackTimer = setTimeout(startPrint, 2500);
                  img.onload = function() {
                    clearTimeout(fallbackTimer);
                    startPrint();
                  };
                  img.onerror = function() {
                    clearTimeout(fallbackTimer);
                    startPrint();
                  };
                } else {
                  setTimeout(startPrint, 200);
                }
              };
            })();
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (isPdfDataUrl) {
    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8" /><title>${escapeHtml(item.title)} - Hazırlanıyor...</title></head>
        <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; color: #334155;">
          <div style="text-align: center;">
            <p style="font-size: 14px; font-weight: 600;">Nota yazdırma için hazırlanıyor...</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();

    renderPdfPageToDataUrl(src, 1, 1600)
      .then((res) => {
        if (printWindow.closed) return;
        if (res && res.dataUrl) {
          writePrintableHtml(res.dataUrl, true);
        } else {
          writePrintableHtml(src, false);
        }
      })
      .catch(() => {
        if (!printWindow.closed) {
          writePrintableHtml(src, false);
        }
      });
    return;
  }

  writePrintableHtml(src, isImage);
}

/**
 * Convert archive item (sheet music or document image) into a pristine, full-page A4 PDF.
 * User requirement:
 * "Arşiv bölümünde belgeleri notaları pdf e çevirip gönderirken tam sayfa yap notaları belgeleri küçültme tam görünebilsin"
 * "arşivden whatsup dan yollarkende pdf e çevir birde yollarken belgenin üzerine bilgilendirme yazısı olmasın nasıl kaydettiysem o şekilde göndermemi sağla"
 */
export async function exportArchiveItemFullPagePdf(
  item: ArchiveItem
): Promise<{ filename: string; doc?: jsPDF; downloadUrl?: string }> {
  const safeName = (item.title || item.fileName || 'Muzik_Notasi')
    .replace(/[^a-zA-Z0-9çÇğĞıİöÖşŞüÜ_-]/g, '_')
    .replace(/\s+/g, '_');
  const filename = `${safeName}.pdf`;

  // 1. If it's already a PDF, trigger clean download
  if (
    item.fileType === 'pdf' ||
    item.fileUrl?.startsWith('data:application/pdf') ||
    item.fileName?.toLowerCase().endsWith('.pdf')
  ) {
    const link = document.createElement('a');
    link.href = item.fileUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { filename, downloadUrl: item.fileUrl };
  }

  // 2. If it's an image or score: render full-page into A4 jsPDF with ZERO headers/watermarks
  const imageSrc = item.annotatedCanvasData || item.fileUrl || item.thumbnailUrl;
  if (imageSrc) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width || 1200;
          const height = img.naturalHeight || img.height || 1600;
          const isLandscape = width > height;

          const doc = new jsPDF({
            orientation: isLandscape ? 'landscape' : 'portrait',
            unit: 'mm',
            format: 'a4'
          });

          const pageWidth = isLandscape ? 297 : 210;
          const pageHeight = isLandscape ? 210 : 297;

          // Full page fit (tam sayfa, not küçültme)
          const imgRatio = width / height;
          const pageRatio = pageWidth / pageHeight;

          let renderWidth = pageWidth;
          let renderHeight = pageHeight;
          let x = 0;
          let y = 0;

          if (imgRatio > pageRatio) {
            // Wider: match width, center vertically
            renderWidth = pageWidth;
            renderHeight = pageWidth / imgRatio;
            y = (pageHeight - renderHeight) / 2;
          } else {
            // Taller: match height, center horizontally
            renderHeight = pageHeight;
            renderWidth = pageHeight * imgRatio;
            x = (pageWidth - renderWidth) / 2;
          }

          // Full-page, crystal-clear, ZERO watermark or informational text overlays
          doc.addImage(img, 'JPEG', x, y, renderWidth, renderHeight, undefined, 'FAST');
          doc.save(filename);
          resolve({ filename, doc });
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => {
        const link = document.createElement('a');
        link.href = imageSrc;
        link.download = item.fileName || filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        resolve({ filename });
      };
      img.src = imageSrc;
    });
  }

  return { filename };
}

/**
 * Share archive item details via WhatsApp after converting to pristine PDF
 */
export async function shareArchiveItemWhatsApp(
  item: ArchiveItem,
  schoolName: string = 'TED Koleji Müzik Bölümü',
  customPhone?: string
) {
  let generatedFilename = `${item.title}.pdf`;
  try {
    const res = await exportArchiveItemFullPagePdf(item);
    if (res.filename) generatedFilename = res.filename;
  } catch (err) {
    console.warn('PDF export failed before WhatsApp:', err);
  }

  const lines = [
    `🎼 *${item.title.toUpperCase()}*`,
    `📂 *Kategori:* ${item.category}`,
    item.authorOrComposer ? `🎵 *Besteci / Sanatçı:* ${item.authorOrComposer}` : null,
    item.targetGrade ? `🎓 *Sınıf Düzeyi:* ${item.targetGrade}` : null,
    item.ensembleName ? `👥 *Topluluk:* ${item.ensembleName}` : null,
    `📄 *PDF Belgesi:* ${generatedFilename} (Cihazınıza tam sayfa PDF olarak kaydedildi, sohbete dosya eki olarak gönderebilirsiniz.)`,
    item.description ? `📝 *Açıklama:* ${item.description}` : null,
    `━━━━━━━━━━━━━━━━━━━━`,
    `📌 *${schoolName} Müzik Arşivi*`
  ].filter(Boolean);

  const text = encodeURIComponent(lines.join('\n'));
  const phoneParam = customPhone ? `phone=${customPhone.replace(/\D/g, '')}&` : '';
  window.open(`https://api.whatsapp.com/send?${phoneParam}text=${text}`, '_blank');
}

/**
 * Share multiple archive items via WhatsApp
 */
export function shareBulkArchiveItemsWhatsApp(items: ArchiveItem[], schoolName: string = 'TED Koleji Müzik Bölümü') {
  if (!items || items.length === 0) return;

  const lines = [
    `🎼 *${schoolName.toUpperCase()} - TOPLU NOTA & BELGE PAYLAŞIMI*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `📦 *Toplam Paylaşılan Materyal:* ${items.length} Adet`,
    ``,
    ...items.flatMap((item, idx) => [
      `*${idx + 1}. ${item.title}*`,
      `   📂 Kategori: ${item.category}`,
      item.authorOrComposer ? `   🎵 Besteci / Yazar: ${item.authorOrComposer}` : null,
      item.targetGrade ? `   🎓 Sınıf: ${item.targetGrade}` : null,
      item.ensembleName ? `   👥 Topluluk: ${item.ensembleName}` : null,
      item.fileName ? `   📄 Dosya: ${item.fileName}` : null,
      ``
    ]).filter((l): l is string => l !== null),
    `━━━━━━━━━━━━━━━━━━━━`,
    `📌 *Müzik Arşivi ve ders planı sisteminde kayıtlıdır.*`
  ];

  const text = encodeURIComponent(lines.join('\n'));
  window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
}

/**
 * Share multiple archive items via Email (mailto)
 */
export function shareBulkArchiveItemsEmail(items: ArchiveItem[], schoolName: string = 'TED Koleji Müzik Bölümü') {
  if (!items || items.length === 0) return;

  const subject = encodeURIComponent(`[${schoolName}] Toplu Nota & Belge Paylaşımı (${items.length} Dosya)`);
  const lines = [
    `Sayın Öğretmenim / İlgili Makam,`,
    ``,
    `${schoolName} müzik arşivinden seçilen ${items.length} adet belge ve notanın listesi aşağıdadır:`,
    ``,
    ...items.map((item, idx) => {
      const details = [
        item.category,
        item.authorOrComposer ? `Besteci: ${item.authorOrComposer}` : null,
        item.targetGrade ? `Sınıf: ${item.targetGrade}` : null,
        item.ensembleName ? `Kulüp: ${item.ensembleName}` : null
      ].filter(Boolean).join(' • ');

      return `${idx + 1}. ${item.title} (${details})`;
    }),
    ``,
    `İyi çalışmalar dileriz.`,
    `${schoolName}`
  ];

  const body = encodeURIComponent(lines.join('\n'));
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
}

/**
 * Share archive item details via Email after converting to pristine PDF
 */
export async function shareArchiveItemEmail(
  item: ArchiveItem,
  schoolName: string = 'TED Koleji Müzik Bölümü',
  customRecipient?: string
) {
  let generatedFilename = `${item.title}.pdf`;
  try {
    const res = await exportArchiveItemFullPagePdf(item);
    if (res.filename) generatedFilename = res.filename;
  } catch (err) {
    console.warn('PDF export failed before Email:', err);
  }

  const subject = encodeURIComponent(`[${schoolName}] Nota & Belge: ${item.title} (PDF Ektedir)`);
  const lines = [
    `Sayın Öğretmenim / İlgili Makam / Değerli Velimiz,`,
    ``,
    `"${item.title}" başlıklı müzik nota ve çalışma belgesi tam sayfa PDF formatında hazırlanmış ve ekte bilginize sunulmuştur:`,
    ``,
    `• Eser / Belge Adı: ${item.title}`,
    `• Kategori: ${item.category}`,
    item.authorOrComposer ? `• Besteci / Düzenleme: ${item.authorOrComposer}` : null,
    item.targetGrade ? `• Sınıf Düzeyi: ${item.targetGrade}` : null,
    item.ensembleName ? `• Kulüp / Topluluk: ${item.ensembleName}` : null,
    `• PDF Dosyası: ${generatedFilename}`,
    item.description ? `• Açıklama: ${item.description}` : null,
    ``,
    `İyi çalışmalar dileriz.`,
    `${schoolName}`
  ].filter(Boolean);

  const body = encodeURIComponent(lines.join('\n'));
  window.location.href = `mailto:${customRecipient || ''}?subject=${subject}&body=${body}`;
}

/**
 * Strictly check if an archive item is an image file (PNG, JPEG, etc.).
 * User requirement: "png kaydettiklerimin önizlemesini göremiyorum hatayı düzelt"
 */
export function isPngOrJpeg(item?: { fileName?: string; fileUrl?: string; fileType?: string; thumbnailUrl?: string; annotatedCanvasData?: string } | null): boolean {
  if (!item) return false;

  const name = (item.fileName || '').toLowerCase();
  const url = (item.fileUrl || '').toLowerCase();
  const thumb = (item.thumbnailUrl || '').toLowerCase();
  const canvas = (item.annotatedCanvasData || '').toLowerCase();

  // If explicitly declared as image
  if (item.fileType === 'image') return true;

  // Any data image URL
  if (
    url.startsWith('data:image/') ||
    thumb.startsWith('data:image/') ||
    canvas.startsWith('data:image/')
  ) {
    return true;
  }

  // File extension checks
  const imgRegex = /\.(png|jpe?g|webp|jfif|pjpeg|bmp|gif)($|\?)/i;
  if (imgRegex.test(name) || imgRegex.test(url) || imgRegex.test(thumb)) {
    return true;
  }

  if (url.includes('images.unsplash.com')) return true;

  // Browser FileReader fallback for images saved as application/octet-stream
  if (url.startsWith('data:') && (name.includes('.png') || name.includes('.jpg') || name.includes('.jpeg'))) {
    return true;
  }

  return false;
}

export interface EtudHomeworkTemplateParams {
  categoryTitle?: string;
  studentName: string;
  pieceTitle: string;
  rehearsalDate?: string;
  fileName?: string;
  teacherInstruction?: string;
}

/**
 * Standardized Etüt / Nota / Çalışma Ödevi message template requested by teacher:
 * Matches exact format across all channels without inconsistencies.
 */
export function formatEtudHomeworkMessage(params: EtudHomeworkTemplateParams): string {
  const cat = (params.categoryTitle || 'Keman Etüd').trim();
  const headerTitle = cat.toUpperCase().includes('ÖDEV') || cat.toUpperCase().includes('NOTA')
    ? cat.toUpperCase()
    : `${cat.toUpperCase()} - NOTA & ÇALIŞMA ÖDEVİ`;
  const date = params.rehearsalDate || new Date().toISOString().split('T')[0];
  const file = params.fileName || `${params.pieceTitle}.pdf`;
  const instruction =
    params.teacherInstruction && params.teacherInstruction.trim()
      ? params.teacherInstruction.trim()
      : `${cat} çalışmamız kapsamında "${params.pieceTitle}" eserinin notası/partisyonu ekte paylaşılmıştır. Lütfen sonraki provamıza kadar partisyonunuzu inceleyip çalışınız.`;

  return [
    `${headerTitle}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `Sevgili ${params.studentName} ve Sayın Velimiz,`,
    `Öğretmeniniz tarafından "${cat}" çalışması için çalışma belgesi / ödev partisyonu paylaşıldı:`,
    `📌 Eser / Ödev: ${params.pieceTitle}`,
    `📅 Prova Tarihi: ${date}`,
    `📄 Belge Dosyası: ${file}`,
    `💬 Öğretmen Notu & Yönerge:`,
    `${instruction}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `Lütfen sonraki provamıza kadar eseri dikkatle çalışınız.`
  ].join('\n');
}

/**
 * Format and send an archive document directly to a student's or parent's WhatsApp
 */
export function shareArchiveItemToStudentWhatsApp(
  item: ArchiveItem,
  studentName: string,
  recipientPhone: string,
  customMessage?: string,
  schoolName: string = 'TED Koleji Müzik Bölümü',
  rehearsalDate?: string
) {
  const cleanPhone = recipientPhone.replace(/[^0-9]/g, '');
  const messageBody = formatEtudHomeworkMessage({
    categoryTitle: item.instrument ? `${item.instrument} Etüd` : item.category || 'Müzik Etüd',
    studentName,
    pieceTitle: item.title,
    rehearsalDate: rehearsalDate || new Date().toISOString().split('T')[0],
    fileName: item.fileName || `${item.title}.pdf`,
    teacherInstruction: customMessage
  });

  const text = encodeURIComponent(messageBody);
  const phoneParam = cleanPhone ? `phone=${cleanPhone}&` : '';
  window.open(`https://api.whatsapp.com/send?${phoneParam}text=${text}`, '_blank');
}

/**
 * Format and send an archive document via Email to a student or parent
 */
export function shareArchiveItemToStudentEmail(
  item: ArchiveItem,
  studentName: string,
  recipientEmail: string,
  customMessage?: string,
  schoolName: string = 'TED Koleji Müzik Bölümü',
  rehearsalDate?: string
) {
  const subject = encodeURIComponent(`[${schoolName}] ${item.title} - Nota & Çalışma Ödevi (${studentName})`);
  const bodyText = formatEtudHomeworkMessage({
    categoryTitle: item.instrument ? `${item.instrument} Etüd` : item.category || 'Müzik Etüd',
    studentName,
    pieceTitle: item.title,
    rehearsalDate: rehearsalDate || new Date().toISOString().split('T')[0],
    fileName: item.fileName || `${item.title}.pdf`,
    teacherInstruction: customMessage
  });

  const body = encodeURIComponent(bodyText);
  window.location.href = `mailto:${recipientEmail}?subject=${subject}&body=${body}`;
}
