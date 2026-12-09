import React, { useState, useEffect } from 'react';
import {
  X,
  Edit3,
  Save,
  CheckCircle2,
  Users,
  Layers,
  GraduationCap,
  Sparkles,
  Music,
  FolderSync
} from 'lucide-react';
import { ArchiveItem, Ensemble } from '../types';

interface BulkArchiveEditModalProps {
  selectedItems: ArchiveItem[];
  ensembles: Ensemble[];
  isOpen: boolean;
  onClose: () => void;
  onSaveBulk: (updatedItems: ArchiveItem[]) => void;
}

const STANDARD_CATEGORIES = [
  'Değiştirme',
  'Enstrüman Notaları',
  'Koro Notaları',
  'Orkestra & Çalgı Toplulukları',
  'Ders Planları & Müfredat',
  'Etkinlik & Konser Belgeleri',
  'Ses & Eşlik Kayıtları',
  'Genel Müzik Belgeleri'
];

const GRADE_LEVELS = [
  'Değiştirme',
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
  '12. Sınıf'
];

export const BulkArchiveEditModal: React.FC<BulkArchiveEditModalProps> = ({
  selectedItems,
  ensembles,
  isOpen,
  onClose,
  onSaveBulk
}) => {
  // Individual item titles mapping
  const [titlesMap, setTitlesMap] = useState<Record<string, string>>({});
  const [composerMap, setComposerMap] = useState<Record<string, string>>({});

  // Batch actions
  const [bulkCategory, setBulkCategory] = useState<string>('Değiştirme');
  const [bulkGrade, setBulkGrade] = useState<string>('Değiştirme');
  const [bulkEnsembleId, setBulkEnsembleId] = useState<string>('keep');
  const [prefix, setPrefix] = useState<string>('');
  const [suffix, setSuffix] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && selectedItems.length > 0) {
      const initialTitles: Record<string, string> = {};
      const initialComposers: Record<string, string> = {};
      selectedItems.forEach((item) => {
        initialTitles[item.id] = item.title;
        initialComposers[item.id] = item.authorOrComposer || '';
      });
      setTitlesMap(initialTitles);
      setComposerMap(initialComposers);
      setBulkCategory('Değiştirme');
      setBulkGrade('Değiştirme');
      setBulkEnsembleId('keep');
      setPrefix('');
      setSuffix('');
      setSaveSuccess(false);
    }
  }, [isOpen, selectedItems]);

  if (!isOpen || selectedItems.length === 0) return null;

  const handleApplyPrefixSuffix = () => {
    if (!prefix && !suffix) return;
    setTitlesMap((prev) => {
      const updated = { ...prev };
      selectedItems.forEach((item) => {
        const cur = updated[item.id] || item.title;
        updated[item.id] = `${prefix}${cur}${suffix}`;
      });
      return updated;
    });
    setPrefix('');
    setSuffix('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedEnsemble = ensembles.find((ens) => ens.id === bulkEnsembleId);

    const updatedItems = selectedItems.map((item) => {
      const newTitle = titlesMap[item.id]?.trim() || item.title;
      const newComposer = composerMap[item.id] !== undefined ? composerMap[item.id].trim() : item.authorOrComposer;

      let newCategory = item.category;
      if (bulkCategory !== 'Değiştirme') {
        newCategory = bulkCategory;
      }

      let newGrade = item.targetGrade;
      if (bulkGrade !== 'Değiştirme') {
        newGrade = bulkGrade === 'Tümü' ? undefined : bulkGrade;
      }

      let newEnsId = item.ensembleId;
      let newEnsName = item.ensembleName;
      if (bulkEnsembleId === 'none') {
        newEnsId = undefined;
        newEnsName = undefined;
      } else if (bulkEnsembleId !== 'keep' && selectedEnsemble) {
        newEnsId = selectedEnsemble.id;
        newEnsName = selectedEnsemble.name;
      }

      return {
        ...item,
        title: newTitle,
        authorOrComposer: newComposer || undefined,
        category: newCategory,
        targetGrade: newGrade,
        ensembleId: newEnsId,
        ensembleName: newEnsName
      };
    });

    onSaveBulk(updatedItems);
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
        className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-400/30">
              <FolderSync className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Toplu Dosya & İsim Düzenleme</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/30 text-indigo-300">
                  {selectedItems.length} Dosya Seçili
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Seçtiğiniz tüm dosyaların isimlerini tek tek veya toplu kurallarla düzenleyin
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

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Seçilen tüm dosyalar başarıyla güncellendi!</span>
            </div>
          )}

          {/* Quick Batch Updates Box */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Toplu Ortak Alan Atamaları
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Kategori Güncelle
                </label>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
                >
                  {STANDARD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Sınıf Düzeyi Güncelle
                </label>
                <select
                  value={bulkGrade}
                  onChange={(e) => setBulkGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
                >
                  {GRADE_LEVELS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Topluluk / Kulüp Ata
                </label>
                <select
                  value={bulkEnsembleId}
                  onChange={(e) => setBulkEnsembleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
                >
                  <option value="keep">Değiştirme (Mevcut kalsın)</option>
                  <option value="none">Topluluk Atamasını Kaldır</option>
                  {ensembles.map((ens) => (
                    <option key={ens.id} value={ens.id}>
                      {ens.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Prefix / Suffix Tool */}
            <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">İsimlere Ön/Son Ek:</span>
              <input
                type="text"
                placeholder="Ön ek (örn: 2026_)"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-32 bg-white"
              />
              <input
                type="text"
                placeholder="Son ek (örn: _Keman)"
                value={suffix}
                onChange={(e) => setSuffix(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-32 bg-white"
              />
              <button
                type="button"
                onClick={handleApplyPrefixSuffix}
                className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Uygula
              </button>
            </div>
          </div>

          {/* List of Selected Items with Inline Title & Composer Edit */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
              <span>Seçilen Dosyaların İsimlerini Tek Tek Düzenleyin ({selectedItems.length})</span>
            </span>

            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
              {selectedItems.map((item, index) => (
                <div
                  key={item.id}
                  className="p-3 bg-white rounded-xl border border-slate-200 hover:border-blue-300 transition-all flex flex-col sm:flex-row sm:items-center gap-3 shadow-2xs"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-slate-800 text-white">
                      {item.fileType}
                    </span>
                  </div>

                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-0.5">
                        Dosya / Eser İsmi
                      </label>
                      <input
                        type="text"
                        required
                        value={titlesMap[item.id] ?? item.title}
                        onChange={(e) =>
                          setTitlesMap({ ...titlesMap, [item.id]: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-0.5">
                        Besteci / Yazar
                      </label>
                      <input
                        type="text"
                        placeholder="Besteci / Yazar"
                        value={composerMap[item.id] ?? (item.authorOrComposer || '')}
                        onChange={(e) =>
                          setComposerMap({ ...composerMap, [item.id]: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              Vazgeç
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-200 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{selectedItems.length} Dosyanın Değişikliklerini Kaydet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
