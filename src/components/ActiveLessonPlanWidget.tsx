import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  BookOpen,
  Calendar,
  Clock,
  Presentation,
  CheckCircle,
  Download,
  Play,
  FileSpreadsheet,
  Plus,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  X,
  Layers,
  Music,
  Eye,
  EyeOff
} from 'lucide-react';
import { LessonPlan, LessonPresentation, WeeklyScheduleSlot, PlanAttachment } from '../types';

interface ActiveLessonPlanWidgetProps {
  plans: LessonPlan[];
  presentations: LessonPresentation[];
  weeklySlots: WeeklyScheduleSlot[];
  todayDayName: string;
  onNavigateToPlans?: (subTab?: 'haftalik' | 'gunluk' | 'yillik' | 'sunumlar' | 'zumre') => void;
  onAddNewPlan?: (initialGrade?: string, type?: 'haftalik' | 'gunluk' | 'yillik') => void;
}

export const ActiveLessonPlanWidget: React.FC<ActiveLessonPlanWidgetProps> = ({
  plans,
  presentations,
  weeklySlots,
  todayDayName,
  onNavigateToPlans,
  onAddNewPlan
}) => {
  // Real-time clock ("HH:mm")
  const [currentTimeStr, setCurrentTimeStr] = useState<string>(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  });

  // Slot override ('auto' uses real-time clock, or slot id for instant testing)
  const [selectedSlotOverride, setSelectedSlotOverride] = useState<string>('auto');

  // Manual class picker when outside lesson hours
  const [selectedClassOverride, setSelectedClassOverride] = useState<string>('auto');

  // Widget user state: 'visible', 'collapsed' (minimal 1-line bar), or 'hidden'
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('music_active_plan_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [isHidden, setIsHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('music_active_plan_hidden') === 'true';
    } catch {
      return false;
    }
  });

  // Detailed learning outcomes & activities accordion toggle
  const [showDetails, setShowDetails] = useState<boolean>(false);

  // In-widget Presentation Slides Preview Modal
  const [activePresentationModal, setActivePresentationModal] = useState<{
    title: string;
    grade: string;
    topic?: string;
    fileUrl: string;
    fileName: string;
    slides: { slideNumber: number; title: string; summary: string }[];
  } | null>(null);
  const [slideIndex, setSlideIndex] = useState<number>(0);

  // Update clock every 10 seconds
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setCurrentTimeStr(`${hh}:${mm}`);
    };

    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('music_active_plan_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleHidden = () => {
    setIsHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('music_active_plan_hidden', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Today's schedule slots
  const todaySlots = useMemo(() => {
    return weeklySlots
      .filter((s) => s.day === todayDayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [weeklySlots, todayDayName]);

  // Real-time active slot according to clock
  const realTimeActiveSlot = useMemo(() => {
    return (
      todaySlots.find((slot) => {
        return currentTimeStr >= slot.startTime && currentTimeStr <= slot.endTime;
      }) || null
    );
  }, [todaySlots, currentTimeStr]);

  // Current active slot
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

  // Effective target class name
  const effectiveClassName = useMemo(() => {
    if (activeSlot) {
      return activeSlot.classNameOrGrade;
    }
    if (selectedClassOverride !== 'auto') {
      return selectedClassOverride;
    }
    if (nextUpcomingSlot) {
      return nextUpcomingSlot.classNameOrGrade;
    }
    return null;
  }, [activeSlot, selectedClassOverride, nextUpcomingSlot]);

  // Grade matching helper
  const isGradeMatch = (planGrade?: string, target?: string | null): boolean => {
    if (!planGrade || !target) return false;
    const cleanPlan = planGrade.trim().toLowerCase().replace(/[\s\-_/.]/g, '');
    const cleanTarget = target.trim().toLowerCase().replace(/[\s\-_/.]/g, '');
    if (cleanPlan === cleanTarget) return true;
    if (cleanPlan.includes(cleanTarget) || cleanTarget.includes(cleanPlan)) return true;

    const numPlan = planGrade.match(/\d+/)?.[0];
    const numTarget = target.match(/\d+/)?.[0];
    if (numPlan && numTarget && numPlan === numTarget) {
      if (planGrade.includes('Sınıf') || planGrade.length <= 3) return true;
    }

    if (
      (cleanPlan.includes('oncesi') || cleanPlan.includes('anaokul')) &&
      (cleanTarget.includes('oncesi') || cleanTarget.includes('anaokul'))
    ) {
      return true;
    }

    return false;
  };

  // Find matching plan for effective class (Preferring Weekly > Daily > Annual)
  const activePlan = useMemo(() => {
    if (!effectiveClassName) return null;

    const weeklyPlan = plans.find(
      (p) => p.type === 'haftalik' && isGradeMatch(p.grade, effectiveClassName)
    );
    if (weeklyPlan) return weeklyPlan;

    const dailyPlan = plans.find(
      (p) => p.type === 'gunluk' && isGradeMatch(p.grade, effectiveClassName)
    );
    if (dailyPlan) return dailyPlan;

    const annualPlan = plans.find(
      (p) => p.type === 'yillik' && isGradeMatch(p.grade, effectiveClassName)
    );
    if (annualPlan) return annualPlan;

    return plans.find((p) => isGradeMatch(p.grade, effectiveClassName)) || null;
  }, [plans, effectiveClassName]);

  // Matching presentation
  const matchingPresentation = useMemo(() => {
    if (!effectiveClassName) return null;
    return (
      presentations.find((pres) => isGradeMatch(pres.grade, effectiveClassName)) || null
    );
  }, [presentations, effectiveClassName]);

  // Helper for downloading file
  const handleDownloadAttachment = (att: PlanAttachment) => {
    if (att.fileUrl && att.fileUrl.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = att.fileUrl;
      a.download = att.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (att.fileUrl && att.fileUrl !== '#') {
      window.open(att.fileUrl, '_blank');
    } else {
      const blob = new Blob(
        [
          `Müzik Dersi Belgesi: ${att.fileName}\nSınıf: ${effectiveClassName}\nTarih: ${att.uploadedAt || new Date().toISOString().split('T')[0]}`
        ],
        { type: 'text/plain;charset=utf-8' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = att.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Launch slide preview
  const launchPresentationViewer = (
    fileName: string,
    fileUrl: string,
    title: string,
    grade: string,
    topic?: string
  ) => {
    const slides = [
      {
        slideNumber: 1,
        title: title || 'Müzik Dersi Sunumu',
        summary: `${grade} - Ders Kazanımları, Giriş ve Hedefler`
      },
      {
        slideNumber: 2,
        title: topic || 'Konu Anlatımı & Akıllı Tahta Görselleri',
        summary: 'Müziksel kavramlar, nota portesinin incelenmesi ve ses örnekleri'
      },
      {
        slideNumber: 3,
        title: 'İnteraktif Ritm & Şarkı Uygulaması',
        summary: 'Öğrencilerle birlikte icra edilen çalgı ve beden perküsyonu etüdü'
      },
      {
        slideNumber: 4,
        title: 'Ölçme & Değerlendirme / Kapanış',
        summary: 'Ders sonu soru-cevap, bireysel ritm kontrolü ve özet'
      }
    ];

    setActivePresentationModal({
      title,
      grade,
      topic,
      fileUrl,
      fileName,
      slides
    });
    setSlideIndex(0);
  };

  // If user opted to completely hide it: show only a tiny discreet toggle button
  if (isHidden) {
    return (
      <div className="flex items-center justify-between px-3 py-2 bg-slate-100/70 hover:bg-slate-100 rounded-xl border border-dashed border-slate-300 transition-colors text-xs text-slate-500">
        <span className="flex items-center gap-1.5 font-medium">
          <BookOpen className="w-3.5 h-3.5 text-slate-400" />
          <span>Canlı Ders Planı Modülü Gizlendi</span>
        </span>
        <button
          type="button"
          onClick={toggleHidden}
          className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer hover:underline text-[11px]"
        >
          <Eye className="w-3 h-3" />
          <span>Görünümü Aç</span>
        </button>
      </div>
    );
  }

  // Combined attachment items
  const allAttachments = activePlan?.attachments || [];
  const hasPresentationAttachment =
    allAttachments.some((a) => a.fileType === 'ppt' || a.fileType === 'pptx') ||
    !!matchingPresentation;

  return (
    <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-2xs space-y-2.5 transition-all text-slate-800">
      {/* Sleek, Polite Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs ${
              activeSlot
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
          </div>

          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black text-slate-800 tracking-tight">
              CANLI DERS PLANI
            </span>

            {activeSlot ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                {activeSlot.classNameOrGrade}
              </span>
            ) : effectiveClassName ? (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                {effectiveClassName}
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-500">
                Ders Dışı
              </span>
            )}
          </div>
        </div>

        {/* Header Quick Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Slot preview selector (discreet) */}
          <select
            value={selectedSlotOverride}
            onChange={(e) => setSelectedSlotOverride(e.target.value)}
            className="text-[10px] font-semibold px-1.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Ders seç / Canlı saat"
          >
            <option value="auto">⏱️ Canlı ({currentTimeStr})</option>
            {weeklySlots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.classNameOrGrade} ({slot.day.slice(0, 3)} {slot.startTime})
              </option>
            ))}
          </select>

          {/* Minimize / Expand Toggle */}
          <button
            type="button"
            onClick={toggleCollapsed}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            title={isCollapsed ? 'Genişlet' : 'Kibarca Küçült'}
          >
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          {/* Hide/Dismiss Button */}
          <button
            type="button"
            onClick={toggleHidden}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
            title="Bu modülü gizle (kaldır)"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* BODY: IF NOT MINIMIZED */}
      {!isCollapsed && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          {effectiveClassName && activePlan ? (
            /* CASE 1: MATCHING PLAN FOUND - COMPACT & REFINED */
            <div className="space-y-2">
              {/* Clean Summary Row */}
              <div className="flex items-start justify-between gap-2 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/80">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 leading-tight">
                      {activePlan.title}
                    </span>
                    {activePlan.weekNumber && (
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {activePlan.weekNumber}. Hafta
                      </span>
                    )}
                  </div>
                  {activePlan.unitName && (
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">
                      <span className="text-slate-400">Ünite:</span> {activePlan.unitName}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateToPlans && onNavigateToPlans('haftalik')}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline shrink-0 flex items-center gap-0.5 pt-0.5"
                  title="Tüm planları incele"
                >
                  <span>Planlar</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {/* REFINED ATTACHMENT CHIPS (Word, Excel, PDF, PPT) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-0.5">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3 text-slate-400" />
                    <span>Ekli Dosyalar & Slayt:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddNewPlan && onAddNewPlan(effectiveClassName, 'haftalik')}
                    className="text-[10px] text-indigo-600 hover:underline font-bold flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Dosya Ekle</span>
                  </button>
                </div>

                {/* Horizontal compact chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {allAttachments.map((att) => {
                    const isPpt = att.fileType === 'ppt' || att.fileType === 'pptx';
                    const isWord = att.fileType === 'word';
                    const isExcel = att.fileType === 'excel';
                    const isPdf = att.fileType === 'pdf';

                    if (isPpt) {
                      return (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() =>
                            launchPresentationViewer(
                              att.fileName,
                              att.fileUrl,
                              activePlan.title,
                              effectiveClassName,
                              activePlan.unitName
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 transition-colors shadow-2xs cursor-pointer"
                          title="Akıllı Tahtada Slaytı Başlat"
                        >
                          <Presentation className="w-3.5 h-3.5 text-orange-600" />
                          <span className="max-w-[130px] truncate">{att.fileName}</span>
                          <Play className="w-2.5 h-2.5 fill-current text-orange-600 ml-0.5" />
                        </button>
                      );
                    }

                    return (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => handleDownloadAttachment(att)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors shadow-2xs cursor-pointer ${
                          isWord
                            ? 'bg-blue-50/80 hover:bg-blue-100 text-blue-800 border-blue-200'
                            : isExcel
                            ? 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50/80 hover:bg-rose-100 text-rose-800 border-rose-200'
                        }`}
                        title={`${att.fileName} (${att.fileSize || 'İndir'})`}
                      >
                        {isWord ? (
                          <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        ) : isExcel ? (
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        )}
                        <span className="max-w-[120px] truncate">{att.fileName}</span>
                        <Download className="w-3 h-3 text-slate-400 ml-0.5 shrink-0" />
                      </button>
                    );
                  })}

                  {/* Linked Presentation if available */}
                  {matchingPresentation &&
                    !allAttachments.some((a) =>
                      a.fileName.includes(matchingPresentation.fileName)
                    ) && (
                      <button
                        type="button"
                        onClick={() =>
                          launchPresentationViewer(
                            matchingPresentation.fileName,
                            matchingPresentation.fileUrl,
                            matchingPresentation.title,
                            matchingPresentation.grade,
                            matchingPresentation.topic
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 transition-colors shadow-2xs cursor-pointer"
                        title="Akıllı Tahtada Slaytı Başlat"
                      >
                        <Presentation className="w-3.5 h-3.5 text-orange-600" />
                        <span className="max-w-[140px] truncate">
                          {matchingPresentation.title}
                        </span>
                        <Play className="w-2.5 h-2.5 fill-current text-orange-600 ml-0.5" />
                      </button>
                    )}

                  {allAttachments.length === 0 && !matchingPresentation && (
                    <span className="text-[11px] text-slate-400 italic">
                      Henüz ekli dosya yok.
                    </span>
                  )}
                </div>
              </div>

              {/* COLLAPSIBLE ACCORDION FOR LESSON OUTCOMES & PROCESS (Kibar & Minimal) */}
              <div className="pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDetails(!showDetails)}
                  className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-500 hover:text-indigo-600 py-1 cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-1">
                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                    <span>Ders Kazanımları ve Akışı</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] text-indigo-600 font-bold">
                    {showDetails ? 'Gizle' : 'Göster'}
                    {showDetails ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </span>
                </button>

                {showDetails && (
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-50 text-[11px] space-y-2 border border-slate-200/70">
                    {/* Outcomes */}
                    {activePlan.learningOutcomes && activePlan.learningOutcomes.length > 0 && (
                      <div>
                        <span className="font-bold text-slate-700 block mb-1">
                          Hedef & Kazanımlar:
                        </span>
                        <ul className="space-y-0.5 pl-2 text-slate-600">
                          {activePlan.learningOutcomes.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-emerald-600 font-bold">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Activities */}
                    {activePlan.activities && activePlan.activities.length > 0 && (
                      <div className="pt-1 border-t border-slate-200/60">
                        <span className="font-bold text-slate-700 block mb-1">
                          Ders İçi Akış:
                        </span>
                        <ol className="space-y-0.5 pl-2 text-slate-600">
                          {activePlan.activities.map((act, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-indigo-600 font-semibold">{idx + 1}.</span>
                              <span>{act}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Songs / Instruments */}
                    {(activePlan.songsAndPieces?.length || activePlan.instrumentsUsed?.length) ? (
                      <div className="pt-1 border-t border-slate-200/60 flex flex-wrap gap-1">
                        {activePlan.songsAndPieces?.map((s, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px]"
                          >
                            🎼 {s}
                          </span>
                        ))}
                        {activePlan.instrumentsUsed?.map((inst, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200 text-[10px]"
                          >
                            🎸 {inst}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          ) : effectiveClassName ? (
            /* CASE 2: ACTIVE CLASS BUT NO PLAN YET - GENTLE & COMPACT */
            <div className="p-2.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 font-medium">
                <span className="font-bold text-slate-800">{effectiveClassName}</span> için henüz plan eklenmemiş.
              </span>
              <button
                type="button"
                onClick={() => onAddNewPlan && onAddNewPlan(effectiveClassName, 'haftalik')}
                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg shadow-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Plan Ekle</span>
              </button>
            </div>
          ) : (
            /* CASE 3: OUTSIDE LESSON HOURS - DISCREET ONE-LINER */
            <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate text-[11px]">Ders saati dışındasınız.</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[10px] text-slate-400">Önizle:</span>
                <select
                  value={selectedClassOverride}
                  onChange={(e) => setSelectedClassOverride(e.target.value)}
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md border border-slate-200 bg-white text-slate-700 cursor-pointer"
                >
                  <option value="auto">Sınıf Seç</option>
                  {['5-A', '6-A', '7-A', 'Okul Öncesi - A'].map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FULLSCREEN / SMART BOARD PRESENTATION SLIDESHOW MODAL */}
      {activePresentationModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-4xl text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
                  <Presentation className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-bold text-orange-400 uppercase tracking-wider block">
                    AKILLI TAHTA SUNUM MODU (POWERPOINT)
                  </span>
                  <h3 className="text-sm font-bold text-white truncate">
                    {activePresentationModal.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob(
                      [
                        `PowerPoint Sunumu: ${activePresentationModal.title}\nSınıf: ${activePresentationModal.grade}\n\nBu dosya akıllı tahtada sunulmak üzere hazırlanmıştır.`
                      ],
                      { type: 'application/vnd.ms-powerpoint' }
                    );
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = activePresentationModal.fileName || 'sunum.pptx';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-orange-400" />
                  <span className="hidden sm:inline">İndir</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePresentationModal(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Slide Projection Canvas */}
            <div className="flex-1 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/70 p-6 sm:p-12 flex flex-col justify-center items-center text-center relative overflow-hidden select-none min-h-[320px]">
              <div className="absolute top-4 left-6 text-xs font-mono font-bold text-orange-400/80">
                SLAYT {slideIndex + 1} / {activePresentationModal.slides.length}
              </div>

              <div className="max-w-2xl space-y-4">
                <span className="px-3 py-1 rounded-full text-xs font-black bg-orange-500/20 text-orange-300 border border-orange-400/30">
                  {activePresentationModal.grade} • {activePresentationModal.topic || 'Müzik Dersi'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
                  {activePresentationModal.slides[slideIndex].title}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 font-medium leading-relaxed max-w-xl mx-auto">
                  {activePresentationModal.slides[slideIndex].summary}
                </p>
              </div>
            </div>

            {/* Slide Navigation Bar */}
            <div className="px-5 py-3.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                disabled={slideIndex === 0}
                onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-xs font-bold text-white flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Önceki Slayt</span>
              </button>

              <div className="flex items-center gap-1.5">
                {activePresentationModal.slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIndex
                        ? 'w-6 bg-orange-500'
                        : 'bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                disabled={slideIndex === activePresentationModal.slides.length - 1}
                onClick={() =>
                  setSlideIndex((i) =>
                    Math.min(activePresentationModal.slides.length - 1, i + 1)
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:hover:bg-orange-600 text-xs font-bold text-white flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Sonraki Slayt</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
