import React, { useState, useEffect } from 'react';
import { ArchiveItem } from '../types';
import {
  X,
  Printer,
  Download,
  Share2,
  Mail,
  Send,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Edit3,
  Music,
  FileText,
  FileSpreadsheet,
  FileQuestion,
  Volume2,
  Video,
  AlertCircle,
  Calendar,
  Users,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import {
  printArchiveDocument,
  shareArchiveItemWhatsApp,
  shareArchiveItemEmail,
  downloadArchiveFile,
  isPngOrJpeg
} from '../utils/archiveShareUtils';
import { renderPdfPageToDataUrl } from '../utils/pdfRenderUtils';

interface ArchiveDocumentPreviewModalProps {
  item: ArchiveItem;
  onClose: () => void;
  onEditItem?: (item: ArchiveItem) => void;
  onOpenAnnotator?: (item: ArchiveItem) => void;
  onOpenSendModal?: (item: ArchiveItem) => void;
  onOpenHomeworkModal?: (item: ArchiveItem) => void;
}

export const ArchiveDocumentPreviewModal: React.FC<ArchiveDocumentPreviewModalProps> = ({
  item,
  onClose,
  onEditItem,
  onOpenAnnotator,
  onOpenSendModal,
  onOpenHomeworkModal
}) => {
  // Zoom & rotation state for images
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);

  // Checks
  const hasVisualPreview = isPngOrJpeg(item);
  const isVideo = item.fileType === 'video' || item.fileName?.toLowerCase().endsWith('.mp4') || item.fileUrl?.startsWith('data:video');
  const isAudio = item.fileType === 'audio' || item.fileName?.toLowerCase().endsWith('.mp3') || item.fileUrl?.startsWith('data:audio');
  const isPdf =
    item.fileType === 'pdf' ||
    item.fileName?.toLowerCase().endsWith('.pdf') ||
    item.fileUrl?.startsWith('data:application/pdf') ||
    item.fileUrl?.toLowerCase().endsWith('.pdf');

  // PDF Multi-page Rendering State
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(1);
  const [pdfRenderedUrl, setPdfRenderedUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);

  useEffect(() => {
    let isCancelled = false;
    if (isPdf && item.fileUrl && item.fileUrl.startsWith('data:')) {
      setPdfLoading(true);
      renderPdfPageToDataUrl(item.fileUrl, pdfPage, 1600)
        .then((res) => {
          if (!isCancelled) {
            if (res) {
              setPdfRenderedUrl(res.dataUrl);
              setPdfTotalPages(res.pageCount);
            } else {
              setPdfRenderedUrl(null);
            }
            setPdfLoading(false);
          }
        })
        .catch(() => {
          if (!isCancelled) {
            setPdfRenderedUrl(null);
            setPdfLoading(false);
          }
        });
    } else {
      setPdfRenderedUrl(null);
      setPdfLoading(false);
    }
    return () => {
      isCancelled = true;
    };
  }, [isPdf, item.fileUrl, pdfPage]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 shrink-0">
              {isVideo || item.videoUrl ? (
                <Video className="w-5 h-5 text-rose-400" />
              ) : isAudio || item.audioUrl ? (
                <Volume2 className="w-5 h-5 text-purple-400" />
              ) : hasVisualPreview ? (
                <Music className="w-5 h-5 text-emerald-400" />
              ) : item.fileType === 'pdf' ? (
                <Music className="w-5 h-5 text-amber-400" />
              ) : item.fileType === 'excel' ? (
                <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              ) : item.fileType === 'word' ? (
                <FileText className="w-5 h-5 text-blue-400" />
              ) : (
                <FileQuestion className="w-5 h-5 text-slate-300" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white truncate max-w-md" title={item.title}>
                  {item.title}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {item.fileType.toUpperCase()}
                </span>
                {item.audioUrl && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-400/30">
                    🎵 MP3 Eşlik
                  </span>
                )}
                {item.videoUrl && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/30">
                    🎬 MP4 Video
                  </span>
                )}
                {item.fileSize && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    {item.fileSize}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 truncate">
                <span>{item.category}</span>
                {item.targetGrade && (
                  <>
                    <span>•</span>
                    <span className="text-slate-300 font-medium">{item.targetGrade}</span>
                  </>
                )}
                {item.ensembleName && (
                  <>
                    <span>•</span>
                    <span className="text-amber-300 font-medium">{item.ensembleName}</span>
                  </>
                )}
                {item.authorOrComposer && (
                  <>
                    <span>•</span>
                    <span>{item.authorOrComposer}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {/* İsmi Düzenle */}
            {onEditItem && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditItem(item);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700 shadow-2xs"
                title="Eserin / belgenin ismini, MP3 ve MP4 kayıtlarını düzenle"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">Düzenle</span>
              </button>
            )}

            {/* Kişiye / Gruba Gönder */}
            {onOpenSendModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSendModal(item);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Öğrenciye veya Topluluğa Gönder"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gönder</span>
              </button>
            )}

            {/* WhatsApp Hızlı Paylaş */}
            <button
              type="button"
              onClick={() => shareArchiveItemWhatsApp(item)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-emerald-900/60 text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
              title="WhatsApp İle Paylaş"
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
            </button>

            {/* Mail Hızlı Paylaş */}
            <button
              type="button"
              onClick={() => shareArchiveItemEmail(item)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-blue-900/60 text-slate-300 hover:text-blue-400 transition-colors cursor-pointer"
              title="E-Posta İle Paylaş"
            >
              <Mail className="w-4 h-4 text-amber-400" />
            </button>

            {/* Yazdır */}
            <button
              type="button"
              onClick={() => printArchiveDocument(item, pdfRenderedUrl || undefined)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
              title="Yazdır"
            >
              <Printer className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Yazdır</span>
            </button>

            {/* İndir */}
            <button
              type="button"
              onClick={() => downloadArchiveFile(item)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Orijinal Dosyayı İndir"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">İndir</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-white transition-colors cursor-pointer ml-1"
              title="Önizlemeyi Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-hidden bg-slate-900 flex flex-col relative">
          {isVideo ? (
            /* ===================== VIDEO MP4 PREVIEW ===================== */
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-950">
              <div className="w-full max-w-3xl space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-bold text-rose-400 flex items-center gap-1.5">
                    <Video className="w-4 h-4" />
                    <span>MP4 Video Kaydı Oynatıcı</span>
                  </span>
                  <span>{item.fileName}</span>
                </div>
                <video
                  controls
                  src={item.fileUrl}
                  className="w-full max-h-[65vh] rounded-2xl bg-black border border-slate-800 shadow-2xl object-contain"
                />
              </div>
            </div>
          ) : isAudio ? (
            /* ===================== AUDIO MP3 PREVIEW ===================== */
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-950">
              <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6 text-center">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                  <Volume2 className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{item.authorOrComposer || 'Müzik Zümresi'} • {item.fileName}</p>
                </div>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <audio controls src={item.fileUrl} className="w-full" />
                </div>
              </div>
            </div>
          ) : hasVisualPreview ? (
            /* ===================== PNG & JPEG IMAGE PREVIEW ===================== */
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-950">
              {/* Zoom & rotate toolbar */}
              <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300 shrink-0">
                <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  PNG / JPEG Nota Önizlemesi
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(z - 15, 40))}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    title="Uzaklaştır"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-xs text-slate-300 w-12 text-center">
                    %{zoomLevel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(z + 15, 250))}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    title="Yakınlaştır"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoomLevel(100);
                      setRotation(0);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Sıfırla
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer ml-1"
                    title="90 Derece Döndür"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Image Viewport */}
              <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
                <img
                  src={item.annotatedCanvasData || item.fileUrl || item.thumbnailUrl}
                  alt={item.title}
                  style={{
                    transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                    transition: 'transform 0.15s ease-out'
                  }}
                  className="max-h-full max-w-full object-contain rounded-xl shadow-2xl border border-slate-800"
                />
              </div>

              {/* COMPANION MEDIA DOCK: AUDIO (MP3) or VIDEO (MP4) */}
              {(item.audioUrl || item.videoUrl) && (
                <div className="px-5 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-4 shrink-0 flex-wrap">
                  {item.audioUrl && (
                    <div className="flex items-center gap-3 min-w-[280px] flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-purple-300 shrink-0">
                        <Volume2 className="w-4 h-4 text-purple-400" />
                        <span>Eşlik MP3:</span>
                      </div>
                      <audio controls src={item.audioUrl} className="w-full h-8" />
                    </div>
                  )}

                  {item.videoUrl && (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-rose-300 flex items-center gap-1">
                        <Video className="w-4 h-4 text-rose-400" />
                        <span>Prova Videosu:</span>
                      </span>
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        Videoyu İzle
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : isPdf ? (
            /* ===================== RENDERED PDF PREVIEW ===================== */
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-950">
              {/* Toolbar */}
              <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300 shrink-0 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5" />
                    <span>PDF Nota Partisyonu Önizleme</span>
                  </span>

                  {pdfTotalPages > 1 && (
                    <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 ml-2">
                      <button
                        type="button"
                        disabled={pdfPage <= 1}
                        onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                        className="px-2 py-0.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                        title="Önceki Sayfa"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 font-mono text-[11px] text-slate-200">
                        {pdfPage} / {pdfTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={pdfPage >= pdfTotalPages}
                        onClick={() => setPdfPage((p) => Math.min(pdfTotalPages, p + 1))}
                        className="px-2 py-0.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                        title="Sonraki Sayfa"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(z - 15, 40))}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    title="Uzaklaştır"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-xs text-slate-300 w-12 text-center">
                    %{zoomLevel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(z + 15, 250))}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    title="Yakınlaştır"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoomLevel(100);
                      setRotation(0);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Sıfırla
                  </button>
                </div>
              </div>

              {/* Viewport */}
              <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center bg-slate-900">
                {pdfLoading ? (
                  <div className="text-center text-white space-y-2">
                    <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-xs text-slate-400">PDF nota sayfası taranıyor (Sayfa {pdfPage})...</p>
                  </div>
                ) : pdfRenderedUrl ? (
                  <div
                    className="max-h-full max-w-full overflow-auto flex items-center justify-center p-2"
                    style={{
                      transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                      transition: 'transform 0.15s ease-out'
                    }}
                  >
                    <img
                      src={pdfRenderedUrl}
                      alt={`${item.title} - Sayfa ${pdfPage}`}
                      className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl bg-white border border-slate-700"
                    />
                  </div>
                ) : item.fileUrl ? (
                  <iframe
                    src={item.fileUrl}
                    title={item.title}
                    className="w-full h-[70vh] border-0 rounded-xl shadow-2xl bg-white"
                  />
                ) : (
                  <div className="text-center text-slate-400 text-sm">
                    Bu PDF belgesi görüntülenemedi.
                  </div>
                )}
              </div>

              {/* Companion Media Dock */}
              {(item.audioUrl || item.videoUrl) && (
                <div className="px-5 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-4 shrink-0 flex-wrap">
                  {item.audioUrl && (
                    <div className="flex items-center gap-3 min-w-[280px] flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-purple-300 shrink-0">
                        <Volume2 className="w-4 h-4 text-purple-400" />
                        <span>Eşlik MP3:</span>
                      </div>
                      <audio controls src={item.audioUrl} className="w-full h-8" />
                    </div>
                  )}

                  {item.videoUrl && (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-rose-300 flex items-center gap-1">
                        <Video className="w-4 h-4 text-rose-400" />
                        <span>Prova Videosu:</span>
                      </span>
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        Videoyu İzle
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* ===================== OFFICE / GENERAL FALLBACK ===================== */
            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 overflow-y-auto bg-slate-900 text-white">
              <div className="w-full max-w-xl bg-slate-800/90 rounded-3xl p-8 border border-slate-700 shadow-2xl text-center space-y-6">
                {/* Format Icon */}
                <div className="mx-auto w-20 h-20 rounded-3xl bg-slate-700/80 border border-slate-600 flex items-center justify-center shadow-lg">
                  {item.fileType === 'pdf' && <Music className="w-10 h-10 text-amber-400" />}
                  {item.fileType === 'excel' && <FileSpreadsheet className="w-10 h-10 text-emerald-400" />}
                  {item.fileType === 'word' && <FileText className="w-10 h-10 text-blue-400" />}
                  {item.fileType !== 'pdf' &&
                    item.fileType !== 'excel' &&
                    item.fileType !== 'word' && <FileQuestion className="w-10 h-10 text-slate-300" />}
                </div>

                {/* Title & Metadata */}
                <div className="space-y-2">
                  <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-700 text-slate-300 border border-slate-600">
                    {item.fileType.toUpperCase()} {item.fileSize ? `(${item.fileSize})` : ''}
                  </span>
                  <h3 className="text-xl font-black text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400">
                    {item.authorOrComposer || 'Müzik Zümresi'} • {item.category}
                  </p>
                </div>

                {/* Companion Audio Player if attached */}
                {item.audioUrl && (
                  <div className="p-3.5 rounded-2xl bg-purple-950/60 border border-purple-800 text-left space-y-1.5">
                    <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-purple-400" />
                      <span>Ekli Eşlik MP3 Ses Kaydı: {item.audioName || 'Eşlik Kaydı'}</span>
                    </span>
                    <audio controls src={item.audioUrl} className="w-full h-8" />
                  </div>
                )}

                {/* Companion Video if attached */}
                {item.videoUrl && (
                  <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800 text-left space-y-1.5">
                    <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-rose-400" />
                      <span>Ekli Prova MP4 Video Kaydı: {item.videoName || 'Video Kaydı'}</span>
                    </span>
                    <video controls src={item.videoUrl} className="w-full max-h-40 rounded-xl bg-black" />
                  </div>
                )}

                {/* Notice banner */}
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-700 text-left text-xs text-slate-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-white">{item.title} Güvenle Arşivlenmiştir</p>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Bu arşiv belgesini velilere gönderebilir, ödev olarak atayabilir, yazdırabilir veya bilgisayarınıza indirebilirsiniz.
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {onOpenSendModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSendModal(item);
                      }}
                      className="py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
                    >
                      <Send className="w-4 h-4" />
                      <span>Kişiye / Gruba Gönder</span>
                    </button>
                  )}

                  {onOpenHomeworkModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenHomeworkModal(item);
                      }}
                      className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Ödev Olarak Ata</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => printArchiveDocument(item, pdfRenderedUrl || undefined)}
                    className="py-2.5 px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-blue-400" />
                    <span>Yazdır</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadArchiveFile(item)}
                    className="py-2.5 px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span>Dosyayı İndir</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM METADATA & FOOTER */}
        <div className="px-5 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          <div className="flex items-center gap-2 text-slate-500">
            <span className="font-semibold text-slate-700">{item.title}</span>
            <span>•</span>
            <span>{item.uploadedAt}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
