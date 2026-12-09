import React, { useState, useMemo } from 'react';
import {
  X,
  Calendar,
  BookOpen,
  CheckCircle,
  Users,
  User,
  Music,
  Clock,
  Sparkles,
  FileCheck,
  Search,
  Sliders,
  Send,
  Copy
} from 'lucide-react';
import { ArchiveItem, Student, Ensemble, ArchiveHomeworkAssignment, ExtraWorkSession } from '../types';
import { isPngOrJpeg, formatEtudHomeworkMessage } from '../utils/archiveShareUtils';

interface ArchiveAssignHomeworkModalProps {
  item: ArchiveItem;
  students: Student[];
  ensembles?: Ensemble[];
  onClose: () => void;
  onSaveArchiveItem: (item: ArchiveItem) => void;
  onUpdateStudents?: (students: Student[]) => void;
  onSuccessNotification?: (msg: string) => void;
}

export const ArchiveAssignHomeworkModal: React.FC<ArchiveAssignHomeworkModalProps> = ({
  item,
  students,
  ensembles = [],
  onClose,
  onSaveArchiveItem,
  onUpdateStudents,
  onSuccessNotification
}) => {
  // Target type
  const [targetType, setTargetType] = useState<'ensemble' | 'grade' | 'students'>(
    item.ensembleId ? 'ensemble' : 'grade'
  );
  const [selectedEnsembleId, setSelectedEnsembleId] = useState<string>(
    item.ensembleId || (ensembles[0]?.id ?? '')
  );
  const [selectedGrade, setSelectedGrade] = useState<string>(
    item.targetGrade && item.targetGrade !== 'Tümü' ? item.targetGrade : '5-A'
  );
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [searchStudentQuery, setSearchStudentQuery] = useState<string>('');

  // Homework details
  const [homeworkTitle, setHomeworkTitle] = useState<string>(`[Ödev] ${item.title}`);
  
  // Default due date: 7 days from today
  const defaultDueDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  }, []);
  const [dueDate, setDueDate] = useState<string>(defaultDueDate);

  const [instructions, setInstructions] = useState<string>(
    `Lütfen ${item.title} eserini ders saatimize kadar metronom ve entonasyona dikkat ederek çalışınız.`
  );
  const [tempoOrMetronome, setTempoOrMetronome] = useState<string>('80 bpm, 4/4');

  // Grades available
  const gradeOptions = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.grade) set.add(s.grade);
    });
    return Array.from(set).sort();
  }, [students]);

  // Target students calculation based on selection
  const targetStudents = useMemo(() => {
    if (targetType === 'ensemble') {
      const ens = ensembles.find((e) => e.id === selectedEnsembleId);
      if (!ens) return [];
      return students.filter((s) =>
        (ens.studentIds || []).includes(s.id) || (s.assignedEnsembleIds || []).includes(ens.id)
      );
    }
    if (targetType === 'grade') {
      return students.filter((s) => s.grade === selectedGrade);
    }
    return students.filter((s) => selectedStudentIds.includes(s.id));
  }, [targetType, selectedEnsembleId, selectedGrade, selectedStudentIds, ensembles, students]);

  // Filtered students for individual check-boxes
  const filteredIndividualStudents = useMemo(() => {
    if (!searchStudentQuery.trim()) return students;
    const q = searchStudentQuery.toLowerCase();
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.grade?.toLowerCase().includes(q) ||
        s.studentNumber?.toLowerCase().includes(q)
    );
  }, [students, searchStudentQuery]);

  const handleToggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllIndividual = () => {
    if (selectedStudentIds.length === filteredIndividualStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredIndividualStudents.map((s) => s.id));
    }
  };

  // Submit Homework Assignment
  const handleAssignHomework = (e: React.FormEvent) => {
    e.preventDefault();

    if (targetStudents.length === 0) {
      alert('Lütfen ödevin atanacağı en az bir öğrenci belirleyin.');
      return;
    }

    const assignedIds = targetStudents.map((s) => s.id);

    // 1. Create ArchiveHomeworkAssignment record
    const targetEns = ensembles.find((e) => e.id === selectedEnsembleId);
    const newAssignment: ArchiveHomeworkAssignment = {
      id: `hw-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      archiveItemId: item.id,
      documentTitle: item.title,
      assignedDate: new Date().toISOString().split('T')[0],
      dueDate: dueDate,
      targetType: targetType,
      targetEnsembleId: targetType === 'ensemble' ? selectedEnsembleId : undefined,
      targetEnsembleName: targetType === 'ensemble' ? targetEns?.name : undefined,
      targetGrade: targetType === 'grade' ? selectedGrade : undefined,
      assignedStudentIds: assignedIds,
      instructions: instructions.trim(),
      status: 'Aktif',
      tempoOrMetronome: tempoOrMetronome.trim() || undefined
    };

    const existingAssignments = item.assignedHomework || [];
    const updatedItem: ArchiveItem = {
      ...item,
      assignedHomework: [newAssignment, ...existingAssignments]
    };

    onSaveArchiveItem(updatedItem);

    // 2. Also register into each student's ExtraWorkSession records
    if (onUpdateStudents) {
      const todayStr = new Date().toISOString().split('T')[0];
      const isImg = isPngOrJpeg(item);

      const updatedStudents = students.map((student) => {
        if (!assignedIds.includes(student.id)) return student;

        const newSession: ExtraWorkSession = {
          id: `work-hw-${Date.now()}-${student.id}`,
          date: todayStr,
          topic: homeworkTitle,
          durationMinutes: 30,
          contentNotes: `Ödev Açıklaması: ${instructions} (Metronom: ${tempoOrMetronome})`,
          outcome: `Ödev Atandı • Son Teslim: ${dueDate}`,
          nextGoals: 'Ders saatinde kontrol edilecek',
          attachmentName: item.fileName || item.title,
          attachmentUrl: item.fileUrl,
          attachmentType: isImg ? 'image' : 'pdf'
        };

        const existingExtra = student.extraWorkSessions || [];
        return {
          ...student,
          extraWorkSessions: [newSession, ...existingExtra]
        };
      });

      onUpdateStudents(updatedStudents);
    }

    if (onSuccessNotification) {
      onSuccessNotification(
        `"${homeworkTitle}" ödevi ${targetStudents.length} öğrenciye başarıyla atandı ve öğrenci karnelerine işlendi!`
      );
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                Nota & Belgeyi Ödev Olarak Ata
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

        {/* Form Body */}
        <form onSubmit={handleAssignHomework} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Document Banner */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50/50 border border-amber-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0">
                <Music className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
                  Kaynak Arşiv Belgesi
                </span>
                <p className="text-xs font-bold text-slate-900 truncate">
                  {item.title}
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-white text-amber-800 border border-amber-200 shadow-2xs shrink-0">
              {item.fileType.toUpperCase()}
            </span>
          </div>

          {/* Title & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ödev Başlığı:
              </label>
              <input
                type="text"
                required
                value={homeworkTitle}
                onChange={(e) => setHomeworkTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                Son Teslim / Kontrol Tarihi:
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none"
              />
            </div>
          </div>

          {/* Target Audience Tabs */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Ödevin Atanacağı Hedef Kitle:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTargetType('ensemble')}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  targetType === 'ensemble'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold ring-2 ring-emerald-400/20'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white font-medium'
                }`}
              >
                <Users className="w-4 h-4 text-emerald-600" />
                <span className="text-xs">Kulüp / Koro</span>
              </button>

              <button
                type="button"
                onClick={() => setTargetType('grade')}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  targetType === 'grade'
                    ? 'bg-blue-50 border-blue-400 text-blue-950 font-bold ring-2 ring-blue-400/20'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white font-medium'
                }`}
              >
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span className="text-xs">Sınıf / Şube</span>
              </button>

              <button
                type="button"
                onClick={() => setTargetType('students')}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  targetType === 'students'
                    ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold ring-2 ring-amber-400/20'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white font-medium'
                }`}
              >
                <User className="w-4 h-4 text-amber-600" />
                <span className="text-xs">Bireysel / Çoklu</span>
              </button>
            </div>
          </div>

          {/* Dynamic Target Selection */}
          {targetType === 'ensemble' && (
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
              <label className="block text-xs font-bold text-emerald-900">
                Hedef Kulüp veya Topluluk Seçin:
              </label>
              <select
                value={selectedEnsembleId}
                onChange={(e) => setSelectedEnsembleId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white text-xs font-bold text-slate-800 outline-none"
              >
                {ensembles.map((ens) => (
                  <option key={ens.id} value={ens.id}>
                    {ens.name} ({ens.studentIds?.length || 0} Üye)
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-emerald-700">
                Seçilen topluluğun tüm üyelerine ({targetStudents.length} öğrenci) bu ödev atanacaktır.
              </p>
            </div>
          )}

          {targetType === 'grade' && (
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
              <label className="block text-xs font-bold text-blue-900">
                Hedef Sınıf / Şube Seçin:
              </label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-300 bg-white text-xs font-bold text-slate-800 outline-none"
              >
                {gradeOptions.map((g) => (
                  <option key={g} value={g}>
                    {g} Sınıfı
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-blue-700">
                Bu sınıftaki tüm öğrencilere ({targetStudents.length} öğrenci) ödev karnelerine işlenecektir.
              </p>
            </div>
          )}

          {targetType === 'students' && (
            <div className="space-y-2.5 p-4 rounded-2xl bg-amber-50/40 border border-amber-200">
              <div className="flex items-center justify-between gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Öğrenci ara..."
                    value={searchStudentQuery}
                    onChange={(e) => setSearchStudentQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSelectAllIndividual}
                  className="text-xs font-bold text-amber-700 hover:text-amber-800 whitespace-nowrap cursor-pointer"
                >
                  {selectedStudentIds.length === filteredIndividualStudents.length
                    ? 'Seçimi Bırak'
                    : 'Tümünü Seç'}
                </button>
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                {filteredIndividualStudents.map((s) => {
                  const isChecked = selectedStudentIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="p-2.5 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleStudent(s.id)}
                          className="rounded text-amber-600 cursor-pointer"
                        />
                        <img
                          src={s.photoUrl}
                          alt={s.fullName}
                          className="w-7 h-7 rounded-lg object-cover"
                        />
                        <span className="font-bold text-slate-800 truncate">{s.fullName}</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                        {s.grade}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Instructions & Tempo */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ödev Talimatı & Çalışma Açıklaması:
              </label>
              <textarea
                rows={3}
                required
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Örn: 1. ve 16. ölçüler arası solfej ve arşe çalışılacak, ikinci partisyon ezberlenecek..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-600" />
                Hedef Tempo & Metronom / Not (Opsiyonel):
              </label>
              <input
                type="text"
                value={tempoOrMetronome}
                onChange={(e) => setTempoOrMetronome(e.target.value)}
                placeholder="Örn: 80 bpm, 4/4 veya Andante"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:border-amber-500 outline-none"
              />
            </div>
          </div>

          {/* Standardized WhatsApp & Homework Message Preview */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/90 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-amber-950 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-amber-600" />
                <span>Standart Etüt & Ödev Bildirim Şablonu:</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const sampleStudent = targetStudents[0]?.fullName || 'Öğrenci Adı';
                  const text = formatEtudHomeworkMessage({
                    categoryTitle: item.instrument ? `${item.instrument} Etüd` : item.category || 'Müzik Etüd',
                    studentName: sampleStudent,
                    pieceTitle: homeworkTitle || item.title,
                    rehearsalDate: dueDate,
                    fileName: item.fileName || `${item.title}.pdf`,
                    teacherInstruction: instructions
                  });
                  navigator.clipboard.writeText(text);
                  if (onSuccessNotification) onSuccessNotification('Standart ödev mesajı panoya kopyalandı ✓');
                }}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-300 flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
              >
                <Copy className="w-3 h-3 text-amber-700" />
                <span>Şablonu Kopyala</span>
              </button>
            </div>

            <pre className="p-3 rounded-xl bg-white border border-amber-200 text-[11px] font-mono text-slate-800 whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
              {formatEtudHomeworkMessage({
                categoryTitle: item.instrument ? `${item.instrument} Etüd` : item.category || 'Müzik Etüd',
                studentName: targetStudents[0]?.fullName || 'Öğrenci Adı',
                pieceTitle: homeworkTitle || item.title,
                rehearsalDate: dueDate,
                fileName: item.fileName || `${item.title}.pdf`,
                teacherInstruction: instructions
              })}
            </pre>
          </div>

          {/* Total recipients badge */}
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
            <span className="font-semibold">Toplam Ödev Atanacak Öğrenci Sayısı:</span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-black">
              {targetStudents.length} Öğrenci
            </span>
          </div>

          {/* Submit buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Vazgeç
            </button>

            {targetStudents.length === 1 && (
              <button
                type="button"
                onClick={(e) => {
                  handleAssignHomework(e);
                  const st = targetStudents[0];
                  const phone = st.parentInfo?.motherPhone || st.parentInfo?.fatherPhone || st.studentPhone || '';
                  const text = formatEtudHomeworkMessage({
                    categoryTitle: item.instrument ? `${item.instrument} Etüd` : item.category || 'Müzik Etüd',
                    studentName: st.fullName,
                    pieceTitle: homeworkTitle || item.title,
                    rehearsalDate: dueDate,
                    fileName: item.fileName || `${item.title}.pdf`,
                    teacherInstruction: instructions
                  });
                  const cleanPhone = phone.replace(/[^0-9]/g, '');
                  const waUrl = cleanPhone
                    ? `https://api.whatsapp.com/send?phone=${cleanPhone.startsWith('90') ? cleanPhone : '90' + cleanPhone}&text=${encodeURIComponent(text)}`
                    : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
                  window.open(waUrl, '_blank');
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ödevi Ata & WhatsApp Mesajını Aç</span>
              </button>
            )}

            <button
              type="submit"
              disabled={targetStudents.length === 0}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <FileCheck className="w-4 h-4" />
              <span>Ödevi Başarıyla Ata ({targetStudents.length} Öğrenci)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
