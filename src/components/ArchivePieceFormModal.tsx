import React, { useState } from 'react';
import {
  X,
  Plus,
  Music,
  FileText,
  Upload,
  Save,
  Tag,
  Gauge,
  BookOpen,
  Users
} from 'lucide-react';
import { ArchiveItem, ArchiveSubPiece, Ensemble } from '../types';

interface ArchivePieceFormModalProps {
  parentMethod: ArchiveItem;
  pieceToEdit?: ArchiveSubPiece | null;
  ensembles: Ensemble[];
  onClose: () => void;
  onSavePiece: (parentItem: ArchiveItem, updatedPiece: ArchiveSubPiece, isNew: boolean) => void;
}

export const ArchivePieceFormModal: React.FC<ArchivePieceFormModalProps> = ({
  parentMethod,
  pieceToEdit,
  ensembles,
  onClose,
  onSavePiece
}) => {
  const isEditing = Boolean(pieceToEdit);

  const defaultPieceNumber = pieceToEdit?.pieceNumber ?? (parentMethod.pieces ? parentMethod.pieces.length + 1 : 1);

  const [title, setTitle] = useState<string>(pieceToEdit?.title || '');
  const [pieceNumber, setPieceNumber] = useState<number>(defaultPieceNumber);
  const [pageNumber, setPageNumber] = useState<string>(
    pieceToEdit?.pageNumber ? String(pieceToEdit.pageNumber) : `Sayfa ${defaultPieceNumber * 2}`
  );
  const [difficulty, setDifficulty] = useState<'Başlangıç' | 'Orta' | 'İleri'>(
    pieceToEdit?.difficulty || 'Başlangıç'
  );
  const [keySignature, setKeySignature] = useState<string>(pieceToEdit?.keySignature || 'Do Majör');
  const [tempo, setTempo] = useState<string>(pieceToEdit?.tempo || '♩ = 80');
  const [composer, setComposer] = useState<string>(
    pieceToEdit?.composer || parentMethod.authorOrComposer || ''
  );
  const [notes, setNotes] = useState<string>(pieceToEdit?.notes || '');
  const [assignedEnsembleId, setAssignedEnsembleId] = useState<string>(
    pieceToEdit?.assignedEnsembleId || parentMethod.ensembleId || 'none'
  );

  // File handling
  const [fileType, setFileType] = useState<'image' | 'pdf' | 'other'>(
    pieceToEdit?.fileType === 'pdf' ? 'pdf' : 'image'
  );
  const [fileUrl, setFileUrl] = useState<string>(
    pieceToEdit?.fileUrl || parentMethod.fileUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80'
  );
  const [fileName, setFileName] = useState<string>(pieceToEdit?.fileName || '');
  const [fileSize, setFileSize] = useState<string>(pieceToEdit?.fileSize || '1.2 MB');

  // Companion Audio & Video recordings (MP3 & MP4)
  const [audioUrl, setAudioUrl] = useState<string | undefined>(pieceToEdit?.audioUrl);
  const [audioName, setAudioName] = useState<string | undefined>(pieceToEdit?.audioName);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(pieceToEdit?.videoUrl);
  const [videoName, setVideoName] = useState<string | undefined>(pieceToEdit?.videoName);

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioName(file.name);
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        setAudioUrl(uploadEvent.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoName(file.name);
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        setVideoUrl(uploadEvent.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isPdf = lower.endsWith('.pdf');
    const isImg = lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg');

    setFileName(file.name);
    setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
    setFileType(isPdf ? 'pdf' : isImg ? 'image' : 'other');

    if (!title.trim()) {
      const clean = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(clean.charAt(0).toUpperCase() + clean.slice(1));
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        setFileUrl(uploadEvent.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const chosenEns = ensembles.find((ens) => ens.id === assignedEnsembleId);

    const savedPiece: ArchiveSubPiece = {
      id: pieceToEdit ? pieceToEdit.id : `piece-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: title.trim(),
      pieceNumber: Number(pieceNumber) || 1,
      pageNumber: pageNumber.trim() || undefined,
      difficulty,
      keySignature: keySignature.trim() || undefined,
      tempo: tempo.trim() || undefined,
      composer: composer.trim() || undefined,
      notes: notes.trim() || undefined,
      assignedEnsembleId: assignedEnsembleId !== 'none' ? assignedEnsembleId : undefined,
      assignedEnsembleName: assignedEnsembleId !== 'none' ? chosenEns?.name : undefined,
      fileType,
      fileUrl,
      fileName: fileName || `${title.trim()}.${fileType === 'pdf' ? 'pdf' : 'png'}`,
      fileSize,
      audioUrl: audioUrl || undefined,
      audioName: audioName || undefined,
      videoUrl: videoUrl || undefined,
      videoName: videoName || undefined
    };

    onSavePiece(parentMethod, savedPiece, !isEditing);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-hidden border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {isEditing ? 'Nota / Etüt Bilgilerini Düzenle' : 'Metoda Yeni Nota / Etüt Ekle'}
              </h3>
              <p className="text-xs text-slate-400 truncate max-w-sm">
                📁 {parentMethod.title} {parentMethod.instrument ? `(${parentMethod.instrument})` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Piece Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Music className="w-4 h-4 text-blue-600" />
              <span>Nota / Parça / Etüt Başlığı *</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: No. 1 - Do Majör Hazırlık Etüdü, Twinkle Twinkle, Çoban Şarkısı..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
            />
          </div>

          {/* Number & Page & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Sıra No (Etüt/Parça No)
              </label>
              <input
                type="number"
                min="1"
                value={pieceNumber}
                onChange={(e) => setPieceNumber(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Sayfa / Fasikül No
              </label>
              <input
                type="text"
                value={pageNumber}
                onChange={(e) => setPageNumber(e.target.value)}
                placeholder="Örn: Sayfa 8 veya Bölüm 1"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Zorluk Seviyesi
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none cursor-pointer"
              >
                <option value="Başlangıç">🟢 Başlangıç</option>
                <option value="Orta">🟡 Orta</option>
                <option value="İleri">🔴 İleri</option>
              </select>
            </div>
          </div>

          {/* Musical Details: Key Signature & Tempo & Composer */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-blue-500" /> Tonalite / Makam
              </label>
              <input
                type="text"
                value={keySignature}
                onChange={(e) => setKeySignature(e.target.value)}
                placeholder="Örn: Do Majör, La Minör"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-purple-500" /> Metronom / Tempo
              </label>
              <input
                type="text"
                value={tempo}
                onChange={(e) => setTempo(e.target.value)}
                placeholder="Örn: ♩ = 80, Andante"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Besteci / Yazar
              </label>
              <input
                type="text"
                value={composer}
                onChange={(e) => setComposer(e.target.value)}
                placeholder="Örn: F. Beyer, J. S. Bach"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Topluluk / Kulüp Ataması */}
          <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-100">
            <label className="block text-xs font-bold text-emerald-950 mb-1 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-700" />
              <span>Bu Notayı Bir Kulübe / Topluluğa Ata</span>
              <span className="text-[10px] text-emerald-600 font-normal ml-auto">(İsteğe Bağlı)</span>
            </label>
            <select
              value={assignedEnsembleId}
              onChange={(e) => setAssignedEnsembleId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold text-slate-800 focus:border-emerald-500 outline-none cursor-pointer"
            >
              <option value="none">Topluluk Ataması Yok (Genel Metod İçeriği)</option>
              {ensembles.map((ens) => (
                <option key={ens.id} value={ens.id}>
                  {ens.name} ({ens.type.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {/* Sheet Music File Upload */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>Nota Dosyası / Görseli (PNG, JPG, PDF)</span>
            </label>
            <label className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/30 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
              <FileText className="w-6 h-6 text-slate-400 mb-1" />
              <span className="text-xs font-bold text-slate-700">
                {fileName ? fileName : 'Dosya seçmek için tıklayın veya sürükleyin'}
              </span>
              <span className="text-[10px] text-slate-400 mt-0.5">
                PNG, JPG (Görsel önizlemeli) veya PDF nota
              </span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* COMPANION AUDIO (MP3) & VIDEO (MP4) UPLOAD */}
          <div className="bg-purple-50/60 p-4 rounded-2xl border border-purple-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                <Music className="w-4 h-4 text-purple-600" />
                <span>Eşlik / Demo Kayıtları (MP3 & MP4)</span>
              </span>
              <span className="text-[10px] text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full font-semibold">
                İsteğe Bağlı Medya
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Audio MP3 */}
              <div className="bg-white p-3 rounded-xl border border-purple-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <span>🎵 MP3 Ses Kaydı</span>
                  </span>
                  {audioUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setAudioUrl(undefined);
                        setAudioName(undefined);
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-700 font-bold cursor-pointer"
                    >
                      Kaldır
                    </button>
                  )}
                </div>

                {audioUrl ? (
                  <div className="space-y-1">
                    <p className="text-[11px] text-slate-500 truncate font-mono">{audioName || 'ses_kaydi.mp3'}</p>
                    <audio controls src={audioUrl} className="w-full h-8" />
                  </div>
                ) : (
                  <label className="border border-dashed border-purple-200 hover:border-purple-400 bg-purple-50/30 rounded-lg p-2.5 flex items-center justify-center gap-1.5 text-purple-700 text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>MP3 / Ses Dosyası Seç</span>
                    <input
                      type="file"
                      accept=".mp3,.wav,.m4a,audio/*"
                      onChange={handleAudioUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Video MP4 */}
              <div className="bg-white p-3 rounded-xl border border-purple-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <span>🎬 MP4 Video Kaydı</span>
                  </span>
                  {videoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setVideoUrl(undefined);
                        setVideoName(undefined);
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-700 font-bold cursor-pointer"
                    >
                      Kaldır
                    </button>
                  )}
                </div>

                {videoUrl ? (
                  <div className="space-y-1">
                    <p className="text-[11px] text-slate-500 truncate font-mono">{videoName || 'video_kaydi.mp4'}</p>
                    <video controls src={videoUrl} className="w-full max-h-24 rounded-lg bg-black object-contain" />
                  </div>
                ) : (
                  <label className="border border-dashed border-purple-200 hover:border-purple-400 bg-purple-50/30 rounded-lg p-2.5 flex items-center justify-center gap-1.5 text-purple-700 text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>MP4 / Video Dosyası Seç</span>
                    <input
                      type="file"
                      accept=".mp4,.mov,.webm,video/*"
                      onChange={handleVideoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Teacher Notes / Instructions */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>Öğretmen Açıklaması / Çalışma Tavsiyesi</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Örn: 1. pozisyon arşe dağılımı ve staccato yay çekişleri..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 outline-none"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Değişiklikleri Kaydet' : 'Notayı Metoda Ekle'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
