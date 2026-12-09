import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Clock,
  Music,
  UserCheck,
  ChevronRight,
  Info,
  Calendar,
  Sparkles,
  ExternalLink,
  FileText
} from 'lucide-react';
import { Student, WeeklyScheduleSlot } from '../types';
import {
  exportActiveStudentsRepertoirePdf,
  exportLessonInstrumentRepertoirePdf,
  exportSingleStudentRepertoirePdf
} from '../utils/comprehensiveReportExport';

interface ActiveLessonStudentsWidgetProps {
  students: Student[];
  weeklySlots: WeeklyScheduleSlot[];
  todayDayName: string;
  onSelectStudent?: (student: Student) => void;
  onOpenAttendance?: (grade?: string) => void;
  onOpenRepertoireAnalysis?: () => void;
}

export const ActiveLessonStudentsWidget: React.FC<ActiveLessonStudentsWidgetProps> = ({
  students,
  weeklySlots,
  todayDayName,
  onSelectStudent,
  onOpenAttendance,
  onOpenRepertoireAnalysis
}) => {
  // Real-time clock ("HH:mm")
  const [currentTimeStr, setCurrentTimeStr] = useState<string>(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  });

  // Slot override ('auto' strictly uses real-time clock, or slot id for instant testing)
  const [selectedSlotOverride, setSelectedSlotOverride] = useState<string>('auto');

  // Hover state for student
  const [hoveredStudent, setHoveredStudent] = useState<Student | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update clock every 10 seconds
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setCurrentTimeStr(`${hh}:${mm}`);
    };

    const interval = setInterval(updateTime, 10000);
    return () => {
      clearInterval(interval);
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  // Today's schedule slots
  const todaySlots = useMemo(() => {
    return weeklySlots
      .filter((s) => s.day === todayDayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [weeklySlots, todayDayName]);

  // Real-time active slot according to the clock
  const realTimeActiveSlot = useMemo(() => {
    return todaySlots.find((slot) => {
      return currentTimeStr >= slot.startTime && currentTimeStr <= slot.endTime;
    }) || null;
  }, [todaySlots, currentTimeStr]);

  // Current active slot to show
  const activeSlot = useMemo(() => {
    if (selectedSlotOverride === 'auto') {
      return realTimeActiveSlot;
    }
    return weeklySlots.find((s) => s.id === selectedSlotOverride) || null;
  }, [selectedSlotOverride, realTimeActiveSlot, weeklySlots]);

  // Next upcoming slot
  const nextUpcomingSlot = useMemo(() => {
    return todaySlots.find((slot) => slot.startTime > currentTimeStr) || null;
  }, [todaySlots, currentTimeStr]);

  // Match student to slot's class or ensemble
  const isStudentInSlot = (student: Student, slot: WeeklyScheduleSlot): boolean => {
    const targetGrade = (slot.classNameOrGrade || '').trim().toLowerCase();
    const studentGrade = (student.grade || '').trim().toLowerCase();

    // Direct match (e.g. "5-a" === "5-a")
    if (targetGrade && studentGrade && targetGrade === studentGrade) {
      return true;
    }

    // Normalized match (e.g. "5-A" vs "5A" or "5/A")
    const cleanTarget = targetGrade.replace(/[\s\-_/.]/g, '');
    const cleanStudent = studentGrade.replace(/[\s\-_/.]/g, '');
    if (cleanTarget && cleanStudent && (cleanTarget === cleanStudent || cleanTarget.includes(cleanStudent))) {
      return true;
    }

    // Match if slot is an ensemble or club (e.g. Koro, Keman, Bateri, Gitar, Orkestra)
    if (slot.ensembleId && student.assignedEnsembleIds?.includes(slot.ensembleId)) {
      return true;
    }

    if (targetGrade.includes('koro') && student.assignedEnsembleIds?.includes('ens-koro')) return true;
    if (targetGrade.includes('keman') && student.assignedEnsembleIds?.includes('ens-keman')) return true;
    if (
      (targetGrade.includes('bateri') || targetGrade.includes('davul') || targetGrade.includes('ritm')) &&
      student.assignedEnsembleIds?.includes('ens-davul')
    ) {
      return true;
    }
    if (targetGrade.includes('gitar') && student.assignedEnsembleIds?.includes('ens-gitar')) return true;
    if (targetGrade.includes('orkestra') && student.assignedEnsembleIds?.includes('ens-orkestra')) return true;

    return false;
  };

  // Check if student has continuing instrument education
  const isContinuingInstrument = (student: Student): boolean => {
    if (!student.instrumentInfo?.playsInstrument) return false;
    const status = student.lessonStatus || student.instrumentInfo?.lessonStatus || 'Devam Ediyor';
    return status === 'Devam Ediyor';
  };

  // Students in this active lesson with active instrument training ("Devam Ediyor")
  const continuingStudentsInActiveLesson = useMemo(() => {
    if (!activeSlot) return [];
    return students.filter((s) => isStudentInSlot(s, activeSlot) && isContinuingInstrument(s));
  }, [activeSlot, students]);

  // All students in this active lesson who play an instrument
  const allInstrumentalistsInActiveLesson = useMemo(() => {
    if (!activeSlot) return [];
    return students.filter(
      (s) => isStudentInSlot(s, activeSlot) && Boolean(s.instrumentInfo?.playsInstrument)
    );
  }, [activeSlot, students]);

  // Remaining minutes in lesson
  const remainingMinutes = useMemo(() => {
    if (!activeSlot) return null;
    const [endH, endM] = activeSlot.endTime.split(':').map(Number);
    const [curH, curM] = currentTimeStr.split(':').map(Number);
    const endTotal = endH * 60 + endM;
    const curTotal = curH * 60 + curM;
    const diff = endTotal - curTotal;
    return diff > 0 ? diff : 0;
  }, [activeSlot, currentTimeStr]);

  const handleMouseEnterStudent = (student: Student) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredStudent(student);
  };

  const handleMouseLeaveStudent = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredStudent(null);
    }, 280);
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
      {/* Header with Title and Mode Switcher */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`p-2 rounded-2xl border transition-colors shrink-0 ${
              activeSlot
                ? 'bg-emerald-500/15 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            <Music className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs font-black tracking-wider uppercase text-slate-800">
                CANLI DERS ENSTRÜMAN TAKİBİ
              </h3>
              {activeSlot ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Ders Saati Aktif
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  Ders Dışı
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 font-medium">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>{currentTimeStr}</span>
              <span>•</span>
              <span>{todayDayName}</span>
            </p>
          </div>
        </div>

        {/* Live System Clock or Manual Preview Selector and Attendance Button */}
        <div className="shrink-0 flex items-center gap-1.5 flex-wrap">
          <select
            value={selectedSlotOverride}
            onChange={(e) => setSelectedSlotOverride(e.target.value)}
            className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            title="Ders saatini gerçek zamanlı takip edebilir veya istediğiniz sınıfı önizleyebilirsiniz"
          >
            <option value="auto">⏱️ Canlı Saat (Otomatik)</option>
            {weeklySlots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                Önizle: {slot.classNameOrGrade} ({slot.day} {slot.startTime})
              </option>
            ))}
          </select>

          {onOpenAttendance && (
            <button
              type="button"
              onClick={() => onOpenAttendance(activeSlot?.classNameOrGrade)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
              title="Bu sınıfın ders yoklamasını al ve öğretilen şarkı notasını (PDF/PNG/JPEG) ekle"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Ders Yoklaması</span>
            </button>
          )}

          {onOpenRepertoireAnalysis && (
            <button
              type="button"
              onClick={onOpenRepertoireAnalysis}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0"
              title="Aynı eseri kaç kişi çalabiliyor? Enstrüman, etüt ve kulüp ödevlerini filtrele"
            >
              <Music className="w-3.5 h-3.5 text-indigo-600" />
              <span>Eser Analizi</span>
            </button>
          )}
        </div>
      </div>

      {/* CASE 1: ACTIVE LESSON IN PROGRESS */}
      {activeSlot ? (
        <div className="space-y-3.5">
          {/* Active Lesson Header Banner */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/60 to-emerald-50/30 border border-emerald-200/90 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black text-emerald-950 uppercase tracking-tight">
                  {activeSlot.classNameOrGrade}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white text-emerald-800 border border-emerald-300 shadow-2xs">
                  {activeSlot.startTime} - {activeSlot.endTime}
                </span>
                {selectedSlotOverride !== 'auto' && (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-md border border-amber-300">
                    Önizleme Modu
                  </span>
                )}
                {onOpenAttendance && (
                  <button
                    type="button"
                    onClick={() => onOpenAttendance(activeSlot.classNameOrGrade)}
                    className="px-2 py-0.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                  >
                    <span>✓ Yoklama Al</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-emerald-800 font-semibold truncate mt-0.5">
                {activeSlot.subject || 'Müzik Dersi'}
              </p>
              <p className="text-[10px] text-emerald-700/80 mt-0.5 flex items-center gap-1">
                <span>📍</span>
                <span>{activeSlot.classroom || 'Müzik Atölyesi'}</span>
              </p>
            </div>

            {remainingMinutes !== null && remainingMinutes > 0 && selectedSlotOverride === 'auto' && (
              <div className="px-2.5 py-1 rounded-xl bg-white border border-emerald-200 shadow-2xs text-center shrink-0">
                <span className="block text-[9px] font-bold text-slate-400 uppercase">Kalan Süre</span>
                <span className="text-xs font-black text-emerald-700 font-mono">
                  {remainingMinutes} dk
                </span>
              </div>
            )}
          </div>

          {/* Subtitle & Student Count & Quick Export */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs px-0.5 gap-2">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Enstrüman Eğitimi "Devam Ediyor" Olanlar</span>
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Sadece bu derste enstrüman eğitimi DEVAM EDENLERİN eserler raporu */}
              <button
                type="button"
                onClick={() =>
                  exportActiveStudentsRepertoirePdf(
                    continuingStudentsInActiveLesson,
                    activeSlot.classNameOrGrade || 'Aktif Ders'
                  )
                }
                className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
                title="Sadece bu derste enstrüman eğitimi 'Devam Eden' öğrencilerin çaldıkları eserlerin PDF raporunu indir"
              >
                <FileText className="w-3 h-3 text-emerald-600" />
                <span>Eserler Raporu (PDF)</span>
              </button>

              {/* O derste enstrüman çalan tüm öğrencilerin ve eserlerinin raporu */}
              <button
                type="button"
                onClick={() =>
                  exportLessonInstrumentRepertoirePdf(
                    activeSlot,
                    allInstrumentalistsInActiveLesson
                  )
                }
                className="px-2.5 py-1 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
                title="Bu derste enstrüman çalan tüm öğrencilerin (devam eden, ara veren vb.) ve çaldıkları eserlerin dökümünü PDF olarak indir"
              >
                <Music className="w-3 h-3 text-teal-600" />
                <span>O Dersin Tüm Eserleri (PDF)</span>
              </button>

              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                {continuingStudentsInActiveLesson.length} Öğrenci
              </span>
            </div>
          </div>

          {/* Student Cards: "sadece fotoğrafı adı soyadı olsun" */}
          {continuingStudentsInActiveLesson.length > 0 ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {continuingStudentsInActiveLesson.map((student) => {
                  const isHovered = hoveredStudent?.id === student.id;

                  return (
                    <div
                      key={student.id}
                      onMouseEnter={() => handleMouseEnterStudent(student)}
                      onMouseLeave={handleMouseLeaveStudent}
                      onClick={() => onSelectStudent && onSelectStudent(student)}
                      className={`relative flex flex-col items-center p-3 rounded-2xl border transition-all cursor-pointer select-none text-center ${
                        isHovered
                          ? 'bg-emerald-50/90 border-emerald-400 shadow-md ring-2 ring-emerald-400/20 scale-[1.02]'
                          : 'bg-slate-50/70 hover:bg-white border-slate-200 shadow-2xs hover:border-emerald-300'
                      }`}
                      title="Enstrüman detaylarını görmek için farenizi üzerinde tutun, tam profili açmak için tıklayın"
                    >
                      {/* Photo + Green Continuation Pulse Dot */}
                      <div className="relative">
                        <img
                          src={student.photoUrl}
                          alt={student.fullName}
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs"
                        />
                        <span
                          className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white ring-2 ring-emerald-500/30"
                          title="Enstrüman Eğitimi Devam Ediyor"
                        />
                      </div>

                      {/* Only Full Name (Adı Soyadı) */}
                      <p className="mt-2 text-xs font-bold text-slate-800 line-clamp-2 leading-tight">
                        {student.fullName}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Hover Popover: "üstüne mouse tuttugumda enstrüman çaldığı bilgileri görebileyim" */}
              {hoveredStudent && hoveredStudent.instrumentInfo && (
                <div
                  onMouseEnter={() => {
                    if (hoverTimeoutRef.current) {
                      clearTimeout(hoverTimeoutRef.current);
                      hoverTimeoutRef.current = null;
                    }
                  }}
                  onMouseLeave={handleMouseLeaveStudent}
                  className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-xl transition-all animate-in fade-in zoom-in-95 duration-150 space-y-3"
                >
                  {/* Top Bar of Hover Card */}
                  <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                    <img
                      src={hoveredStudent.photoUrl}
                      alt={hoveredStudent.fullName}
                      className="w-12 h-12 rounded-2xl object-cover border-2 border-emerald-400 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-black text-white truncate">
                          {hoveredStudent.fullName}
                        </h4>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
                          ● Devam Ediyor
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {hoveredStudent.grade} Sınıfı • No: #{hoveredStudent.studentNumber}
                      </p>
                    </div>
                  </div>

                  {/* Instrument & Teacher Details */}
                  <div className="space-y-2 text-xs">
                    {/* Primary Instrument Banner */}
                    <div className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                          Çaldığı Enstrüman
                        </span>
                        <p className="text-xs font-bold text-white mt-0.5 flex items-center gap-1.5">
                          <Music className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{hoveredStudent.instrumentInfo.instrumentName || 'Enstrüman'}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Seviye & Deneyim</span>
                        <span className="text-[11px] font-bold text-slate-200">
                          {hoveredStudent.instrumentInfo.level || 'Orta'} (
                          {hoveredStudent.instrumentInfo.experienceYears || 1} Yıl)
                        </span>
                      </div>
                    </div>

                    {/* Teacher & School */}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                        <span className="text-[10px] text-slate-400 block">Eğitmen / Hoca:</span>
                        <span className="font-semibold text-slate-200 truncate block mt-0.5">
                          {hoveredStudent.instrumentInfo.instructorName || 'Özel Eğitmen'}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                        <span className="text-[10px] text-slate-400 block">Eğitim Kurumu:</span>
                        <span className="font-semibold text-slate-200 truncate block mt-0.5">
                          {hoveredStudent.instrumentInfo.institution || 'Müzik Kursu / Okul'}
                        </span>
                      </div>
                    </div>

                    {/* Ownership & Repertoire */}
                    <div className="flex items-center justify-between text-[11px] px-1 text-slate-300">
                      <span className="flex items-center gap-1">
                        <span>🎸</span>
                        <span>
                          {hoveredStudent.instrumentInfo.hasOwnInstrument
                            ? 'Kendi enstrümanı mevcut'
                            : 'Okul atölye çalgısını kullanıyor'}
                        </span>
                      </span>

                      {hoveredStudent.instrumentInfo.repertoireSongs &&
                        hoveredStudent.instrumentInfo.repertoireSongs.length > 0 && (
                          <span className="text-amber-300 font-medium">
                            🎼 {hoveredStudent.instrumentInfo.repertoireSongs.length} Eser Repertuvarda
                          </span>
                        )}
                    </div>

                    {/* Assigned Clubs / Ensembles */}
                    {hoveredStudent.assignedEnsembleIds && hoveredStudent.assignedEnsembleIds.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                        <span className="text-[10px] text-slate-400 block font-semibold">
                          Kayıtlı Olduğu Kulüpler & Topluluklar ({hoveredStudent.assignedEnsembleIds.length}):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {hoveredStudent.assignedEnsembleIds.map((id) => {
                            const name = id === 'ens-koro' ? 'Okul Korosu'
                              : id === 'ens-orkestra' ? 'Çoksesli Orkestra'
                              : id === 'ens-keman' ? 'Keman Grubu'
                              : id === 'ens-gitar' ? 'Gitar Topluluğu'
                              : id === 'ens-davul' ? 'Ritm & Perküsyon'
                              : id.replace(/^ens-/, '');
                            return (
                              <span
                                key={id}
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30"
                              >
                                {name}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Teacher's Notes */}
                    {hoveredStudent.instrumentInfo.notes && (
                      <div className="p-2.5 rounded-xl bg-slate-800/95 border border-slate-700 text-[11px] text-slate-300 italic">
                        "{hoveredStudent.instrumentInfo.notes}"
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          exportSingleStudentRepertoirePdf(hoveredStudent);
                        }}
                        className="py-1.5 px-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        title="Bu öğrencinin çaldığı eserler raporunu PDF olarak indir"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Eserler Raporu (PDF)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectStudent && onSelectStudent(hoveredStudent)}
                        className="py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <span>Profili Aç</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-5 px-4 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-1">
              <Info className="w-4 h-4 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                Bu sınıfta şu anda enstrüman eğitimi "Devam Ediyor" olan öğrenci bulunmuyor.
              </p>
              <p className="text-[11px] text-slate-500">
                Öğrenci profilinden enstrüman eğitim durumunu "Devam Ediyor" olarak güncelleyebilirsiniz.
              </p>
            </div>
          )}
        </div>
      ) : (
        /* CASE 2: LESSON FINISHED OR OUTSIDE LESSON HOURS ("ders bitince kalksın...") */
        <div className="py-6 px-4 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-800">Şu anda aktif bir ders saati bulunmuyor.</p>
            <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Ders saatiniz geldiğinde, o sınıfta enstrüman eğitimi devam eden öğrenciler fotoğrafları ve adlarıyla
              burada otomatik olarak listelenir. Ders bittiğinde otomatik olarak kalkar.
            </p>
          </div>

          {nextUpcomingSlot ? (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200/80 text-left flex items-center justify-between gap-2 max-w-xs mx-auto">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                  Bir Sonraki Ders
                </span>
                <p className="text-xs font-bold text-blue-950 truncate">
                  {nextUpcomingSlot.classNameOrGrade} • {nextUpcomingSlot.subject}
                </p>
              </div>
              <span className="px-2 py-1 rounded-lg text-xs font-mono font-bold bg-white text-blue-800 border border-blue-200 shadow-2xs shrink-0">
                {nextUpcomingSlot.startTime}
              </span>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 font-medium">
              Bugün için planlanan başka bir ders saati bulunmuyor.
            </p>
          )}

          {/* Quick Direct Actions Outside Lesson Hours */}
          <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
            {onOpenAttendance && (
              <button
                type="button"
                onClick={() => onOpenAttendance(nextUpcomingSlot?.classNameOrGrade)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                title="Ders yoklaması al ve öğretilen şarkı notasını ekle"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Ders Yoklaması & Şarkı</span>
              </button>
            )}

            {onOpenRepertoireAnalysis && (
              <button
                type="button"
                onClick={onOpenRepertoireAnalysis}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                title="Aynı eseri kaç kişi çalabiliyor? Filtrele ve analiz et"
              >
                <Music className="w-3.5 h-3.5" />
                <span>Eser Analizi (Kaç Kişi Çalıyor?)</span>
              </button>
            )}
          </div>

          {/* Quick Simulation / Preview Buttons */}
          <div className="pt-2 border-t border-slate-200/60">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <span>Ders Saati Simülatörü & Hızlı Test</span>
              </span>
              {selectedSlotOverride !== 'auto' && (
                <button
                  type="button"
                  onClick={() => setSelectedSlotOverride('auto')}
                  className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition-colors cursor-pointer"
                >
                  ⏰ Canlı Saate Dön
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 max-h-24 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => setSelectedSlotOverride('auto')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer shadow-2xs border ${
                  selectedSlotOverride === 'auto'
                    ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500/20'
                    : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                }`}
                title="Şu anki gerçek saate göre otomatik algıla"
              >
                🔴 Canlı Saat ({currentTimeStr})
              </button>

              {weeklySlots.map((s) => {
                const isSelected = selectedSlotOverride === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSlotOverride(s.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer shadow-2xs border ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 ring-2 ring-emerald-500/20'
                        : 'bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border-slate-200 hover:border-emerald-300'
                    }`}
                    title={`${s.day} ${s.startTime}-${s.endTime}: ${s.classNameOrGrade} dersini simüle et`}
                  >
                    {s.classNameOrGrade} ({s.startTime} - {s.endTime})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
