import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  BookOpen,
  Printer,
  Download,
  CheckCircle,
  FolderOpen,
  Music,
  Search,
  Filter,
  Layers,
  FileText,
  FileCheck,
  Upload,
  Trash2,
  Image as ImageIcon,
  Eye,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  LayoutTemplate
} from 'lucide-react';
import { ArchiveItem, Student } from '../types';
import jsPDF from 'jspdf';
import { renderPdfPageToDataUrl } from '../utils/pdfRenderUtils';
import { getActiveSchoolLogo, saveActiveSchoolLogo, getActiveSchoolName } from '../utils/storage';

const DEFAULT_BOOKLET_LOGO =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80';

const trToEn = (str: string): string => {
  return (str || '')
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

async function getSafeLogoImage(url: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      // If crossOrigin failed on external URL, try fallback
      const imgFallback = new Image();
      imgFallback.onload = () => resolve(imgFallback);
      imgFallback.onerror = () => resolve(null);
      imgFallback.src = url;
    };
    img.src = url;
  });
}

async function loadPieceImages(piece: { fileUrl?: string; fileType?: string; title?: string }): Promise<string[]> {
  if (!piece.fileUrl) return [];

  const url = piece.fileUrl;
  const isPdf =
    piece.fileType === 'pdf' ||
    url.startsWith('data:application/pdf') ||
    url.toLowerCase().endsWith('.pdf');

  if (isPdf && url.startsWith('data:')) {
    try {
      const page1 = await renderPdfPageToDataUrl(url, 1, 1400);
      if (page1 && page1.dataUrl) {
        const pages = [page1.dataUrl];
        for (let p = 2; p <= Math.min(page1.pageCount, 8); p++) {
          const pageP = await renderPdfPageToDataUrl(url, p, 1400);
          if (pageP && pageP.dataUrl) pages.push(pageP.dataUrl);
        }
        return pages;
      }
    } catch (err) {
      console.warn('PDF render error, fallback to URL:', err);
    }
  }

  return [url];
}

interface PiecePreviewItem {
  id: string;
  title: string;
  composer?: string;
  category: string;
  instrument?: string;
  fileUrl?: string;
  fileType?: string;
  fileName?: string;
}

const PieceDocumentPreviewDialog: React.FC<{
  piece: PiecePreviewItem;
  isSelected: boolean;
  onToggleSelect: () => void;
  onClose: () => void;
}> = ({ piece, isSelected, onToggleSelect, onClose }) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [renderedDataUrl, setRenderedDataUrl] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  const isPdf =
    piece.fileType === 'pdf' ||
    (piece.fileUrl || '').startsWith('data:application/pdf') ||
    (piece.fileUrl || '').toLowerCase().endsWith('.pdf');

  useEffect(() => {
    let active = true;
    if (isPdf && piece.fileUrl && piece.fileUrl.startsWith('data:')) {
      setIsLoadingPdf(true);
      renderPdfPageToDataUrl(piece.fileUrl, currentPage, 1500)
        .then((res) => {
          if (active) {
            if (res) {
              setRenderedDataUrl(res.dataUrl);
              setTotalPages(res.pageCount);
            } else {
              setRenderedDataUrl(null);
            }
            setIsLoadingPdf(false);
          }
        })
        .catch(() => {
          if (active) {
            setRenderedDataUrl(null);
            setIsLoadingPdf(false);
          }
        });
    } else {
      setRenderedDataUrl(null);
      setIsLoadingPdf(false);
    }
    return () => {
      active = false;
    };
  }, [piece.fileUrl, currentPage, isPdf]);

  return (
    <div
      className="fixed inset-0 z-60 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-400/30 shrink-0">
              <Music className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-white truncate max-w-md">
                {piece.title}
              </h4>
              <p className="text-xs text-slate-400 truncate">
                {piece.composer ? `Besteci: ${piece.composer}` : 'Geleneksel / Anonim'}
                {piece.instrument ? ` • ${piece.instrument}` : ''} • {piece.category}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isPdf && totalPages > 1 && (
              <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700 text-xs">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-2 py-1 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                  title="Önceki Sayfa"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono text-slate-200">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2 py-1 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                  title="Sonraki Sayfa"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700 text-xs text-slate-300">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(z - 15, 50))}
                className="p-1 hover:text-white cursor-pointer"
                title="Uzaklaştır"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] text-slate-300">%{zoomLevel}</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(z + 15, 200))}
                className="p-1 hover:text-white cursor-pointer"
                title="Yakınlaştır"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(100)}
                className="px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white cursor-pointer ml-1"
              >
                1:1
              </button>
            </div>

            {piece.fileUrl && (
              <a
                href={piece.fileUrl}
                download={piece.fileName || `${piece.title}.pdf`}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1 transition-colors cursor-pointer border border-slate-700"
                title="Dosyayı İndir"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">İndir</span>
              </a>
            )}

            <button
              type="button"
              onClick={onToggleSelect}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                isSelected
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {isSelected ? (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Kitapçıktan Çıkar</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Kitapçığa Ekle</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-900 flex items-center justify-center min-h-[350px]">
          {isLoadingPdf ? (
            <div className="text-center text-white space-y-2">
              <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-slate-300">Nota belgesi işleniyor (Sayfa {currentPage})...</p>
            </div>
          ) : renderedDataUrl ? (
            <div
              className="max-h-full max-w-full overflow-auto flex items-center justify-center p-2"
              style={{
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease-out'
              }}
            >
              <img
                src={renderedDataUrl}
                alt={`${piece.title} - Sayfa ${currentPage}`}
                className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl bg-white border border-slate-700"
              />
            </div>
          ) : piece.fileUrl && !isPdf ? (
            <div
              className="max-h-full max-w-full overflow-auto flex items-center justify-center p-2"
              style={{
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease-out'
              }}
            >
              <img
                src={piece.fileUrl}
                alt={piece.title}
                className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl bg-white border border-slate-700"
              />
            </div>
          ) : piece.fileUrl && isPdf ? (
            <iframe
              src={piece.fileUrl}
              title={piece.title}
              className="w-full h-[75vh] border-0 rounded-xl shadow-2xl bg-white"
            />
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              <FileText className="w-12 h-12 mx-auto text-slate-500 mb-2" />
              <span>Bu esere ait yüklü görsel veya PDF dosyası bulunmamaktadır.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SheetMusicBookletModalProps {
  isOpen: boolean;
  onClose: () => void;
  archiveItems: ArchiveItem[];
  students: Student[];
  schoolName: string;
  schoolLogo?: string | null;
  onShowNotification?: (msg: string) => void;
}

export const SheetMusicBookletModal: React.FC<SheetMusicBookletModalProps> = ({
  isOpen,
  onClose,
  archiveItems,
  students,
  schoolName,
  schoolLogo,
  onShowNotification
}) => {
  if (!isOpen) return null;

  // View mode: 'pieces' for selection vs 'cover' for live cover page preview
  const [activeTab, setActiveTab] = useState<'pieces' | 'cover'>('pieces');

  // Preview piece modal
  const [previewingPiece, setPreviewingPiece] = useState<{
    id: string;
    title: string;
    composer?: string;
    category: string;
    instrument?: string;
    fileUrl?: string;
    fileType?: string;
    fileName?: string;
  } | null>(null);

  // School Name & Logo
  const [customSchoolName, setCustomSchoolName] = useState<string>(() => {
    return (
      getActiveSchoolName() ||
      localStorage.getItem('parent_letter_school_name') ||
      localStorage.getItem('portal_school_name') ||
      schoolName ||
      'Özel Ortaokulu'
    );
  });
  const [logoUrl, setLogoUrl] = useState<string>(() => {
    return (
      schoolLogo ||
      getActiveSchoolLogo() ||
      localStorage.getItem('custom_school_logo') ||
      DEFAULT_BOOKLET_LOGO
    );
  });

  // Auto-sync central logo from home page / storage whenever booklet modal opens
  useEffect(() => {
    if (isOpen) {
      const activeLogo = schoolLogo || getActiveSchoolLogo();
      if (activeLogo && activeLogo.trim()) {
        setLogoUrl(activeLogo.trim());
      }
      const activeSchool = getActiveSchoolName();
      if (activeSchool && activeSchool.trim()) {
        setCustomSchoolName(activeSchool.trim());
      }
    }
  }, [isOpen, schoolLogo]);

  // Booklet Title & Metadata
  const [bookletTitle, setBookletTitle] = useState<string>(
    '2026-2027 Eğitim Öğretim Yılı Müzik & Enstrüman Repertuvar Kitapçığı'
  );
  const [bookletSubtitle, setBookletSubtitle] = useState<string>(
    'Öğrenci Çalışma ve Performans Notası Fasikülü'
  );
  const [targetClassOrEnsemble, setTargetClassOrEnsemble] = useState<string>('Tüm Sınıflar & Kulüpler');
  const [teacherName, setTeacherName] = useState<string>('Müzik Zümre Öğretmenliği');

  // Handle Logo Upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setLogoUrl(dataUrl);
      saveActiveSchoolLogo(dataUrl);
      if (onShowNotification) {
        onShowNotification('Okul logosu yüklendi ve tüm kitapçık kapaklarına tanımlandı.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSchoolNameChange = (val: string) => {
    setCustomSchoolName(val);
    try {
      localStorage.setItem('parent_letter_school_name', val);
      localStorage.setItem('portal_school_name', val);
    } catch {}
  };

  // Available pieces in archive with scores or pieces
  const piecesPool = useMemo(() => {
    const list: {
      id: string;
      title: string;
      composer?: string;
      category: string;
      instrument?: string;
      fileUrl?: string;
      fileType?: string;
      fileName?: string;
    }[] = [];

    archiveItems.forEach((item) => {
      // Main piece if it has fileUrl
      if (item.fileUrl && (item.fileType === 'pdf' || item.fileType === 'image')) {
        list.push({
          id: item.id,
          title: item.title,
          composer: item.authorOrComposer,
          category: item.category,
          instrument: item.instrument,
          fileUrl: item.fileUrl,
          fileType: item.fileType,
          fileName: item.fileName
        });
      }

      // Subpieces in collections/methods
      if (item.pieces && item.pieces.length > 0) {
        item.pieces.forEach((p) => {
          list.push({
            id: p.id,
            title: `${item.title} - ${p.title}`,
            composer: p.composer || item.authorOrComposer,
            category: item.category,
            instrument: item.instrument,
            fileUrl: p.fileUrl,
            fileType: p.fileType,
            fileName: p.title
          });
        });
      }
    });

    return list;
  }, [archiveItems]);

  // Selected piece IDs for the booklet
  const [selectedPieceIds, setSelectedPieceIds] = useState<string[]>(() => {
    return piecesPool.slice(0, 10).map((p) => p.id);
  });

  // Filter & Search pool
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    piecesPool.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [piecesPool]);

  const filteredPieces = useMemo(() => {
    return piecesPool.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        (p.composer && p.composer.toLowerCase().includes(q)) ||
        (p.instrument && p.instrument.toLowerCase().includes(q))
      );
    });
  }, [piecesPool, categoryFilter, searchQuery]);

  // Toggle selection
  const handleToggleSelectPiece = (id: string) => {
    setSelectedPieceIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    const idsToAdd = filteredPieces.map((p) => p.id);
    setSelectedPieceIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
  };

  const handleClearSelection = () => {
    setSelectedPieceIds([]);
  };

// Helper to draw clean, non-overlapping cover page with enlarged institution font and centered logo
function drawCoverPageOnDoc(
  doc: jsPDF,
  loadedLogoImg: HTMLImageElement | null,
  customSchoolName: string,
  bookletTitle: string,
  bookletSubtitle: string,
  targetClassOrEnsemble: string,
  teacherName: string,
  pieceCount: number
) {
  const pageWidth = 210;
  const pageHeight = 297;

  // Outer Decorative Borders
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

  doc.setDrawColor(199, 210, 254);
  doc.setLineWidth(0.4);
  doc.rect(15, 15, pageWidth - 30, pageHeight - 30);

  // 1. ÜST KURUM BAŞLIĞI (Kapak sayfasında tek logo ortadaki dairesel madalyon alanda yer alır, sol üstte logo yinelenmez)
  const headerTopY = 22;
  doc.setFontSize(16.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  const schLines = doc.splitTextToSize(trToEn(customSchoolName.toUpperCase()), 170);
  doc.text(schLines, 20, headerTopY + 5.5);

  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(99, 102, 241);
  const subY = headerTopY + 5.5 + schLines.length * 6 + 2;
  doc.text('MUZIK BOLUMU & NOTA KITAPCIK ARSIVI', 20, subY);
  const dividerY = subY + 7;

  // Decorative divider line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.6);
  doc.line(20, dividerY, pageWidth - 20, dividerY);

  // 2. ORTADAKİ DAİRESEL KART & LOGO ALANI
  const circleRadius = 26;
  const circleCenterY = dividerY + 10 + circleRadius;

  doc.setDrawColor(99, 102, 241);
  doc.setLineWidth(1.4);
  doc.setFillColor(245, 247, 255);
  doc.circle(pageWidth / 2, circleCenterY, circleRadius, 'FD');

  doc.setDrawColor(199, 210, 254);
  doc.setLineWidth(0.5);
  doc.circle(pageWidth / 2, circleCenterY, circleRadius - 2, 'D');

  if (loadedLogoImg) {
    try {
      const maxLogoDim = 36;
      const ratio = Math.min(maxLogoDim / loadedLogoImg.width, maxLogoDim / loadedLogoImg.height);
      const drawW = loadedLogoImg.width * ratio;
      const drawH = loadedLogoImg.height * ratio;

      const canvas = document.createElement('canvas');
      canvas.width = loadedLogoImg.naturalWidth || 200;
      canvas.height = loadedLogoImg.naturalHeight || 200;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(loadedLogoImg, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        doc.addImage(
          pngUrl,
          'PNG',
          pageWidth / 2 - drawW / 2,
          circleCenterY - drawH / 2,
          drawW,
          drawH
        );
      } else {
        doc.addImage(
          loadedLogoImg,
          'PNG',
          pageWidth / 2 - drawW / 2,
          circleCenterY - drawH / 2,
          drawW,
          drawH
        );
      }
    } catch {
      doc.setFontSize(26);
      doc.setTextColor(79, 70, 229);
      doc.text('♪♫', pageWidth / 2, circleCenterY + 4, { align: 'center' });
    }
  } else {
    doc.setFontSize(26);
    doc.setTextColor(79, 70, 229);
    doc.text('♪♫', pageWidth / 2, circleCenterY + 4, { align: 'center' });
  }

  // 3. DİNAMİK Y POZİSYONLAMA: ASLA ÜST ÜSTE BİNMEZ
  let currentY = circleCenterY + circleRadius + 14;

  // Ana Başlık (19pt bold)
  doc.setFontSize(19);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  const splitTitle = doc.splitTextToSize(trToEn(bookletTitle), 160);
  doc.text(splitTitle, pageWidth / 2, currentY, { align: 'center' });
  currentY += splitTitle.length * 8.2 + 3;

  // Alt Başlık (12.5pt)
  if (bookletSubtitle && bookletSubtitle.trim()) {
    doc.setFontSize(12.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const splitSub = doc.splitTextToSize(trToEn(bookletSubtitle), 150);
    doc.text(splitSub, pageWidth / 2, currentY, { align: 'center' });
    currentY += splitSub.length * 6.2 + 3;
  }

  // Hedef Grup (11.5pt)
  if (targetClassOrEnsemble && targetClassOrEnsemble.trim()) {
    doc.setFontSize(11.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(79, 70, 229);
    doc.text(trToEn(`Hedef Grup: ${targetClassOrEnsemble}`), pageWidth / 2, currentY, { align: 'center' });
    currentY += 8;
  }

  // 4. Alt Bilgi Kartı
  const cardHeight = 44;
  const boxY = Math.max(currentY + 6, pageHeight - 60);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(26, boxY, pageWidth - 52, cardHeight, 3, 3, 'FD');

  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(trToEn(`Kurum: ${customSchoolName}`), 34, boxY + 10);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(trToEn(`Derleyen / Egitmen: ${teacherName}`), 34, boxY + 18);
  doc.text(trToEn(`Icerik: ${pieceCount} Adet Secilmis Nota ve Partisyon`), 34, boxY + 26);
  doc.text(trToEn(`Ogrenci Adi Soyadi: ____________________________`), 34, boxY + 34);

  const dateStr = new Date().toLocaleDateString('tr-TR');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(trToEn(`Tarih: ${dateStr}`), pageWidth - 34, boxY + 39, { align: 'right' });
}

// Generating PDF Booklet State
const [isGenerating, setIsGenerating] = useState<boolean>(false);

// Export only Cover page as PDF
const handleExportCoverOnlyPdf = async () => {
  setIsGenerating(true);
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const loadedLogoImg = await getSafeLogoImage(logoUrl);

    drawCoverPageOnDoc(
      doc,
      loadedLogoImg,
      customSchoolName,
      bookletTitle,
      bookletSubtitle,
      targetClassOrEnsemble,
      teacherName,
      selectedPieceIds.length
    );

    const safeName = (bookletTitle || 'Muzik_Kitapcigi').replace(/[^a-z0-9]/gi, '_');
    doc.save(`${safeName}_Kapak.pdf`);

    if (onShowNotification) {
      onShowNotification('Kitapçık kapağı başarıyla PDF olarak indirildi!');
    }
  } catch (err) {
    console.error('Cover export error:', err);
    if (onShowNotification) {
      onShowNotification('Kapak PDF oluşturulurken hata meydana geldi.');
    }
  } finally {
    setIsGenerating(false);
  }
};

const handleExportBookletPdf = async () => {
  if (selectedPieceIds.length === 0) {
    if (onShowNotification) onShowNotification('Lütfen kitapçığa en az bir nota seçiniz.');
    return;
  }

  setIsGenerating(true);
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const selectedPieces = piecesPool.filter((p) => selectedPieceIds.includes(p.id));
    const pageWidth = 210;
    const pageHeight = 297;

    // Load logo image safely
    const loadedLogoImg = await getSafeLogoImage(logoUrl);

    // ==========================================
    // PAGE 1: COVER PAGE (Zarif, Büyütülmüş Fontlu ve Çakışmayan Kapak Sayfası)
    // ==========================================
    drawCoverPageOnDoc(
      doc,
      loadedLogoImg,
      customSchoolName,
      bookletTitle,
      bookletSubtitle,
      targetClassOrEnsemble,
      teacherName,
      selectedPieces.length
    );

      // ==========================================
      // PAGE 2: TABLE OF CONTENTS (İçindekiler)
      // ==========================================
      doc.addPage();
      doc.setDrawColor(203, 213, 225);
      doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

      // Üst satırda sol üstte okul adı
      if (loadedLogoImg) {
        try {
          doc.addImage(loadedLogoImg, 'PNG', 16, 14, 7, 7);
        } catch {}
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(customSchoolName.toUpperCase()), 25, 19);
      } else {
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text(trToEn(customSchoolName.toUpperCase()), 16, 19);
      }

      // Kendi satırında ortalanmış İçindekiler Başlığı (Y = 27)
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('ICINDEKILER & ESER LISTESI', pageWidth / 2, 27, { align: 'center' });

      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.8);
      doc.line(25, 32, pageWidth - 25, 32);

      let tableY = 41;
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);

      selectedPieces.forEach((piece, index) => {
        if (tableY > pageHeight - 35) {
          doc.addPage();
          doc.setDrawColor(203, 213, 225);
          doc.rect(12, 12, pageWidth - 24, pageHeight - 24);
          tableY = 30;
        }

        const titleText = `${index + 1}.  ${trToEn(piece.title)}`;
        const composerText = piece.composer ? `(${trToEn(piece.composer)})` : '';
        const pageNumText = `Sayfa ${index + 3}`;

        doc.setFontSize(9.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(titleText, 25, tableY);

        if (composerText) {
          doc.setFontSize(8.5);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(100, 116, 139);
          doc.text(composerText, 120, tableY);
        }

        doc.setFontSize(9);
        doc.setTextColor(79, 70, 229);
        doc.text(pageNumText, pageWidth - 25, tableY, { align: 'right' });

        // Dotted leader line
        doc.setDrawColor(226, 232, 240);
        doc.setLineDashPattern([1, 2], 0);
        doc.line(80, tableY, pageWidth - 45, tableY);
        doc.setLineDashPattern([], 0); // reset

        tableY += 9;
      });

      // ==========================================
      // NOTA SAYFALARI (Sadece Logo, Başlık ve Geri Kalan Nota Bölümü)
      // ==========================================
      let currentPageNum = 1;

      for (let i = 0; i < selectedPieces.length; i++) {
        const piece = selectedPieces[i];
        const pageImages = await loadPieceImages(piece);

        for (let pIdx = 0; pIdx < pageImages.length; pIdx++) {
          const imgUrl = pageImages[pIdx];
          doc.addPage();
          currentPageNum++;

          // 1. ÜST BAŞLIK (ÇAKIŞMAYAN ÇİFT SATIRLI TEMİZ DÜZEN)
          // Üst Satır (Y = 10.5) - Sol: Okul Adı & Logo
          if (loadedLogoImg) {
            try {
              doc.addImage(loadedLogoImg, 'PNG', 12, 5.5, 7, 7);
            } catch {}
            doc.setFontSize(8.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(100, 116, 139);
            const shortSchool = doc.splitTextToSize(trToEn(customSchoolName.toUpperCase()), 120)[0] || '';
            doc.text(shortSchool, 21, 10.5);
          } else {
            doc.setFontSize(8.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(100, 116, 139);
            const shortSchool = doc.splitTextToSize(trToEn(customSchoolName.toUpperCase()), 130)[0] || '';
            doc.text(shortSchool, 12, 10.5);
          }

          // Üst Satır (Y = 10.5) - Sağ: Sayfa Numarası
          doc.setFontSize(8.5);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(148, 163, 184);
          doc.text(`Sayfa ${currentPageNum}`, pageWidth - 12, 10.5, { align: 'right' });

          // Alt Satır (Y = 16.5) - Ortada Eser Başlığı (Kendi bağımsız satırında, ASLA okul adına veya sayfa numarasına çarpmaz)
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 23, 42);
          const displayTitle = pageImages.length > 1
            ? `${trToEn(piece.title)} (${pIdx + 1}/${pageImages.length})`
            : trToEn(piece.title);
          doc.text(displayTitle, pageWidth / 2, 16.5, { align: 'center', maxWidth: pageWidth - 26 });

          // Temiz İnce Ayırıcı Çizgi
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.4);
          doc.line(12, 19.5, pageWidth - 12, 19.5);

          // 2. GERİ KALAN TÜM BÖLÜM: 100% NOTA PARTİSYONU (KAYMASIZ, TAM BOYUT)
          const startY = 22;
          const availableW = pageWidth - 24; // 186 mm
          const availableH = pageHeight - 29; // 268 mm

          let drewImage = false;
          if (imgUrl) {
            try {
              const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                const image = new Image();
                if (!imgUrl.startsWith('data:')) {
                  image.crossOrigin = 'anonymous';
                }
                image.onload = () => resolve(image);
                image.onerror = (e) => reject(e);
                image.src = imgUrl;
              });

              // Proportional fit with maximum size
              const ratio = Math.min(availableW / img.width, availableH / img.height);
              const drawW = img.width * ratio;
              const drawH = img.height * ratio;
              const drawX = (pageWidth - drawW) / 2;
              const drawY = startY + (availableH - drawH) / 2;

              doc.addImage(img, 'PNG', drawX, drawY, drawW, drawH);
              drewImage = true;
            } catch (err) {
              console.warn('Image render error:', err);
            }
          }

          if (!drewImage) {
            // Draw clean stave lines for the score if no image
            doc.setDrawColor(203, 213, 225);
            doc.rect(12, startY, availableW, availableH);

            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(79, 70, 229);
            doc.text(`"${trToEn(piece.title)}" Nota Partisyonu`, pageWidth / 2, startY + 30, { align: 'center' });

            for (let stave = 0; stave < 9; stave++) {
              const staveY = startY + 55 + stave * 22;
              doc.setDrawColor(203, 213, 225);
              doc.setLineWidth(0.3);
              for (let line = 0; line < 5; line++) {
                doc.line(20, staveY + line * 3, pageWidth - 20, staveY + line * 3);
              }
            }
          }
        }
      }

      const safeName = bookletTitle.replace(/[^a-z0-9]/gi, '_');
      doc.save(`${safeName}.pdf`);

      if (onShowNotification) {
        onShowNotification(`"${bookletTitle}.pdf" (${selectedPieces.length} Nota) başarıyla oluşturuldu ve indirildi!`);
      }
    } catch (err) {
      console.error('Booklet creation error:', err);
      if (onShowNotification) {
        onShowNotification('Kitapçık oluşturulurken bir hata meydana geldi.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in zoom-in-95"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-400/30 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">
                  Yazıcı Çıktısı Nota & Şarkı Kitapçığı Oluşturucu
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  Kapak, İçindekiler & A4 PDF
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                Yüklediğiniz tüm veya seçtiğiniz notaları kapaklı ve içindekiler sayfalı resmi öğrenci fasikülüne dönüştürüp yazdırın
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Switcher: Nota Seçimi vs Kapak Önizlemesi */}
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => setActiveTab('pieces')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'pieces'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>Notalar ({selectedPieceIds.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cover')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'cover'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>Kapak Önizleme</span>
              </button>
            </div>

            {activeTab === 'cover' && (
              <button
                type="button"
                onClick={handleExportCoverOnlyPdf}
                disabled={isGenerating}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                title="Sadece bu kapak sayfasını A4 PDF olarak indir"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Kapağı PDF İndir</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportBookletPdf}
              disabled={isGenerating || selectedPieceIds.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isGenerating ? 'Kitapçık Hazırlanıyor...' : `Tüm Kitapçığı PDF İndir (${selectedPieceIds.length} Nota)`}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Kitapçık Temel Bilgileri */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Kitapçık Başlığı</label>
              <input
                type="text"
                value={bookletTitle}
                onChange={(e) => setBookletTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Hedef Sınıf / Grup</label>
              <input
                type="text"
                value={targetClassOrEnsemble}
                onChange={(e) => setTargetClassOrEnsemble(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Öğretmen / Zümre Adı</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Tab 1: Piece Selection Area with Preview Buttons */}
        {activeTab === 'pieces' && (
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">
                  Kitapçığa Eklenecek Notaları Seçin ({selectedPieceIds.length} / {piecesPool.length} Seçili)
                </span>
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer ml-2"
                >
                  Tümünü Seç
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                >
                  Seçimi Temizle
                </button>
              </div>

              {/* Filter and Search */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Nota veya eser ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium focus:border-indigo-500 outline-none"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="all">Tüm Kategoriler</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grid of pieces with selection card and PREVIEW button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {filteredPieces.length === 0 ? (
                <div className="col-span-full py-12 text-center text-xs text-slate-400">
                  Arşivde uygun nota bulunamadı.
                </div>
              ) : (
                filteredPieces.map((piece) => {
                  const isSelected = selectedPieceIds.includes(piece.id);

                  return (
                    <div
                      key={piece.id}
                      className={`p-3 rounded-2xl border transition-all flex items-start gap-3 ${
                        isSelected
                          ? 'bg-indigo-50/70 border-indigo-300 shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectPiece(piece.id)}
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                        title={isSelected ? 'Kitapçıktan Çıkar' : 'Kitapçığa Ekle'}
                      />

                      {/* Visual Document Icon with Preview Trigger */}
                      <button
                        type="button"
                        onClick={() => setPreviewingPiece(piece)}
                        className="w-10 h-10 rounded-xl bg-indigo-100/70 hover:bg-indigo-200/80 border border-indigo-200 flex items-center justify-center shrink-0 cursor-pointer relative group/thumb transition-colors"
                        title="Belgeyi Önizle"
                      >
                        {piece.fileType === 'pdf' ? (
                          <FileText className="w-5 h-5 text-indigo-700 group-hover/thumb:scale-110 transition-transform" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-indigo-700 group-hover/thumb:scale-110 transition-transform" />
                        )}
                        <span className="absolute inset-0 bg-indigo-900/40 rounded-xl opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity text-white">
                          <Eye className="w-3.5 h-3.5" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div
                          onClick={() => setPreviewingPiece(piece)}
                          className="cursor-pointer"
                          title="Detaylı Önizlemek İçin Tıklayın"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-xs text-slate-900 truncate block hover:text-indigo-600 transition-colors">
                              {piece.title}
                            </span>
                            {piece.instrument && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800 shrink-0">
                                {piece.instrument}
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {piece.composer || 'Anonim / Geleneksel'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-slate-100">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium truncate">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 truncate">
                              {piece.category}
                            </span>
                            {piece.fileType && (
                              <span className="uppercase font-bold text-indigo-600 shrink-0">
                                {piece.fileType}
                              </span>
                            )}
                          </div>

                          {/* Önizleme Butonu (Eye) */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewingPiece(piece);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                            title="Notayı / Belgeyi Önizle"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Önizle</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Live Cover Preview (Fotoğraftaki Daire Logosu & Çakışmayan Yazı Düzeni) */}
        {activeTab === 'cover' && (
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-slate-100 flex items-center justify-center">
            <div className="bg-white w-full max-w-lg aspect-[1/1.414] rounded-2xl shadow-xl border-2 border-indigo-600 p-8 flex flex-col justify-between relative overflow-hidden">
              {/* Inner frame */}
              <div className="absolute inset-3 border border-indigo-200 rounded-xl pointer-events-none"></div>

              {/* Üst Kurum Başlığı (Kapak sayfasında tek logo ortadaki dairesel alanda yer alır, iki logo olmaması için sol üstteki kaldırıldı) */}
              <div className="border-b border-slate-200 pb-3.5">
                <h4 className="text-base sm:text-lg font-black text-slate-900 tracking-wide uppercase truncate">
                  {customSchoolName}
                </h4>
                <p className="text-[11px] text-indigo-600 font-bold uppercase tracking-wider mt-0.5">
                  Müzik Bölümü & Nota Kitapçık Arşivi
                </p>
              </div>

              {/* ORTADAKİ DAİRESEL LOGO ALANI (Kullanıcı fotoğrafındaki gibi tam ortalanmış) */}
              <div className="my-auto flex flex-col items-center text-center space-y-4 px-4">
                {/* Dairesel Medalyon Rozet */}
                <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-indigo-50 border-3 border-indigo-600 flex items-center justify-center shadow-lg p-3 group">
                  <div className="absolute inset-1.5 rounded-full border border-indigo-200 pointer-events-none"></div>
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Merkez Logo"
                      className="w-full h-full object-contain relative z-10"
                    />
                  ) : (
                    <Music className="w-14 h-14 text-indigo-600 relative z-10" />
                  )}
                </div>

                {/* Başlık ve Alt Başlık (Büyütülmüş yazı tipi, dinamik aralık) */}
                <div className="space-y-2 max-w-sm">
                  <h2 className="text-lg sm:text-2xl font-black text-slate-900 leading-snug">
                    {bookletTitle}
                  </h2>
                  {bookletSubtitle && (
                    <p className="text-xs sm:text-sm text-slate-600 font-semibold leading-relaxed">
                      {bookletSubtitle}
                    </p>
                  )}
                  {targetClassOrEnsemble && (
                    <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 mt-1">
                      Hedef Grup: {targetClassOrEnsemble}
                    </span>
                  )}
                </div>
              </div>

              {/* Alt Bilgi Kartı */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">Kurum:</span>
                  <span className="font-semibold text-slate-800 truncate max-w-xs">{customSchoolName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">Derleyen / Eğitmen:</span>
                  <span>{teacherName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">Seçilen Eser:</span>
                  <span className="text-indigo-600 font-bold">{selectedPieceIds.length} Nota</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-200 text-[11px] text-slate-500">
                  <span>Öğrenci: __________________________</span>
                  <span>Tarih: {new Date().toLocaleDateString('tr-TR')}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: NOTA / BELGE TAM ÖNİZLEME (RENDERED PDF & IMAGE VIEWER) */}
        {previewingPiece && (
          <PieceDocumentPreviewDialog
            piece={previewingPiece}
            isSelected={selectedPieceIds.includes(previewingPiece.id)}
            onToggleSelect={() => handleToggleSelectPiece(previewingPiece.id)}
            onClose={() => setPreviewingPiece(null)}
          />
        )}
      </div>
    </div>
  );
};
