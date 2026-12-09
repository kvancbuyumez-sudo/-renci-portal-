import React, { useState, useMemo } from 'react';
import {
  Music,
  Search,
  Users,
  Eye,
  Send,
  Printer,
  BookOpen,
  Folder,
  ArrowRight,
  Tag,
  Gauge
} from 'lucide-react';
import { ArchiveItem, ArchiveSubPiece, Ensemble } from '../types';
import { isPngOrJpeg } from '../utils/archiveShareUtils';

export interface FlatPieceItem {
  parentItem: ArchiveItem;
  piece: ArchiveSubPiece;
}

interface ArchiveAllPiecesViewProps {
  archiveItems: ArchiveItem[];
  ensembles: Ensemble[];
  onOpenMethod: (item: ArchiveItem) => void;
  onPreviewPiece: (parent: ArchiveItem, piece: ArchiveSubPiece) => void;
  onSendPiece: (parent: ArchiveItem, piece: ArchiveSubPiece) => void;
  onPrintPiece: (parent: ArchiveItem, piece: ArchiveSubPiece) => void;
  onAssignPieceToEnsemble: (parent: ArchiveItem, piece: ArchiveSubPiece) => void;
  onAssignHomeworkPiece: (parent: ArchiveItem, piece: ArchiveSubPiece) => void;
}

export const ArchiveAllPiecesView: React.FC<ArchiveAllPiecesViewProps> = ({
  archiveItems,
  ensembles,
  onOpenMethod,
  onPreviewPiece,
  onSendPiece,
  onPrintPiece,
  onAssignPieceToEnsemble,
  onAssignHomeworkPiece
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [instrumentFilter, setInstrumentFilter] = useState<string>('Tümü');
  const [ensembleFilter, setEnsembleFilter] = useState<string>('Tümü');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('Tümü');

  // Extract all pieces
  const allPieces = useMemo(() => {
    const list: FlatPieceItem[] = [];
    archiveItems.forEach((item) => {
      if (item.pieces && item.pieces.length > 0) {
        item.pieces.forEach((piece) => {
          list.push({ parentItem: item, piece });
        });
      }
    });
    return list;
  }, [archiveItems]);

  // Available instruments
  const instruments = useMemo(() => {
    const set = new Set<string>();
    archiveItems.forEach((item) => {
      if (item.instrument) set.add(item.instrument);
    });
    return ['Tümü', ...Array.from(set)];
  }, [archiveItems]);

  // Filtered pieces
  const filtered = useMemo(() => {
    return allPieces.filter(({ parentItem, piece }) => {
      // Instrument
      if (instrumentFilter !== 'Tümü' && parentItem.instrument !== instrumentFilter) {
        return false;
      }
      // Ensemble
      if (ensembleFilter !== 'Tümü') {
        const matchesEns =
          piece.assignedEnsembleId === ensembleFilter ||
          piece.assignedEnsembleName === ensembleFilter;
        if (!matchesEns) return false;
      }
      // Difficulty
      if (difficultyFilter !== 'Tümü' && piece.difficulty !== difficultyFilter) {
        return false;
      }
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = piece.title.toLowerCase().includes(q);
        const matchesParent = parentItem.title.toLowerCase().includes(q);
        const matchesKey = piece.keySignature?.toLowerCase().includes(q);
        const matchesComposer = piece.composer?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesParent && !matchesKey && !matchesComposer) {
          return false;
        }
      }
      return true;
    });
  }, [allPieces, instrumentFilter, ensembleFilter, difficultyFilter, searchQuery]);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Music className="w-5 h-5 text-blue-600" />
              <span>Tüm Arşivdeki Notalar & Etütler (Tek Tek Görünüm)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tüm metod kitapları ve arşiv klasörlerindeki her bir parçayı bağımsız olarak görebilir, yazdırabilir veya topluluklara atayabilirsiniz.
            </p>
          </div>

          <div className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 self-start md:self-auto">
            Toplam <strong>{filtered.length}</strong> / {allPieces.length} Nota
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Arama:</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nota, etüt veya metod ara..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Enstrüman:</label>
            <select
              value={instrumentFilter}
              onChange={(e) => setInstrumentFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-blue-500 outline-none cursor-pointer bg-white"
            >
              {instruments.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Topluluk / Kulüp:</label>
            <select
              value={ensembleFilter}
              onChange={(e) => setEnsembleFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-blue-500 outline-none cursor-pointer bg-white"
            >
              <option value="Tümü">Tüm Topluluklar</option>
              {ensembles.map((ens) => (
                <option key={ens.id} value={ens.id}>
                  {ens.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Zorluk Seviyesi:</label>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-blue-500 outline-none cursor-pointer bg-white"
            >
              <option value="Tümü">Tüm Zorluklar</option>
              <option value="Başlangıç">🟢 Başlangıç</option>
              <option value="Orta">🟡 Orta</option>
              <option value="İleri">🔴 İleri</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of Flat Pieces */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-3">
          <Music className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">Seçilen Kriterlere Uygun Nota Bulunamadı</h3>
          <p className="text-xs text-slate-500">Arama veya enstrüman filtrelerinizi değiştirip tekrar deneyiniz.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(({ parentItem, piece }, index) => {
            const hasPreviewImage = isPngOrJpeg(piece);

            return (
              <div
                key={`${parentItem.id}-${piece.id}-${index}`}
                className="bg-white rounded-3xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Visual Thumbnail */}
                <div
                  className="relative h-36 bg-slate-900 overflow-hidden cursor-pointer"
                  onClick={() => onPreviewPiece(parentItem, piece)}
                >
                  {hasPreviewImage && piece.fileUrl ? (
                    <img
                      src={piece.fileUrl}
                      alt={piece.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950 text-blue-300">
                      <Music className="w-8 h-8 mb-1 opacity-80" />
                      <span className="text-[11px] font-bold text-white tracking-wide">{piece.title}</span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-black/20 pointer-events-none" />

                  {/* Top badges: Index & Page */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-black">
                      #{piece.pieceNumber || index + 1}
                    </span>
                    {piece.pageNumber && (
                      <span className="px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-semibold border border-white/20">
                        {piece.pageNumber}
                      </span>
                    )}
                  </div>

                  {/* Difficulty */}
                  <div className="absolute top-2.5 right-2.5">
                    {piece.difficulty && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold text-white shadow-xs ${
                          piece.difficulty === 'Başlangıç'
                            ? 'bg-emerald-500'
                            : piece.difficulty === 'Orta'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      >
                        {piece.difficulty}
                      </span>
                    )}
                  </div>

                  {/* Bottom: Piece Title in Image */}
                  <div className="absolute bottom-2 left-3 right-3 text-white pointer-events-none">
                    <h3 className="text-xs font-bold truncate">{piece.title}</h3>
                  </div>
                </div>

                {/* Content */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                  <div className="space-y-1.5">
                    {/* Method / Folder Parent Link */}
                    <button
                      type="button"
                      onClick={() => onOpenMethod(parentItem)}
                      className="text-left w-full text-[11px] font-bold text-blue-700 hover:text-blue-900 hover:underline flex items-center gap-1 truncate cursor-pointer"
                      title="Metodun içine gir"
                    >
                      <Folder className="w-3 h-3 text-blue-600 shrink-0" />
                      <span className="truncate">{parentItem.title}</span>
                    </button>

                    {/* Tags */}
                    <div className="flex items-center gap-1 flex-wrap">
                      {parentItem.instrument && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-200">
                          {parentItem.instrument}
                        </span>
                      )}
                      {piece.keySignature && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-medium border border-blue-200">
                          {piece.keySignature}
                        </span>
                      )}
                      {piece.tempo && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-medium border border-purple-200">
                          {piece.tempo}
                        </span>
                      )}
                    </div>

                    {/* Ensemble badge */}
                    {piece.assignedEnsembleName ? (
                      <div className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200 flex items-center gap-1 truncate">
                        <Users className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">{piece.assignedEnsembleName}</span>
                      </div>
                    ) : (
                      <div className="px-2 py-0.5 rounded text-[10px] text-slate-400">
                        Topluluk: Genel
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => onSendPiece(parentItem, piece)}
                        className="py-1 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center gap-1 border border-blue-200 cursor-pointer"
                        title="Öğrenci veya veliye yolla"
                      >
                        <Send className="w-3 h-3" />
                        <span>Yolla</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPrintPiece(parentItem, piece)}
                        className="py-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 border border-slate-200 cursor-pointer"
                        title="Çıktısını al"
                      >
                        <Printer className="w-3 h-3 text-blue-600" />
                        <span>Çıktı</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => onAssignPieceToEnsemble(parentItem, piece)}
                        className="flex-1 py-1 px-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold flex items-center justify-center gap-1 border border-purple-200 cursor-pointer"
                        title="Topluluğa ata"
                      >
                        <Users className="w-3 h-3" />
                        <span>Topluluğa Ata</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPreviewPiece(parentItem, piece)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Önizle"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenMethod(parentItem)}
                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                        title="Metod Klasörünü Aç"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
