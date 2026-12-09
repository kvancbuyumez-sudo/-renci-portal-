import React, { useState } from 'react';
import {
  Sparkles,
  Calendar,
  BookOpen,
  CheckCircle,
  Clock,
  Layers,
  Music,
  Check,
  X,
  RefreshCw,
  Sliders,
  ChevronRight,
  Info,
  ArrowRight,
  Download,
  Printer,
  Edit3
} from 'lucide-react';
import { LessonPlan } from '../types';

interface AiLessonPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyPlans: (plans: LessonPlan[]) => void;
  defaultGrade?: string;
}

// 38-week MEB school calendar metadata helper
const MEB_WEEKS = [
  { week: 1, month: 'Eylül', label: '1. Hafta (Okula Uyum & Açılış)', event: 'İlköğretim Haftası' },
  { week: 2, month: 'Eylül', label: '2. Hafta', event: 'Müzikle Tanışma & Ses Açma' },
  { week: 3, month: 'Eylül', label: '3. Hafta', event: 'Temel Ritmik Kalıplar' },
  { week: 4, month: 'Ekim', label: '4. Hafta', event: 'Seslerin Dünyası & Dinleme' },
  { week: 5, month: 'Ekim', label: '5. Hafta', event: 'Doğal & Yapay Sesler' },
  { week: 6, month: 'Ekim', label: '6. Hafta', event: 'Porte ve Anahtarlar' },
  { week: 7, month: 'Ekim', label: '7. Hafta', event: 'Milli Marşlarımız & Şarkılar' },
  { week: 8, month: 'Ekim', label: '8. Hafta', event: '29 Ekim Cumhuriyet Bayramı' },
  { week: 9, month: 'Kasım', label: '9. Hafta', event: 'Atatürk ve Müzik Devrimi' },
  { week: 10, month: 'Kasım', label: '10. Hafta', event: '10 Kasım Atatürk’ü Anma Haftası' },
  { week: 11, month: 'Kasım', label: '11. Hafta', event: 'Ara Tatil Sonrası Toparlanma' },
  { week: 12, month: 'Kasım', label: '12. Hafta', event: '24 Kasım Öğretmenler Günü' },
  { week: 13, month: 'Aralık', label: '13. Hafta', event: 'Notaların Süre Değerleri' },
  { week: 14, month: 'Aralık', label: '14. Hafta', event: 'Orff Çalgıları ile Eşlik' },
  { week: 15, month: 'Aralık', label: '15. Hafta', event: 'Türk Halk Müziği Ezgileri' },
  { week: 16, month: 'Aralık', label: '16. Hafta', event: 'Kanon & Çoksesli Deneyimler' },
  { week: 17, month: 'Ocak', label: '17. Hafta', event: '1. Dönem Değerlendirme & Tekrar' },
  { week: 18, month: 'Ocak', label: '18. Hafta', event: '1. Dönem Sonu & Müziksel Dinleti' },
  // 2. Dönem
  { week: 19, month: 'Şubat', label: '19. Hafta', event: '2. Dönem Açılışı & Ses Alıştırmaları' },
  { week: 20, month: 'Şubat', label: '20. Hafta', event: 'Müzik Türleri ve Çalgı Aileleri' },
  { week: 21, month: 'Şubat', label: '21. Hafta', event: 'Üflemeli ve Vurmalı Çalgılar' },
  { week: 22, month: 'Mart', label: '22. Hafta', event: 'İstiklal Marşı Doğru Söyleme' },
  { week: 23, month: 'Mart', label: '23. Hafta', event: '12 Mart İstiklal Marşı’nın Kabulü' },
  { week: 24, month: 'Mart', label: '24. Hafta', event: '18 Mart Çanakkale Zaferi Şarkıları' },
  { week: 25, month: 'Mart', label: '25. Hafta', event: 'Beden Perküsyonu & Ritm Çalışması' },
  { week: 26, month: 'Nisan', label: '26. Hafta', event: 'Dünya Müzikleri ve Kültürler' },
  { week: 27, month: 'Nisan', label: '27. Hafta', event: '23 Nisan Çocuk Şarkıları & Provalar' },
  { week: 28, month: 'Nisan', label: '28. Hafta', event: '23 Nisan Ulusal Egemenlik Bayramı' },
  { week: 29, month: 'Nisan', label: '29. Hafta', event: 'Bahar Şarkıları ve Ezgiler' },
  { week: 30, month: 'Mayıs', label: '30. Hafta', event: 'Melodika ve Blokflüt Etütleri' },
  { week: 31, month: 'Mayıs', label: '31. Hafta', event: 'Gençlik Marşları ve Ritim' },
  { week: 32, month: 'Mayıs', label: '32. Hafta', event: '19 Mayıs Atatürk’ü Anma Bayramı' },
  { week: 33, month: 'Mayıs', label: '33. Hafta', event: 'Müzik ve Teknoloji (Dijital Müzik)' },
  { week: 34, month: 'Haziran', label: '34. Hafta', event: 'Sınıf Korosu ve Birlikte Söyleme' },
  { week: 35, month: 'Haziran', label: '35. Hafta', event: 'Yıl Sonu Konseri Provaları' },
  { week: 36, month: 'Haziran', label: '36. Hafta', event: 'Yıl Sonu Değerlendirmesi & Kapanış' }
];

export const AiLessonPlanModal: React.FC<AiLessonPlanModalProps> = ({
  isOpen,
  onClose,
  onApplyPlans,
  defaultGrade = '5-A'
}) => {
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [selectedWeek, setSelectedWeek] = useState<number>(() => {
    // Current date week approximation
    const now = new Date();
    const month = now.getMonth(); // 0 = Jan
    if (month >= 8) return 4; // Oct
    if (month <= 0) return 17; // Jan
    if (month >= 1 && month <= 5) return 28; // Spring
    return 1;
  });
  const [grade, setGrade] = useState<string>(defaultGrade);
  const [customFocus, setCustomFocus] = useState<string>('');
  
  // Loading & Generation state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Result state
  const [generatedResult, setGeneratedResult] = useState<any | null>(null);
  const [activePreviewTab, setActivePreviewTab] = useState<'haftalik' | 'gunluk' | 'yillik'>('haftalik');

  // Selection to apply
  const [applyHaftalik, setApplyHaftalik] = useState<boolean>(true);
  const [applyGunluk, setApplyGunluk] = useState<boolean>(true);
  const [applyYillik, setApplyYillik] = useState<boolean>(true);

  if (!isOpen) return null;

  const currentWeekMeta = MEB_WEEKS.find((w) => w.week === selectedWeek) || {
    week: selectedWeek,
    month: selectedWeek <= 18 ? '1. Dönem' : '2. Dönem',
    label: `${selectedWeek}. Hafta`,
    event: 'Standart MEB Müfredat Haftası'
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    setGeneratedResult(null);

    const steps = [
      'MEB Müzik Dersi Öğretim Programı ve güncel müfredat taranıyor...',
      `${academicYear} ${selectedWeek}. Hafta kazanım kodları ve öğrenme alanları belirleniyor...`,
      `${grade} seviyesine uygun şarkılar, çalgılar ve 40 dakikalık ders akışı oluşturuluyor...`,
      'Haftalık plan, günlük ders akışı ve yıllık plan çizelgesi derleniyor...'
    ];

    let stepIndex = 0;
    setLoadingStep(steps[0]);
    const stepInterval = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length;
      setLoadingStep(steps[stepIndex]);
    }, 1800);

    try {
      const response = await fetch('/api/gemini/lesson-plans/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          academicYear,
          weekNumber: selectedWeek,
          grade,
          term: selectedWeek <= 18 ? '1. Dönem' : '2. Dönem',
          focus: customFocus.trim()
        })
      });

      const data = await response.json();
      clearInterval(stepInterval);

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Ders planı oluşturulamadı.');
      }

      setGeneratedResult(data.data);
    } catch (err: any) {
      clearInterval(stepInterval);
      console.error('AI Plan Error:', err);
      setErrorMessage(
        err.message || 'Yapay zeka plan servisine erişilirken bir hata oluştu. Lütfen tekrar deneyiniz.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyToPlans = () => {
    if (!generatedResult) return;

    const plansToSave: LessonPlan[] = [];
    const timestamp = Date.now();

    // 1. Haftalık Plan
    if (applyHaftalik && generatedResult.weeklyPlan) {
      const p = generatedResult.weeklyPlan;
      const weekly: LessonPlan = {
        id: `lp-haftalik-${timestamp}-1`,
        type: 'haftalik',
        title: p.title || `${grade} - ${selectedWeek}. Hafta Müzik Dersi Haftalık Planı`,
        grade: p.grade || grade,
        weekNumber: selectedWeek,
        unitName: p.unitName || generatedResult.unitName || 'Müzik Dersi Haftalık Kazanımları',
        learningOutcomes: p.learningOutcomes || generatedResult.learningOutcomes || [],
        activities: p.activities || [
          'Ses açma ve nefes çalışmaları',
          'Şarkı öğretimi ve solfej',
          'Ritmik eşlik ve değerlendirme'
        ],
        songsAndPieces: p.songsAndPieces || generatedResult.songsAndPieces || [],
        instrumentsUsed: p.instrumentsUsed || generatedResult.instrumentsUsed || ['Piyano', 'Orff Çalgıları'],
        materialsAndTech: p.materialsAndTech || generatedResult.materialsAndTech || ['Akıllı Tahta', 'PowerPoint Sunumu'],
        assessmentMethod: p.assessmentMethod || generatedResult.assessmentMethod || 'Ders içi gözlem ölçeği',
        notes: p.notes || `MEB Müfredatı (${academicYear} - ${selectedWeek}. Hafta - ${currentWeekMeta.event}) baz alınarak yapay zeka ile hazırlandı.`
      };
      plansToSave.push(weekly);
    }

    // 2. Günlük Ders Akışı
    if (applyGunluk && generatedResult.dailyFlow) {
      const p = generatedResult.dailyFlow;
      const daily: LessonPlan = {
        id: `lp-gunluk-${timestamp}-2`,
        type: 'gunluk',
        title: p.title || `${grade} - ${selectedWeek}. Hafta 40 Dk Günlük Ders Akışı`,
        grade: p.grade || grade,
        weekNumber: selectedWeek,
        unitName: p.unitName || `${generatedResult.unitName} - Ders Akışı`,
        learningOutcomes: p.learningOutcomes || generatedResult.learningOutcomes || [],
        activities: p.activities || [
          '00-05 Dk: Giriş, yoklama ve ses ısınma alıştırmaları',
          '05-10 Dk: Nefes tekniği ve dikkat çekme melodisi',
          '10-20 Dk: Konu işlenişi ve şarkının söz/melodi tahlili',
          '20-35 Dk: Birlikte söyleme, çalgı eşliği ve ritm kalıbı tekrarı',
          '35-40 Dk: Bireysel/grup sunumu, geri bildirim ve kapanış'
        ],
        songsAndPieces: p.songsAndPieces || generatedResult.songsAndPieces || [],
        instrumentsUsed: p.instrumentsUsed || generatedResult.instrumentsUsed || ['Orff Çalgıları', 'Melodika'],
        materialsAndTech: p.materialsAndTech || generatedResult.materialsAndTech || ['Akıllı Tahta', 'Ders Sunumu'],
        assessmentMethod: p.assessmentMethod || 'Ders sonu soru-cevap ve ritm eşlik kontrolü',
        notes: p.notes || `40 Dakikalık ders saati akışı (${currentWeekMeta.event})`
      };
      plansToSave.push(daily);
    }

    // 3. Yıllık Plan Maddesi
    if (applyYillik && generatedResult.annualPlanEntry) {
      const p = generatedResult.annualPlanEntry;
      const annual: LessonPlan = {
        id: `lp-yillik-${timestamp}-3`,
        type: 'yillik',
        title: p.title || `${grade} - Yıllık Müfredat Planı ${selectedWeek}. Hafta Satırı`,
        grade: p.grade || grade,
        weekNumber: selectedWeek,
        unitName: p.unitName || generatedResult.unitName || 'Yıllık Müfredat Ünitesi',
        learningOutcomes: p.learningOutcomes || generatedResult.learningOutcomes || [],
        activities: p.activities || ['Müfredat etkinlikleri ve dinleme çalışmaları'],
        songsAndPieces: p.songsAndPieces || generatedResult.songsAndPieces || [],
        instrumentsUsed: p.instrumentsUsed || generatedResult.instrumentsUsed || ['Çalgı Takımı'],
        materialsAndTech: p.materialsAndTech || generatedResult.materialsAndTech || ['MEB Müzik Ders Kitabı'],
        assessmentMethod: p.assessmentMethod || 'Dönemlik performans ve ritm tekrar rubriği',
        notes: p.notes || `Resmi Yıllık Plan Maddesi • ${academicYear} • Belirli Gün/Hafta: ${currentWeekMeta.event}`
      };
      plansToSave.push(annual);
    }

    if (plansToSave.length > 0) {
      onApplyPlans(plansToSave);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Header */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 px-6 py-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-amber-300 shadow-inner">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Yapay Zekâ Ders Planı Asistanı
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 shadow-xs">
                  MEB Müfredatı
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-0.5">
                Eğitim-öğretim yılına ve seçtiğiniz haftaya ait resmi kazanımları ve şarkıları internetten araştırıp hazırlar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Scrollable */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-slate-800">
          {/* Top Form Controls: Academic Year, Grade, Week */}
          <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Academic Year */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Eğitim-Öğretim Yılı</span>
                </label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full text-xs font-bold bg-white text-slate-800 border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-2xs"
                >
                  <option value="2025-2026">2025-2026 Eğitim Öğretim Yılı</option>
                  <option value="2024-2025">2024-2025 Eğitim Öğretim Yılı</option>
                  <option value="2026-2027">2026-2027 Eğitim Öğretim Yılı</option>
                </select>
              </div>

              {/* Grade Level */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Sınıf / Kademe Düzeyi</span>
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full text-xs font-bold bg-white text-slate-800 border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-2xs"
                >
                  <optgroup label="Ortaokul">
                    <option value="5-A">5-A (5. Sınıf)</option>
                    <option value="5-B">5-B (5. Sınıf)</option>
                    <option value="5. Sınıf">5. Sınıf Genel</option>
                    <option value="6-A">6-A (6. Sınıf)</option>
                    <option value="6. Sınıf">6. Sınıf Genel</option>
                    <option value="7-A">7-A (7. Sınıf)</option>
                    <option value="7. Sınıf">7. Sınıf Genel</option>
                    <option value="8-A">8-A (8. Sınıf)</option>
                    <option value="8. Sınıf">8. Sınıf Genel</option>
                  </optgroup>
                  <optgroup label="İlkokul">
                    <option value="1-A">1-A (1. Sınıf)</option>
                    <option value="2-A">2-A (2. Sınıf)</option>
                    <option value="3-A">3-A (3. Sınıf)</option>
                    <option value="4-A">4-A (4. Sınıf)</option>
                    <option value="İlkokul (1-4)">İlkokul (1-4. Sınıflar)</option>
                  </optgroup>
                  <optgroup label="Okul Öncesi & Lise">
                    <option value="Okul Öncesi">Okul Öncesi / Anasınıfı</option>
                    <option value="Lise 9">9. Sınıf (Lise)</option>
                    <option value="Lise 10">10. Sınıf (Lise)</option>
                    <option value="Lise 11">11. Sınıf (Lise)</option>
                    <option value="Lise 12">12. Sınıf (Lise)</option>
                  </optgroup>
                </select>
              </div>

              {/* Selected Week Indicator Card */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Dönem & Hafta Durumu</span>
                </label>
                <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="text-xs font-black text-indigo-900 block">
                      {selectedWeek}. Hafta • {currentWeekMeta.month}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium truncate max-w-[170px] block">
                      {selectedWeek <= 18 ? '1. Dönem' : '2. Dönem'} • {currentWeekMeta.event}
                    </span>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-mono font-bold">
                    Hafta #{selectedWeek}
                  </span>
                </div>
              </div>
            </div>

            {/* Week Selector Grid / Slider */}
            <div className="space-y-2 pt-2 border-t border-slate-200/70">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Kaçıncı Haftanın Planı Hazırlansın? (1 - 36. Hafta)</span>
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  {selectedWeek}. Hafta Seçildi: <strong className="text-indigo-700">{currentWeekMeta.event}</strong>
                </span>
              </div>

              {/* Quick Preset Buttons for Popular Weeks */}
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                {[
                  { w: 1, label: '1. Hafta (Açılış)' },
                  { w: 8, label: '8. H. (29 Ekim)' },
                  { w: 10, label: '10. H. (10 Kasım)' },
                  { w: 12, label: '12. H. (24 Kasım)' },
                  { w: 18, label: '18. H. (1. Dönem Sonu)' },
                  { w: 19, label: '19. H. (2. Dönem Başı)' },
                  { w: 24, label: '24. H. (18 Mart)' },
                  { w: 28, label: '28. H. (23 Nisan)' },
                  { w: 32, label: '32. H. (19 Mayıs)' },
                  { w: 36, label: '36. H. (Yıl Sonu)' }
                ].map((item) => (
                  <button
                    key={item.w}
                    type="button"
                    onClick={() => setSelectedWeek(item.w)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      selectedWeek === item.w
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Weeks Numbers Mini-Buttons (1-36) */}
              <div className="grid grid-cols-9 sm:grid-cols-12 md:grid-cols-18 gap-1 pt-1">
                {Array.from({ length: 36 }, (_, i) => i + 1).map((wNum) => {
                  const isSelected = selectedWeek === wNum;
                  const isSpecial = [8, 10, 12, 18, 19, 24, 28, 32].includes(wNum);

                  return (
                    <button
                      key={wNum}
                      type="button"
                      onClick={() => setSelectedWeek(wNum)}
                      title={`Hafta ${wNum}: ${MEB_WEEKS[wNum - 1]?.event || ''}`}
                      className={`h-8 rounded-lg text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs scale-105 z-10'
                          : isSpecial
                          ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      <span>{wNum}</span>
                      {isSpecial && !isSelected && (
                        <span className="w-1 h-1 rounded-full bg-amber-500 absolute bottom-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Teacher Note / Special Focus */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Özel Öğretmen Notu / Vurgusu (Opsiyonel)
              </label>
              <input
                type="text"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder="Örn: Orff çalgıları ile ritmik eşlik eklensin, melodika/flüt parmak etüdü olsun, koro ile birleştirilsin..."
                className="w-full text-xs bg-white text-slate-800 border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600 shadow-2xs"
              />
            </div>
          </div>

          {/* Action Trigger Button */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Yapay zekâ aracı MEB müfredatını analiz eder ve <strong>Haftalık</strong>, <strong>Günlük (40 dk)</strong> ve <strong>Yıllık Plan</strong> olmak üzere 3 formatı birden hazırlar.
              </span>
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0 ${
                isGenerating
                  ? 'bg-indigo-400 text-white cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-indigo-600/30'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Müfredat Araştırılıyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{selectedWeek}. Hafta Planlarını İnternetten Bul & Hazırla</span>
                </>
              )}
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>Hata:</strong> {errorMessage}
              </div>
            </div>
          )}

          {/* Loading Animation Card */}
          {isGenerating && (
            <div className="p-8 rounded-3xl bg-indigo-50/70 border border-indigo-100 flex flex-col items-center justify-center text-center space-y-3 animate-pulse">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Sparkles className="w-6 h-6 animate-spin" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-indigo-950">
                  MEB Müfredatı ve Plan Detayları Hazırlanıyor
                </h4>
                <p className="text-xs text-indigo-700 font-medium">
                  {loadingStep}
                </p>
              </div>
            </div>
          )}

          {/* Generated Result Preview Section */}
          {generatedResult && !isGenerating && (
            <div className="space-y-4 pt-2 border-t border-slate-200 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-2xl border border-indigo-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 block">
                    MEB Müfredatı Hazırlandı ({generatedResult.academicYear} • {generatedResult.grade})
                  </span>
                  <h4 className="text-sm sm:text-base font-black text-slate-900 mt-0.5">
                    {generatedResult.unitName}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Konu: <strong>{generatedResult.themeOrTopic}</strong> • {generatedResult.notableDayOrWeek}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> 3 Plan Hazır
                  </span>
                </div>
              </div>

              {/* Preview Tabs: Haftalık, Günlük, Yıllık */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-scrollbar">
                {[
                  { id: 'haftalik', label: '📅 Haftalık Plan Önizlemesi', desc: 'Genel hafta akışı ve kazanımlar' },
                  { id: 'gunluk', label: '⏱️ Günlük Ders Akışı (40 Dk)', desc: 'Dakika dakika ders aşamaları' },
                  { id: 'yillik', label: '📑 Yıllık Plan Maddesi', desc: 'Müfredat tablosu satırı' }
                ].map((t) => {
                  const isActive = activePreviewTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActivePreviewTab(t.id as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Haftalık Plan Preview */}
              {activePreviewTab === 'haftalik' && generatedResult.weeklyPlan && (
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                        Haftalık Plan Başlığı
                      </span>
                      <h5 className="text-sm font-black text-slate-900">
                        {generatedResult.weeklyPlan.title}
                      </h5>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 text-xs font-bold shrink-0">
                      {generatedResult.grade} • {selectedWeek}. Hafta
                    </span>
                  </div>

                  {/* Learning Outcomes */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      Hedeflenen MEB Kazanımları:
                    </span>
                    <ul className="space-y-1">
                      {generatedResult.weeklyPlan.learningOutcomes?.map((out: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{out}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Songs & Instruments */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-indigo-600" />
                        <span>İşlenecek Şarkı / Eserler:</span>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {generatedResult.weeklyPlan.songsAndPieces?.map((song: string, idx: number) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-900 border border-purple-200 text-xs font-semibold"
                          >
                            🎵 {song}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                        Kullanılacak Çalgılar & Materyaller:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {generatedResult.weeklyPlan.instrumentsUsed?.map((inst: string, idx: number) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-xs font-medium"
                          >
                            🎺 {inst}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Activities */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      Haftalık Öğrenme Etkinlikleri:
                    </span>
                    <div className="space-y-1">
                      {generatedResult.weeklyPlan.activities?.map((act: string, idx: number) => (
                        <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800">
                          {act}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Assessment */}
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-950">
                    <span className="font-bold block text-emerald-900 mb-0.5">Ölçme ve Değerlendirme Yöntemi:</span>
                    {generatedResult.weeklyPlan.assessmentMethod}
                  </div>
                </div>
              )}

              {/* Tab 2: Günlük Ders Akışı Preview */}
              {activePreviewTab === 'gunluk' && generatedResult.dailyFlow && (
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                        40 Dakikalık Ders Süreci
                      </span>
                      <h5 className="text-sm font-black text-slate-900">
                        {generatedResult.dailyFlow.title}
                      </h5>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 text-xs font-bold shrink-0">
                      ⏱️ 40 Dakika Planı
                    </span>
                  </div>

                  {/* Minute by minute flow */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      Aşamalı Ders Akışı:
                    </span>
                    <div className="space-y-2">
                      {generatedResult.dailyFlow.activities?.map((step: string, idx: number) => {
                        const parts = step.split(':');
                        const time = parts[0];
                        const text = parts.slice(1).join(':');

                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3"
                          >
                            <span className="px-2 py-1 rounded-lg bg-indigo-600 text-white font-mono text-[11px] font-bold shrink-0">
                              {time}
                            </span>
                            <span className="text-xs text-slate-800 pt-0.5 font-medium leading-relaxed">
                              {text || step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick summary notes */}
                  <div className="p-3 rounded-xl bg-slate-100/90 text-xs text-slate-700">
                    <span className="font-bold block text-slate-900 mb-0.5">Ders Sonu Değerlendirmesi:</span>
                    {generatedResult.dailyFlow.assessmentMethod}
                  </div>
                </div>
              )}

              {/* Tab 3: Yıllık Plan Maddesi Preview */}
              {activePreviewTab === 'yillik' && generatedResult.annualPlanEntry && (
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                        Resmi Yıllık Plan Tablosu
                      </span>
                      <h5 className="text-sm font-black text-slate-900">
                        {generatedResult.annualPlanEntry.title}
                      </h5>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-xs font-bold shrink-0">
                      📑 Yıllık Plan Çizelgesi
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="p-2.5 border-b border-r border-slate-200">Hafta / Ay</th>
                          <th className="p-2.5 border-b border-r border-slate-200">Belirli Gün/Hafta</th>
                          <th className="p-2.5 border-b border-r border-slate-200">Ünite / Öğrenme Alanı</th>
                          <th className="p-2.5 border-b border-slate-200">Kazanımlar & Şarkılar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        <tr className="bg-white">
                          <td className="p-2.5 border-r border-slate-200 font-bold font-mono">
                            {selectedWeek}. Hafta<br />
                            <span className="text-[10px] text-slate-500 font-normal">{currentWeekMeta.month}</span>
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-semibold text-indigo-900">
                            {currentWeekMeta.event}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-medium">
                            {generatedResult.annualPlanEntry.unitName}
                          </td>
                          <td className="p-2.5 space-y-1">
                            <div className="font-semibold text-slate-800">
                              {generatedResult.annualPlanEntry.learningOutcomes?.[0] || 'Kazanım maddesi'}
                            </div>
                            <div className="text-[11px] text-purple-700">
                              Şarkı: {generatedResult.annualPlanEntry.songsAndPieces?.join(', ') || 'Belirtilmedi'}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-600">
                    {generatedResult.annualPlanEntry.notes}
                  </div>
                </div>
              )}

              {/* Target Selection & Apply Options */}
              <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Uygulama Hedeflerini Seçiniz
                    </h5>
                    <p className="text-[11px] text-slate-400">
                      Hazırlanan plan paketini hangi bölümlere uygulamak istiyorsanız işaretleyiniz:
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-400 font-bold">
                    {[applyHaftalik, applyGunluk, applyYillik].filter(Boolean).length} / 3 Plan Seçili
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Haftalik checkbox */}
                  <label
                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                      applyHaftalik
                        ? 'bg-indigo-950/70 border-indigo-500 text-white'
                        : 'bg-slate-800/60 border-slate-700 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={applyHaftalik}
                      onChange={(e) => setApplyHaftalik(e.target.checked)}
                      className="w-4 h-4 rounded-md text-indigo-600 accent-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold block">Haftalık Planlara Ekle</span>
                      <span className="text-[10px] opacity-70">Genel haftalık müfredat</span>
                    </div>
                  </label>

                  {/* Gunluk checkbox */}
                  <label
                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                      applyGunluk
                        ? 'bg-indigo-950/70 border-indigo-500 text-white'
                        : 'bg-slate-800/60 border-slate-700 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={applyGunluk}
                      onChange={(e) => setApplyGunluk(e.target.checked)}
                      className="w-4 h-4 rounded-md text-indigo-600 accent-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold block">Günlük Akışlara Ekle</span>
                      <span className="text-[10px] opacity-70">40 dk aşamalı ders planı</span>
                    </div>
                  </label>

                  {/* Yillik checkbox */}
                  <label
                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                      applyYillik
                        ? 'bg-indigo-950/70 border-indigo-500 text-white'
                        : 'bg-slate-800/60 border-slate-700 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={applyYillik}
                      onChange={(e) => setApplyYillik(e.target.checked)}
                      className="w-4 h-4 rounded-md text-indigo-600 accent-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold block">Yıllık Planlara Ekle</span>
                      <span className="text-[10px] opacity-70">Resmi müfredat tablosu</span>
                    </div>
                  </label>
                </div>

                {/* Final Apply Button */}
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                  >
                    Vazgeç
                  </button>

                  <button
                    type="button"
                    onClick={handleApplyToPlans}
                    disabled={!applyHaftalik && !applyGunluk && !applyYillik}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 cursor-pointer transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>Seçilen Planları Sisteme Kaydet & Uygula</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
