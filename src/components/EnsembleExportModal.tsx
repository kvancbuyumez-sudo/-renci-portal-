import React, { useState, useMemo } from 'react';
import {
  X,
  FileSpreadsheet,
  FileText,
  Printer,
  Share2,
  Copy,
  Check,
  Download,
  Users,
  Sparkles,
  Phone,
  MessageCircle,
  Mail,
  SlidersHorizontal,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Ensemble, Student } from '../types';
import {
  ALL_ROSTER_COLUMNS,
  ROSTER_PRESETS,
  EnsembleExportColumnKey,
  getEnsembleRosterItems,
  exportEnsembleMembersExcel,
  exportEnsembleMembersPdf,
  generateEnsembleWhatsAppShareText,
  generateEnsembleEmailShare
} from '../utils/ensembleRosterExport';

interface EnsembleExportModalProps {
  ensemble: Ensemble;
  students: Student[];
  schoolName?: string;
  onClose: () => void;
}

export const EnsembleExportModal: React.FC<EnsembleExportModalProps> = ({
  ensemble,
  students,
  schoolName = 'Özel Bilim & Sanat Koleji',
  onClose
}) => {
  const [copied, setCopied] = useState(false);
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [filterParticipation, setFilterParticipation] = useState<'all' | 'Evet' | 'Hayır'>('all');
  const [filterGender, setFilterGender] = useState<'all' | 'Kız' | 'Erkek'>('all');
  const [filterSize, setFilterSize] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Column filter state - default includes standard columns with Katılım
  const [selectedColumnKeys, setSelectedColumnKeys] = useState<EnsembleExportColumnKey[]>([
    'index',
    'studentNumber',
    'fullName',
    'grade',
    'participation',
    'gender',
    'uniformSize',
    'role',
    'parentName',
    'parentPhone'
  ]);
  const [showColumnFilter, setShowColumnFilter] = useState<boolean>(false);

  const { items, summary } = useMemo(() => {
    return getEnsembleRosterItems(ensemble, students);
  }, [ensemble, students]);

  // Distinct available grades in this ensemble
  const availableGrades = useMemo(() => {
    const gradesSet = new Set<string>();
    items.forEach((m) => {
      if (m.grade) gradesSet.add(m.grade);
    });
    return Array.from(gradesSet).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [items]);

  // Filtered items for preview and export
  const filteredItems = useMemo(() => {
    return items.filter((m) => {
      if (filterParticipation !== 'all' && m.participation !== filterParticipation) return false;
      if (filterGrade !== 'all' && m.grade !== filterGrade) return false;
      if (filterGender !== 'all' && m.gender !== filterGender) return false;
      if (filterSize !== 'all' && m.uniformSize !== filterSize) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = m.fullName.toLowerCase().includes(q);
        const matchNum = m.studentNumber.includes(q);
        const matchGrade = m.grade.toLowerCase().includes(q);
        if (!matchName && !matchNum && !matchGrade) return false;
      }
      return true;
    });
  }, [items, filterParticipation, filterGrade, filterGender, filterSize, searchQuery]);

  const activeColumns = useMemo(() => {
    return ALL_ROSTER_COLUMNS.filter((c) => selectedColumnKeys.includes(c.key));
  }, [selectedColumnKeys]);

  const toggleColumn = (key: EnsembleExportColumnKey) => {
    setSelectedColumnKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev; // At least one column must remain
        return prev.filter((k) => k !== key);
      } else {
        return [...prev, key];
      }
    });
  };

  const selectAllColumns = () => {
    setSelectedColumnKeys(ALL_ROSTER_COLUMNS.map((c) => c.key));
  };

  const applyPreset = (keys: EnsembleExportColumnKey[]) => {
    setSelectedColumnKeys(keys);
  };

  const handleCopyText = async () => {
    const text = generateEnsembleWhatsAppShareText(ensemble, students, schoolName, filteredItems);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleShareWhatsApp = () => {
    const text = generateEnsembleWhatsAppShareText(ensemble, students, schoolName, filteredItems);
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleShareEmail = () => {
    const mailto = generateEnsembleEmailShare(ensemble, students, schoolName, filteredItems);
    window.location.href = mailto;
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-5xl h-[92vh] max-h-[95vh] min-h-[520px] rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white shrink-0">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-bold border border-blue-400/30 uppercase tracking-wider">
                {ensemble.type === 'koro' ? 'Koro Kulübü' : 'Topluluk & Kulüp'}
              </span>
              <span className="text-[11px] text-slate-300 truncate">
                {ensemble.rehearsalDay} ({ensemble.rehearsalTime}) • {ensemble.location}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2 truncate">
              <FileSpreadsheet className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
              <span>{ensemble.name}</span>
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            title="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="px-4 py-2 sm:px-5 sm:py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {/* Quick Stats Summary */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <div className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-2xs flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>Toplam: <strong className="text-blue-700">{summary.total}</strong></span>
            </div>
            <div className="px-2 py-1 rounded-xl bg-pink-50 border border-pink-200 text-xs font-bold text-pink-700 flex items-center gap-1">
              <span>👩 {summary.femaleCount} Kız</span>
            </div>
            <div className="px-2 py-1 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-700 flex items-center gap-1">
              <span>👦 {summary.maleCount} Erkek</span>
            </div>
            <button
              type="button"
              onClick={() => setShowColumnFilter(!showColumnFilter)}
              className={`px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                showColumnFilter
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
              title="PDF ve Excel çıktısında yer alacak sütunları seç veya gizle"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Sütunları Özelleştir ({activeColumns.length}/{ALL_ROSTER_COLUMNS.length})</span>
              {showColumnFilter ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Export & Send Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {/* Excel Button */}
            <button
              onClick={() => exportEnsembleMembersExcel(ensemble, students, schoolName, filteredItems, selectedColumnKeys)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
              title="Excel (.xlsx) olarak indir (Filtrelenmiş Sütun & Öğrenciler)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel İndir ({filteredItems.length})</span>
            </button>

            {/* PDF Button */}
            <button
              onClick={() => exportEnsembleMembersPdf(ensemble, students, schoolName, undefined, filteredItems, selectedColumnKeys)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
              title="PDF olarak indir (Filtrelenmiş Sütun & Öğrenciler)"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF İndir</span>
            </button>

            {/* WhatsApp Send Button */}
            <button
              onClick={handleShareWhatsApp}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
              title="WhatsApp ile listeyi ve bedenleri gönder"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>

            {/* Email Send Button */}
            <button
              onClick={handleShareEmail}
              className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="E-posta ile gönder"
            >
              <Mail className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">E-posta</span>
            </button>

            {/* Copy Text Button */}
            <button
              onClick={handleCopyText}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              title="Metni panoya kopyala"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Kopyala</span>
                </>
              )}
            </button>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              className="p-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition-all cursor-pointer"
              title="Yazdır"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
        </div>

        {/* COLUMN FILTERING SECTION (User Customizable Columns for PDF & Excel) */}
        {showColumnFilter && (
          <div className="p-3 bg-blue-50/80 border-b border-blue-200/80 space-y-2 shrink-0 max-h-44 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-950 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" />
                  Çıktı Sütunlarını Filtrele (PDF & Excel):
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-200 text-blue-900 font-mono">
                  {activeColumns.length} / {ALL_ROSTER_COLUMNS.length} Seçili
                </span>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-600 mr-1">Hızlı Şablonlar:</span>
                {ROSTER_PRESETS.map((preset) => {
                  const isActive =
                    preset.keys.length === selectedColumnKeys.length &&
                    preset.keys.every((k) => selectedColumnKeys.includes(k));
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.keys)}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-blue-700 text-white border-blue-700 shadow-2xs'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span className="mr-1">{preset.icon}</span>
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={selectAllColumns}
                  className="px-2 py-0.5 rounded-lg text-[11px] font-semibold text-blue-700 hover:bg-blue-100/60 cursor-pointer"
                >
                  Tümünü Seç
                </button>
              </div>
            </div>

            {/* Individual Column Chips / Checkboxes */}
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {ALL_ROSTER_COLUMNS.map((col) => {
                const isSelected = selectedColumnKeys.includes(col.key);
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => toggleColumn(col.key)}
                    className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-white text-blue-800 border-blue-400 shadow-2xs ring-1 ring-blue-500/20'
                        : 'bg-white/60 text-slate-400 border-slate-200 hover:bg-white hover:text-slate-600'
                    }`}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-300" />
                    )}
                    <span>{col.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size Distribution Bar (Terzi & Sipariş Özeti) */}
        {selectedColumnKeys.includes('uniformSize') && (
          <div className="px-4 py-1.5 sm:px-5 sm:py-2 bg-amber-50/70 border-b border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-amber-900 flex items-center gap-1">
                👕 Kostüm / Beden Sipariş Dağılımı:
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="px-2 py-0.5 rounded-lg bg-white font-bold text-amber-800 border border-amber-200 text-xs">
                  XXS: <strong>{summary.sizeCounts.XXS}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white font-bold text-amber-800 border border-amber-200 text-xs">
                  XS: <strong>{summary.sizeCounts.XS}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white font-bold text-amber-800 border border-amber-200 text-xs">
                  S: <strong>{summary.sizeCounts.S}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white font-bold text-amber-800 border border-amber-200 text-xs">
                  M: <strong>{summary.sizeCounts.M}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white font-bold text-amber-800 border border-amber-200 text-xs">
                  L: <strong>{summary.sizeCounts.L}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white font-bold text-amber-800 border border-amber-200 text-xs">
                  XL: <strong>{summary.sizeCounts.XL}</strong>
                </span>
                {summary.sizeCounts.unspecified > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-amber-100 font-medium text-amber-900 border border-amber-300 text-[11px]">
                    Belirtilmemiş: {summary.sizeCounts.unspecified}
                  </span>
                )}
              </div>
            </div>

            <span className="text-[11px] text-amber-800/80 font-medium">
              * Terziye veya okul idaresine teslim edilecek sipariş adetleridir.
            </span>
          </div>
        )}

        {/* Filter Controls (Row filters: Participation, Gender, Grade, Size, Search) */}
        <div className="px-4 py-2 sm:px-5 sm:py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 bg-white shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500">Katılım:</span>
            <button
              onClick={() => setFilterParticipation('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                filterParticipation === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tümü ({summary.total})
            </button>
            <button
              onClick={() => setFilterParticipation('Evet')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                filterParticipation === 'Evet'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              ✓ Katılanlar ({summary.attendingCount})
            </button>
            <button
              onClick={() => setFilterParticipation('Hayır')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                filterParticipation === 'Hayır'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
              }`}
            >
              ✗ Katılmayanlar ({summary.notAttendingCount})
            </button>

            <span className="text-slate-300 mx-0.5">|</span>

            <span className="text-xs font-bold text-slate-500">Cinsiyet:</span>
            <button
              onClick={() => setFilterGender('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                filterGender === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tümü ({summary.total})
            </button>
            <button
              onClick={() => setFilterGender('Kız')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                filterGender === 'Kız'
                  ? 'bg-pink-600 text-white'
                  : 'bg-pink-50 text-pink-700 hover:bg-pink-100 border border-pink-200'
              }`}
            >
              Kız ({summary.femaleCount})
            </button>
            <button
              onClick={() => setFilterGender('Erkek')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                filterGender === 'Erkek'
                  ? 'bg-sky-600 text-white'
                  : 'bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200'
              }`}
            >
              Erkek ({summary.maleCount})
            </button>

            <span className="text-slate-300 mx-0.5">|</span>

            <span className="text-xs font-bold text-slate-500">Sınıf:</span>
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:outline-none cursor-pointer"
            >
              <option value="all">Tüm Sınıflar</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <span className="text-slate-300 mx-0.5">|</span>

            <span className="text-xs font-bold text-slate-500">Beden:</span>
            <select
              value={filterSize}
              onChange={(e) => setFilterSize(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:outline-none cursor-pointer"
            >
              <option value="all">Tüm Bedenler</option>
              <option value="XXS">XXS ({summary.sizeCounts.XXS})</option>
              <option value="XS">XS ({summary.sizeCounts.XS})</option>
              <option value="S">S ({summary.sizeCounts.S})</option>
              <option value="M">M ({summary.sizeCounts.M})</option>
              <option value="L">L ({summary.sizeCounts.L})</option>
              <option value="XL">XL ({summary.sizeCounts.XL})</option>
            </select>
          </div>

          <div className="w-full sm:w-60">
            <input
              type="text"
              placeholder="Öğrenci veya numara ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-1 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Dynamic Table Content - Only shows user selected columns! */}
        <div className="flex-1 min-h-[300px] sm:min-h-[360px] overflow-y-auto p-3 sm:p-4 bg-slate-50/50">
          {filteredItems.length > 0 ? (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl shadow-2xs bg-white">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-100 z-10 shadow-2xs">
                  <tr className="border-b border-slate-200 text-slate-700 font-bold">
                    {activeColumns.map((col) => (
                      <th
                        key={col.key}
                        className={`p-3 font-bold text-slate-700 ${
                          col.align === 'center' ? 'text-center' : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredItems.map((m) => (
                    <tr key={m.id} className="hover:bg-blue-50/40 transition-colors">
                      {activeColumns.map((col) => {
                        switch (col.key) {
                          case 'index':
                            return (
                              <td key={col.key} className="p-3 text-center text-slate-400 font-mono">
                                {m.index}
                              </td>
                            );
                          case 'studentNumber':
                            return (
                              <td key={col.key} className="p-3 text-center font-mono font-bold text-blue-700">
                                #{m.studentNumber}
                              </td>
                            );
                          case 'fullName':
                            return (
                              <td key={col.key} className="p-3 font-bold text-slate-900">
                                {m.fullName}
                              </td>
                            );
                          case 'grade':
                            return (
                              <td key={col.key} className="p-3 text-center">
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">
                                  {m.grade}
                                </span>
                              </td>
                            );
                          case 'gender':
                            return (
                              <td key={col.key} className="p-3 text-center">
                                {m.gender === 'Kız' ? (
                                  <span className="px-2.5 py-0.5 rounded-md bg-pink-50 text-pink-700 border border-pink-200 font-bold text-[11px]">
                                    Kız
                                  </span>
                                ) : m.gender === 'Erkek' ? (
                                  <span className="px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 font-bold text-[11px]">
                                    Erkek
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-xs">-</span>
                                )}
                              </td>
                            );
                          case 'uniformSize':
                            return (
                              <td key={col.key} className="p-3 text-center">
                                {m.uniformSize && m.uniformSize !== '-' ? (
                                  <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 font-black text-xs">
                                    {m.uniformSize}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-xs">-</span>
                                )}
                              </td>
                            );
                          case 'participation':
                            return (
                              <td key={col.key} className="p-3 text-center">
                                {m.participation === 'Evet' ? (
                                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1">
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>Evet</span>
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px] inline-flex items-center gap-1">
                                    <X className="w-3 h-3 text-rose-600" />
                                    <span>Hayır</span>
                                  </span>
                                )}
                              </td>
                            );
                          case 'level':
                            return (
                              <td key={col.key} className="p-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                    m.level === 'Başlangıç'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : m.level === 'İleri'
                                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                                  }`}
                                >
                                  {m.level}
                                </span>
                              </td>
                            );
                          case 'role':
                            return (
                              <td key={col.key} className="p-3 text-slate-700 text-[11px] font-medium">
                                {m.role}
                              </td>
                            );
                          case 'parentName':
                            return (
                              <td key={col.key} className="p-3 font-semibold text-slate-800 text-[11px]">
                                {m.parentName}
                              </td>
                            );
                          case 'parentPhone':
                            return (
                              <td key={col.key} className="p-3 font-mono text-[11px] text-slate-600 text-center">
                                {m.parentPhone !== '-' ? m.parentPhone : '-'}
                              </td>
                            );
                          case 'studentPhone':
                            return (
                              <td key={col.key} className="p-3 font-mono text-[11px] text-slate-600 text-center">
                                {m.studentPhone !== '-' ? m.studentPhone : '-'}
                              </td>
                            );
                          case 'attendanceSummary':
                            return (
                              <td key={col.key} className="p-3 text-center text-[11px] text-slate-600">
                                {m.attendanceSummary}
                              </td>
                            );
                          case 'signature':
                            return (
                              <td key={col.key} className="p-3 text-center text-slate-300">
                                .........................
                              </td>
                            );
                          default:
                            return null;
                        }
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs space-y-2">
              <Users className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-slate-600">Filtreye uygun öğrenci bulunamadı.</p>
              <p className="text-[11px]">Cinsiyet veya beden filtrelerini değiştirerek tekrar deneyebilirsiniz.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 sm:px-5 sm:py-2.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs shrink-0">
          <span className="text-slate-500 text-[11px]">
            {filteredItems.length} / {summary.total} öğrenci • {activeColumns.length} sütun seçili
          </span>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold transition-colors cursor-pointer"
            >
              Kapat
            </button>
            <button
              type="button"
              onClick={() => exportEnsembleMembersExcel(ensemble, students, schoolName, filteredItems, selectedColumnKeys)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel İndir (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => exportEnsembleMembersPdf(ensemble, students, schoolName, undefined, filteredItems, selectedColumnKeys)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF İndir (.pdf)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
