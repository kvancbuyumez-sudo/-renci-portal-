import React, { useState } from 'react';
import { Student, Ensemble, CalendarEvent, WeeklyScheduleSlot } from '../types';
import {
  exportComprehensiveMusicReport,
  exportSingleStudentReport,
  exportIndividualStudentsZip,
  generateSingleStudentTextReport
} from '../utils/excelExport';
import { exportAllDataAsJSON } from '../utils/storage';
import { sortGradeList } from '../utils/gradeUtils';
import {
  X,
  FileSpreadsheet,
  Download,
  Mail,
  MessageCircle,
  Share2,
  CheckCircle,
  Users,
  Calendar,
  Award,
  Clock,
  Music,
  Database,
  Search,
  CheckSquare,
  Square,
  Archive,
  UserCheck,
  FileText,
  Copy,
  ExternalLink,
  ChevronDown
} from 'lucide-react';

interface ExcelExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  ensembles: Ensemble[];
  selectedStudentIds?: string[];
  calendarEvents?: CalendarEvent[];
  weeklySlots?: WeeklyScheduleSlot[];
}

export const ExcelExportModal: React.FC<ExcelExportModalProps> = ({
  isOpen,
  onClose,
  students,
  ensembles,
  selectedStudentIds = [],
  calendarEvents = [],
  weeklySlots = []
}) => {
  // Selection state
  const [exportScope, setExportScope] = useState<'all' | 'custom'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    selectedStudentIds.length > 0 ? selectedStudentIds : students.map((s) => s.id)
  );
  const [searchFilter, setSearchFilter] = useState('');
  const [gradeFilter, setGradeFilter] = useState<string>('all');

  // Export mode tabs: 'consolidated' (single workbook) | 'individualZip' (separate excel per student in zip) | 'individualShare' (send single student card)
  const [exportTab, setExportTab] = useState<'consolidated' | 'individualZip' | 'individualShare'>('consolidated');
  
  // Single student focus for individual share
  const [activeSingleStudentId, setActiveSingleStudentId] = useState<string>(
    students[0]?.id || ''
  );

  // Statuses
  const [isProcessingZip, setIsProcessingZip] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [zipSuccess, setZipSuccess] = useState(false);
  const [jsonBackupSuccess, setJsonBackupSuccess] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  if (!isOpen) return null;

  // Grade list for filtering (sorted naturally from Okul Öncesi to 12)
  const allGrades = sortGradeList(Array.from(new Set(students.map((s) => s.grade).filter(Boolean))));

  // Filtered students for picker
  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      !searchFilter.trim() ||
      s.fullName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      s.studentNumber.toLowerCase().includes(searchFilter.toLowerCase()) ||
      s.instrumentInfo.instrumentName?.toLowerCase().includes(searchFilter.toLowerCase());

    const matchesGrade = gradeFilter === 'all' || s.grade === gradeFilter;
    return matchesSearch && matchesGrade;
  });

  const targetStudents =
    exportScope === 'all'
      ? students
      : students.filter((s) => selectedIds.includes(s.id));

  const totalMeetings = targetStudents.reduce(
    (acc, s) => acc + (s.parentMeetings?.length || 0),
    0
  );

  // Toggle single student
  const toggleStudentSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Select all / deselect all
  const selectAllFiltered = () => {
    const idsToAdd = filteredStudents.map((s) => s.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
  };

  const deselectAllFiltered = () => {
    const idsToRemove = new Set(filteredStudents.map((s) => s.id));
    setSelectedIds((prev) => prev.filter((id) => !idsToRemove.has(id)));
  };

  // Master Excel Download
  const handleDownloadMasterExcel = () => {
    exportComprehensiveMusicReport(students, ensembles, {
      selectedStudentIds: exportScope === 'custom' ? selectedIds : undefined,
      fileName: `Armoni_Muzik_Tum_Bilgiler_Tam_Yedek_${new Date().toISOString().split('T')[0]}.xlsx`,
      calendarEvents,
      weeklySlots
    });
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3500);
  };

  // Separate Excel files in ZIP
  const handleDownloadIndividualZip = async () => {
    if (targetStudents.length === 0) return;
    setIsProcessingZip(true);
    try {
      await exportIndividualStudentsZip(targetStudents, ensembles);
      setZipSuccess(true);
      setTimeout(() => setZipSuccess(false), 3500);
    } catch (err) {
      console.error('Zip export error:', err);
    } finally {
      setIsProcessingZip(false);
    }
  };

  // Single student Excel
  const activeStudent = students.find((s) => s.id === activeSingleStudentId) || students[0];

  const handleDownloadSingleStudentExcel = () => {
    if (!activeStudent) return;
    exportSingleStudentReport(activeStudent, ensembles);
  };

  const handleDownloadJsonBackup = () => {
    exportAllDataAsJSON();
    setJsonBackupSuccess(true);
    setTimeout(() => setJsonBackupSuccess(false), 3500);
  };

  // Text generators
  const singleStudentReportText = activeStudent
    ? generateSingleStudentTextReport(activeStudent, ensembles)
    : '';

  const generateBulkSummaryText = () => {
    let text = `🎵 MÜZİK BÖLÜMÜ ÖĞRENCİ PUANLAMA VE VELİ BİLGİLENDİRME ÖZETİ\n`;
    text += `Tarih: ${new Date().toLocaleDateString('tr-TR')}\n`;
    text += `Kapsam: ${targetStudents.length} Öğrenci | Toplam Veli Görüşmesi: ${totalMeetings}\n\n`;

    targetStudents.slice(0, 20).forEach((s, idx) => {
      const single = s.musicSkills?.singlePitchScore ?? 85;
      const rhythm = s.musicSkills?.rhythmRepetitionScore ?? 85;
      const instScore = s.musicSkills?.instrumentScore ?? (s.instrumentInfo.playsInstrument ? 85 : 75);
      const avg = Math.round((single + rhythm + instScore) / 3);
      const inst = s.instrumentInfo.playsInstrument ? s.instrumentInfo.instrumentName : 'Genel';
      text += `${idx + 1}. ${s.fullName} (${s.grade}) [${inst}] -> Ort: ${avg} | Veli Tel: ${s.parentInfo.motherPhone || s.parentInfo.fatherPhone || '-'}\n`;
    });

    if (targetStudents.length > 20) {
      text += `... ve ${targetStudents.length - 20} öğrenci daha.\n`;
    }
    return text;
  };

  const handleCopyText = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  const handleShareWhatsApp = (phone?: string, textContent?: string) => {
    const text = encodeURIComponent(textContent || generateBulkSummaryText());
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    const url = cleanPhone
      ? `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${text}`
      : `https://web.whatsapp.com/send?text=${text}`;
    window.open(url, '_blank');
  };

  const handleShareEmail = (email?: string, subjectTitle?: string, textContent?: string) => {
    const subject = encodeURIComponent(subjectTitle || `Müzik Bölümü Raporu (${new Date().toLocaleDateString('tr-TR')})`);
    const body = encodeURIComponent(textContent || generateBulkSummaryText());
    const mailto = email ? `mailto:${email}?subject=${subject}&body=${body}` : `mailto:?subject=${subject}&body=${body}`;
    window.location.href = mailto;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-400/20 text-emerald-300">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                Excel Raporu Gönder & Dışa Aktar
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 font-normal">
                  Tekli & Çoklu Seçim
                </span>
              </h2>
              <p className="text-xs text-emerald-100/80">
                Tüm öğrencileri veya istediklerinizi tek tek seçin; toplu veya ayrı ayrı dosya ve mesaj olarak gönderin
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Scope & Action Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Scope Radio */}
          <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setExportScope('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                exportScope === 'all'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Tüm Öğrenciler ({students.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setExportScope('custom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                exportScope === 'custom'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Öğrencileri Tek Tek Seç ({selectedIds.length})</span>
            </button>
          </div>

          {/* Export Mode Tabs */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setExportTab('consolidated')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                exportTab === 'consolidated'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              1. Birleşik Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => setExportTab('individualZip')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                exportTab === 'individualZip'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              2. Ayrı Ayrı Excel (.ZIP)
            </button>
            <button
              type="button"
              onClick={() => setExportTab('individualShare')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                exportTab === 'individualShare'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              3. Tekil Öğrenci Gönder (WhatsApp/Mail)
            </button>
          </div>
        </div>

        {/* MAIN BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/60 space-y-4">
          {/* If Custom Selection mode is chosen, show the student selection picker */}
          {exportScope === 'custom' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Dışa Aktarılacak Öğrencileri Belirleyin
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {selectedIds.length} / {students.length} Seçili
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Filtrelenenleri Seç
                  </button>
                  <button
                    type="button"
                    onClick={deselectAllFiltered}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Seçimi Temizle
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Öğrenci adı, no veya çalgı ara..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-slate-50/50"
                  />
                </div>

                <select
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="all">Tüm Sınıflar</option>
                  {allGrades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              {/* Compact scrollable student list with checkboxes */}
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/30">
                {filteredStudents.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Arama kriterine uygun öğrenci bulunamadı.
                  </div>
                ) : (
                  filteredStudents.map((st) => {
                    const isChecked = selectedIds.includes(st.id);
                    return (
                      <div
                        key={st.id}
                        onClick={() => toggleStudentSelection(st.id)}
                        className={`px-3 py-2 flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors ${
                          isChecked ? 'bg-emerald-50/70 hover:bg-emerald-50' : 'hover:bg-slate-100/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300 shrink-0" />
                          )}
                          <img
                            src={st.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100'}
                            alt={st.fullName}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div className="truncate">
                            <span className="font-bold text-slate-800 mr-2">{st.fullName}</span>
                            <span className="text-[11px] text-slate-500">No: {st.studentNumber}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-[11px]">
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-semibold text-slate-700">
                            {st.grade}
                          </span>
                          <span className="text-slate-500 hidden sm:inline">
                            {st.instrumentInfo.playsInstrument ? st.instrumentInfo.instrumentName : 'Genel'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 1: CONSOLIDATED MASTER WORKBOOK (6 PAGES) */}
          {exportTab === 'consolidated' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      Tek Dosyada Birleşik Excel Raporu (.xlsx)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Seçilen {targetStudents.length} öğrencinin tüm bilgilerini 6 ayrı çalışma sayfası olarak tek bir Excel dosyasında birleştirir.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadMasterExcel}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
                  >
                    {downloadSuccess ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-200" />
                        <span>İndirildi!</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>Birleşik Excel'i İndir</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-emerald-600" />
                      1. Öğrenciler & Kulak Testi
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      5 ayrı kulak testi puanı, çalgı durumu ve veli telefonları
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      2. Veli Görüşmeleri
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {totalMeetings} adet kayıtlı görüşme, saat ve alınan kararlar
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-purple-600" />
                      3. Kulüpler & Korolar
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {ensembles.length} topluluk, üyeler, roller ve provalar
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      4. Haftalık Ders Akışı
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {weeklySlots.length} ders saati, sınıflar ve saatleri
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-indigo-600" />
                      5. Etkinlik & Konserler
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {calendarEvents.length} anma, konser ve ders dışı aktivite
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-teal-600" />
                      6. Bireysel Etütler
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Ek çalışma süreleri ve kazanım hedefleri
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Bulk Share */}
              <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 space-y-2">
                <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-emerald-700" />
                  Toplu Öğrenci Puan Listesi Özetini Paylaş & Gönder
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp()}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp ile Gönder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareEmail()}
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Mail ile Gönder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyText(generateBulkSummaryText())}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedSuccess ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedSuccess ? 'Kopyalandı!' : 'Özeti Kopyala'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INDIVIDUAL EXCEL FILES IN ZIP */}
          {exportTab === 'individualZip' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Archive className="w-4 h-4 text-indigo-600" />
                    Öğrencileri Ayrı Ayrı Excel Dosyaları Olarak İndir (.ZIP)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xl">
                    Seçilen <strong>{targetStudents.length} öğrencinin her biri için ayrı bir Excel dosyası</strong> oluşturulur (Örn: <code>101_Ahmet_Yilmaz_Muzik_Raporu.xlsx</code>) ve tek bir ZIP arşivinde bilgisayarınıza iner. Velilere ayrı ayrı e-posta veya mesaj eki olarak iletmek için idealdir.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadIndividualZip}
                  disabled={isProcessingZip || targetStudents.length === 0}
                  className={`px-4 py-2.5 rounded-xl text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0 ${
                    isProcessingZip
                      ? 'bg-indigo-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {zipSuccess ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-indigo-200" />
                      <span>ZIP İndirildi!</span>
                    </>
                  ) : isProcessingZip ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      <span>Hazırlanıyor...</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-4 h-4" />
                      <span>{targetStudents.length} Öğrenciyi Ayrı Ayrı İndir (ZIP)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Sample file names in this zip */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <span className="font-bold text-slate-700 block mb-1">
                  ZIP Dosyası İçinde Yer Alacak Örnek Dosyalar:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 text-[11px] text-slate-600">
                  {targetStudents.slice(0, 6).map((st) => (
                    <div key={st.id} className="flex items-center gap-1.5 truncate">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{st.studentNumber}_{st.fullName.replace(/\s+/g, '_')}_Muzik_Raporu.xlsx</span>
                    </div>
                  ))}
                  {targetStudents.length > 6 && (
                    <span className="text-slate-400 italic">... ve {targetStudents.length - 6} öğrenci daha</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INDIVIDUAL STUDENT DOSSIER & DIRECT SHARE */}
          {exportTab === 'individualShare' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  Öğrencinin Tüm Bilgilerini Tekil Gönder & Paylaş
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  İstediğiniz bir öğrenciyi seçerek tüm notlarını, kulak testini, çalgı durumunu ve veli görüşmelerini tek tıkla velisine iletin.
                </p>
              </div>

              {/* Student Picker for Single Send */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Gönderilecek Öğrenciyi Seçin:
                  </label>
                  <select
                    value={activeSingleStudentId}
                    onChange={(e) => setActiveSingleStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.fullName} ({st.grade} - No: {st.studentNumber}) - {st.instrumentInfo.playsInstrument ? st.instrumentInfo.instrumentName : 'Genel'}
                      </option>
                    ))}
                  </select>
                </div>

                {activeStudent && (
                  <div className="flex items-center gap-2 pt-5">
                    <button
                      type="button"
                      onClick={handleDownloadSingleStudentExcel}
                      className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Sadece bu öğrencinin özel Excel dosyasını indir"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Bu Öğrencinin Excel'ini İndir</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Single Student Card Preview */}
              {activeStudent && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={activeStudent.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=120'}
                        alt={activeStudent.fullName}
                        className="w-12 h-12 rounded-2xl object-cover border border-slate-300 shadow-2xs"
                      />
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{activeStudent.fullName}</h4>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>Okul No: {activeStudent.studentNumber}</span>
                          <span>•</span>
                          <span className="font-semibold text-slate-700">{activeStudent.grade}</span>
                          <span>•</span>
                          <span className="text-emerald-700 font-semibold">
                            {activeStudent.instrumentInfo.playsInstrument ? activeStudent.instrumentInfo.instrumentName : 'Genel Müzik'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Veli contact tags */}
                    <div className="text-right text-xs">
                      {activeStudent.parentInfo.motherPhone && (
                        <p className="text-slate-600">
                          Anne: <strong className="text-slate-800">{activeStudent.parentInfo.motherPhone}</strong>
                        </p>
                      )}
                      {activeStudent.parentInfo.fatherPhone && (
                        <p className="text-slate-600">
                          Baba: <strong className="text-slate-800">{activeStudent.parentInfo.fatherPhone}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Text report preview box */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Veliye İletilecek Mesaj Önizlemesi:
                    </span>
                    <pre className="p-3 bg-white rounded-xl border border-slate-200 text-[11px] text-slate-700 font-mono whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                      {singleStudentReportText}
                    </pre>
                  </div>

                  {/* Send Action buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleShareWhatsApp(
                          activeStudent.parentInfo.motherPhone || activeStudent.parentInfo.fatherPhone,
                          singleStudentReportText
                        )
                      }
                      className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Veliye WhatsApp'tan Gönder</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleShareEmail(
                          activeStudent.parentInfo.motherEmail || activeStudent.parentInfo.fatherEmail,
                          `${activeStudent.fullName} Müzik Bölümü Raporu`,
                          singleStudentReportText
                        )
                      }
                      className="px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Veliye E-Posta ile Gönder</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyText(singleStudentReportText)}
                      className="px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedSuccess ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          <span>Metin Kopyalandı!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Metni Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadJsonBackup}
            className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Tüm veritabanını tam yedek JSON olarak indir"
          >
            <Database className="w-4 h-4 text-indigo-600" />
            <span>{jsonBackupSuccess ? 'JSON Yedeği İndirildi!' : 'JSON Tam Sistem Yedeği'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Kapat
            </button>

            <button
              type="button"
              onClick={handleDownloadMasterExcel}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-md shadow-emerald-200 transition-all active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{targetStudents.length} Öğrenciyi Excel Olarak İndir</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
