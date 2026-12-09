import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Student } from '../types';
import { loadAppSettings, getActiveSchoolName, getActiveSchoolLogo } from './storage';

/**
 * Safe transliteration of Turkish characters for standard jsPDF fonts.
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
 * Draws an exact, crisp vector 5-axis Radar Chart directly inside jsPDF!
 */
export const drawVectorRadarChart = (
  doc: jsPDF,
  cx: number,
  cy: number,
  radius: number,
  scores: number[]
) => {
  const totalAxes = 5;
  const axisLabels = [
    'Tek Ses Duyum',
    '2 Ses Duyum',
    'Ritm Tekrari',
    'Ezgi Tekrari',
    'Enstruman Calma'
  ];

  const getCoords = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / totalAxes - Math.PI / 2;
    const r = (val / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle)
    };
  };

  // 1. Draw Concentric Polygonal Guide Rings (20, 40, 60, 80, 100)
  const rings = [20, 40, 60, 80, 100];
  rings.forEach((ring) => {
    const pts = [0, 1, 2, 3, 4].map((i) => getCoords(i, ring));
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(ring === 100 ? 0.35 : 0.2);

    for (let i = 0; i < 5; i++) {
      const next = (i + 1) % 5;
      doc.line(pts[i].x, pts[i].y, pts[next].x, pts[next].y);
    }

    // Draw ring value indicator
    doc.setFontSize(6);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(String(ring), cx + 1, cy - (ring / 100) * radius + 1.8);
  });

  // 2. Draw Spokes from Center
  for (let i = 0; i < 5; i++) {
    const outer = getCoords(i, 100);
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setLineWidth(0.25);
    doc.line(cx, cy, outer.x, outer.y);
  }

  // 3. Draw Filled Score Polygon
  const scorePts = scores.map((s, i) => getCoords(i, Math.min(100, Math.max(10, s))));
  const vectors: [number, number][] = [];
  for (let i = 1; i < 5; i++) {
    vectors.push([scorePts[i].x - scorePts[i - 1].x, scorePts[i].y - scorePts[i - 1].y]);
  }
  vectors.push([scorePts[0].x - scorePts[4].x, scorePts[0].y - scorePts[4].y]);

  doc.setFillColor(199, 210, 254); // indigo-200 fill
  doc.setDrawColor(79, 70, 229); // indigo-600 stroke
  doc.setLineWidth(0.7);
  doc.lines(vectors, scorePts[0].x, scorePts[0].y, [1, 1], 'FD', true);

  // 4. Draw Score Vertex Nodes & Badges
  scorePts.forEach((pt, i) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.5);
    doc.circle(pt.x, pt.y, 1.4, 'FD');

    // Score number next to node
    doc.setFontSize(7.5);
    doc.setTextColor(67, 56, 202);
    doc.setFont('helvetica', 'bold');
    const offsetAngle = (Math.PI * 2 * i) / totalAxes - Math.PI / 2;
    const labelX = pt.x + 3.5 * Math.cos(offsetAngle);
    const labelY = pt.y + 3.5 * Math.sin(offsetAngle) + 1;
    doc.text(String(scores[i]), labelX, labelY, { align: 'center' });
  });

  // 5. Draw Outer Axis Labels
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(30, 41, 59);

  const labelDist = radius + 5.5;
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / totalAxes - Math.PI / 2;
    const lx = cx + labelDist * Math.cos(angle);
    const ly = cy + labelDist * Math.sin(angle) + 1;
    let align: 'center' | 'left' | 'right' = 'center';
    if (Math.cos(angle) > 0.3) align = 'left';
    else if (Math.cos(angle) < -0.3) align = 'right';

    doc.text(axisLabels[i], lx, ly, { align });
  }
};

/**
 * Draws a single A4 page containing the exact pixel-perfect vector replica
 * of the User's Screenshot Design (including 5-Axis Vector Radar Chart).
 */
export const renderTalentMapVectorPage = (
  doc: jsPDF,
  student: Student,
  schoolName: string = 'Özel Kolej Müzik Zümresi'
) => {
  const settings = loadAppSettings();

  const ms = student.musicSkills || {
    singlePitchScore: 85,
    rhythmScore: 85,
    twoPitchScore: 80,
    pitchDiscriminationScore: 80,
    rhythmRepetitionScore: 80,
    solfegeScore: 80,
    melodyRepetitionScore: 75,
    vocalAccuracyScore: 75,
    instrumentScore: 75,
    evaluationDate: new Date().toISOString().split('T')[0],
    notes: 'Öğrencinin müziksel algısı, ritmik hafızası ve kulak gelişimi çok iyi durumdadır.',
    recommendations: 'Keman, Yan Flüt, Bando, Okul Korosu'
  };

  const p1 = ms.singlePitchScore ?? ms.rhythmScore ?? 85;
  const p2 = ms.twoPitchScore ?? ms.pitchDiscriminationScore ?? 80;
  const p3 = ms.rhythmRepetitionScore ?? ms.solfegeScore ?? 80;
  const p4 = ms.melodyRepetitionScore ?? ms.vocalAccuracyScore ?? 75;
  const p5 = ms.instrumentScore ?? 75;
  const averageScore = Math.round((p1 + p2 + p3 + p4 + p5) / 5);

  const pageWidth = 210;

  // 1. Top Bar Brand (Slate 950)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 20, 'F');

  // Central School Logo
  const activeLogo = getActiveSchoolLogo();
  if (activeLogo) {
    try {
      const isJpeg = activeLogo.includes('image/jpeg') || activeLogo.includes('image/jpg');
      doc.addImage(activeLogo, isJpeg ? 'JPEG' : 'PNG', pageWidth - 26, 2.5, 15, 15);
    } catch {
      try {
        doc.addImage(activeLogo, 'JPEG', pageWidth - 26, 2.5, 15, 15);
      } catch {}
    }
  }

  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(trToEn(getActiveSchoolName(schoolName)).toUpperCase(), 14, 9);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(
    trToEn('T.C. MILLI EGITIM BAKANLIGI ONAYLI MUZIK ZUMRE BASKANLIGI - RESMI YETENEK HARITASI'),
    14,
    15
  );

  // 2. Student Info Ribbon
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 25, 182, 22, 2.5, 2.5, 'FD');

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn(student.fullName), 18, 33);

  // Student Badges
  doc.setFillColor(219, 234, 254); // blue-100
  doc.roundedRect(18, 36, 16, 5.5, 1.5, 1.5, 'F');
  doc.setFontSize(7.5);
  doc.setTextColor(29, 78, 216);
  doc.text(`No: ${student.studentNumber || '-'}`, 26, 40, { align: 'center' });

  doc.setFillColor(224, 231, 255); // indigo-100
  doc.roundedRect(36, 36, 18, 5.5, 1.5, 1.5, 'F');
  doc.setTextColor(67, 56, 202);
  doc.text(trToEn(student.grade || '-'), 45, 40, { align: 'center' });

  doc.setFillColor(241, 245, 249); // slate-100
  doc.roundedRect(56, 36, 30, 5.5, 1.5, 1.5, 'F');
  doc.setTextColor(71, 85, 105);
  doc.text(
    trToEn(
      `Enstruman: ${
        student.instrumentInfo?.playsInstrument
          ? `${student.instrumentInfo.instrumentName || 'Calgi'} (${student.instrumentInfo.lessonStatus || student.lessonStatus || 'Devam'})`
          : '-'
      }`
    ),
    71,
    40,
    { align: 'center' }
  );

  // Right side of student card: Date
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Tarih: ${ms.evaluationDate || new Date().toISOString().split('T')[0]}`,
    pageWidth - 18,
    34,
    { align: 'right' }
  );

  // 3. Purple Banner (Exact screenshot headline)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 51, 182, 26, 3, 3, 'FD');

  // Small purple badge
  doc.setFillColor(243, 232, 255); // purple-100
  doc.roundedRect(18, 54.5, 62, 5, 1.5, 1.5, 'F');
  doc.setFontSize(7);
  doc.setTextColor(126, 34, 206); // purple-700
  doc.setFont('helvetica', 'bold');
  doc.text(trToEn('MUZIK YETENEK VE KULAK HARITASI • 5 Boyutlu Degerlendirme'), 20, 58);

  // Banner Title
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(trToEn('Ritm, Solfej, Incelik-Kalinlik (Tiz/Pes) ve Icra Yetkinligi'), 18, 65);

  // Subtitle
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    trToEn('Ogrencinin isitme yetisi, ritm hafizasi, ses ayirt etme ve motor becerileri puanlama haritasi.'),
    18,
    71
  );

  // Big Talent Index Box (Right side of banner)
  doc.setFillColor(240, 249, 255); // sky-50
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(154, 54, 38, 20, 2.5, 2.5, 'FD');

  doc.setFontSize(6.5);
  doc.setTextColor(3, 105, 161);
  doc.setFont('helvetica', 'bold');
  doc.text(trToEn('YETENEK INDEKSI'), 173, 60, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(2, 132, 199);
  doc.text(`${averageScore}`, 168, 69, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text('/ 100', 178, 69);

  // =========================================================================
  // 4. TWO-COLUMN LAYOUT: 5 Criteria Bars (Left) vs. Radar Chart (Right)
  // =========================================================================

  const startContentY = 81;
  const leftColX = 14;
  const leftColWidth = 98;

  // Criteria definitions
  const criteria = [
    {
      no: '1. Tek Ses Duyum',
      desc: 'Tek ses frekansi isitme ve ayirt etme duyarliligi',
      score: p1,
      color: [59, 130, 246], // Blue 500
      iconBg: [239, 246, 255]
    },
    {
      no: '2. 2 Ses Duyum',
      desc: 'Iki ses araligi, armoni ve tiz/pes ayrimi',
      score: p2,
      color: [147, 51, 234], // Purple 600
      iconBg: [250, 245, 255]
    },
    {
      no: '3. Ritm Tekrari',
      desc: 'Verilen tartim kalibini eksiksiz tekrarlama & motor hafiza',
      score: p3,
      color: [16, 185, 129], // Emerald 500
      iconBg: [236, 253, 245]
    },
    {
      no: '4. Ezgi Tekrari',
      desc: 'Melodi cizgisi bellegi, entonasyon ve dogru perdeden soyleme',
      score: p4,
      color: [245, 158, 11], // Amber 500
      iconBg: [255, 251, 235]
    },
    {
      no: '5. Enstruman Bilgisi & Calma Duzeyi Notu',
      desc: 'Calgi hakimiyeti, tuse ve icra yetkinligi puani',
      score: p5,
      color: [236, 72, 153], // Pink 500
      iconBg: [253, 242, 248]
    }
  ];

  let cardY = startContentY;
  criteria.forEach((crit) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(leftColX, cardY, leftColWidth, 19.5, 2, 2, 'FD');

    // Title & Score
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(trToEn(crit.no), leftColX + 4, cardY + 5.5);

    doc.setFontSize(9);
    doc.setTextColor(crit.color[0], crit.color[1], crit.color[2]);
    doc.text(`${crit.score} / 100`, leftColX + leftColWidth - 5, cardY + 5.5, { align: 'right' });

    // Sub description
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(trToEn(crit.desc), leftColX + 4, cardY + 9.5);

    // Progress Bar Track
    const barX = leftColX + 4;
    const barY = cardY + 12.5;
    const barWidth = leftColWidth - 8;
    const barHeight = 2.8;

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(barX, barY, barWidth, barHeight, 1.2, 1.2, 'F');

    // Progress Fill
    const fillW = Math.max(2, (crit.score / 100) * barWidth);
    doc.setFillColor(crit.color[0], crit.color[1], crit.color[2]);
    doc.roundedRect(barX, barY, fillW, barHeight, 1.2, 1.2, 'F');

    cardY += 21.5;
  });

  // =========================================================================
  // RIGHT COLUMN: MULTI-AXIS EAR RADAR CHART BOX
  // =========================================================================
  const rightColX = 116;
  const rightColWidth = 80;
  const radarBoxHeight = 85;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightColX, startContentY, rightColWidth, radarBoxHeight, 3, 3, 'FD');

  // Radar Box Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn('COK EKSENLI KULAK RADARI'), rightColX + 6, startContentY + 7);

  // Canli Onizleme tag
  doc.setFillColor(243, 232, 255);
  doc.roundedRect(rightColX + rightColWidth - 28, startContentY + 3.5, 22, 4.5, 1.2, 1.2, 'F');
  doc.setFontSize(6);
  doc.setTextColor(126, 34, 206);
  doc.text(trToEn('CANLI RADAR'), rightColX + rightColWidth - 17, startContentY + 6.8, {
    align: 'center'
  });

  // Draw Vector Radar Chart inside Box
  const radarCenterX = rightColX + rightColWidth / 2;
  const radarCenterY = startContentY + 44;
  const radarRadius = 24;
  drawVectorRadarChart(doc, radarCenterX, radarCenterY, radarRadius, [p1, p2, p3, p4, p5]);

  // Bottom Box inside Right Column: Recommendations
  const recoY = startContentY + radarBoxHeight + 4;
  const recoHeight = 18.5;

  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(rightColX, recoY, rightColWidth, recoHeight, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(6, 95, 70); // emerald-800
  doc.text(trToEn('ZUMRE ENSTRUMAN & ALAN YONLENDIRMESI'), rightColX + 5, recoY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(4, 120, 87);
  const recoText = ms.recommendations || 'Keman, Yan Flut, Bando, Okul Korosu';
  doc.text(trToEn(recoText), rightColX + 5, recoY + 12);

  // Teacher Observation Notes Full-width Strip
  const obsY = startContentY + 110;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, obsY, 182, 15, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn('OGRETMEN GOZLEM NOTU & DEGERLENDIRME:'), 18, obsY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text(
    trToEn(ms.notes || 'Ogrencinin isitme yetisi, ritm hafizasi ve muzik kulagi yuksek seviyededir.'),
    18,
    obsY + 10.5
  );

  // Official Signature Footer
  const footerY = 250;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(settings.teacherName || 'Muzik Zumre Ogretmeni'), 25, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(settings.teacherTitle || 'Muzik Zumre Baskani'), 25, footerY + 5);
  doc.text('Imza: .......................................', 25, footerY + 11);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(settings.principalName || 'Okul Muduru'), pageWidth - 70, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(trToEn(settings.principalTitle || 'Okul Muduru'), pageWidth - 70, footerY + 5);
  doc.text('Onay / Muhur: ............................', pageWidth - 70, footerY + 11);
};

/**
 * Builds a 100% Vector, Pixel-Perfect Replica of the User's Screenshot Design
 */
export const buildTalentMapExactVectorPdf = (
  student: Student,
  schoolName: string = 'Özel Kolej Müzik Zümresi'
): jsPDF => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  renderTalentMapVectorPage(doc, student, schoolName);
  return doc;
};

/**
 * BATCH TALENT MAPS PORTFOLIO PDF (Her Öğrenci İçin Çok Eksenli Radarlı A4 Tam Sayfa)
 */
export const exportBatchTalentMapsPortfolioPdf = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
): jsPDF => {
  const settings = loadAppSettings();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const list = students.length > 0 ? students : [];
  list.forEach((s, idx) => {
    if (idx > 0) {
      doc.addPage('a4', 'portrait');
    }
    renderTalentMapVectorPage(doc, s, settings.schoolName);
  });

  const dateFile = new Date().toISOString().split('T')[0];
  const safeFilter = filterTitle.replace(/[^a-zA-Z0-9çÇğĞıİöÖşŞüÜ_ -]/g, '').replace(/\s+/g, '_');
  doc.save(`Toplu_Kulak_Haritalari_Portfoyu_${safeFilter}_${dateFile}.pdf`);
  return doc;
};

/**
 * EXACT PDF EXPORT: Uses html2canvas on DOM element if rendered,
 * with bulletproof fallback to buildTalentMapExactVectorPdf!
 */
export const exportTalentMapExactPdf = async (
  element: HTMLElement | null,
  student: Student,
  schoolName: string = 'Özel Kolej Müzik Zümresi'
): Promise<{ filename: string; doc: jsPDF }> => {
  const safeName = student.fullName.replace(/[^a-zA-Z0-9çÇğĞıİöÖşŞüÜ_ -]/g, '').replace(/\s+/g, '_');
  const filename = `${safeName}_Muzik_Kulak_Haritasi.pdf`;

  if (!element) {
    const doc = buildTalentMapExactVectorPdf(student, schoolName);
    doc.save(filename);
    return { filename, doc };
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight
    });

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 10;
    const contentWidth = pageWidth - margin * 2;
    const maxPageContentHeight = pageHeight - margin * 2;

    const imgHeight = (canvas.height * contentWidth) / canvas.width;

    if (imgHeight <= maxPageContentHeight * 1.25) {
      const finalWidth = imgHeight > maxPageContentHeight
        ? (canvas.width * maxPageContentHeight) / canvas.height
        : contentWidth;
      const finalHeight = imgHeight > maxPageContentHeight ? maxPageContentHeight : imgHeight;
      const xOffset = margin + (contentWidth - finalWidth) / 2;

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      doc.addImage(imgData, 'JPEG', xOffset, margin, finalWidth, finalHeight);
    } else {
      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      let heightLeft = imgHeight;
      let position = margin;
      let pageIndex = 0;

      while (heightLeft > 0) {
        if (pageIndex > 0) {
          doc.addPage();
        }
        doc.addImage(imgData, 'JPEG', margin, position - pageIndex * maxPageContentHeight, contentWidth, imgHeight);
        heightLeft -= maxPageContentHeight;
        pageIndex++;
      }
    }

    doc.save(filename);
    return { filename, doc };
  } catch (err) {
    console.warn('html2canvas capture fallback to vector jsPDF:', err);
    const doc = buildTalentMapExactVectorPdf(student, schoolName);
    doc.save(filename);
    return { filename, doc };
  }
};

/**
 * BATCH TALENT MAPS PDF EXPORT (Toplu Kulak Testi ve Yetenek Haritaları Raporu)
 */
export const exportBatchTalentReportsPdf = (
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
  doc.setFillColor(109, 40, 217); // Purple 700
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(getActiveSchoolName(settings.schoolName)).toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(
    trToEn(`Ogrenci Muziksel Yetenek ve Kulak Testleri Toplu Degerlendirme Raporu (${filterTitle})`),
    14,
    22
  );

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Tarih: ${dateStr} | Toplam Ogrenci: ${students.length}`,
    pageWidth - 14,
    22,
    { align: 'right' }
  );

  const tableData = students.map((s, idx) => {
    const sc = s.musicSkills;
    const p1 = sc?.singlePitchScore ?? sc?.rhythmScore ?? 80;
    const p2 = sc?.twoPitchScore ?? sc?.pitchDiscriminationScore ?? 75;
    const p3 = sc?.rhythmRepetitionScore ?? sc?.solfegeScore ?? 80;
    const p4 = sc?.melodyRepetitionScore ?? sc?.vocalAccuracyScore ?? 75;
    const p5 = sc?.instrumentScore ?? 75;
    const avg = Math.round((p1 + p2 + p3 + p4 + p5) / 5);

    let level = 'Gelisiyor';
    if (avg >= 85) level = 'Ustun Yetenek';
    else if (avg >= 75) level = 'Ileri Duzey';
    else if (avg >= 60) level = 'Yetkin';

    return [
      idx + 1,
      s.studentNumber || '-',
      trToEn(s.fullName),
      trToEn(s.grade || '-'),
      p1,
      p2,
      p3,
      p4,
      p5,
      avg,
      level,
      trToEn(sc?.recommendations || s.instrumentInfo?.instrumentName || 'Muzik Korosu / Calgi')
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
        'Tek Ses (100)',
        '2 Ses (100)',
        'Ritm Tekrari',
        'Ezgi Tekrari',
        'Calgi Duzeyi',
        'Genel Indeks',
        'Yetenek Duzeyi',
        'Zumre Onerisi & Yonlendirme'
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
      2: { cellWidth: 38, fontStyle: 'bold' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 18, halign: 'center' },
      7: { cellWidth: 18, halign: 'center' },
      8: { cellWidth: 18, halign: 'center' },
      9: { cellWidth: 18, halign: 'center', fontStyle: 'bold', textColor: [109, 40, 217] },
      10: { cellWidth: 26, halign: 'center', fontStyle: 'bold' },
      11: { cellWidth: 55 }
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
        doc.text('Imza: .......................................', 25, bottomY + 11);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(trToEn(settings.principalName || 'Okul Muduru'), pageWidth - 70, bottomY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(settings.principalTitle || 'Okul Muduru'), pageWidth - 70, bottomY + 5);
        doc.text('Onay / Muhur: ............................', pageWidth - 70, bottomY + 11);
      }
    }
  });

  const dateFile = new Date().toISOString().split('T')[0];
  doc.save(`Toplu_Muzik_Kulak_Testleri_${dateFile}.pdf`);
};

/**
 * BATCH TALENT MAPS EXCEL EXPORT
 */
export const exportBatchTalentReportsExcel = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
) => {
  const wb = XLSX.utils.book_new();
  const rows = students.map((s, idx) => {
    const sc = s.musicSkills;
    const p1 = sc?.singlePitchScore ?? sc?.rhythmScore ?? 80;
    const p2 = sc?.twoPitchScore ?? sc?.pitchDiscriminationScore ?? 75;
    const p3 = sc?.rhythmRepetitionScore ?? sc?.solfegeScore ?? 80;
    const p4 = sc?.melodyRepetitionScore ?? sc?.vocalAccuracyScore ?? 75;
    const p5 = sc?.instrumentScore ?? 75;
    const avg = Math.round((p1 + p2 + p3 + p4 + p5) / 5);

    return {
      'Sıra No': idx + 1,
      'Öğrenci No': s.studentNumber,
      'Adı Soyadı': s.fullName,
      'Sınıf': s.grade,
      '1. Tek Ses Duyum (100)': p1,
      '2. 2 Ses Duyum (100)': p2,
      '3. Ritm Tekrarı (100)': p3,
      '4. Ezgi Tekrarı (100)': p4,
      '5. Enstrüman Çalma (100)': p5,
      'Genel Yetenek İndeksi': avg,
      'Enstrümanı': s.instrumentInfo?.instrumentName || '',
      'Zümre Yönlendirmesi & Önerisi': sc?.recommendations || '',
      'Öğretmen Değerlendirme Notu': sc?.notes || ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Kulak Testleri');
  const dateFile = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Toplu_Kulak_Testleri_${dateFile}.xlsx`);
};

/**
 * Formats WhatsApp text for sending an individual student's ear test to the parent
 */
export const generateStudentTalentWhatsAppText = (student: Student): string => {
  const ms = student.musicSkills || {
    singlePitchScore: 85,
    rhythmScore: 85,
    twoPitchScore: 80,
    pitchDiscriminationScore: 80,
    rhythmRepetitionScore: 80,
    solfegeScore: 80,
    melodyRepetitionScore: 75,
    vocalAccuracyScore: 75,
    instrumentScore: 75
  };
  const p1 = ms.singlePitchScore ?? ms.rhythmScore ?? 85;
  const p2 = ms.twoPitchScore ?? ms.pitchDiscriminationScore ?? 80;
  const p3 = ms.rhythmRepetitionScore ?? ms.solfegeScore ?? 80;
  const p4 = ms.melodyRepetitionScore ?? ms.vocalAccuracyScore ?? 75;
  const p5 = ms.instrumentScore ?? 75;
  const avg = Math.round((p1 + p2 + p3 + p4 + p5) / 5);

  return (
    `🎼 *MÜZİK YETENEK VE KULAK TESTİ SONUÇ RAPORU*\n\n` +
    `👤 *Öğrenci:* ${student.fullName} (No: ${student.studentNumber || '-'}, Sınıf: ${student.grade})\n` +
    `📅 *Değerlendirme Tarihi:* ${ms.evaluationDate || new Date().toLocaleDateString('tr-TR')}\n\n` +
    `📊 *5 Boyutlu Müziksel İşitme ve Kulak Puanları:*\n` +
    `• 👂 *1. Tek Ses Duyum:* ${p1} / 100\n` +
    `• 🎵 *2. 2 Ses Duyum (Aralık):* ${p2} / 100\n` +
    `• 🥁 *3. Ritm Tekrarı:* ${p3} / 100\n` +
    `• 🎤 *4. Ezgi Tekrarı:* ${p4} / 100\n` +
    `• 🎻 *5. Enstrüman Çalma Düzeyi:* ${p5} / 100\n\n` +
    `⭐ *Genel Yetenek İndeksi:* ${avg} / 100\n` +
    (ms.recommendations ? `🎯 *Zümre Alan / Enstrüman Yönlendirmesi:* ${ms.recommendations}\n` : '') +
    (ms.notes ? `📝 *Öğretmen Gözlemi:* ${ms.notes}\n\n` : '\n') +
    `_Resmi imzalı A4 Yetenek Karnesi ve Çok Eksenli Kulak Radarı PDF olarak hazırlanmıştır. Bilgilerinize sunarız._`
  );
};

/**
 * Formats WhatsApp text for sending batch class ear test results
 */
export const generateClassTalentWhatsAppText = (
  students: Student[],
  filterTitle: string = 'Tüm Sınıflar'
): string => {
  const evaluated = students.filter((s) => s.musicSkills);
  let totalAvg = 0;
  evaluated.forEach((s) => {
    const sc = s.musicSkills!;
    const p1 = sc.singlePitchScore ?? sc.rhythmScore ?? 80;
    const p2 = sc.twoPitchScore ?? sc.pitchDiscriminationScore ?? 75;
    const p3 = sc.rhythmRepetitionScore ?? sc.solfegeScore ?? 80;
    const p4 = sc.melodyRepetitionScore ?? sc.vocalAccuracyScore ?? 75;
    const p5 = sc.instrumentScore ?? 75;
    totalAvg += Math.round((p1 + p2 + p3 + p4 + p5) / 5);
  });
  const classAvg = evaluated.length > 0 ? Math.round(totalAvg / evaluated.length) : 0;

  let msg = `🎼 *${filterTitle} MÜZİKSEL YETENEK VE KULAK TESTİ TOPLU RAPORU*\n\n`;
  msg += `👥 *Değerlendirilen Öğrenci Sayısı:* ${evaluated.length}\n`;
  msg += `⭐ *Sınıf Yetenek Ortalaması:* ${classAvg} / 100\n\n`;
  msg += `📋 *Öğrenci Puan Özeti:*\n`;

  evaluated.slice(0, 15).forEach((s, idx) => {
    const sc = s.musicSkills!;
    const p1 = sc.singlePitchScore ?? sc.rhythmScore ?? 80;
    const p2 = sc.twoPitchScore ?? sc.pitchDiscriminationScore ?? 75;
    const p3 = sc.rhythmRepetitionScore ?? sc.solfegeScore ?? 80;
    const p4 = sc.melodyRepetitionScore ?? sc.vocalAccuracyScore ?? 75;
    const p5 = sc.instrumentScore ?? 75;
    const avg = Math.round((p1 + p2 + p3 + p4 + p5) / 5);
    msg += `${idx + 1}. ${s.fullName} (${s.grade}) -> İndeks: ${avg}/100\n`;
  });

  if (evaluated.length > 15) {
    msg += `... ve ${evaluated.length - 15} öğrenci daha.\n`;
  }

  msg += `\n_Resmi PDF ve Excel yetenek dökümleri tanzim edilmiştir._`;
  return msg;
};

/**
 * Downloads the individual ear test vector PDF and opens WhatsApp with the formatted report
 */
export const shareStudentTalentWhatsApp = (student: Student) => {
  // 1. Download official vector PDF
  const doc = buildTalentMapExactVectorPdf(student);
  const safeName = student.fullName.replace(/[^a-zA-Z0-9çÇğĞıİöÖşŞüÜ_ -]/g, '').replace(/\s+/g, '_');
  doc.save(`${safeName}_Muzik_Kulak_Haritasi.pdf`);

  // 2. Open WhatsApp Web
  const rawPhone = student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || '';
  let cleaned = rawPhone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '9' + cleaned;
  } else if (cleaned.length === 10) {
    cleaned = '90' + cleaned;
  }

  const text = encodeURIComponent(generateStudentTalentWhatsAppText(student));
  const url = cleaned
    ? `https://web.whatsapp.com/send?phone=${cleaned}&text=${text}`
    : `https://web.whatsapp.com/send?text=${text}`;

  window.open(url, '_blank');
};

/**
 * Downloads the individual ear test vector PDF and opens Mail client
 */
export const shareStudentTalentEmail = (student: Student) => {
  // 1. Download official vector PDF
  const doc = buildTalentMapExactVectorPdf(student);
  const safeName = student.fullName.replace(/[^a-zA-Z0-9çÇğĞıİöÖşŞüÜ_ -]/g, '').replace(/\s+/g, '_');
  doc.save(`${safeName}_Muzik_Kulak_Haritasi.pdf`);

  // 2. Open Mailto
  const email = student.parentInfo?.motherEmail || student.parentInfo?.fatherEmail || '';
  const subject = encodeURIComponent(`${student.fullName} - Müzik Yetenek ve Kulak Haritası Değerlendirme Raporu`);
  const body = encodeURIComponent(generateStudentTalentWhatsAppText(student).replace(/[*_]/g, ''));
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
};

/**
 * Downloads the batch ear test table PDF and opens WhatsApp with class overview
 */
export const shareClassTalentWhatsApp = (students: Student[], filterTitle: string = 'Tüm Sınıflar') => {
  exportBatchTalentReportsPdf(students, filterTitle);
  const text = encodeURIComponent(generateClassTalentWhatsAppText(students, filterTitle));
  window.open(`https://web.whatsapp.com/send?text=${text}`, '_blank');
};

/**
 * Downloads the batch ear test table PDF and opens Mail client with class overview
 */
export const shareClassTalentEmail = (students: Student[], filterTitle: string = 'Tüm Sınıflar') => {
  exportBatchTalentReportsPdf(students, filterTitle);
  const subject = encodeURIComponent(`${filterTitle} - Müziksel Yetenek ve Kulak Testleri Toplu Sonuç Raporu`);
  const body = encodeURIComponent(generateClassTalentWhatsAppText(students, filterTitle).replace(/[*_]/g, ''));
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
};

