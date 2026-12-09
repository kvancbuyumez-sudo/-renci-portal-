import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Music,
  Plus,
  Printer,
  Send,
  Users,
  Search,
  Eye,
  Edit3,
  Trash2,
  Share2,
  Mail,
  Download,
  Tag,
  Gauge,
  CheckCircle,
  FolderPlus,
  SlidersHorizontal,
  Folder,
  LayoutGrid,
  List,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCw
} from 'lucide-react';
import { ArchiveItem, ArchiveSubPiece, Ensemble, Student } from '../types';
import { isPngOrJpeg, downloadArchiveFile } from '../utils/archiveShareUtils';

export interface ArchiveMethodDetailViewProps {
  method?: ArchiveItem;
  item?: ArchiveItem;
  ensembles: Ensemble[];
  students: Student[];
  onBack: () => void;
  onEditMethod?: (method: ArchiveItem) => void;
  onAddPiece: () => void;
  onEditPiece: (piece: ArchiveSubPiece) => void;
  onDeletePiece: (pieceId: string) => void;
  onPreviewPiece: (piece: ArchiveSubPiece) => void;
  onSendPiece: (piece: ArchiveSubPiece) => void;
  onPrintPiece: (piece: ArchiveSubPiece) => void;
  onAssignPieceToEnsemble: (piece: ArchiveSubPiece) => void;
  onAssignHomeworkPiece: (piece: ArchiveSubPiece) => void;
  onAssignMethodToEnsemble: () => void;
  onPrintMethodSummary: () => void;
  onSendEntireMethod: () => void;
}

export const ArchiveMethodDetailView: React.FC<ArchiveMethodDetailViewProps> = (props) => {
  const {
    method: directMethod,
    item: directItem,
    ensembles,
    students,
    onBack,
    onEditMethod,
    onAddPiece,
    onEditPiece,
    onDeletePiece,
    onPreviewPiece,
    onSendPiece,
    onPrintPiece,
    onAssignPieceToEnsemble,
    onAssignHomeworkPiece,
    onAssignMethodToEnsemble,
    onPrintMethodSummary,
    onSendEntireMethod
  } = props;

  // Support both method or item prop gracefully
  const method = directMethod || directItem;

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('Tümü');
  const [assignedFilter, setAssignedFilter] = useState<string>('Tümü');
  const [viewMode, setViewMode] = useState<'visual' | 'cards' | 'table'>('visual');

  // Fullscreen Page-by-Page Lightbox Gallery state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<number>(100);
  const [lightboxRotation, setLightboxRotation] = useState<number>(0);

  // Fallback: If method is not passed
  if (!method) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-4">
        <p className="text-sm font-bold text-slate-700">Metod dosyası bulunamadı.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
        >
          Arşive Geri Dön
        </button>
      </div>
    );
  }

  // Raw pieces or single file fallback as piece
  const rawPieces = method.pieces || [];
  const pieces = useMemo(() => {
    if (rawPieces.length > 0) {
      return rawPieces;
    }
    // If the method has a fileUrl (e.g. single uploaded score or image), present it as a piece
    if (method.fileUrl) {
      return [
        {
          id: `${method.id}-piece-1`,
          pieceNumber: 1,
          pageNumber: 'Sayfa 1',
          title: method.title,
          fileType: method.fileType || 'image',
          fileUrl: method.fileUrl,
          thumbnailUrl: method.thumbnailUrl || method.fileUrl,
          fileName: method.fileName,
          fileSize: method.fileSize,
          difficulty: 'Başlangıç',
          notes: method.description || 'Yüklenen görsel / nota sayfası.',
          assignedEnsembleId: method.ensembleId,
          assignedEnsembleName: method.ensembleName
        } as ArchiveSubPiece
      ];
    }
    return [];
  }, [rawPieces, method]);

  const filteredPieces = useMemo(() => {
    return pieces.filter((piece) => {
      // Difficulty filter
      if (difficultyFilter !== 'Tümü' && piece.difficulty !== difficultyFilter) {
        return false;
      }
      // Ensemble assigned filter
      if (assignedFilter === 'Atananlar' && !piece.assignedEnsembleId) {
        return false;
      }
      if (assignedFilter === 'Atanmayanlar' && piece.assignedEnsembleId) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = piece.title.toLowerCase().includes(q);
        const matchesPage = piece.pageNumber?.toString().toLowerCase().includes(q);
        const matchesKey = piece.keySignature?.toLowerCase().includes(q);
        const matchesComposer = piece.composer?.toLowerCase().includes(q);
        const matchesNotes = piece.notes?.toLowerCase().includes(q);
        const matchesEns = piece.assignedEnsembleName?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesPage && !matchesKey && !matchesComposer && !matchesNotes && !matchesEns) {
          return false;
        }
      }
      return true;
    });
  }, [pieces, difficultyFilter, assignedFilter, searchQuery]);

  // Keyboard navigation for Lightbox
  const activeLightboxPiece = lightboxIndex !== null && filteredPieces[lightboxIndex] ? filteredPieces[lightboxIndex] : null;

  const handleNextPage = useCallback(() => {
    if (lightboxIndex === null) return;
    setLightboxIndex((prev) => {
      if (prev === null) return null;
      return (prev + 1) % filteredPieces.length;
    });
    setLightboxZoom(100);
    setLightboxRotation(0);
  }, [lightboxIndex, filteredPieces.length]);

  const handlePrevPage = useCallback(() => {
    if (lightboxIndex === null) return;
    setLightboxIndex((prev) => {
      if (prev === null) return null;
      return (prev - 1 + filteredPieces.length) % filteredPieces.length;
    });
    setLightboxZoom(100);
    setLightboxRotation(0);
  }, [lightboxIndex, filteredPieces.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNextPage();
      else if (e.key === 'ArrowLeft') handlePrevPage();
      else if (e.key === 'Escape') setLightboxIndex(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, handleNextPage, handlePrevPage]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ======================= TOP BREADCRUMB & HERO BANNER ======================= */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900/40 relative overflow-hidden">
        {/* Background decorative music note accent */}
        <div className="absolute right-4 -bottom-6 text-white/5 pointer-events-none select-none">
          <Music className="w-56 h-56" />
        </div>

        <div className="relative z-10 space-y-4">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs text-blue-300 font-semibold flex-wrap">
            <button
              type="button"
              onClick={onBack}
              className="hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Tüm Arşiv</span>
            </button>
            <span>/</span>
            <span>{method.category}</span>
            {method.instrument && (
              <>
                <span>/</span>
                <span className="text-amber-300">🎻 {method.instrument} Metodu</span>
              </>
            )}
          </div>

          {/* Title & Metadata */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-3 py-1 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-bold flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Metod & Nota Albümü</span>
                </span>
                {method.instrument && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-bold">
                    {method.instrument}
                  </span>
                )}
                {method.targetGrade && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
                    {method.targetGrade}
                  </span>
                )}
                {method.ensembleName && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-400/30 text-xs font-bold flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {method.ensembleName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {method.title}
                </h1>
                {onEditMethod && (
                  <button
                    type="button"
                    onClick={() => onEditMethod(method)}
                    className="px-3 py-1 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Metodun / Albümün ismini ve bilgilerini düzenle"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                    <span>İsmi Düzenle</span>
                  </button>
                )}
              </div>

              {method.description && (
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {method.description}
                </p>
              )}
            </div>

            {/* Quick Actions Header */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              {/* Primary Gallery Lightbox Trigger */}
              {pieces.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition-all cursor-pointer"
                  title="Yüklenen sayfaları ve görselleri tek tek slayt/büyütme modunda aç"
                >
                  <Eye className="w-4 h-4 text-emerald-200" />
                  <span>Görselleri Tek Tek İncele ({pieces.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={onAddPiece}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-950/40 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Yeni Nota / Sayfa Ekle</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onAssignMethodToEnsemble}
                  className="px-3 py-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-700 cursor-pointer"
                  title="Metodun tamamını bir kulübe veya koroya ata"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-purple-400" />
                  <span>Kulübe Ata</span>
                </button>

                <button
                  type="button"
                  onClick={onPrintMethodSummary}
                  className="px-3 py-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-700 cursor-pointer"
                  title="Metod içindekiler ve etüt listesi çıktısı al"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-400" />
                  <span>Yazdır</span>
                </button>

                <button
                  type="button"
                  onClick={onSendEntireMethod}
                  className="px-3 py-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-700 cursor-pointer"
                  title="Metodun tamamını öğrenci veya veliye gönder"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Paylaş</span>
                </button>

                <button
                  type="button"
                  onClick={onBack}
                  className="px-3 py-2 bg-slate-800/60 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Çıkış</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ======================= METHOD INTERNAL FILTER & SEARCH & VIEW MODE ======================= */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search inside method */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Metod içindeki nota, etüt adı, makam/tonalite veya parça ara..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:border-blue-500 focus:bg-white outline-none transition-all"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('visual')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'visual' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Büyük görsel modunda notaları net göster"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Görselleri Gör</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Kompakt kart görünümü"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Kartlar</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Detaylı liste / tablo"
              >
                <List className="w-3.5 h-3.5" />
                <span>Tablo</span>
              </button>
            </div>

            {/* Difficulty filter */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[11px] font-bold text-slate-500">Zorluk:</span>
              {(['Tümü', 'Başlangıç', 'Orta', 'İleri'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    difficultyFilter === diff
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>

            {/* Assigned to Ensemble Filter */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[11px] font-bold text-slate-500">Topluluk:</span>
              {(['Tümü', 'Atananlar', 'Atanmayanlar'] as const).map((stat) => (
                <button
                  key={stat}
                  type="button"
                  onClick={() => setAssignedFilter(stat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    assignedFilter === stat
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {stat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Info row */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5 flex-wrap gap-2">
          <span>
            Toplam: <strong className="text-slate-900">{filteredPieces.length}</strong> / {pieces.length} Nota Sayfası & Görsel
          </span>
          <span className="text-blue-600 font-semibold flex items-center gap-1.5">
            <span>💡 Her bir sayfayı tek tek inceleyebilir, tam ekran büyütebilir, çıktısını alabilir ve öğrencilere iletebilirsiniz.</span>
          </span>
        </div>
      </div>

      {/* ======================= PIECES LIST / GRID (TEK TEK GÖRÜNÜM) ======================= */}
      {filteredPieces.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-4">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mx-auto">
            <Music className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {pieces.length === 0 ? 'Bu Metodda Henüz Nota veya Görsel Bulunmuyor' : 'Filtreye Uygun Nota Bulunamadı'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {pieces.length === 0
                ? 'Yukarıdaki "+ Yeni Nota / Sayfa Ekle" butonuna basarak ilk görselinizi veya notanızı ekleyebilirsiniz.'
                : 'Arama veya filtre kriterlerinizi değiştirip tekrar deneyiniz.'}
            </p>
          </div>
          {pieces.length === 0 ? (
            <button
              type="button"
              onClick={onAddPiece}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              + İlk Notayı Ekle
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDifficultyFilter('Tümü');
                setAssignedFilter('Tümü');
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Filtreleri Temizle
            </button>
          )}
        </div>
      ) : viewMode === 'visual' ? (
        /* ===================== VIEW MODE 1: VISUAL SHEET CARDS (LARGE NOTATION / IMAGE VIEW) ===================== */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredPieces.map((piece, idx) => {
            const hasPreviewImage = isPngOrJpeg(piece);
            const displayUrl = piece.fileUrl || piece.thumbnailUrl;

            return (
              <div
                key={piece.id}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-400 transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Visual Header / Large Score Image */}
                <div className="relative bg-slate-950 p-2 border-b border-slate-100">
                  {/* Image Viewport */}
                  <div
                    className="relative h-72 sm:h-80 w-full rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center cursor-pointer group/img"
                    onClick={() => setLightboxIndex(idx)}
                    title="Görseli tek başına büyüt ve tam ekran incele"
                  >
                    {hasPreviewImage && displayUrl ? (
                      <img
                        src={displayUrl}
                        alt={piece.title}
                        className="max-h-full max-w-full object-contain group-hover/img:scale-102 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-blue-300 p-6 text-center">
                        <FileText className="w-12 h-12 mb-3 text-blue-400 opacity-90" />
                        <span className="text-sm font-bold text-white tracking-wide">
                          {piece.fileType === 'pdf' ? 'PDF Nota Dokümanı' : 'Nota Belgesi'}
                        </span>
                        <span className="text-xs text-blue-300/80 mt-1 max-w-xs truncate">
                          {piece.fileName || `${piece.title}.pdf`}
                        </span>
                        <span className="mt-3 px-3 py-1 rounded-xl bg-blue-600/40 text-blue-200 text-xs font-semibold border border-blue-400/30">
                          Önizlemek için tıklayın
                        </span>
                      </div>
                    )}

                    {/* Gradient Overlay for badges */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/30 pointer-events-none" />

                    {/* Top Left: Piece Number & Page Badge */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                      <span className="px-2.5 py-1 rounded-xl bg-blue-600 text-white text-xs font-black shadow-md flex items-center gap-1">
                        <span>Sayfa #{piece.pieceNumber || idx + 1}</span>
                      </span>
                      {piece.pageNumber && (
                        <span className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-xs text-white text-xs font-bold border border-white/20">
                          {piece.pageNumber}
                        </span>
                      )}
                    </div>

                    {/* Top Right: Difficulty Badge */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 z-10">
                      {piece.difficulty && (
                        <span
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold shadow-md ${
                            piece.difficulty === 'Başlangıç'
                              ? 'bg-emerald-600 text-white'
                              : piece.difficulty === 'Orta'
                              ? 'bg-amber-600 text-white'
                              : 'bg-rose-600 text-white'
                          }`}
                        >
                          {piece.difficulty}
                        </span>
                      )}
                    </div>

                    {/* Bottom: Piece Title in Image overlay */}
                    <div className="absolute bottom-3 left-3 right-3 text-white pointer-events-none z-10">
                      <h3 className="text-sm font-black truncate drop-shadow-md text-white">{piece.title}</h3>
                      <p className="text-xs text-blue-200 truncate">
                        {piece.composer || method.authorOrComposer || 'Müzik Zümresi'}
                      </p>
                    </div>

                    {/* Hover Quick Action Indicator */}
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-4 py-2 rounded-2xl bg-blue-600 text-white font-bold text-xs flex items-center gap-2 shadow-xl scale-95 group-hover/img:scale-100 transition-transform">
                        <Maximize2 className="w-4 h-4" />
                        <span>Görseli Tek Tek Gör / Büyüt</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Content details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3.5">
                  <div className="space-y-2.5">
                    {/* Tags: Key Signature & Tempo */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {piece.keySignature && (
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 flex items-center gap-1.5">
                          <Tag className="w-3 h-3" /> {piece.keySignature}
                        </span>
                      )}
                      {piece.tempo && (
                        <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200 flex items-center gap-1.5">
                          <Gauge className="w-3 h-3" /> {piece.tempo}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="ml-auto text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Tam Gör
                      </button>
                    </div>

                    {/* Ensemble Assignment Badge (TOPLULUKLARA ATAMA GÖSTERGESİ) */}
                    {piece.assignedEnsembleName ? (
                      <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between">
                        <span className="flex items-center gap-1.5 truncate">
                          <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="truncate">{piece.assignedEnsembleName}</span>
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold shrink-0">Atandı</span>
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-xs flex items-center justify-between">
                        <span>Topluluk Ataması:</span>
                        <span className="text-slate-400 font-medium">Genel Metod Sayfası</span>
                      </div>
                    )}

                    {/* Teacher Notes / Description */}
                    {piece.notes && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        {piece.notes}
                      </p>
                    )}
                  </div>

                  {/* ================= ACTIONS BAR (YOLLAYABİLEYİM, ÇIKTISINI ALABİLEYİM, TOPLULUKLARA ATAYABİLEYİM) ================= */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    {/* Primary actions row: Yolla & Çıktı Al */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onSendPiece(piece)}
                        className="py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-blue-200 transition-colors cursor-pointer"
                        title="Öğrenciye veya veliye WhatsApp / E-Posta ile yolla"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Yolla</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPrintPiece(piece)}
                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-200 transition-colors cursor-pointer"
                        title="Bu tekil notanın çıktısını al"
                      >
                        <Printer className="w-3.5 h-3.5 text-blue-600" />
                        <span>Çıktı Al</span>
                      </button>
                    </div>

                    {/* Secondary actions toolbar: Topluluğa Ata, Ödev Ata, Önizle, Düzenle, Sil */}
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      {/* Left: Topluluğa Ata & Ödev */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onAssignPieceToEnsemble(piece)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                            piece.assignedEnsembleName
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                          }`}
                          title="Bu notayı bir koroya, orkestraya veya kulübe ata"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>{piece.assignedEnsembleName ? 'Kulübü Değiştir' : 'Topluluğa Ata'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onAssignHomeworkPiece(piece)}
                          className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-colors cursor-pointer"
                          title="Bu notayı öğrencilere ödev olarak ver"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Right: Önizle, Düzenle, Sil */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Görseli Tam Ekran Büyüt"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onEditPiece(piece)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Nota Bilgilerini Düzenle"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeletePiece(piece.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                          title="Notayı Metoddan Kaldır"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'cards' ? (
        /* ===================== VIEW MODE 2: COMPACT CARDS ===================== */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPieces.map((piece, idx) => {
            const hasPreviewImage = isPngOrJpeg(piece);
            return (
              <div
                key={piece.id}
                className="bg-white rounded-3xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Visual Header / Thumbnail */}
                <div
                  className="relative h-44 bg-slate-900 overflow-hidden cursor-pointer"
                  onClick={() => setLightboxIndex(idx)}
                  title="Görseli tek başına incele"
                >
                  {hasPreviewImage && piece.fileUrl ? (
                    <img
                      src={piece.fileUrl}
                      alt={piece.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-blue-300">
                      <Music className="w-10 h-10 mb-2 opacity-80" />
                      <span className="text-xs font-bold text-white tracking-wide">
                        {piece.fileType === 'pdf' ? 'PDF Nota Belgesi' : 'Nota Sayfası'}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-black/30 pointer-events-none" />

                  {/* Piece Number & Page Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-black shadow-md">
                      #{piece.pieceNumber || idx + 1}
                    </span>
                    {piece.pageNumber && (
                      <span className="px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[11px] font-bold border border-white/20">
                        {piece.pageNumber}
                      </span>
                    )}
                  </div>

                  {/* Top Right: Difficulty Badge */}
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    {piece.difficulty && (
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shadow-xs ${
                          piece.difficulty === 'Başlangıç'
                            ? 'bg-emerald-500 text-white'
                            : piece.difficulty === 'Orta'
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-500 text-white'
                        }`}
                      >
                        {piece.difficulty}
                      </span>
                    )}
                  </div>

                  {/* Bottom: Piece Title in Image */}
                  <div className="absolute bottom-2.5 left-3 right-3 text-white pointer-events-none">
                    <h3 className="text-sm font-bold truncate drop-shadow-sm">{piece.title}</h3>
                    <p className="text-[11px] text-blue-200 truncate">
                      {piece.composer || method.authorOrComposer || 'Müzik Zümresi'}
                    </p>
                  </div>

                  {/* Hover Quick Preview Action */}
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Görseli Tek Tek Gör</span>
                    </span>
                  </div>
                </div>

                {/* Content details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    {/* Tags: Key Signature & Tempo */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {piece.keySignature && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200 flex items-center gap-1">
                          <Tag className="w-2.5 h-2.5" /> {piece.keySignature}
                        </span>
                      )}
                      {piece.tempo && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200 flex items-center gap-1">
                          <Gauge className="w-2.5 h-2.5" /> {piece.tempo}
                        </span>
                      )}
                    </div>

                    {/* Ensemble Assignment Badge */}
                    {piece.assignedEnsembleName ? (
                      <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between">
                        <span className="flex items-center gap-1.5 truncate">
                          <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{piece.assignedEnsembleName}</span>
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold shrink-0">Atandı</span>
                      </div>
                    ) : (
                      <div className="px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-[11px] flex items-center justify-between">
                        <span>Topluluk:</span>
                        <span className="text-slate-400 font-medium">Genel Metod</span>
                      </div>
                    )}
                  </div>

                  {/* Actions bar */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onSendPiece(piece)}
                      className="py-1 px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> Yolla
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrintPiece(piece)}
                      className="py-1 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1"
                    >
                      <Printer className="w-3 h-3 text-blue-600" /> Çıktı
                    </button>
                    <button
                      type="button"
                      onClick={() => onAssignPieceToEnsemble(piece)}
                      className="py-1 px-2 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold"
                      title="Topluluğa Ata"
                    >
                      <Users className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="p-1 rounded-lg text-slate-500 hover:text-blue-600"
                      title="Görseli Tek Tek Gör"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditPiece(piece)}
                      className="p-1 rounded-lg text-slate-500 hover:text-slate-700"
                      title="Düzenle"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePiece(piece.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ===================== VIEW MODE 3: TABLE LIST ===================== */
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-black tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Görsel</th>
                  <th className="py-3 px-4">No / Sayfa</th>
                  <th className="py-3 px-4">Nota / Parça Başlığı</th>
                  <th className="py-3 px-4">Tonalite & Tempo</th>
                  <th className="py-3 px-4">Zorluk</th>
                  <th className="py-3 px-4">Atanan Topluluk</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPieces.map((piece, idx) => (
                  <tr key={piece.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-2.5 px-4">
                      <div
                        onClick={() => setLightboxIndex(idx)}
                        className="w-12 h-12 rounded-xl bg-slate-900 overflow-hidden cursor-pointer flex items-center justify-center shrink-0 border border-slate-200 hover:border-blue-500 shadow-2xs"
                        title="Görseli büyüt"
                      >
                        {isPngOrJpeg(piece) && piece.fileUrl ? (
                          <img src={piece.fileUrl} alt={piece.title} className="w-full h-full object-cover" />
                        ) : (
                          <Music className="w-5 h-5 text-blue-300" />
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-black text-slate-800">#{piece.pieceNumber || idx + 1}</span>
                      <div className="text-[11px] text-slate-400">{piece.pageNumber || '-'}</div>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-800">
                      <div className="text-sm">{piece.title}</div>
                      <div className="text-[11px] text-slate-400 font-normal">{piece.composer || 'Zümre'}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="text-blue-700 font-semibold">{piece.keySignature || '-'}</div>
                      <div className="text-[11px] text-slate-500">{piece.tempo || '-'}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                        {piece.difficulty || 'Başlangıç'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      {piece.assignedEnsembleName ? (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {piece.assignedEnsembleName}
                        </span>
                      ) : (
                        <span className="text-slate-400">Atanmadı</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1"
                          title="Görseli Gör"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendPiece(piece)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="Yolla"
                        >
                          <Send className="w-3.5 h-3.5 text-blue-600" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintPiece(piece)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="Çıktı Al"
                        >
                          <Printer className="w-3.5 h-3.5 text-slate-700" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAssignPieceToEnsemble(piece)}
                          className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700"
                          title="Topluluğa Ata"
                        >
                          <Users className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditPiece(piece)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                          title="Düzenle"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePiece(piece.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================= FULLSCREEN PAGE-BY-PAGE LIGHTBOX GALLERY MODAL ======================= */}
      {/* Allows viewing uploaded images one by one with navigation, zoom, and direct print/send */}
      {activeLightboxPiece && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col animate-in fade-in duration-200 select-none"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top Lightbox Header */}
          <div
            className="px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white shrink-0 z-20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Title & Page Info */}
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-xl bg-blue-600 text-white font-black text-xs shadow-md">
                {lightboxIndex + 1} / {filteredPieces.length}
              </span>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>{activeLightboxPiece.title}</span>
                  {activeLightboxPiece.pageNumber && (
                    <span className="text-slate-400 text-xs font-normal">
                      ({activeLightboxPiece.pageNumber})
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-blue-300">
                  {method.title} • {activeLightboxPiece.composer || method.authorOrComposer || 'Müzik Zümresi'}
                  {activeLightboxPiece.keySignature ? ` • Tonalite: ${activeLightboxPiece.keySignature}` : ''}
                </p>
              </div>
            </div>

            {/* Quick Actions in Lightbox */}
            <div className="flex items-center gap-2">
              {/* Zoom In/Out Controls */}
              <div className="hidden sm:flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => Math.max(z - 20, 50))}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  title="Uzaklaştır"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono text-slate-300 px-1">{lightboxZoom}%</span>
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => Math.min(z + 20, 250))}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  title="Yakınlaştır"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxRotation((r) => (r + 90) % 360)}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer ml-1"
                  title="Döndür"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>

              {/* Print current sheet */}
              <button
                type="button"
                onClick={() => onPrintPiece(activeLightboxPiece)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
                title="Bu Sayfayı Yazdır"
              >
                <Printer className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden md:inline">Yazdır</span>
              </button>

              {/* Send current sheet */}
              <button
                type="button"
                onClick={() => onSendPiece(activeLightboxPiece)}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
                title="Öğrenciye / Veliye WhatsApp ile Gönder"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Gönder</span>
              </button>

              {/* Assign to Ensemble */}
              <button
                type="button"
                onClick={() => onAssignPieceToEnsemble(activeLightboxPiece)}
                className="px-3 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Topluluğa / Kulübe Ata"
              >
                <Users className="w-3.5 h-3.5 text-purple-300" />
                <span className="hidden lg:inline">Kulübe Ata</span>
              </button>

              {/* Assign Homework */}
              <button
                type="button"
                onClick={() => onAssignHomeworkPiece(activeLightboxPiece)}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/40 border border-amber-400/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Ödev Olarak Ata"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden lg:inline">Ödev Ata</span>
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-white transition-colors cursor-pointer ml-2"
                title="Kapat (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Main Lightbox Body: Image Display + Left / Right Nav Buttons */}
          <div
            className="flex-1 relative flex items-center justify-center overflow-hidden p-4 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Prev Button */}
            {filteredPieces.length > 1 && (
              <button
                type="button"
                onClick={handlePrevPage}
                className="absolute left-4 z-20 p-3 rounded-2xl bg-black/60 hover:bg-blue-600 text-white border border-white/20 backdrop-blur-md shadow-2xl transition-all cursor-pointer group"
                title="Önceki Sayfa (Sol Ok Tuşu)"
              >
                <ChevronLeft className="w-7 h-7 group-hover:-translate-x-0.5 transition-transform" />
              </button>
            )}

            {/* Image Viewer */}
            <div className="max-w-full max-h-full flex items-center justify-center overflow-auto p-2">
              {isPngOrJpeg(activeLightboxPiece) && activeLightboxPiece.fileUrl ? (
                <img
                  src={activeLightboxPiece.fileUrl}
                  alt={activeLightboxPiece.title}
                  style={{
                    transform: `scale(${lightboxZoom / 100}) rotate(${lightboxRotation}deg)`,
                    transition: 'transform 0.2s ease-out'
                  }}
                  className="max-h-[72vh] max-w-[90vw] object-contain rounded-xl shadow-2xl border border-slate-700 bg-white"
                />
              ) : (
                <div className="bg-slate-900 rounded-3xl p-10 max-w-md text-center border border-slate-800 text-white space-y-4 shadow-2xl">
                  <FileText className="w-16 h-16 text-blue-400 mx-auto" />
                  <div>
                    <h4 className="text-base font-bold">{activeLightboxPiece.title}</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Bu parça ({activeLightboxPiece.fileType.toUpperCase()}) formatındadır.
                    </p>
                  </div>
                  <div className="flex justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onPrintPiece(activeLightboxPiece)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
                    >
                      Yazdır
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendPiece(activeLightboxPiece)}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                    >
                      Paylaş
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Next Button */}
            {filteredPieces.length > 1 && (
              <button
                type="button"
                onClick={handleNextPage}
                className="absolute right-4 z-20 p-3 rounded-2xl bg-black/60 hover:bg-blue-600 text-white border border-white/20 backdrop-blur-md shadow-2xl transition-all cursor-pointer group"
                title="Sonraki Sayfa (Sağ Ok Tuşu)"
              >
                <ChevronRight className="w-7 h-7 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>

          {/* Bottom Filmstrip Thumbnails */}
          {filteredPieces.length > 1 && (
            <div
              className="px-6 py-3 bg-slate-900 border-t border-slate-800 flex items-center gap-3 overflow-x-auto shrink-0 z-20"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[11px] font-bold text-slate-400 shrink-0 uppercase tracking-wider">
                Sayfalar:
              </span>
              <div className="flex items-center gap-2">
                {filteredPieces.map((p, idx) => {
                  const isActive = idx === lightboxIndex;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setLightboxIndex(idx);
                        setLightboxZoom(100);
                        setLightboxRotation(0);
                      }}
                      className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        isActive
                          ? 'border-blue-500 ring-2 ring-blue-500/40 scale-105 shadow-lg'
                          : 'border-slate-700 opacity-60 hover:opacity-100 hover:border-slate-500'
                      }`}
                      title={`Sayfa ${idx + 1}: ${p.title}`}
                    >
                      {isPngOrJpeg(p) && p.fileUrl ? (
                        <img src={p.fileUrl} alt={p.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-slate-800 flex items-center justify-center text-blue-300">
                          <Music className="w-4 h-4" />
                        </div>
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[9px] font-bold text-white text-center py-0.5">
                        #{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
