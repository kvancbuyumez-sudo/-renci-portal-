import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  X,
  Pencil,
  Highlighter,
  Type,
  Eraser,
  RotateCcw,
  Download,
  Save,
  ZoomIn,
  ZoomOut,
  Sparkles,
  CheckCircle2,
  Undo,
  Printer,
  Share2,
  Mail,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileText,
  FileSpreadsheet,
  Layers,
  Music,
  ExternalLink
} from 'lucide-react';
import { ArchiveItem } from '../types';
import { renderPdfPageToDataUrl } from '../utils/pdfRenderUtils';
import {
  printArchiveDocument,
  shareArchiveItemWhatsApp,
  shareArchiveItemEmail,
  downloadArchiveFile
} from '../utils/archiveShareUtils';

interface PdfAnnotatorModalProps {
  item: ArchiveItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveAnnotations: (itemId: string, canvasDataJson: string) => void;
}

type ToolType = 'pen' | 'highlighter' | 'text' | 'eraser' | 'stamp';

interface TextAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
}

const MUSIC_STAMPS = [
  { symbol: '𝄞', label: 'Sol Anahtarı' },
  { symbol: '𝄢', label: 'Fa Anahtarı' },
  { symbol: '𝄐', label: 'Fermata (Uzatma)' },
  { symbol: '𝄽', label: 'Dörtlük Es' },
  { symbol: '♯', label: 'Diyez' },
  { symbol: '♭', label: 'Bemol' },
  { symbol: '♮', label: 'Natürel' },
  { symbol: '𝄡', label: 'Nefes İşareti' },
  { symbol: '⊓', label: 'Alt Yay (Keman)' },
  { symbol: '∨', label: 'Üst Yay (Keman)' },
  { symbol: 'p', label: 'Piano (Hafif)' },
  { symbol: 'f', label: 'Forte (Güçlü)' },
  { symbol: 'mf', label: 'Mezzo Forte' }
];

export const PdfAnnotatorModal: React.FC<PdfAnnotatorModalProps> = ({
  item,
  isOpen,
  onClose,
  onSaveAnnotations
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [tool, setTool] = useState<ToolType>('pen');
  const [color, setColor] = useState<string>('#dc2626'); // red default for teacher marking
  const [lineWidth, setLineWidth] = useState<number>(3);
  const [activeStamp, setActiveStamp] = useState<string>('𝄐');
  const [textInput, setTextInput] = useState<string>('Nefes al!');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);

  // PDF Multi-page & Loading State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoadingDocument, setIsLoadingDocument] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Text annotations
  const [activeTextPrompt, setActiveTextPrompt] = useState<{ x: number; y: number } | null>(null);
  const [promptValue, setPromptValue] = useState('');

  // Fallback blank sheet background generator if no document exists
  const drawBlankScoreFallback = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item?.title || 'Boş Nota Sayfası', width / 2, 45);

    ctx.font = 'italic 12px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText(
      item?.authorOrComposer
        ? `Besteci / Kaynak: ${item.authorOrComposer}`
        : 'TED Koleji Müzik Bölümü & Arşivi',
      width / 2,
      68
    );

    const staveCount = 5;
    const lineSpacing = 11;
    const startY = 100;
    const staveGap = 100;
    const margin = 50;

    for (let s = 0; s < staveCount; s++) {
      const currentStaveY = startY + s * staveGap;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;

      for (let i = 0; i < 5; i++) {
        const y = currentStaveY + i * lineSpacing;
        ctx.beginPath();
        ctx.moveTo(margin, y);
        ctx.lineTo(width - margin, y);
        ctx.stroke();
      }

      ctx.font = '40px "Times New Roman", serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText('𝄞', margin + 8, currentStaveY + 36);
    }
  }, [item]);

  const saveHistoryState = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      const state = ctx.getImageData(0, 0, canvas.width, canvas.height);
      setHistory((prev) => [...prev.slice(-15), state]);
    } catch (e) {
      console.warn('Canvas history state could not be saved:', e);
    }
  }, []);

  // Load document (PDF, Image, or Stored Canvas Data)
  useEffect(() => {
    if (!isOpen || !item) return;

    let isCancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setRenderError(null);
    setHistory([]);

    const isPdf =
      item.fileType === 'pdf' ||
      item.fileUrl?.startsWith('data:application/pdf') ||
      item.fileName?.toLowerCase().endsWith('.pdf');

    // 1. If user previously annotated and saved this item, and we're on page 1
    if (item.annotatedCanvasData && currentPage === 1) {
      const img = new Image();
      img.onload = () => {
        if (isCancelled) return;
        canvas.width = img.width || 900;
        canvas.height = img.height || 1200;
        ctx.drawImage(img, 0, 0);
        saveHistoryState();
      };
      img.onerror = () => {
        if (isCancelled) return;
        loadOriginalFile();
      };
      img.src = item.annotatedCanvasData;
      return;
    }

    loadOriginalFile();

    async function loadOriginalFile() {
      setIsLoadingDocument(true);

      // PDF rendering via pdfjs-dist
      if (isPdf && item?.fileUrl) {
        try {
          const result = await renderPdfPageToDataUrl(item.fileUrl, currentPage, 1000);
          if (isCancelled) return;

          if (result) {
            setTotalPages(result.pageCount || 1);
            const img = new Image();
            img.onload = () => {
              if (isCancelled) return;
              canvas!.width = result.width;
              canvas!.height = result.height;
              ctx!.drawImage(img, 0, 0);
              saveHistoryState();
              setIsLoadingDocument(false);
            };
            img.src = result.dataUrl;
            return;
          } else {
            throw new Error('PDF sayfası işlenemedi');
          }
        } catch (err: any) {
          if (isCancelled) return;
          console.warn('PDF could not be parsed, falling back:', err);
          // If we have a thumbnail URL
          if (item?.thumbnailUrl) {
            const img = new Image();
            img.onload = () => {
              if (isCancelled) return;
              canvas!.width = img.width || 900;
              canvas!.height = img.height || 1200;
              ctx!.drawImage(img, 0, 0);
              saveHistoryState();
              setIsLoadingDocument(false);
            };
            img.src = item.thumbnailUrl;
            return;
          }
          canvas!.width = 900;
          canvas!.height = 1200;
          drawBlankScoreFallback(ctx!, 900, 1200);
          saveHistoryState();
          setIsLoadingDocument(false);
          setRenderError('PDF önizlemesi yüklenemedi. Orijinal dosyayı indirebilirsiniz.');
          return;
        }
      }

      // If it's an image
      const isImage =
        item?.fileType === 'image' ||
        item?.fileUrl?.startsWith('data:image') ||
        item?.fileUrl?.startsWith('http');

      if (isImage && item?.fileUrl) {
        const img = new Image();
        img.onload = () => {
          if (isCancelled) return;
          canvas!.width = Math.max(img.width, 800);
          canvas!.height = Math.max(img.height, 1000);
          ctx!.fillStyle = '#ffffff';
          ctx!.fillRect(0, 0, canvas!.width, canvas!.height);
          ctx!.drawImage(img, 0, 0);
          saveHistoryState();
          setIsLoadingDocument(false);
        };
        img.onerror = () => {
          if (isCancelled) return;
          canvas!.width = 900;
          canvas!.height = 1200;
          drawBlankScoreFallback(ctx!, 900, 1200);
          saveHistoryState();
          setIsLoadingDocument(false);
        };
        img.src = item.fileUrl;
        return;
      }

      // If Word, Excel or other non-visual document
      canvas!.width = 900;
      canvas!.height = 1100;
      drawBlankScoreFallback(ctx!, 900, 1100);
      saveHistoryState();
      setIsLoadingDocument(false);
    }

    return () => {
      isCancelled = true;
    };
  }, [isOpen, item, currentPage, drawBlankScoreFallback, saveHistoryState]);

  const handleUndo = () => {
    if (history.length <= 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newHist = [...history];
    newHist.pop(); // remove current
    const prev = newHist[newHist.length - 1];
    if (prev) {
      ctx.putImageData(prev, 0, 0);
      setHistory(newHist);
    }
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);

    if (tool === 'stamp') {
      ctx.font = 'bold 30px serif';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.fillText(activeStamp, x, y);
      saveHistoryState();
      return;
    }

    if (tool === 'text') {
      setActiveTextPrompt({ x, y });
      setPromptValue(textInput || 'Nefes Al (𝄡)');
      return;
    }

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(x, y);

    if (tool === 'pen') {
      ctx.globalAlpha = 1.0;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else if (tool === 'highlighter') {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = color === '#ffffff' || color === '#000000' ? '#f59e0b' : color;
      ctx.lineWidth = lineWidth * 4;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
    } else if (tool === 'eraser') {
      ctx.globalAlpha = 1.0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lineWidth * 4.5;
      ctx.lineCap = 'round';
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.globalAlpha = 1.0;
    }
    saveHistoryState();
  };

  const confirmTextPrompt = () => {
    if (!activeTextPrompt || !promptValue.trim()) {
      setActiveTextPrompt(null);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(promptValue, activeTextPrompt.x, activeTextPrompt.y);

    setActiveTextPrompt(null);
    saveHistoryState();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !item) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSaveAnnotations(item.id, dataUrl);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handlePrint = () => {
    if (!item) return;
    const canvas = canvasRef.current;
    const imageToPrint = canvas ? canvas.toDataURL('image/png') : undefined;
    printArchiveDocument(item, imageToPrint);
  };

  const handleWhatsApp = () => {
    if (!item) return;
    shareArchiveItemWhatsApp(item, 'TED Koleji Müzik Bölümü');
  };

  const handleEmail = () => {
    if (!item) return;
    shareArchiveItemEmail(item, 'TED Koleji Müzik Bölümü');
  };

  const handleDownloadOriginalOrAnnotated = () => {
    if (!item) return;
    const canvas = canvasRef.current;
    const canvasDataUrl = canvas ? canvas.toDataURL('image/png') : undefined;
    downloadArchiveFile(item, canvasDataUrl);
  };

  const handleResetToCleanDocument = () => {
    if (confirm('Bu sayfadaki tüm öğretmen notlarını temizleyip orijinal belgeye dönmek istiyor musunuz?')) {
      setCurrentPage((prev) => {
        return prev;
      });
      // Force reload without annotations
      if (item) {
        onSaveAnnotations(item.id, '');
      }
    }
  };

  if (!isOpen || !item) return null;

  const isOfficeDoc = item.fileType === 'word' || item.fileType === 'excel';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[94vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header Bar */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
              {isOfficeDoc ? (
                item.fileType === 'excel' ? (
                  <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                ) : (
                  <FileText className="w-5 h-5 text-blue-400" />
                )
              ) : (
                <Music className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold flex items-center gap-2 truncate">
                <span className="truncate">{item.title}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 shrink-0">
                  {item.category}
                </span>
                {item.targetGrade && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 shrink-0">
                    {item.targetGrade}
                  </span>
                )}
                {item.ensembleName && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 shrink-0">
                    {item.ensembleName}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {item.fileName ? `${item.fileName} • ` : ''}
                {item.fileSize ? `${item.fileSize} • ` : ''}
                {item.authorOrComposer ? `Besteci / Zümre: ${item.authorOrComposer}` : 'Müzik Arşivi'}
              </p>
            </div>
          </div>

          {/* Action Buttons: Kaydet, Yazdır, Gönder, İndir, Kapat */}
          <div className="flex items-center gap-2 flex-wrap">
            {savedFeedback && (
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1 bg-emerald-950/70 px-2.5 py-1.5 rounded-lg border border-emerald-800 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" /> Kaydedildi
              </span>
            )}

            {/* Yazdır (Print) */}
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors shadow-xs"
              title="Yazıcıdan Temiz Çıktı Al"
            >
              <Printer className="w-3.5 h-3.5 text-blue-400" /> Yazdır
            </button>

            {/* WhatsApp ile Gönder */}
            <button
              onClick={handleWhatsApp}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="WhatsApp ile İdareye, Veliye veya Koroya Gönder"
            >
              <Share2 className="w-3.5 h-3.5" /> WhatsApp
            </button>

            {/* E-posta ile Gönder */}
            <button
              onClick={handleEmail}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors shadow-xs"
              title="E-posta İle Gönder"
            >
              <Mail className="w-3.5 h-3.5 text-amber-400" /> E-posta
            </button>

            {/* Dosyayı İndir */}
            <button
              onClick={handleDownloadOriginalOrAnnotated}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors shadow-xs"
              title="Orijinal veya Notlanmış Dosyayı İndir"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" /> İndir
            </button>

            {/* Notları Kaydet */}
            <button
              onClick={handleSave}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 font-bold text-xs text-slate-950 flex items-center gap-1.5 shadow-sm transition-colors"
              title="Yapılan Çizimleri ve Notları Arşive Kaydet"
            >
              <Save className="w-3.5 h-3.5" /> Kaydet
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1"
              title="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Office Document Banner (if Word / Excel) */}
        {isOfficeDoc && (
          <div className="bg-blue-50 border-b border-blue-200 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {item.fileType === 'excel' ? (
                <FileSpreadsheet className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : (
                <FileText className="w-6 h-6 text-blue-600 shrink-0" />
              )}
              <div>
                <h4 className="text-xs font-bold text-slate-800">
                  {item.title} ({item.fileType.toUpperCase()} Dosyası)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Bu ders planı/belge doğrudan Excel/Word formatındadır. Aşağıdan düzenleyebilir, yazdırabilir veya gönderebilirsiniz.
                </p>
              </div>
            </div>
            <button
              onClick={handleDownloadOriginalOrAnnotated}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" /> Orijinal Belgeyi Aç / İndir
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Tool Modes */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              onClick={() => setTool('pen')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                tool === 'pen' ? 'bg-amber-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" /> Kalem
            </button>
            <button
              onClick={() => setTool('highlighter')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                tool === 'highlighter' ? 'bg-amber-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5" /> Vurgulayıcı
            </button>
            <button
              onClick={() => setTool('stamp')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                tool === 'stamp' ? 'bg-amber-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Music className="w-3.5 h-3.5" /> Müzik Damgası
            </button>
            <button
              onClick={() => setTool('text')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                tool === 'text' ? 'bg-amber-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Type className="w-3.5 h-3.5" /> Metin Notu
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                tool === 'eraser' ? 'bg-amber-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> Silgi
            </button>
          </div>

          {/* Color Palettes */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Renk:</span>
            {['#dc2626', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#000000'].map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-5 h-5 rounded-full transition-transform ${
                  color === c ? 'scale-125 ring-2 ring-slate-800 ring-offset-1' : 'hover:scale-110'
                }`}
              />
            ))}
          </div>

          {/* Stroke Width Slider */}
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500">Kalınlık:</span>
            <input
              type="range"
              min={1}
              max={8}
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
              className="w-16 accent-amber-600"
            />
            <span className="font-mono text-[11px] w-4 text-slate-700 font-bold">{lineWidth}</span>
          </div>

          {/* Undo & Clear */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              onClick={handleUndo}
              disabled={history.length <= 1}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition-opacity"
              title="Geri Al (Ctrl+Z)"
            >
              <Undo className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetToCleanDocument}
              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
              title="Tüm Notları Temizle"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Page Selector if Multi-page PDF */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-xl border border-blue-200 text-blue-900 shadow-2xs">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || isLoadingDocument}
                className="p-1 rounded hover:bg-blue-50 disabled:opacity-30 text-blue-700"
                title="Önceki Sayfa"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold px-1.5">
                Sayfa {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || isLoadingDocument}
                className="p-1 rounded hover:bg-blue-50 disabled:opacity-30 text-blue-700"
                title="Sonraki Sayfa"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.15))}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100"
              title="Uzaklaştır"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono px-1 font-bold text-slate-600">
              %{Math.round(zoomLevel * 100)}
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(2.0, z + 0.15))}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100"
              title="Yakınlaştır"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Musical Stamp Bar if tool === 'stamp' */}
        {tool === 'stamp' && (
          <div className="px-5 py-2 bg-amber-50 border-b border-amber-200 flex items-center gap-2 overflow-x-auto text-xs">
            <span className="font-bold text-amber-900 shrink-0">Nota Simgesi Seçin:</span>
            {MUSIC_STAMPS.map((stamp) => (
              <button
                key={stamp.symbol}
                onClick={() => setActiveStamp(stamp.symbol)}
                className={`px-2.5 py-1 rounded-lg font-bold border transition-all flex items-center gap-1 shrink-0 ${
                  activeStamp === stamp.symbol
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-slate-800 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <span className="text-base font-serif">{stamp.symbol}</span>
                <span className="text-[11px] font-normal">{stamp.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Text tool helper */}
        {tool === 'text' && (
          <div className="px-5 py-2 bg-blue-50 border-b border-blue-200 flex items-center gap-2 overflow-x-auto text-xs">
            <span className="font-bold text-blue-900 shrink-0">Hazır Öğretmen Notu:</span>
            {[
              'Nefes Al (𝄡)',
              '1. Parmak',
              '2. Parmak',
              '3. Parmak',
              '4. Parmak',
              'Yay Çek ⊓',
              'Yay İt ∨',
              'Staccato',
              'Cresc.',
              'Dim.',
              'Bpm: 120'
            ].map((t) => (
              <button
                key={t}
                onClick={() => setTextInput(t)}
                className={`px-2 py-1 rounded-lg border font-medium transition-all shrink-0 ${
                  textInput === t
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-100'
                }`}
              >
                {t}
              </button>
            ))}
            <span className="text-blue-700 italic ml-auto shrink-0 text-[11px]">
              Sayfaya tıklayarak metni ekleyin
            </span>
          </div>
        )}

        {/* Interactive Canvas Stage */}
        <div
          ref={containerRef}
          className="flex-1 bg-slate-200/90 overflow-auto p-4 flex items-center justify-center relative cursor-crosshair min-h-0"
        >
          {isLoadingDocument && (
            <div className="absolute inset-0 z-30 bg-white/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-slate-700">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="text-xs font-bold">Orijinal PDF Notası Yükleniyor...</span>
            </div>
          )}

          {renderError && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-amber-100 border border-amber-300 text-amber-900 text-xs px-4 py-2 rounded-xl shadow-md flex items-center gap-2">
              <span>{renderError}</span>
            </div>
          )}

          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center center',
              transition: 'transform 0.1s ease-out'
            }}
            className="shadow-2xl rounded-sm bg-white border border-slate-300 relative"
          >
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              className="block max-w-full"
            />

            {/* In-canvas text prompt popover */}
            {activeTextPrompt && (
              <div
                style={{
                  left: `${activeTextPrompt.x}px`,
                  top: `${activeTextPrompt.y}px`
                }}
                className="absolute z-20 bg-slate-900 text-white p-2 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2"
              >
                <input
                  type="text"
                  autoFocus
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && confirmTextPrompt()}
                  placeholder="Notunuzu yazın..."
                  className="px-2 py-1 bg-slate-800 rounded text-xs text-white outline-none border border-slate-600 w-44"
                />
                <button
                  onClick={confirmTextPrompt}
                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded text-xs"
                >
                  Ekle
                </button>
                <button
                  onClick={() => setActiveTextPrompt(null)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
