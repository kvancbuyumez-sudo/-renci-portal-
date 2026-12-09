import React, { useState, useEffect } from 'react';
import {
  X,
  Edit3,
  Save,
  Tag,
  BookOpen,
  Music,
  Users,
  GraduationCap,
  FileText,
  Layers,
  CheckCircle2,
  Upload
} from 'lucide-react';
import { ArchiveItem, Ensemble } from '../types';

interface ArchiveItemEditModalProps {
  item: ArchiveItem | null;
  isOpen: boolean;
  ensembles: Ensemble[];
  onClose: () => void;
  onSave: (updatedItem: ArchiveItem) => void;
}

const STANDARD_CATEGORIES = [
  'Enstrüman Notaları',
  'Koro Notaları',
  'Orkestra & Çalgı Toplulukları',
  'Ders Planları & Müfredat',
  'Etkinlik & Konser Belgeleri',
  'Ses & Eşlik Kayıtları',
  'Genel Müzik Belgeleri'
];

const GRADE_LEVELS = [
  'Tümü',
  'Okul Öncesi',
  '1. Sınıf',
  '2. Sınıf',
  '3. Sınıf',
  '4. Sınıf',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf',
  '9. Sınıf',
  '10. Sınıf',
  '11. Sınıf',
  '12. Sınıf',
  'Genel / Zümre'
];

export const ArchiveItemEditModal: React.FC<ArchiveItemEditModalProps> = ({
  item,
  isOpen,
  ensembles,
  onClose,
  onSave
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Enstrüman Notaları');
  const [customCategory, setCustomCategory] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [authorOrComposer, setAuthorOrComposer] = useState('');
  const [instrument, setInstrument] = useState('');
  const [targetGrade, setTargetGrade] = useState('Tümü');
  const [ensembleId, setEnsembleId] = useState<string>('none');
  const [description, setDescription] = useState('');
  const [tagsString, setTagsString] = useState('');
  const [isMethodOrCollection, setIsMethodOrCollection] = useState(false);
  const [fileName, setFileName] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Companion Audio & Video recordings (MP3 & MP4)
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [audioName, setAudioName] = useState<string | undefined>(undefined);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [videoName, setVideoName] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (item && isOpen) {
      setTitle(item.title || '');
      setAuthorOrComposer(item.authorOrComposer || '');
      setInstrument(item.instrument || '');
      setTargetGrade(item.targetGrade || 'Tümü');
      setEnsembleId(item.ensembleId || 'none');
      setDescription(item.description || '');
      setTagsString(item.tags ? item.tags.join(', ') : '');
      setIsMethodOrCollection(Boolean(item.isMethodOrCollection || (item.pieces && item.pieces.length > 0)));
      setFileName(item.fileName || '');
      setAudioUrl(item.audioUrl);
      setAudioName(item.audioName);
      setVideoUrl(item.videoUrl);
      setVideoName(item.videoName);
      setSaveSuccess(false);

      if (STANDARD_CATEGORIES.includes(item.category)) {
        setCategory(item.category);
        setIsCustomCategory(false);
        setCustomCategory('');
      } else {
        setCategory('Diğer');
        setIsCustomCategory(true);
        setCustomCategory(item.category || '');
      }
    }
  }, [item, isOpen]);

  if (!isOpen || !item) return null;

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const finalCategory = isCustomCategory
      ? customCategory.trim() || 'Genel Müzik Belgeleri'
      : category;

    const selectedEnsemble = ensembles.find((ens) => ens.id === ensembleId);

    const parsedTags = tagsString
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const updatedItem: ArchiveItem = {
      ...item,
      title: title.trim(),
      category: finalCategory,
      authorOrComposer: authorOrComposer.trim() || undefined,
      instrument: instrument.trim() || undefined,
      targetGrade: targetGrade !== 'Tümü' ? targetGrade : undefined,
      ensembleId: ensembleId !== 'none' ? ensembleId : undefined,
      ensembleName: selectedEnsemble ? selectedEnsemble.name : undefined,
      description: description.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      isMethodOrCollection: isMethodOrCollection,
      fileName: fileName.trim() || item.fileName,
      audioUrl: audioUrl || undefined,
      audioName: audioName || undefined,
      videoUrl: videoUrl || undefined,
      videoName: videoName || undefined
    };

    onSave(updatedItem);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-400/30">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Arşiv Belgesi & Metod İsmini Düzenle</span>
              </h3>
              <p className="text-xs text-slate-400">
                Dosya adını, bestecisini, enstrümanını ve topluluk bağını güncelleyin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2 text-xs font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Değişiklikler başarıyla kaydedildi!</span>
            </div>
          )}

          {/* 1. Başlık / Şarkı / Metod İsmi (Required) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Belge / Metod / Şarkı İsmi <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Suzuki Keman Metodu 1. Cilt veya İzmir Marşı Koro Partisyonu"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* 2. Kategori & Hedef Sınıf */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={isCustomCategory ? 'Diğer' : category}
                onChange={(e) => {
                  if (e.target.value === 'Diğer') {
                    setIsCustomCategory(true);
                  } else {
                    setIsCustomCategory(false);
                    setCategory(e.target.value);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {STANDARD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="Diğer">+ Farklı Kategori Gir...</option>
              </select>

              {isCustomCategory && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Özel Kategori Adı"
                  className="w-full mt-2 px-3.5 py-2 rounded-xl border border-blue-300 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hedef Sınıf Düzeyi
              </label>
              <select
                value={targetGrade}
                onChange={(e) => setTargetGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Besteci / Yazar & Enstrüman */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Besteci / Düzenleyen / Yazar
              </label>
              <input
                type="text"
                value={authorOrComposer}
                onChange={(e) => setAuthorOrComposer(e.target.value)}
                placeholder="Örn: W.A. Mozart, Şinasi Çilden, Muammer Sun"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                İlgili Enstrüman / Branş
              </label>
              <input
                type="text"
                value={instrument}
                onChange={(e) => setInstrument(e.target.value)}
                placeholder="Örn: Keman, Piyano, Gitar, Koro, Yan Flüt"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* 4. Bağlı Olduğu Koro / Kulüp / Topluluk */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>Bağlı Koro / Orkestra / Müzik Topluluğu</span>
            </label>
            <select
              value={ensembleId}
              onChange={(e) => setEnsembleId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              <option value="none">-- Herhangi bir topluluğa bağlı değil (Genel Arşiv) --</option>
              {ensembles.map((ens) => (
                <option key={ens.id} value={ens.id}>
                  {ens.name} ({ens.type} • {ens.studentIds?.length || 0} Öğrenci)
                </option>
              ))}
            </select>
          </div>

          {/* 5. Metod mu? (Method / Multi-piece collection flag) */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isMethodOrCollection}
                onChange={(e) => setIsMethodOrCollection(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Metod / Çok Parçalı Nota Albümü Klasörü Olarak İşaretle
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Aktif edildiğinde dosyanın içine girip tek tek parçaları, sayfa numaralarını ve etütleri ayrı ayrı yönetebilirsiniz.
                </span>
              </div>
            </label>
          </div>

          {/* COMPANION AUDIO (MP3) & VIDEO (MP4) UPLOAD */}
          <div className="bg-purple-50/60 p-4 rounded-2xl border border-purple-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                <Music className="w-4 h-4 text-purple-600" />
                <span>Eşlik & Demo Kayıtları (MP3 & MP4)</span>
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

          {/* 6. Açıklama & Notlar */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Açıklama & Pedagojik Notlar
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ders kazanımları, seviye açıklaması, konser hazırlığı vb."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* 7. Etiketler (virgülle) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>Etiketler (Virgülle ayırın)</span>
            </label>
            <input
              type="text"
              value={tagsString}
              onChange={(e) => setTagsString(e.target.value)}
              placeholder="Örn: 23 nisan, marş, çok sesli, başlangıç, solo"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <span className="text-xs text-slate-400">
              Dosya Türü: <strong className="text-slate-600">{item.fileType.toUpperCase()}</strong>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-200 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Değişiklikleri Kaydet</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
