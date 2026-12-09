import React, { useState, useMemo } from 'react';
import {
  X,
  Share2,
  Mail,
  Send,
  Users,
  User,
  Search,
  CheckCircle,
  Copy,
  Music,
  ExternalLink,
  MessageSquare,
  GraduationCap,
  FileDown,
  Sparkles
} from 'lucide-react';
import { ArchiveItem, Student, Ensemble } from '../types';
import {
  shareArchiveItemToStudentWhatsApp,
  shareArchiveItemToStudentEmail,
  formatEtudHomeworkMessage,
  isPngOrJpeg
} from '../utils/archiveShareUtils';
import { subPieceToArchiveItem } from '../utils/archivePieceUtils';
import { exportSheetMusicAsPdf } from '../utils/sheetMusicPdfExport';

interface ArchiveSendModalProps {
  item: ArchiveItem;
  students: Student[];
  ensembles?: Ensemble[];
  onClose: () => void;
  onSendSuccess?: (recipientCount: number, channel: string) => void;
}

export const ArchiveSendModal: React.FC<ArchiveSendModalProps> = ({
  item,
  students,
  ensembles = [],
  onClose,
  onSendSuccess
}) => {
  const [selectedPieceId, setSelectedPieceId] = useState<string>('all');
  const [sendMode, setSendMode] = useState<'individual' | 'bulk'>('individual');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>('Tümü');
  const [selectedEnsembleFilter, setSelectedEnsembleFilter] = useState<string>('Tümü');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  const effectiveItem = useMemo(() => {
    if (selectedPieceId === 'all' || !item.pieces) return item;
    const piece = item.pieces.find((p) => p.id === selectedPieceId);
    return piece ? subPieceToArchiveItem(item, piece) : item;
  }, [item, selectedPieceId]);

  const [customTeacherNote, setCustomTeacherNote] = useState<string>(
    `${item.title} notası/çalışma belgesi tarafınıza iletilmiştir. Lütfen ders saatimize kadar inceleyiniz.`
  );
  const [copiedText, setCopiedText] = useState<boolean>(false);

  // Update note when effectiveItem changes
  React.useEffect(() => {
    setCustomTeacherNote(
      `${effectiveItem.title} notası/çalışma belgesi tarafınıza iletilmiştir. Lütfen ders saatimize kadar inceleyiniz.`
    );
  }, [effectiveItem]);

  // Available grade options
  const gradeOptions = useMemo(() => {
    const grades = new Set<string>();
    students.forEach((s) => {
      if (s.grade) grades.add(s.grade);
    });
    return ['Tümü', ...Array.from(grades).sort()];
  }, [students]);

  // Filter students based on selection
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      // Grade filter
      if (selectedGradeFilter !== 'Tümü' && s.grade !== selectedGradeFilter) {
        return false;
      }
      // Ensemble filter
      if (selectedEnsembleFilter !== 'Tümü') {
        const inEns = s.assignedEnsembleIds?.includes(selectedEnsembleFilter);
        if (!inEns) return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = s.fullName.toLowerCase().includes(q);
        const matchesNo = s.studentNumber?.toLowerCase().includes(q);
        const matchesInst = s.instrumentInfo?.instrumentName?.toLowerCase().includes(q);
        if (!matchesName && !matchesNo && !matchesInst) return false;
      }
      return true;
    });
  }, [students, selectedGradeFilter, selectedEnsembleFilter, searchQuery]);

  // Handle single selection
  const handleSelectSingle = (studentId: string) => {
    setSelectedStudentIds([studentId]);
  };

  // Handle toggle selection for bulk
  const handleToggleSelect = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  // Select all filtered
  const handleSelectAllFiltered = () => {
    if (selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  // Selected students list
  const selectedStudents = useMemo(() => {
    return students.filter((s) => selectedStudentIds.includes(s.id));
  }, [students, selectedStudentIds]);

  // Direct PDF Download / Conversion per user request: "bütün göndermeleri pdf e çevirip uygula"
  const handleDirectDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await exportSheetMusicAsPdf({
        title: effectiveItem.title,
        composer: effectiveItem.authorOrComposer,
        ensembleName: effectiveItem.ensembleName,
        targetGrade: effectiveItem.targetGrade,
        category: effectiveItem.category,
        teacherNote: customTeacherNote,
        fileUrl: effectiveItem.fileUrl,
        fileType: effectiveItem.fileType,
        fileName: effectiveItem.fileName,
        dateStr: new Date().toLocaleDateString('tr-TR')
      });
    } catch (err) {
      console.error('PDF export error:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Individual WhatsApp send
  const handleSendSingleWhatsApp = async (student: Student) => {
    const phone =
      student.parentInfo?.motherPhone ||
      student.parentInfo?.fatherPhone ||
      student.studentPhone ||
      '';
    if (!phone) {
      alert(`${student.fullName} için kayıtlı veli veya öğrenci telefon numarası bulunamadı.`);
      return;
    }
    // Auto convert and download PDF per request
    await handleDirectDownloadPdf();
    shareArchiveItemToStudentWhatsApp(effectiveItem, student.fullName, phone, customTeacherNote);
    if (onSendSuccess) onSendSuccess(1, 'WhatsApp (PDF İndirildi)');
  };

  // Individual Email send
  const handleSendSingleEmail = async (student: Student) => {
    const email =
      student.parentInfo?.motherEmail ||
      student.parentInfo?.fatherEmail ||
      student.studentEmail ||
      '';
    if (!email) {
      alert(`${student.fullName} için kayıtlı veli veya öğrenci e-posta adresi bulunamadı.`);
      return;
    }
    // Auto convert and download PDF per request
    await handleDirectDownloadPdf();
    shareArchiveItemToStudentEmail(effectiveItem, student.fullName, email, customTeacherNote);
    if (onSendSuccess) onSendSuccess(1, 'E-posta (PDF İndirildi)');
  };

  // Bulk WhatsApp send
  const handleBulkWhatsApp = async () => {
    await handleDirectDownloadPdf();

    const recipientLabel = selectedStudents.length === 1
      ? selectedStudents[0].fullName
      : selectedStudents.length <= 3
      ? selectedStudents.map((s) => s.fullName).join(', ')
      : 'Tüm Öğrencilerimiz';

    const messageText = formatEtudHomeworkMessage({
      categoryTitle: effectiveItem.instrument ? `${effectiveItem.instrument} Etüd` : effectiveItem.category || 'Müzik Etüd',
      studentName: recipientLabel,
      pieceTitle: effectiveItem.title,
      rehearsalDate: new Date().toISOString().split('T')[0],
      fileName: effectiveItem.fileName || `${effectiveItem.title}.pdf`,
      teacherInstruction: customTeacherNote
    });

    const text = encodeURIComponent(messageText);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
    if (onSendSuccess) onSendSuccess(selectedStudents.length, 'WhatsApp (PDF)');
  };

  // Bulk Email send
  const handleBulkEmail = async () => {
    await handleDirectDownloadPdf();

    const emails = selectedStudents
      .map(
        (s) =>
          s.parentInfo?.motherEmail ||
          s.parentInfo?.fatherEmail ||
          s.studentEmail ||
          ''
      )
      .filter(Boolean);

    if (emails.length === 0) {
      alert('Seçili öğrencilerin hiçbirinde kayıtlı e-posta adresi bulunamadı.');
      return;
    }

    const uniqueEmails = Array.from(new Set(emails));
    const recipientLabel = selectedStudents.length === 1
      ? selectedStudents[0].fullName
      : 'Öğrencilerimiz ve Sayın Velilerimiz';

    const bodyText = formatEtudHomeworkMessage({
      categoryTitle: effectiveItem.instrument ? `${effectiveItem.instrument} Etüd` : effectiveItem.category || 'Müzik Etüd',
      studentName: recipientLabel,
      pieceTitle: effectiveItem.title,
      rehearsalDate: new Date().toISOString().split('T')[0],
      fileName: effectiveItem.fileName || `${effectiveItem.title}.pdf`,
      teacherInstruction: customTeacherNote
    });

    const subject = encodeURIComponent(`[Müzik Zümresi] ${effectiveItem.title} - Nota & Çalışma Ödevi`);
    const body = encodeURIComponent(bodyText);

    window.location.href = `mailto:?bcc=${encodeURIComponent(uniqueEmails.join(','))}&subject=${subject}&body=${body}`;
    if (onSendSuccess) onSendSuccess(selectedStudents.length, 'Toplu E-posta (PDF)');
  };

  // Copy template text
  const handleCopyMessageTemplate = () => {
    const recipientLabel = selectedStudents.length === 1
      ? selectedStudents[0].fullName
      : 'Öğrencimiz ve Sayın Velimiz';

    const text = formatEtudHomeworkMessage({
      categoryTitle: effectiveItem.instrument ? `${effectiveItem.instrument} Etüd` : effectiveItem.category || 'Müzik Etüd',
      studentName: recipientLabel,
      pieceTitle: effectiveItem.title,
      rehearsalDate: new Date().toISOString().split('T')[0],
      fileName: effectiveItem.fileName || `${effectiveItem.title}.pdf`,
      teacherInstruction: customTeacherNote
    });

    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-500/30 shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                Nota ve Belge Gönder
              </h3>
              <p className="text-xs text-slate-300 truncate mt-0.5">
                {item.title} • {item.category}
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

        {/* Mode Selector Tabs (Bireysel / Toplu) */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="inline-flex p-1 bg-slate-200/80 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setSendMode('individual');
                if (selectedStudentIds.length > 1) setSelectedStudentIds([selectedStudentIds[0]]);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                sendMode === 'individual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Bireysel Gönderim
            </button>
            <button
              type="button"
              onClick={() => setSendMode('bulk')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                sendMode === 'bulk'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Toplu Gönderim
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-600">
            {sendMode === 'bulk' ? (
              <span className="px-3 py-1.5 rounded-xl bg-blue-100 text-blue-800 border border-blue-200">
                Seçilen: <strong>{selectedStudentIds.length}</strong> / {students.length} Öğrenci
              </span>
            ) : (
              <span className="text-slate-500">
                Listeden bir öğrenci seçip hemen WhatsApp veya E-Posta ile gönderin.
              </span>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Piece Selector (If Method or Collection) */}
          {item.pieces && item.pieces.length > 0 && (
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
              <label className="block text-xs font-bold text-indigo-950 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-indigo-600" />
                  <span>Metod İçerisinden Gönderilecek Notayı Seçin:</span>
                </span>
                <span className="text-[10px] text-indigo-700 font-normal">
                  ({item.pieces.length} Nota Kayıtlı)
                </span>
              </label>

              <select
                value={selectedPieceId}
                onChange={(e) => setSelectedPieceId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-indigo-300 bg-white text-xs font-bold text-slate-900 focus:border-indigo-600 outline-none cursor-pointer"
              >
                <option value="all">📚 Metodun Tamamını Gönder ({item.title})</option>
                {item.pieces.map((piece, idx) => (
                  <option key={piece.id} value={piece.id}>
                    🎵 #{piece.pieceNumber || idx + 1} - {piece.title} {piece.pageNumber ? `(${piece.pageNumber})` : ''} {piece.difficulty ? `[${piece.difficulty}]` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Document Summary Pill */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0">
                <Music className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                  Gönderilecek Materyal
                </span>
                <p className="text-xs font-bold text-slate-900 truncate">
                  {effectiveItem.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={handleDirectDownloadPdf}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                title="Belgeyi A4 antetli PDF formatına dönüştürüp indir"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'PDF Olarak Dönüştür ve İndir'}</span>
              </button>

              <span className="px-2 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 text-[10px] font-bold uppercase">
                {effectiveItem.fileType}
              </span>
              {effectiveItem.ensembleName && (
                <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  {effectiveItem.ensembleName}
                </span>
              )}
            </div>
          </div>

          {/* Teacher's Note Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
              Öğretmen Açıklaması / İletilecek Not:
            </label>
            <textarea
              rows={2}
              value={customTeacherNote}
              onChange={(e) => setCustomTeacherNote(e.target.value)}
              placeholder="Öğrenciye veya veliye iletmek istediğiniz yönerge ve notlar..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
            />
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Öğrenci adı, no veya çalgı..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {/* Grade Filter */}
            <div>
              <select
                value={selectedGradeFilter}
                onChange={(e) => setSelectedGradeFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="Tümü">Tüm Sınıflar</option>
                {gradeOptions
                  .filter((g) => g !== 'Tümü')
                  .map((g) => (
                    <option key={g} value={g}>
                      {g} Sınıfı
                    </option>
                  ))}
              </select>
            </div>

            {/* Ensemble Filter */}
            <div>
              <select
                value={selectedEnsembleFilter}
                onChange={(e) => setSelectedEnsembleFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="Tümü">Tüm Kulüpler / Topluluklar</option>
                {ensembles.map((ens) => (
                  <option key={ens.id} value={ens.id}>
                    {ens.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Student Selection Header for Bulk */}
          {sendMode === 'bulk' && (
            <div className="flex items-center justify-between text-xs px-1">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="text-blue-600 hover:text-blue-700 font-bold cursor-pointer"
              >
                {selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0
                  ? 'Filtrelenenlerin Seçimini Kaldır'
                  : `Filtrelenen Tüm Öğrencileri Seç (${filteredStudents.length})`}
              </button>
              <span className="text-slate-400 font-medium">
                {filteredStudents.length} öğrenci listeleniyor
              </span>
            </div>
          )}

          {/* Student List */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-100">
            {filteredStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Seçilen kriterlere uygun öğrenci bulunamadı.
              </div>
            ) : (
              filteredStudents.map((student) => {
                const isSelected = selectedStudentIds.includes(student.id);
                const phone =
                  student.parentInfo?.motherPhone ||
                  student.parentInfo?.fatherPhone ||
                  student.studentPhone ||
                  '';
                const email =
                  student.parentInfo?.motherEmail ||
                  student.parentInfo?.fatherEmail ||
                  student.studentEmail ||
                  '';

                return (
                  <div
                    key={student.id}
                    onClick={() => {
                      if (sendMode === 'bulk') {
                        handleToggleSelect(student.id);
                      } else {
                        handleSelectSingle(student.id);
                      }
                    }}
                    className={`p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 border-l-4 border-l-blue-600'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {sendMode === 'bulk' && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} // handled by row click
                          className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer shrink-0"
                        />
                      )}

                      <img
                        src={student.photoUrl}
                        alt={student.fullName}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {student.fullName}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                            {student.grade}
                          </span>
                          {student.studentNumber && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              #{student.studentNumber}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          {student.instrumentInfo?.playsInstrument && (
                            <span className="text-emerald-700 font-medium truncate">
                              🎵 {student.instrumentInfo.instrumentName}
                            </span>
                          )}
                          {phone && (
                            <span className="text-slate-400 truncate hidden sm:inline">
                              📱 {phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Single Action Buttons */}
                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleSendSingleWhatsApp(student)}
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                        title={`${student.fullName} için WhatsApp ile Gönder`}
                      >
                        <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSendSingleEmail(student)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                        title={`${student.fullName} için E-posta ile Gönder`}
                      >
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopyMessageTemplate}
            className="px-3.5 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-300 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedText ? 'Mesaj Kopyalandı ✓' : 'Mesaj Metnini Kopyala'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Vazgeç
            </button>

            {sendMode === 'bulk' && (
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={selectedStudentIds.length === 0 || isGeneratingPdf}
                  onClick={handleBulkWhatsApp}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                  title="PDF İndir ve WhatsApp ile Paylaş"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>PDF & WhatsApp ({selectedStudentIds.length})</span>
                </button>

                <button
                  type="button"
                  disabled={selectedStudentIds.length === 0 || isGeneratingPdf}
                  onClick={handleBulkEmail}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                  title="PDF İndir ve Toplu E-Posta Gönder"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>PDF & Toplu E-Posta ({selectedStudentIds.length})</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
