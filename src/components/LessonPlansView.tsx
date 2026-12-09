import React, { useState } from 'react';
import {
  LessonPlan,
  DepartmentMinutes,
  LessonPresentation,
  PlanAttachment
} from '../types';
import {
  FileText,
  Plus,
  Calendar,
  BookOpen,
  Printer,
  Sparkles,
  Edit,
  Trash2,
  CheckCircle,
  Users,
  Award,
  X,
  Presentation,
  Download,
  Eye,
  FileSpreadsheet,
  Upload,
  Play,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Paperclip,
  Clock,
  Layers,
  Search,
  Filter,
  MessageCircle,
  ShieldCheck,
  Building,
  Phone,
  Send
} from 'lucide-react';
import { GRADE_LEVELS, sortGradeList } from '../utils/gradeUtils';
import { AiLessonPlanModal } from './AiLessonPlanModal';
import { AiZumreModal } from './AiZumreModal';
import { ZumrePrintModal } from './ZumrePrintModal';

interface LessonPlansViewProps {
  plans: LessonPlan[];
  minutes: DepartmentMinutes[];
  presentations: LessonPresentation[];
  initialSubTab?: 'haftalik' | 'gunluk' | 'yillik' | 'sunumlar' | 'zumre';
  initialAddPlanGrade?: string;
  onSavePlan: (plan: LessonPlan) => void;
  onDeletePlan: (planId: string) => void;
  onSaveMinutes: (minutes: DepartmentMinutes) => void;
  onDeleteMinutes: (minutesId: string) => void;
  onSavePresentation: (presentation: LessonPresentation) => void;
  onDeletePresentation: (presentationId: string) => void;
  onShowNotification?: (msg: string) => void;
}

export const LessonPlansView: React.FC<LessonPlansViewProps> = ({
  plans,
  minutes,
  presentations,
  initialSubTab = 'haftalik',
  initialAddPlanGrade,
  onSavePlan,
  onDeletePlan,
  onSaveMinutes,
  onDeleteMinutes,
  onSavePresentation,
  onDeletePresentation,
  onShowNotification
}) => {
  const [subTab, setSubTab] = useState<'haftalik' | 'gunluk' | 'yillik' | 'sunumlar' | 'zumre'>(
    initialSubTab
  );
  const [showAddPlanModal, setShowAddPlanModal] = useState<boolean>(false);
  const [showAiPlanModal, setShowAiPlanModal] = useState<boolean>(false);
  const [showAddMinutesModal, setShowAddMinutesModal] = useState<boolean>(false);
  const [showAddPresentationModal, setShowAddPresentationModal] = useState<boolean>(false);
  const [selectedMinutesForPrint, setSelectedMinutesForPrint] = useState<DepartmentMinutes | null>(
    null
  );
  const [showAiZumreModal, setShowAiZumreModal] = useState<boolean>(false);
  const [zumreTermFilter, setZumreTermFilter] = useState<string>('all');
  const [zumreSearch, setZumreSearch] = useState<string>('');

  // Grade and search filter for plans
  const [planGradeFilter, setPlanGradeFilter] = useState<string>('all');
  const [planSearch, setPlanSearch] = useState<string>('');

  // Presentation Preview Modal
  const [selectedPresentation, setSelectedPresentation] = useState<LessonPresentation | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [presentationSearch, setPresentationSearch] = useState<string>('');
  const [presentationGradeFilter, setPresentationGradeFilter] = useState<string>('all');

  // New Plan form state
  const [newPlan, setNewPlan] = useState<Partial<LessonPlan>>({
    type: 'haftalik',
    title: '',
    grade: initialAddPlanGrade || '5-A',
    weekNumber: 28,
    date: new Date().toISOString().split('T')[0],
    endDate: '',
    unitName: '',
    learningOutcomes: [],
    activities: [],
    songsAndPieces: [],
    instrumentsUsed: ['Piyano', 'Keman', 'Orff Çalgıları'],
    materialsAndTech: ['Akıllı Tahta', 'PowerPoint Sunumu', 'Metronom'],
    assessmentMethod: 'Ders içi gözlem ve performans değerlendirme ölçeği',
    notes: '',
    attachments: []
  });
  const [outcomeInput, setOutcomeInput] = useState('');
  const [activityInput, setActivityInput] = useState('');
  const [songInput, setSongInput] = useState('');

  // New Minutes form state
  const [newMinutes, setNewMinutes] = useState<Partial<DepartmentMinutes>>({
    title: '2025-2026 Eğitim Öğretim Yılı Müzik Zümre Toplantı Tutanağı',
    term: '2. Dönem Başı',
    date: new Date().toISOString().split('T')[0],
    academicYear: '2025-2026',
    schoolName: 'Özel Bilim & Sanat Koleji',
    chairPerson: 'Müzik Zümre Başkanı',
    attendees: ['Müzik Öğretmeni', 'Piyano & Koro Eğitmeni', 'Müdür Yardımcısı'],
    agendaItems: [
      '1. Açılış ve yoklama',
      '2. Müfredat haftalık kazanımları, PPT ders sunumları ve tören hazırlıklarının planlanması',
      '3. Enstrüman kulüpleri ve orkestra çalışmaları'
    ],
    decisions: [
      '23 Nisan töreni için okul korosu ve keman topluluğunun haftada 2 gün prova yapmasına karar verildi.',
      'Derslerde interaktif PowerPoint sunumları ve Word/Excel değerlendirme ölçeklerinin kullanımının artırılması onaylandı.'
    ],
    attachments: []
  });
  const [agendaInput, setAgendaInput] = useState('');
  const [decisionInput, setDecisionInput] = useState('');

  // New Presentation form state
  const [newPres, setNewPres] = useState<Partial<LessonPresentation>>({
    title: '',
    grade: '5-A',
    unitName: '',
    topic: '',
    fileType: 'pptx',
    fileName: '',
    fileSize: '12.4 MB',
    slideCount: 20,
    description: ''
  });

  const haftalikPlans = plans.filter((p) => p.type === 'haftalik');
  const gunlukPlans = plans.filter((p) => p.type === 'gunluk');
  const yillikPlans = plans.filter((p) => p.type === 'yillik');

  // Filter plans based on search and grade
  const getFilteredPlans = (planList: LessonPlan[]) => {
    return planList.filter((p) => {
      const matchesSearch =
        p.title.toLowerCase().includes(planSearch.toLowerCase()) ||
        p.unitName.toLowerCase().includes(planSearch.toLowerCase()) ||
        p.grade.toLowerCase().includes(planSearch.toLowerCase()) ||
        (p.songsAndPieces && p.songsAndPieces.some((s) => s.toLowerCase().includes(planSearch.toLowerCase())));
      const matchesGrade =
        planGradeFilter === 'all' || p.grade.toLowerCase().includes(planGradeFilter.toLowerCase());
      return matchesSearch && matchesGrade;
    });
  };

  const filteredPresentations = presentations.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(presentationSearch.toLowerCase()) ||
      p.topic.toLowerCase().includes(presentationSearch.toLowerCase()) ||
      p.unitName.toLowerCase().includes(presentationSearch.toLowerCase());
    const matchesGrade =
      presentationGradeFilter === 'all' || p.grade.toLowerCase().includes(presentationGradeFilter.toLowerCase());
    return matchesSearch && matchesGrade;
  });

  // Reusable File Upload Handler for Plan (Word, Excel, PDF, PPT)
  const handlePlanFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      let fileType: PlanAttachment['fileType'] = 'other';
      if (ext === 'doc' || ext === 'docx') fileType = 'word';
      else if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') fileType = 'excel';
      else if (ext === 'pdf') fileType = 'pdf';
      else if (ext === 'ppt' || ext === 'pptx') fileType = 'pptx';
      else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) fileType = 'image';

      const sizeKB = file.size / 1024;
      const fileSize =
        sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${Math.round(sizeKB)} KB`;

      const reader = new FileReader();
      reader.onload = () => {
        const attachment: PlanAttachment = {
          id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          fileName: file.name,
          fileType,
          fileUrl: (reader.result as string) || '#',
          fileSize,
          uploadedAt: new Date().toISOString().split('T')[0]
        };

        setNewPlan((prev) => ({
          ...prev,
          attachments: [...(prev.attachments || []), attachment]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  // Reusable File Upload Handler for Minutes (Word, Excel, PDF)
  const handleMinutesFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      let fileType: PlanAttachment['fileType'] = 'other';
      if (ext === 'doc' || ext === 'docx') fileType = 'word';
      else if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') fileType = 'excel';
      else if (ext === 'pdf') fileType = 'pdf';

      const sizeKB = file.size / 1024;
      const fileSize =
        sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${Math.round(sizeKB)} KB`;

      const reader = new FileReader();
      reader.onload = () => {
        const attachment: PlanAttachment = {
          id: `min-att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          fileName: file.name,
          fileType,
          fileUrl: (reader.result as string) || '#',
          fileSize,
          uploadedAt: new Date().toISOString().split('T')[0]
        };

        setNewMinutes((prev) => ({
          ...prev,
          attachments: [...(prev.attachments || []), attachment]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  // Direct download attachment helper
  const handleDownloadAttachment = (att: PlanAttachment, defaultTitle?: string) => {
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
      // Demo mock download
      const blob = new Blob(
        [
          `Belge Başlığı: ${att.fileName}\nİçerik: ${defaultTitle || 'Müzik Dersi Planı & Ekli Dosya'}\nTarih: ${
            att.uploadedAt || new Date().toISOString().split('T')[0]
          }\n\nBu dosya Müzik Asistanı sisteminden indirilmiştir.`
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

  // Launch PPT slide player from plan attachment
  const handleOpenPptAttachment = (att: PlanAttachment, planTitle: string, grade: string) => {
    const mockPres: LessonPresentation = {
      id: `ppt-view-${Date.now()}`,
      title: planTitle,
      grade,
      unitName: 'Ders Sunumu & İnteraktif Slaytlar',
      topic: att.fileName,
      fileType: (att.fileType as any) || 'pptx',
      fileUrl: att.fileUrl,
      fileName: att.fileName,
      fileSize: att.fileSize,
      slideCount: 16,
      slidesPreview: [
        {
          slideNumber: 1,
          title: planTitle,
          summary: `${grade} - Ders Kazanımları, Giriş ve Ritm Hedefleri.`
        },
        {
          slideNumber: 2,
          title: 'Akıllı Tahta Konu Anlatımı & Porte Çizimi',
          summary: 'Notaların porte üzerindeki yerleri, ses örnekleri ve görsel şablonlar.'
        },
        {
          slideNumber: 3,
          title: 'İnteraktif Sınıf Ritm Uygulaması',
          summary: 'Orff çalgıları, kahon ve beden perküsyonu ile ritmik eşlik etüdü.'
        },
        {
          slideNumber: 4,
          title: 'Değerlendirme & Soru-Cevap',
          summary: 'Ders sonu bireysel ritm kontrolü, koro provası ve özet.'
        }
      ],
      uploadedAt: att.uploadedAt || new Date().toISOString().split('T')[0]
    };
    setSelectedPresentation(mockPres);
    setActiveSlideIndex(0);
  };

  // Open edit plan modal with existing data
  const handleEditPlan = (planToEdit: LessonPlan) => {
    setNewPlan({
      ...planToEdit,
      learningOutcomes: [...(planToEdit.learningOutcomes || [])],
      activities: [...(planToEdit.activities || [])],
      songsAndPieces: [...(planToEdit.songsAndPieces || [])],
      instrumentsUsed: [...(planToEdit.instrumentsUsed || [])],
      materialsAndTech: [...(planToEdit.materialsAndTech || [])],
      attachments: [...(planToEdit.attachments || [])]
    });
    setShowAddPlanModal(true);
  };

  // Save Plan submit
  const handleSavePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlan.title) return;
    const plan: LessonPlan = {
      id: newPlan.id || `lp-${Date.now()}`,
      type: newPlan.type || (subTab === 'gunluk' ? 'gunluk' : subTab === 'yillik' ? 'yillik' : 'haftalik'),
      title: newPlan.title,
      grade: newPlan.grade || '5-A',
      weekNumber: Number(newPlan.weekNumber) || 1,
      date: newPlan.date || new Date().toISOString().split('T')[0],
      endDate: newPlan.endDate || '',
      unitName: newPlan.unitName || 'Müziksel Algı ve Çalgı Bilgisi',
      learningOutcomes: newPlan.learningOutcomes || [],
      activities: newPlan.activities || [],
      songsAndPieces: newPlan.songsAndPieces || [],
      instrumentsUsed: newPlan.instrumentsUsed || [],
      materialsAndTech: newPlan.materialsAndTech || [],
      assessmentMethod: newPlan.assessmentMethod || 'Gözlem Formu ve Performans Rubriği',
      notes: newPlan.notes || '',
      attachments: newPlan.attachments || []
    };
    onSavePlan(plan);
    if (onShowNotification) {
      onShowNotification(`"${plan.title}" ders planı başarıyla kaydedildi.`);
    }
    setShowAddPlanModal(false);
    setNewPlan({
      type: subTab === 'gunluk' ? 'gunluk' : subTab === 'yillik' ? 'yillik' : 'haftalik',
      title: '',
      grade: '5-A',
      weekNumber: 28,
      unitName: '',
      learningOutcomes: [],
      activities: [],
      songsAndPieces: [],
      attachments: []
    });
  };

  // Save Minutes submit
  const handleSaveMinutesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMinutes.title) return;
    const item: DepartmentMinutes = {
      id: `min-${Date.now()}`,
      title: newMinutes.title,
      term: newMinutes.term || 'Sene Başı',
      date: newMinutes.date || new Date().toISOString().split('T')[0],
      academicYear: newMinutes.academicYear || '2025-2026',
      schoolName: newMinutes.schoolName || 'Atatürk Ortaokulu',
      meetingNo: newMinutes.meetingNo || '1',
      chairPerson: newMinutes.chairPerson || 'Müzik Zümre Başkanı',
      attendees: newMinutes.attendees || ['Müzik Öğretmeni'],
      vicePrincipal: newMinutes.vicePrincipal || 'Ahmet Yılmaz',
      vicePrincipalTitle: 'Müdür Yardımcısı',
      principal: newMinutes.principal || 'Mehmet Demir',
      principalTitle: 'Okul Müdürü',
      agendaItems: newMinutes.agendaItems || [],
      decisions: newMinutes.decisions || [],
      maarifModelAligned: true,
      attachments: newMinutes.attachments || []
    };
    onSaveMinutes(item);
    setShowAddMinutesModal(false);
  };

  // Save Presentation submit
  const handleSavePresentationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPres.title) return;
    const item: LessonPresentation = {
      id: `ppt-${Date.now()}`,
      title: newPres.title,
      grade: newPres.grade || '5-A',
      unitName: newPres.unitName || 'Genel Müzik Eğitimi',
      topic: newPres.topic || 'Ders Konusu & Slayt Sunumu',
      fileType: newPres.fileType || 'pptx',
      fileUrl:
        newPres.fileUrl ||
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
      fileName: newPres.fileName || `${newPres.title.replace(/\s+/g, '_')}.${newPres.fileType || 'pptx'}`,
      fileSize: newPres.fileSize || '15.6 MB',
      slideCount: Number(newPres.slideCount) || 16,
      description: newPres.description || 'Ders sunumu ve akıllı tahta interaktif slayt içeriği.',
      slidesPreview: [
        {
          slideNumber: 1,
          title: 'Kapak ve Ders Kazanımları',
          summary: `${newPres.title} - Giriş ve hedefler.`
        },
        {
          slideNumber: 2,
          title: 'Konu Anlatımı & Görseller',
          summary: `${newPres.topic || 'Ders konusu'} detaylı işlenişi.`
        },
        {
          slideNumber: 3,
          title: 'Uygulama & Ritm Çalışması',
          summary: 'Öğrenci katılımı ve müziksel pratik.'
        },
        {
          slideNumber: 4,
          title: 'Değerlendirme ve Kapanış',
          summary: 'Ders sonu soru-cevap ve özet.'
        }
      ],
      uploadedAt: new Date().toISOString().split('T')[0]
    };
    onSavePresentation(item);
    setShowAddPresentationModal(false);
    setNewPres({
      title: '',
      grade: '5-A',
      unitName: '',
      topic: '',
      fileType: 'pptx',
      fileName: '',
      description: ''
    });
  };

  const handlePresentationFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      const type = ext === 'pdf' ? 'pdf' : ext === 'ppt' ? 'ppt' : 'pptx';
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
      setNewPres((prev) => ({
        ...prev,
        fileName: file.name,
        fileType: type as any,
        fileSize: sizeMB,
        title: prev.title || file.name.replace(/\.[^/.]+$/, '')
      }));
    }
  };

  // Render Attached Files Badges Helper
  const renderAttachmentChips = (attachments?: PlanAttachment[], planTitle?: string, grade?: string) => {
    if (!attachments || attachments.length === 0) return null;

    return (
      <div className="space-y-1.5 pt-2 border-t border-slate-100">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
          Ekli Dosyalar ({attachments.length}):
        </span>
        <div className="flex flex-wrap gap-2">
          {attachments.map((att) => {
            const isPpt = att.fileType === 'ppt' || att.fileType === 'pptx';
            const isWord = att.fileType === 'word';
            const isExcel = att.fileType === 'excel';
            const isPdf = att.fileType === 'pdf';

            return (
              <div
                key={att.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${
                  isPpt
                    ? 'bg-orange-50 text-orange-900 border-orange-200 hover:border-orange-400'
                    : isWord
                    ? 'bg-blue-50 text-blue-900 border-blue-200 hover:border-blue-400'
                    : isExcel
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:border-emerald-400'
                    : 'bg-rose-50 text-rose-900 border-rose-200 hover:border-rose-400'
                }`}
              >
                {isPpt ? (
                  <Presentation className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                ) : isWord ? (
                  <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                ) : isExcel ? (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}

                <span className="truncate max-w-[140px] sm:max-w-[200px]" title={att.fileName}>
                  {att.fileName}
                </span>

                <span className="text-[9px] opacity-60">({att.fileSize || '1 MB'})</span>

                {isPpt ? (
                  <button
                    type="button"
                    onClick={() => handleOpenPptAttachment(att, planTitle || '', grade || '')}
                    className="p-1 rounded-md bg-orange-200/70 hover:bg-orange-300 text-orange-900 transition-colors ml-1"
                    title="Akıllı Tahtada Slayt Sunumunu Başlat"
                  >
                    <Play className="w-3 h-3 fill-current" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => handleDownloadAttachment(att, planTitle)}
                  className="p-1 rounded-md bg-white/80 hover:bg-white text-slate-700 transition-colors ml-0.5 shadow-2xs"
                  title="İndir / Aç"
                >
                  <Download className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-2xs">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                Ders Planları & Zümre Tutanakları
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Haftalık planlar, günlük ders akışları, yıllık planlar, PowerPoint sunumları ve Word/Excel/PDF ekli zümre tutanakları
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'zumre' ? (
            <>
              <button
                type="button"
                onClick={() => setShowAiZumreModal(true)}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-600 to-amber-600 hover:from-blue-800 hover:to-indigo-700 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-blue-600/25 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                <span>Yapay Zekâ Maarif Zümre Asistanı</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddMinutesModal(true)}
                className="px-3.5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Manuel Zümre Ekle
              </button>
            </>
          ) : (
            <>
              {/* Yapay Zeka Plan Asistanı Butonu */}
              <button
                type="button"
                onClick={() => setShowAiPlanModal(true)}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-indigo-600/25 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                <span>Yapay Zekâ Plan Asistanı</span>
              </button>

              {subTab === 'sunumlar' ? (
                <button
                  onClick={() => setShowAddPresentationModal(true)}
                  className="px-4 py-2.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> PPT / Sunum Dosyası Ekle
                </button>
              ) : (
                <button
                  onClick={() => {
                    setNewPlan((prev) => ({
                      ...prev,
                      type: subTab === 'haftalik' ? 'haftalik' : subTab === 'gunluk' ? 'gunluk' : 'yillik'
                    }));
                    setShowAddPlanModal(true);
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {subTab === 'haftalik'
                    ? 'Yeni Haftalık Plan Ekle (PPT / Word / Excel / PDF)'
                    : subTab === 'gunluk'
                    ? 'Yeni Günlük Ders Akışı'
                    : 'Yeni Yıllık Ders Planı'}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Subtabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'haftalik', label: '📅 Haftalık Planlar', count: haftalikPlans.length },
          { id: 'gunluk', label: '⏱️ Günlük Ders Akışları', count: gunlukPlans.length },
          { id: 'yillik', label: '📑 Yıllık Planlar', count: yillikPlans.length },
          { id: 'sunumlar', label: '📊 Ders Sunumları (PPT / PPTX)', count: presentations.length },
          { id: 'zumre', label: '🏛️ Zümre Toplantı Tutanakları', count: minutes.length }
        ].map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                  isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* SEARCH & GRADE FILTER FOR PLANS */}
      {(subTab === 'haftalik' || subTab === 'gunluk' || subTab === 'yillik') && (
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={`${
                subTab === 'haftalik'
                  ? 'Haftalık plan'
                  : subTab === 'gunluk'
                  ? 'Günlük akış'
                  : 'Yıllık plan'
              }, konu, şarkı veya ünite ara...`}
              value={planSearch}
              onChange={(e) => setPlanSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span>Sınıf Filtresi:</span>
            </span>
            <select
              value={planGradeFilter}
              onChange={(e) => setPlanGradeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-700 focus:border-indigo-600 focus:outline-none cursor-pointer"
            >
              <option value="all">Tüm Kademeler</option>
              {sortGradeList(GRADE_LEVELS).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* AI MEB Curriculum Banner for Weekly, Daily, and Annual Plans */}
      {(subTab === 'haftalik' || subTab === 'gunluk' || subTab === 'yillik') && (
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 rounded-3xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-indigo-800/60 shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-indigo-500/20 text-amber-400 border border-indigo-400/30 shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black text-white">
                  MEB Müfredatı ile Yapay Zekâ Planlama Aracı
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500 text-white uppercase tracking-wider">
                  Otomatik
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-indigo-200 mt-0.5 max-w-2xl leading-relaxed">
                Kaçıncı haftayı seçerseniz o haftaya ait resmi MEB kazanımlarını, şarkıları ve çalgıları internetten bulup hazırlar; <strong>Haftalık Plan</strong>, <strong>Günlük Ders Akışı (40 dk)</strong> ve <strong>Yıllık Plan</strong> çizelgesine tek tıkla uygular.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAiPlanModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-400/20 transition-all cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span>Haftalık Planı Hazırla</span>
          </button>
        </div>
      )}

      {/* TAB 1: HAFTALIK DERS PLANLARI */}
      {subTab === 'haftalik' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {getFilteredPlans(haftalikPlans).map((plan) => (
              <div
                key={plan.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-3.5 hover:border-indigo-400 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-purple-100 text-purple-900 border border-purple-200">
                          {plan.grade}
                        </span>
                        {plan.weekNumber && (
                          <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                            {plan.weekNumber}. Hafta
                          </span>
                        )}
                        {plan.date && (
                          <span className="text-[11px] text-slate-400 font-medium">
                            {plan.date} {plan.endDate ? `– ${plan.endDate}` : ''}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-black text-slate-900">{plan.title}</h3>
                      <p className="text-xs text-indigo-800 font-semibold mt-0.5">
                        Ünite: <span className="font-normal text-slate-600">{plan.unitName}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditPlan(plan)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                        title="Planı Düzenle / Değişiklikleri Kaydet"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeletePlan(plan.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Planı Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Kazanımlar */}
                  {plan.learningOutcomes && plan.learningOutcomes.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Hedef & Kazanımlar
                      </span>
                      <ul className="text-xs text-slate-700 space-y-1">
                        {plan.learningOutcomes.map((out, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{out}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Etkinlik Akışı */}
                  {plan.activities && plan.activities.length > 0 && (
                    <div className="space-y-1 text-xs">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Ders İçi Etkinlik Akışı
                      </span>
                      <ul className="space-y-1 text-slate-600">
                        {plan.activities.map((act, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="w-3.5 h-3.5 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Şarkılar & Çalgılar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    {plan.songsAndPieces && plan.songsAndPieces.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <span className="font-bold text-slate-700 block text-[11px]">Şarkı & Eserler:</span>
                        <p className="text-slate-600 font-medium">{plan.songsAndPieces.join(', ')}</p>
                      </div>
                    )}
                    {plan.instrumentsUsed && plan.instrumentsUsed.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <span className="font-bold text-slate-700 block text-[11px]">Çalgı & Araçlar:</span>
                        <p className="text-slate-600 font-medium">{plan.instrumentsUsed.join(', ')}</p>
                      </div>
                    )}
                  </div>

                  {plan.notes && (
                    <p className="text-xs text-slate-500 italic bg-amber-50/50 p-2.5 rounded-xl border border-amber-100">
                      💡 {plan.notes}
                    </p>
                  )}
                </div>

                {/* Ekli Dosyalar (Word, Excel, PDF, PPT) */}
                {renderAttachmentChips(plan.attachments, plan.title, plan.grade)}
              </div>
            ))}
          </div>

          {getFilteredPlans(haftalikPlans).length === 0 && (
            <div className="p-10 text-center bg-white rounded-3xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-3">
              <Calendar className="w-10 h-10 mx-auto text-indigo-300" />
              <div>
                <p className="text-sm font-bold text-slate-700">Henüz kayıtlı haftalık ders planı bulunamadı.</p>
                <p className="text-slate-400 mt-1">
                  Haftalık plan ekleyerek Word, Excel, PDF ve PowerPoint (.pptx) sunumlarınızı ilişkilendirebilirsiniz.
                </p>
              </div>
              <button
                onClick={() => {
                  setNewPlan((prev) => ({ ...prev, type: 'haftalik' }));
                  setShowAddPlanModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-xs"
              >
                Yeni Haftalık Plan Oluştur
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2 & 3: GÜNLÜK VE YILLIK PLANLAR */}
      {(subTab === 'gunluk' || subTab === 'yillik') && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {getFilteredPlans(subTab === 'yillik' ? yillikPlans : gunlukPlans).map((plan) => (
              <div
                key={plan.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-3.5 hover:border-blue-400 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                          {plan.grade}
                        </span>
                        {plan.weekNumber && (
                          <span className="text-[11px] text-slate-400 font-medium">
                            {plan.weekNumber}. Hafta
                          </span>
                        )}
                        {plan.date && (
                          <span className="text-[11px] text-slate-400 font-medium">
                            {plan.date}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{plan.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Ünite: {plan.unitName}</p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditPlan(plan)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        title="Planı Düzenle / Değişiklikleri Kaydet"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeletePlan(plan.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Planı Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Kazanımlar */}
                  {plan.learningOutcomes && plan.learningOutcomes.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Hedef & Kazanımlar
                      </span>
                      <ul className="text-xs text-slate-700 space-y-1">
                        {plan.learningOutcomes.map((out, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                            <span>{out}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Etkinlikler & Şarkılar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    {plan.songsAndPieces && plan.songsAndPieces.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <span className="font-bold text-slate-700 block text-[11px]">Şarkı & Eserler:</span>
                        <p className="text-slate-600">{plan.songsAndPieces.join(', ')}</p>
                      </div>
                    )}
                    {plan.instrumentsUsed && plan.instrumentsUsed.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <span className="font-bold text-slate-700 block text-[11px]">Çalgı & Araçlar:</span>
                        <p className="text-slate-600">{plan.instrumentsUsed.join(', ')}</p>
                      </div>
                    )}
                  </div>

                  {plan.notes && (
                    <p className="text-xs text-slate-500 italic bg-amber-50/50 p-2.5 rounded-xl border border-amber-100">
                      {plan.notes}
                    </p>
                  )}
                </div>

                {/* Ekli Dosyalar */}
                {renderAttachmentChips(plan.attachments, plan.title, plan.grade)}
              </div>
            ))}
          </div>

          {getFilteredPlans(subTab === 'yillik' ? yillikPlans : gunlukPlans).length === 0 && (
            <div className="p-10 text-center bg-white rounded-3xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-2">
              <FileText className="w-10 h-10 mx-auto text-slate-300" />
              <p>Henüz aradığınız kriterlere uygun plan bulunamadı.</p>
              <button
                onClick={() => {
                  setNewPlan((prev) => ({
                    ...prev,
                    type: subTab === 'gunluk' ? 'gunluk' : 'yillik'
                  }));
                  setShowAddPlanModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
              >
                {subTab === 'gunluk' ? 'Yeni Günlük Akış Ekle' : 'Yeni Yıllık Plan Ekle'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: DERS SUNUMLARI (POWERPOINT PPT / PPTX) */}
      {subTab === 'sunumlar' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="PowerPoint sunumu, konu veya ünite ara..."
                value={presentationSearch}
                onChange={(e) => setPresentationSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:border-orange-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Sınıf Filtresi:</span>
              <select
                value={presentationGradeFilter}
                onChange={(e) => setPresentationGradeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-700 focus:border-orange-600 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Kademeler</option>
                {sortGradeList(GRADE_LEVELS).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Presentations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPresentations.map((pres) => (
              <div
                key={pres.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs hover:border-orange-400 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Presentation Preview Banner */}
                  <div className="relative h-36 bg-slate-900 overflow-hidden flex items-center justify-center group">
                    <img
                      src={pres.fileUrl}
                      alt={pres.title}
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-all duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />

                    {/* Badge */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase bg-orange-600 text-white shadow-xs">
                        {pres.fileType.toUpperCase()}
                      </span>
                      <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-xs">
                        {pres.slideCount || 16} Slayt
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-600 text-white">
                        {pres.grade}
                      </span>
                    </div>

                    {/* Play / Preview Hover Overlay */}
                    <button
                      onClick={() => {
                        setSelectedPresentation(pres);
                        setActiveSlideIndex(0);
                      }}
                      className="absolute inset-0 flex items-center justify-center gap-2 text-white font-bold text-xs bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <span className="p-2.5 rounded-full bg-orange-600 text-white shadow-lg">
                        <Play className="w-4 h-4 ml-0.5 fill-current" />
                      </span>
                      <span>Slaytları Başlat (Akıllı Tahta)</span>
                    </button>
                  </div>

                  {/* Body Details */}
                  <div className="p-4 space-y-2">
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{pres.title}</h3>
                    <p className="text-xs font-semibold text-blue-700">{pres.unitName}</p>
                    <p className="text-xs text-slate-600 line-clamp-2">{pres.topic}</p>
                    {pres.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 italic pt-1">
                        {pres.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="p-4 pt-0 border-t border-slate-100 mt-2 flex items-center justify-between">
                  <div className="text-[11px] text-slate-400">
                    <span>{pres.fileSize || '10 MB'}</span> • <span>{pres.uploadedAt}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedPresentation(pres);
                        setActiveSlideIndex(0);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Slaytları İncele"
                    >
                      <Eye className="w-3.5 h-3.5" /> Slayt Modu
                    </button>
                    <a
                      href={pres.fileUrl}
                      download={pres.fileName || `${pres.title}.pptx`}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                      title="PowerPoint İndir (.pptx)"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => onDeletePresentation(pres.id)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Sunumu Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredPresentations.length === 0 && (
            <div className="p-10 text-center bg-white rounded-3xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-2">
              <Presentation className="w-10 h-10 mx-auto text-slate-300" />
              <p>Henüz aradığınız kriterlere uygun PowerPoint sunumu bulunamadı.</p>
              <button
                onClick={() => setShowAddPresentationModal(true)}
                className="px-4 py-2 rounded-xl bg-orange-600 text-white font-bold text-xs"
              >
                Yeni PPT Dosyası Yükle
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ZÜMRE TUTANAKLARI (TÜRKİYE YÜZYILI MAARİF MODELİ & MEB UYUMLU) */}
      {subTab === 'zumre' && (
        <div className="space-y-4">
          {/* TOP CONTROLS & MAARIF MODEL PROMO BAR */}
          <div className="p-4 rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 uppercase tracking-wide">
                  2024/54 MEB GENELGESİ
                </span>
                <h3 className="font-black text-sm tracking-tight">Türkiye Yüzyılı Maarif Modeli Zümre Portalı</h3>
              </div>
              <p className="text-xs text-blue-200/80">
                Sene başı, 2. dönem ve sene sonu resmi MEB formatında zümre tutanakları, A4 yazdırma ve WhatsApp ile paylaşım.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowAiZumreModal(true)}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-98"
              >
                <Sparkles className="w-4 h-4 text-blue-950" />
                <span>Yapay Zeka ile Zümre Oluştur</span>
              </button>
            </div>
          </div>

          {/* FILTER AND SEARCH BAR */}
          <div className="p-3 bg-white rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: 'Tüm Zümreler' },
                { id: 'Sene Başı', label: 'Sene Başı (1. Dönem)' },
                { id: '2. Dönem', label: 'İkinci Dönem' },
                { id: 'Sene Sonu', label: 'Sene Sonu' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setZumreTermFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    zumreTermFilter === f.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Zümre başlığı veya öğretmen ara..."
                value={zumreSearch}
                onChange={(e) => setZumreSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-hidden"
              />
            </div>
          </div>

          {/* MINUTES LIST */}
          {(() => {
            const filteredMinutes = minutes.filter((m) => {
              const matchesTerm =
                zumreTermFilter === 'all' ||
                m.term.toLowerCase().includes(zumreTermFilter.toLowerCase());
              const matchesSearch =
                !zumreSearch.trim() ||
                m.title.toLowerCase().includes(zumreSearch.toLowerCase()) ||
                m.schoolName.toLowerCase().includes(zumreSearch.toLowerCase()) ||
                m.chairPerson.toLowerCase().includes(zumreSearch.toLowerCase());
              return matchesTerm && matchesSearch;
            });

            if (filteredMinutes.length === 0) {
              return (
                <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-300 text-slate-500 space-y-3">
                  <FileText className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="font-bold text-sm text-slate-700">Aradığınız kriterlere uygun zümre tutanağı bulunamadı.</p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Yapay zeka asistanı ile sene başı, ikinci dönem veya sene sonu Maarif modeline uygun eksiksiz bir tutanak oluşturabilirsiniz.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAiZumreModal(true)}
                    className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs inline-flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Yapay Zeka ile Hemen Zümre Oluştur</span>
                  </button>
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {filteredMinutes.map((item) => {
                  const isSeneBasi = item.term.includes('Sene Başı') || item.term.includes('1. Dönem');
                  const isIkinciDonem = item.term.includes('2. Dönem');
                  const isSeneSonu = item.term.includes('Sene Sonu');

                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4 hover:border-blue-400 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${
                                isSeneBasi
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : isIkinciDonem
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : isSeneSonu
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {item.term}
                            </span>
                            <span className="text-xs text-slate-400 font-medium">{item.date}</span>
                            <span className="text-xs text-slate-500 font-semibold">{item.academicYear}</span>
                            {item.maarifModelAligned && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                                ⭐ Türkiye Yüzyılı Maarif Modeli
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-black text-slate-900">{item.title}</h3>
                          <p className="text-xs text-slate-500">
                            {item.schoolName} {item.district ? `(${item.district} / ${item.city})` : ''} • Toplantı No: <span className="font-bold">{item.meetingNo || '1'}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <button
                            onClick={() => setSelectedMinutesForPrint(item)}
                            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                            title="Resmi MEB Formatında Yazdır / PDF İndir"
                          >
                            <Printer className="w-3.5 h-3.5" /> Yazdır / PDF
                          </button>
                          <button
                            onClick={() => setSelectedMinutesForPrint(item)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                            title="Zümre öğretmenlerine ve müdüre WhatsApp ile gönder"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Gönder
                          </button>
                          <button
                            onClick={() => onDeleteMinutes(item.id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Zümre Tutanağını Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* KADRO BİLGİLERİ (ZÜMRE BAŞKANI, ÖĞRETMENLER, MÜDÜR YRD, OKUL MÜDÜRÜ) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 space-y-0.5">
                          <span className="text-[10px] font-bold text-blue-700 block uppercase">Zümre Başkanı:</span>
                          <p className="font-bold text-slate-900 truncate">{item.chairPerson}</p>
                          <p className="text-[10px] text-slate-500">{item.chairPersonBranch || 'Müzik Öğretmeni'}</p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                          <span className="text-[10px] font-bold text-slate-600 block uppercase">Katılan Öğretmenler:</span>
                          <p className="font-bold text-slate-900 truncate">
                            {item.teachers && item.teachers.length > 0
                              ? item.teachers.map((t) => t.name).join(', ')
                              : item.attendees?.join(', ') || 'Zümre Üyeleri'}
                          </p>
                          <p className="text-[10px] text-slate-500">Müzik Zümresi Üyeleri</p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100 space-y-0.5">
                          <span className="text-[10px] font-bold text-amber-800 block uppercase">Müdür Yardımcısı:</span>
                          <p className="font-bold text-slate-900 truncate">{item.vicePrincipal || 'Ahmet Yılmaz'}</p>
                          <p className="text-[10px] text-slate-500">{item.vicePrincipalTitle || 'Müdür Yardımcısı'}</p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-100 space-y-0.5">
                          <span className="text-[10px] font-bold text-purple-800 block uppercase">Okul Müdürü (Onay):</span>
                          <p className="font-bold text-slate-900 truncate">{item.principal || 'Mehmet Demir'}</p>
                          <p className="text-[10px] text-slate-500">{item.principalTitle || 'Okul Müdürü'}</p>
                        </div>
                      </div>

                      {/* Gündem & Kararlar */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                          <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                            Gündem Maddeleri ({item.agendaItems?.length || 0}):
                          </span>
                          <ul className="list-disc list-inside space-y-1.5 text-slate-600">
                            {item.agendaItems?.slice(0, 6).map((g, i) => (
                              <li key={i} className="leading-relaxed">{g}</li>
                            ))}
                            {item.agendaItems && item.agendaItems.length > 6 && (
                              <li className="text-slate-400 italic">...ve {item.agendaItems.length - 6} gündem maddesi daha (Baskıda tam liste)</li>
                            )}
                          </ul>
                        </div>

                        <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-2">
                          <span className="font-bold text-emerald-900 block text-[11px] uppercase tracking-wider">
                            Alınan Kararlar ({item.decisions?.length || 0}):
                          </span>
                          <ul className="list-disc list-inside space-y-1.5 text-emerald-950">
                            {item.decisions?.slice(0, 5).map((d, i) => (
                              <li key={i} className="leading-relaxed">{d}</li>
                            ))}
                            {item.decisions && item.decisions.length > 5 && (
                              <li className="text-emerald-700 italic">...ve {item.decisions.length - 5} karar daha</li>
                            )}
                          </ul>
                        </div>
                      </div>

                      {/* Ekli Resmi Belgeler (Word, Excel, PDF) */}
                      {item.attachments && item.attachments.length > 0 && (
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/60 to-slate-50 border border-blue-200/80 space-y-2">
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <Paperclip className="w-4 h-4 text-blue-600" />
                            <span>Ekli Zümre Evrakları & Belgeleri (Word / Excel / PDF):</span>
                          </span>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                            {item.attachments.map((att) => {
                              const isWord = att.fileType === 'word';
                              const isExcel = att.fileType === 'excel';
                              return (
                                <div
                                  key={att.id}
                                  className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`p-1.5 rounded-lg text-white shrink-0 ${
                                        isWord ? 'bg-blue-600' : isExcel ? 'bg-emerald-600' : 'bg-rose-600'
                                      }`}
                                    >
                                      {isExcel ? (
                                        <FileSpreadsheet className="w-3.5 h-3.5" />
                                      ) : (
                                        <FileText className="w-3.5 h-3.5" />
                                      )}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-800 truncate">
                                        {att.fileName}
                                      </p>
                                      <p className="text-[10px] text-slate-400">
                                        {att.fileSize || '1 MB'} {att.description ? `• ${att.description}` : ''}
                                      </p>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleDownloadAttachment(att, item.title)}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
                                    title="İndir"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* MODAL: YENİ DERS PLANI (HAFTALIK / GÜNLÜK / YILLIK) İLE WORD/EXCEL/PDF/PPT EKLEME */}
      {showAddPlanModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold">
                  {newPlan.id
                    ? 'Ders Planını Düzenle / Değişiklikleri Kaydet'
                    : newPlan.type === 'haftalik'
                    ? 'Yeni Haftalık Ders Planı Oluştur'
                    : newPlan.type === 'gunluk'
                    ? 'Yeni Günlük Ders Akışı'
                    : 'Yeni Yıllık Müfredat Planı'}
                </h3>
              </div>
              <button
                onClick={() => setShowAddPlanModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlanSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Plan Type Selector */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
                <label className="block font-bold text-slate-700">Plan Türü</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'haftalik', label: '📅 Haftalık Plan' },
                    { id: 'gunluk', label: '⏱️ Günlük Akış' },
                    { id: 'yillik', label: '📑 Yıllık Plan' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNewPlan({ ...newPlan, type: t.id as any })}
                      className={`py-2 px-3 rounded-xl font-bold text-xs transition-all cursor-pointer border ${
                        newPlan.type === t.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Plan Başlığı *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 5-A 28. Hafta Müzik Dersi ve Senkop Ritm Planı"
                  value={newPlan.title}
                  onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kademe / Sınıf</label>
                  <select
                    value={newPlan.grade}
                    onChange={(e) => setNewPlan({ ...newPlan, grade: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                  >
                    {sortGradeList(GRADE_LEVELS).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hafta No</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={newPlan.weekNumber || 28}
                    onChange={(e) => setNewPlan({ ...newPlan, weekNumber: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tarih</label>
                  <input
                    type="date"
                    value={newPlan.date}
                    onChange={(e) => setNewPlan({ ...newPlan, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ünite Adı</label>
                <input
                  type="text"
                  placeholder="Örn: Müziksel Algı, Porte ve Ritm Dünyası"
                  value={newPlan.unitName}
                  onChange={(e) => setNewPlan({ ...newPlan, unitName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              {/* Kazanımlar */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Hedef & Kazanım Ekle</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Örn: Dizek üzerinde Fa ve Sol anahtarının işlevini açıklar."
                    value={outcomeInput}
                    onChange={(e) => setOutcomeInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (outcomeInput.trim()) {
                        setNewPlan({
                          ...newPlan,
                          learningOutcomes: [...(newPlan.learningOutcomes || []), outcomeInput.trim()]
                        });
                        setOutcomeInput('');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
                {newPlan.learningOutcomes && newPlan.learningOutcomes.length > 0 && (
                  <ul className="space-y-1">
                    {newPlan.learningOutcomes.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setNewPlan({
                              ...newPlan,
                              learningOutcomes: newPlan.learningOutcomes?.filter((_, i) => i !== idx)
                            })
                          }
                          className="text-rose-500 font-bold px-1"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Etkinlik Akışı */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ders Etkinliği Ekle</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Örn: 10 dk beden perküsyonu ile ritmik ısınma"
                    value={activityInput}
                    onChange={(e) => setActivityInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (activityInput.trim()) {
                        setNewPlan({
                          ...newPlan,
                          activities: [...(newPlan.activities || []), activityInput.trim()]
                        });
                        setActivityInput('');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
              </div>

              {/* FILE UPLOAD SECTION: WORD, EXCEL, PDF, PPT */}
              <div className="p-4 bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-orange-50/60 rounded-2xl border border-indigo-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Paperclip className="w-4 h-4 text-indigo-600" />
                    <span>Ders Planına Dosya Ekle (Word, Excel, PDF, PPT)</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    .doc, .docx, .xls, .xlsx, .pdf, .ppt, .pptx
                  </span>
                </div>

                <p className="text-[11px] text-slate-600">
                  Derste akıllı tahtada açmak istediğiniz PowerPoint sunumunu, Word ders planı metnini, Excel değerlendirme rubriğini veya PDF çalışma kağıdını seçin.
                </p>

                <label className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2 shadow-xs transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Bilgisayardan Dosya Seç (Çoklu Seçim)</span>
                  <input
                    type="file"
                    multiple
                    accept=".doc,.docx,.xls,.xlsx,.csv,.pdf,.ppt,.pptx"
                    onChange={handlePlanFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Attached Files List */}
                {newPlan.attachments && newPlan.attachments.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <span className="font-bold text-slate-700 text-[11px] block">
                      Eklenen Dosyalar ({newPlan.attachments.length}):
                    </span>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {newPlan.attachments.map((att, i) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 text-xs shadow-2xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase text-white ${
                                att.fileType === 'pptx' || att.fileType === 'ppt'
                                  ? 'bg-orange-600'
                                  : att.fileType === 'word'
                                  ? 'bg-blue-600'
                                  : att.fileType === 'excel'
                                  ? 'bg-emerald-600'
                                  : 'bg-rose-600'
                              }`}
                            >
                              {att.fileType.toUpperCase()}
                            </span>
                            <span className="font-semibold text-slate-800 truncate">{att.fileName}</span>
                            <span className="text-[10px] text-slate-400">({att.fileSize})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setNewPlan({
                                ...newPlan,
                                attachments: newPlan.attachments?.filter((_, idx) => idx !== i)
                              })
                            }
                            className="text-rose-500 hover:text-rose-700 font-bold px-2 py-0.5"
                          >
                            Kaldır
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Öğretmen Notları</label>
                <textarea
                  rows={2}
                  placeholder="Ders içi hatırlatmalar, akıllı tahta oyunları..."
                  value={newPlan.notes}
                  onChange={(e) => setNewPlan({ ...newPlan, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlanModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{newPlan.id ? 'Değişiklikleri Kaydet' : 'Planı Kaydet'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: YENİ ZÜMRE TUTANAĞI (WORD, EXCEL, PDF EKLİ) */}
      {showAddMinutesModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold">Yeni Zümre Toplantı Tutanağı</h3>
              </div>
              <button
                onClick={() => setShowAddMinutesModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMinutesSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Toplantı Başlığı *</label>
                <input
                  type="text"
                  required
                  value={newMinutes.title}
                  onChange={(e) => setNewMinutes({ ...newMinutes, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dönem *</label>
                  <select
                    value={newMinutes.term}
                    onChange={(e) => setNewMinutes({ ...newMinutes, term: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold cursor-pointer"
                  >
                    <option value="Sene Başı">Sene Başı (1. Dönem Başı)</option>
                    <option value="2. Dönem">İkinci Dönem (2. Dönem Başı)</option>
                    <option value="Sene Sonu">Sene Sonu (Yıl Sonu)</option>
                    <option value="1. Dönem Başı">1. Dönem Başı</option>
                    <option value="1. Dönem Sonu">1. Dönem Sonu</option>
                    <option value="Olağanüstü Zümre">Olağanüstü Zümre</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tarih</label>
                  <input
                    type="date"
                    value={newMinutes.date}
                    onChange={(e) => setNewMinutes({ ...newMinutes, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Toplantı No</label>
                  <input
                    type="text"
                    value={newMinutes.meetingNo || '1'}
                    onChange={(e) => setNewMinutes({ ...newMinutes, meetingNo: e.target.value })}
                    placeholder="1"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              {/* Kadro Alanları */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Zümre Başkanı *</label>
                  <input
                    type="text"
                    value={newMinutes.chairPerson || ''}
                    onChange={(e) => setNewMinutes({ ...newMinutes, chairPerson: e.target.value })}
                    placeholder="Adı Soyadı"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Müdür Yardımcısı</label>
                  <input
                    type="text"
                    value={newMinutes.vicePrincipal || ''}
                    onChange={(e) => setNewMinutes({ ...newMinutes, vicePrincipal: e.target.value })}
                    placeholder="Müdür Yardımcısı Adı"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Okul Müdürü</label>
                  <input
                    type="text"
                    value={newMinutes.principal || ''}
                    onChange={(e) => setNewMinutes({ ...newMinutes, principal: e.target.value })}
                    placeholder="Okul Müdürü Adı"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gündem Maddesi Ekle</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Örn: 23 Nisan tören korosu ve haftalık planların değerlendirilmesi"
                    value={agendaInput}
                    onChange={(e) => setAgendaInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (agendaInput.trim()) {
                        setNewMinutes({
                          ...newMinutes,
                          agendaItems: [...(newMinutes.agendaItems || []), agendaInput.trim()]
                        });
                        setAgendaInput('');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-blue-600 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alınan Karar Ekle</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Örn: Haftalık ders planlarında PowerPoint sunumu kullanımının artırılmasına karar verildi."
                    value={decisionInput}
                    onChange={(e) => setDecisionInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (decisionInput.trim()) {
                        setNewMinutes({
                          ...newMinutes,
                          decisions: [...(newMinutes.decisions || []), decisionInput.trim()]
                        });
                        setDecisionInput('');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
              </div>

              {/* FILE UPLOAD SECTION FOR MINUTES (WORD, EXCEL, PDF) */}
              <div className="p-4 bg-gradient-to-r from-blue-50/70 to-emerald-50/60 rounded-2xl border border-blue-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Paperclip className="w-4 h-4 text-blue-600" />
                    <span>Zümre Tutanağına Dosya Ekle (Word, Excel, PDF)</span>
                  </span>
                  <span className="text-[10px] text-slate-500">.doc, .docx, .xls, .xlsx, .pdf</span>
                </div>

                <p className="text-[11px] text-slate-600">
                  Resmi imzalı tutanak PDF'ini, Word gündem metnini veya Excel karar takip tablosunu buraya yükleyebilirsiniz.
                </p>

                <label className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2 shadow-xs transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Word / Excel / PDF Dosyası Seç</span>
                  <input
                    type="file"
                    multiple
                    accept=".doc,.docx,.xls,.xlsx,.csv,.pdf"
                    onChange={handleMinutesFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Attached Files List */}
                {newMinutes.attachments && newMinutes.attachments.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <span className="font-bold text-slate-700 text-[11px] block">
                      Eklenen Tutanak Evrakları ({newMinutes.attachments.length}):
                    </span>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {newMinutes.attachments.map((att, i) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 text-xs shadow-2xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase text-white ${
                                att.fileType === 'word'
                                  ? 'bg-blue-600'
                                  : att.fileType === 'excel'
                                  ? 'bg-emerald-600'
                                  : 'bg-rose-600'
                              }`}
                            >
                              {att.fileType.toUpperCase()}
                            </span>
                            <span className="font-semibold text-slate-800 truncate">{att.fileName}</span>
                            <span className="text-[10px] text-slate-400">({att.fileSize})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setNewMinutes({
                                ...newMinutes,
                                attachments: newMinutes.attachments?.filter((_, idx) => idx !== i)
                              })
                            }
                            className="text-rose-500 hover:text-rose-700 font-bold px-2 py-0.5"
                          >
                            Kaldır
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMinutesModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Tutanağı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: YENİ POWERPOINT SUNUMU EKLEME */}
      {showAddPresentationModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Presentation className="w-5 h-5 text-orange-400" />
                <h3 className="text-sm font-bold">Yeni PowerPoint / Slayt Dosyası Ekle</h3>
              </div>
              <button
                onClick={() => setShowAddPresentationModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePresentationSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sunum Başlığı *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 5. Sınıf Porte ve Nota Tanıtımı Slayt Sunumu"
                  value={newPres.title}
                  onChange={(e) => setNewPres({ ...newPres, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hedef Sınıf / Kademe</label>
                  <select
                    value={newPres.grade}
                    onChange={(e) => setNewPres({ ...newPres, grade: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                  >
                    {sortGradeList(GRADE_LEVELS).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dosya Formatı</label>
                  <select
                    value={newPres.fileType}
                    onChange={(e) => setNewPres({ ...newPres, fileType: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold cursor-pointer"
                  >
                    <option value="pptx">PowerPoint (.pptx)</option>
                    <option value="ppt">PowerPoint (.ppt)</option>
                    <option value="pdf">Sunum PDF (.pdf)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ünite / Konu Başlığı</label>
                <input
                  type="text"
                  placeholder="Örn: Ses Bilgisi ve Enstrüman Aileleri"
                  value={newPres.unitName}
                  onChange={(e) => setNewPres({ ...newPres, unitName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">İşlenen Alt Başlıklar / Kazanım</label>
                <input
                  type="text"
                  placeholder="Örn: Vurmalı çalgılar, marakas ritmleri ve şarkı eşliği"
                  value={newPres.topic}
                  onChange={(e) => setNewPres({ ...newPres, topic: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              {/* File Upload Trigger */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block">PowerPoint (.pptx / .ppt) Dosyası Seç</span>
                <label className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-xs">
                  <Upload className="w-3.5 h-3.5" /> Bilgisayardan PPT Seç
                  <input type="file" accept=".ppt,.pptx,.pdf" onChange={handlePresentationFileUpload} className="hidden" />
                </label>
                {newPres.fileName && (
                  <p className="text-[11px] text-emerald-700 font-mono font-semibold">
                    ✓ Seçilen dosya: {newPres.fileName} ({newPres.fileSize})
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Açıklama / Sunum Notları</label>
                <textarea
                  rows={2}
                  placeholder="Akıllı tahtada açılacak interaktif bölümler..."
                  value={newPres.description}
                  onChange={(e) => setNewPres({ ...newPres, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPresentationModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Sunumu Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: POWERPOINT SUNUM GÖRÜNTÜLEYİCİ / SLAYT MODU */}
      {selectedPresentation && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-6">
          <div className="bg-slate-900 text-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col overflow-hidden border border-slate-800 animate-in zoom-in-95 duration-150">
            {/* Top Bar */}
            <div className="px-5 py-3.5 bg-slate-950 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-md bg-orange-600 text-white text-[11px] font-black uppercase">
                  {selectedPresentation.fileType.toUpperCase()}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white line-clamp-1">{selectedPresentation.title}</h3>
                  <p className="text-[11px] text-slate-400">
                    {selectedPresentation.grade} • {selectedPresentation.unitName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={selectedPresentation.fileUrl}
                  download={selectedPresentation.fileName || `${selectedPresentation.title}.pptx`}
                  className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> İndir (.pptx)
                </a>
                <button
                  onClick={() => setSelectedPresentation(null)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Slide Stage */}
            <div className="flex-1 p-6 overflow-y-auto flex flex-col items-center justify-center bg-slate-900/50">
              <div className="w-full max-w-3xl aspect-16/9 bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-between p-8">
                {/* Slide Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="text-xs font-mono text-orange-400 font-bold">
                    Slayt {activeSlideIndex + 1} / {selectedPresentation.slidesPreview?.length || 4}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {selectedPresentation.grade} Müzik Dersi (Akıllı Tahta)
                  </span>
                </div>

                {/* Slide Main Content */}
                <div className="my-auto text-center space-y-4">
                  <div className="inline-block p-4 rounded-2xl bg-orange-600/15 border border-orange-500/20 text-orange-400 mb-2">
                    <Presentation className="w-10 h-10 mx-auto" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    {selectedPresentation.slidesPreview?.[activeSlideIndex]?.title || selectedPresentation.title}
                  </h2>
                  <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
                    {selectedPresentation.slidesPreview?.[activeSlideIndex]?.summary || selectedPresentation.topic}
                  </p>
                </div>

                {/* Slide Footer */}
                <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-500">
                  <span>Müzik & Sahne Sanatları Eğitimi</span>
                  <span>PowerPoint İnteraktif Sunum Modu</span>
                </div>
              </div>

              {/* Slide Controller */}
              <div className="flex items-center gap-4 mt-6">
                <button
                  onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                  disabled={activeSlideIndex === 0}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Önceki Slayt
                </button>

                <div className="flex items-center gap-1.5">
                  {(selectedPresentation.slidesPreview || [1, 2, 3, 4]).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`w-3 h-3 rounded-full transition-all cursor-pointer ${
                        activeSlideIndex === idx ? 'bg-orange-500 w-6' : 'bg-slate-700 hover:bg-slate-600'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={() =>
                    setActiveSlideIndex((prev) =>
                      Math.min((selectedPresentation.slidesPreview?.length || 4) - 1, prev + 1)
                    )
                  }
                  disabled={
                    activeSlideIndex === (selectedPresentation.slidesPreview?.length || 4) - 1
                  }
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  Sonraki Slayt <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROFESSIONAL MAARIF MODEL ZÜMRE PRINT & SHARE MODAL */}
      <ZumrePrintModal
        minutes={selectedMinutesForPrint}
        onClose={() => setSelectedMinutesForPrint(null)}
        onShowNotification={onShowNotification}
      />

      {/* AI MAARIF MODEL ZÜMRE TUTANAĞI OLUŞTURUCU MODAL */}
      <AiZumreModal
        isOpen={showAiZumreModal}
        onClose={() => setShowAiZumreModal(false)}
        onSaveMinutes={onSaveMinutes}
        onOpenPrint={(m) => setSelectedMinutesForPrint(m)}
        onShowNotification={onShowNotification}
      />

      {/* AI MEB Lesson Plan Assistant Modal */}
      <AiLessonPlanModal
        isOpen={showAiPlanModal}
        onClose={() => setShowAiPlanModal(false)}
        defaultGrade={planGradeFilter !== 'all' ? planGradeFilter : '5-A'}
        onApplyPlans={(newPlans) => {
          newPlans.forEach((p) => onSavePlan(p));
          if (newPlans.length > 0) {
            setSubTab(newPlans[0].type);
          }
        }}
      />
    </div>
  );
};
