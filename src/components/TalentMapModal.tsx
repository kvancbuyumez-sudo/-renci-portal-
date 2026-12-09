import React, { useRef, useState, useEffect } from 'react';
import { Student } from '../types';
import { TalentRadarChart } from './TalentRadarChart';
import { exportTalentMapExactPdf } from '../utils/pdfTalentMapExport';
import { loadAppSettings, saveAppSettings } from '../utils/storage';
import {
  X,
  Printer,
  Share2,
  Sparkles,
  Award,
  Music,
  User,
  CheckCircle2,
  Calendar,
  Send,
  Mail,
  GraduationCap,
  FileCheck2,
  Loader2,
  Edit3,
  Check
} from 'lucide-react';

interface TalentMapModalProps {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

export const TalentMapModal: React.FC<TalentMapModalProps> = ({
  student,
  isOpen,
  onClose
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfStatusNotice, setPdfStatusNotice] = useState<string | null>(null);

  // Editable report title and signatures from App Settings
  const [reportTitle, setReportTitle] = useState('MÜZİK YETENEK VE İŞİTME HARİTASI');
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  const [teacherName, setTeacherName] = useState('Müzik Zümre Öğretmeni');
  const [teacherTitle, setTeacherTitle] = useState('Müzik Zümre Öğretmeni');
  const [principalName, setPrincipalName] = useState('Okul Müdürü');
  const [principalTitle, setPrincipalTitle] = useState('Okul Müdürü');
  const [isEditingSignatures, setIsEditingSignatures] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const settings = loadAppSettings();
      if (settings.teacherName) setTeacherName(settings.teacherName);
      if (settings.teacherTitle) setTeacherTitle(settings.teacherTitle);
      if (settings.principalName) setPrincipalName(settings.principalName);
      if (settings.principalTitle) setPrincipalTitle(settings.principalTitle);
    }
  }, [isOpen]);

  if (!isOpen || !student) return null;

  const ms = student.musicSkills || {
    rhythmScore: 85,
    solfegeScore: 80,
    pitchDiscriminationScore: 85,
    instrumentScore: 80,
    vocalAccuracyScore: 80,
    evaluationDate: new Date().toISOString().split('T')[0],
    notes: 'Öğrencinin müziksel algısı, ritmik hafızası ve kulak gelişimi çok iyi durumdadır.',
    recommendations: 'Keman, Piyano veya Okul Korosu için tavsiye edilir.'
  };

  const rhythm = ms.rhythmScore ?? 80;
  const solfege = ms.solfegeScore ?? 75;
  const pitchDiscrimination = ms.pitchDiscriminationScore ?? 80;
  const instrument = ms.instrumentScore ?? 75;
  const vocalAccuracy = ms.vocalAccuracyScore ?? 75;

  const averageScore = Math.round(
    (rhythm + solfege + pitchDiscrimination + instrument + vocalAccuracy) / 5
  );

  const getScoreBadge = (score: number) => {
    if (score >= 90) return { label: 'Üstün Yetenek', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (score >= 80) return { label: 'İleri Düzey', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    if (score >= 70) return { label: 'Yetkin / Gelişiyor', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    if (score >= 60) return { label: 'Temel Düzey', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { label: 'Geliştirilmeli', color: 'bg-rose-50 text-rose-700 border-rose-200' };
  };

  // Determine strengths dynamically if not provided
  const generatedStrengths: string[] = [];
  if (rhythm >= 85) generatedStrengths.push('🎯 Üstün Ritm & Zamanlama Kulağı');
  if (pitchDiscrimination >= 85) generatedStrengths.push('👂 Keskin İncelik-Kalınlık (Tiz-Pes) Ayrımı');
  if (solfege >= 80) generatedStrengths.push('🎵 Güçlü Melodi & Solfej Hafızası');
  if (vocalAccuracy >= 80) generatedStrengths.push('🎤 Doğru Perdeden Ses Verme (İşitme)');
  if (instrument >= 80) generatedStrengths.push('🎻 Motor Koordinasyon & Çalgı Yatkınlığı');
  if (generatedStrengths.length === 0) generatedStrengths.push('🌱 İstikrarlı Gelişim Potansiyeli');

  const strengthsToDisplay = ms.strengths && ms.strengths.length > 0 ? ms.strengths : generatedStrengths;

  const handlePrint = () => {
    if (!reportRef.current) {
      window.print();
      return;
    }

    const printContent = reportRef.current.innerHTML;
    const printWindow = window.open('', '_blank', 'width=850,height=950');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${student.fullName} - Müzik Yetenek ve Kulak Haritası</title>
            <meta charset="utf-8" />
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
              @media print {
                @page { size: A4 portrait; margin: 10mm; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff !important; }
              }
              body { font-family: system-ui, -apple-system, sans-serif; background: #fff; padding: 12px; color: #1e293b; }
            </style>
          </head>
          <body>
            <div>${printContent}</div>
            <script>
              setTimeout(() => {
                window.print();
                window.close();
              }, 400);
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      window.print();
    }
  };

  const handleDownloadOnlyPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const { filename } = await exportTalentMapExactPdf(reportRef.current, student);
      setPdfStatusNotice(`✓ Yetenek Karnesi ("${filename}") ön izlemenin birebir aynısı (çok eksenli radar, renkler ve düzen dahil) yüksek çözünürlüklü resmi PDF olarak indirildi.`);
      setTimeout(() => setPdfStatusNotice(null), 8000);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleSendWhatsApp = async () => {
    setIsGeneratingPdf(true);
    let generatedFilename = `${student.fullName}_Muzik_Yetenek_Karnesi.pdf`;
    try {
      const { filename } = await exportTalentMapExactPdf(reportRef.current, student);
      generatedFilename = filename;
      setPdfStatusNotice(`✓ Birebir renkli & radarlı Yetenek Karnesi PDF belgesi ("${filename}") cihazınıza indirildi. WhatsApp sohbet ekranında dosya eki olarak gönderebilirsiniz.`);
      setTimeout(() => setPdfStatusNotice(null), 9000);
    } catch (err) {
      console.error('PDF export failed before WhatsApp:', err);
    } finally {
      setIsGeneratingPdf(false);
    }

    const parentPhone = student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || '';
    const cleanPhone = parentPhone.replace(/\D/g, '');
    const instText = student.instrumentInfo?.playsInstrument
      ? `${student.instrumentInfo.instrumentName || 'Enstrüman'} (${student.instrumentInfo.experienceYears || 1} Yıllık, ${student.instrumentInfo.level || 'Orta'}, Devam: ${student.instrumentInfo.lessonStatus || 'Devam Ediyor'})`
      : 'Henüz bir enstrüman çalmıyor';

    const message = `Sayın Velimiz, ${student.fullName} öğrencimizin resmi "Müzik Dersi Yetenek Karnesi ve Çok Eksenli Kulak Haritası" PDF olarak hazırlanmıştır (ekte yer almaktadır):

📊 Genel Yetenek Skoru: ${averageScore}/100 [${getScoreBadge(averageScore).label}]
- 1. Tek Ses Duyum: ${rhythm}/100
- 2. 2 Ses Duyum: ${pitchDiscrimination}/100
- 3. Ritm Tekrarı: ${solfege}/100
- 4. Ezgi Tekrarı: ${vocalAccuracy}/100
- 5. Enstrüman Çalma Düzeyi: ${instrument}/100
Enstrüman Durumu: ${instText}
Öğretmen Gözlemi: ${ms.notes || 'Başarılı gelişim göstermektedir.'}
Zümre Tavsiyesi: ${ms.recommendations || 'Çalışmalarına devamı tavsiye edilir.'}

Detaylı resmi karne PDF belgesi (${generatedFilename}) ekte bilginize sunulmuştur.`;

    const url = cleanPhone
      ? `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`
      : `https://web.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleSendEmail = async () => {
    setIsGeneratingPdf(true);
    let generatedFilename = `${student.fullName}_Muzik_Yetenek_Karnesi.pdf`;
    try {
      const { filename } = await exportTalentMapExactPdf(reportRef.current, student);
      generatedFilename = filename;
      setPdfStatusNotice(`✓ Birebir renkli & radarlı Yetenek Karnesi PDF belgesi ("${filename}") cihazınıza indirildi. E-postanıza ek olarak iliştirebilirsiniz.`);
      setTimeout(() => setPdfStatusNotice(null), 9000);
    } catch (err) {
      console.error('PDF export failed before Email:', err);
    } finally {
      setIsGeneratingPdf(false);
    }

    const email = student.parentInfo?.motherEmail || student.parentInfo?.fatherEmail || '';
    const subject = encodeURIComponent(`${student.fullName} - Müzik Yetenek ve Kulak Değerlendirme Raporu (PDF Ektedir)`);
    const instText = student.instrumentInfo?.playsInstrument
      ? `${student.instrumentInfo.instrumentName || 'Enstrüman'} (${student.instrumentInfo.experienceYears || 1} Yıllık - ${student.instrumentInfo.level || 'Orta'}, Devam Durumu: ${student.instrumentInfo.lessonStatus || 'Devam Ediyor'})`
      : 'Henüz bir enstrüman çalmıyor';

    const body = encodeURIComponent(`Sayın Velimiz,

${student.fullName} isimli öğrencimizin müzik yetenek ve kulak değerlendirme sonuçları ve resmi gelişim karnesi PDF formatında ekte yer almaktadır.

Genel Yetenek İndeksi: ${averageScore} / 100 (${getScoreBadge(averageScore).label})

Özet Puan Dağılımı:
1. Tek Ses Duyum (Pitch): ${rhythm} / 100
2. 2 Ses Duyum & Aralık Ayrımı: ${pitchDiscrimination} / 100
3. Ritm Tekrarı & Zamanlama: ${solfege} / 100
4. Ezgi Tekrarı & Melodik Hafıza: ${vocalAccuracy} / 100
5. Enstrüman Çalma & Koordinasyon: ${instrument} / 100

Enstrüman & Kurs Bilgisi:
${instText}
Eğitmen / Kurum: ${student.instrumentInfo?.instructorName || '-'} / ${student.instrumentInfo?.institution || '-'}

Öğretmen Değerlendirmesi:
${ms.notes || 'Öğrencinin müziksel işitme potansiyeli yüksektir.'}

Zümre Tavsiyesi:
${ms.recommendations || 'Enstrüman ve koro çalışmalarına devam etmesi önerilir.'}

Resmi Karne Belgesi: ${generatedFilename}

Müzik Bölümü & Zümre Başkanlığı`);

    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Actions Bar at Top */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold">Müzik Yetenek & Kulak Değerlendirme Haritası</h3>
              <p className="text-[11px] text-slate-400">Öğrenci müziksel işitme analizi ve gelişim karnesi</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isGeneratingPdf}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Yetenek haritasını yazdır"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Yazdır</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleSendWhatsApp}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
              title="Birebir renkli & radarlı PDF oluşturur ve WhatsApp ile veliye gönderme ekranını açar"
            >
              {isGeneratingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'WhatsApp (PDF ile)'}</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleSendEmail}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
              title="Birebir renkli & radarlı PDF oluşturur ve E-posta ile veliye gönderme ekranını açar"
            >
              {isGeneratingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'E-Posta (PDF ile)'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Alert if PDF was generated */}
        {pdfStatusNotice && (
          <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{pdfStatusNotice}</span>
          </div>
        )}

        {/* Printable Report Canvas */}
        <div ref={reportRef} className="p-8 overflow-y-auto space-y-6 flex-1 bg-white">
          {/* Official Header */}
          <div className="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600">
                MÜZİK ZÜMRE BAŞKANLIĞI • BİREYSEL GELİŞİM RAPORU
              </span>
              {isEditingTitle ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    className="text-xl font-black text-slate-900 tracking-tight border-b-2 border-blue-500 focus:outline-none bg-blue-50/50 px-1.5 py-0.5 rounded"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(false)}
                    className="px-2.5 py-1 text-xs bg-blue-600 text-white font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" /> Tamam
                  </button>
                </div>
              ) : (
                <div
                  className="flex items-center gap-2 group cursor-pointer"
                  onClick={() => setIsEditingTitle(true)}
                  title="PDF çıktısındaki başlığı değiştirmek için tıklayın"
                >
                  <h1 className="text-xl font-black text-slate-900 tracking-tight group-hover:text-blue-700 transition-colors">
                    {reportTitle}
                  </h1>
                  <Edit3 className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors opacity-60 group-hover:opacity-100" />
                </div>
              )}
              <p className="text-xs text-slate-500">
                Solfej, ritm, ses incelik-kalınlık ayrımı ve enstrüman koordinasyon karnesi
              </p>
            </div>

            {/* Overall Score Badge */}
            <div className="bg-slate-900 text-white rounded-2xl p-3.5 text-center min-w-[120px] shadow-sm">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">
                Yetenek İndeksi
              </span>
              <div className="text-3xl font-black text-amber-400 mt-0.5">
                {averageScore}
                <span className="text-xs font-normal text-slate-400">/100</span>
              </div>
              <span className="text-[10px] font-semibold text-emerald-400 block mt-0.5">
                {getScoreBadge(averageScore).label}
              </span>
            </div>
          </div>

          {/* Student Identity Card */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Öğrenci Adı Soyadı</span>
              <p className="font-bold text-slate-800 text-sm">{student.fullName}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Okul No & Sınıf</span>
              <p className="font-bold text-slate-800">#{student.studentNumber} • {student.grade}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Enstrüman Bilgisi</span>
              <p className="font-semibold text-slate-700">
                {student.instrumentInfo?.playsInstrument
                  ? `${student.instrumentInfo.instrumentName || 'Enstrüman'} (${student.instrumentInfo.level || 'Orta'})`
                  : 'Enstrüman Çalmıyor'}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Değerlendirme Tarihi</span>
              <p className="font-semibold text-slate-700 font-mono">
                {ms.evaluationDate || new Date().toISOString().split('T')[0]}
              </p>
            </div>
          </div>

          {/* Enstrüman & Eğitmen / Kurs Bilgisi Detay Bölümü */}
          <div className="bg-amber-50/40 rounded-2xl p-4 border border-amber-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                <Music className="w-4 h-4 text-amber-700" />
                Enstrüman & Eğitmen / Kurs Devam Durumu
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                (student.lessonStatus || student.instrumentInfo?.lessonStatus) === 'Devam Ediyor'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : (student.lessonStatus || student.instrumentInfo?.lessonStatus) === 'Ara Verdi'
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : (student.lessonStatus || student.instrumentInfo?.lessonStatus) === 'Bıraktı'
                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
              }`}>
                ● Ders Devam Durumu: {student.lessonStatus || student.instrumentInfo?.lessonStatus || 'Devam Ediyor'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs pt-1">
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/70">
                <span className="text-[10px] font-semibold text-slate-400 block">Enstrüman Var mı?</span>
                <span className="font-bold text-slate-800">
                  {student.instrumentInfo?.playsInstrument ? '✅ Evet, Çalıyor' : '❌ Hayır'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/70">
                <span className="text-[10px] font-semibold text-slate-400 block">Enstrüman Adı</span>
                <span className="font-bold text-blue-700">
                  {student.instrumentInfo?.playsInstrument ? (student.instrumentInfo.instrumentName || 'Belirtilmedi') : '-'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/70">
                <span className="text-[10px] font-semibold text-slate-400 block">Kaç Yıllık Deneyim?</span>
                <span className="font-bold text-slate-800 font-mono">
                  {student.instrumentInfo?.playsInstrument ? `${student.instrumentInfo.experienceYears || 1} Yıl` : '-'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/70">
                <span className="text-[10px] font-semibold text-slate-400 block">Seviyesi</span>
                <span className="font-bold text-purple-700">
                  {student.instrumentInfo?.playsInstrument ? (student.instrumentInfo.level || 'Başlangıç') : '-'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/70 col-span-2 sm:col-span-1">
                <span className="text-[10px] font-semibold text-slate-400 block">Eğitmen / Kurum</span>
                <span className="font-semibold text-slate-700 truncate block" title={`${student.instrumentInfo?.instructorName || '-'} (${student.instrumentInfo?.institution || '-'})`}>
                  {student.instrumentInfo?.instructorName ? `${student.instrumentInfo.instructorName}` : (student.instrumentInfo?.institution || '-')}
                </span>
              </div>
            </div>
          </div>

          {/* Radar Chart and Score Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Left: Interactive 5-Axis Radar Chart */}
            <div className="bg-slate-50/70 rounded-3xl p-4 border border-slate-200/80 flex flex-col items-center justify-center">
              <span className="text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider">
                Çok Eksenli Kulak & Yetenek Radarı
              </span>
              <TalentRadarChart
                rhythmScore={rhythm}
                pitchDiscriminationScore={pitchDiscrimination}
                solfegeScore={solfege}
                vocalAccuracyScore={vocalAccuracy}
                instrumentScore={instrument}
                size={290}
                showLabels={true}
              />
            </div>

            {/* Right: Dimension Breakdown Bars */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-blue-600" />
                <span>Boyutlara Göre Ayrıntılı Puanlar</span>
              </h3>

              {/* 1. Tek Ses Duyum */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">1. Tek Ses Duyum</span>
                  <span className="font-extrabold text-blue-600 font-mono">{rhythm}/100</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${rhythm}%` }} />
                </div>
                <p className="text-[10px] text-slate-400">Tekil piyano/enstrüman perdesini net algılama ve işitme</p>
              </div>

              {/* 2. 2 Ses Duyum */}
              <div className="bg-purple-50/50 p-3 rounded-xl border border-purple-200 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-purple-900">2. 2 Ses Duyum</span>
                  <span className="font-extrabold text-purple-700 font-mono">{pitchDiscrimination}/100</span>
                </div>
                <div className="w-full bg-purple-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-purple-600 h-full rounded-full transition-all duration-500" style={{ width: `${pitchDiscrimination}%` }} />
                </div>
                <p className="text-[10px] text-purple-600/80">Eşzamanlı veya ardışık 2 sesi ve aralıkları ayırt edebilme</p>
              </div>

              {/* 3. Ritm Tekrarı */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">3. Ritm Tekrarı</span>
                  <span className="font-extrabold text-emerald-600 font-mono">{solfege}/100</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full transition-all duration-500" style={{ width: `${solfege}%` }} />
                </div>
                <p className="text-[10px] text-slate-400">Verilen vuruş ve ritmik kalıpları eşzamanlı doğru tekrarlama</p>
              </div>

              {/* 4. Ezgi Tekrarı */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">4. Ezgi Tekrarı</span>
                  <span className="font-extrabold text-amber-600 font-mono">{vocalAccuracy}/100</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: `${vocalAccuracy}%` }} />
                </div>
                <p className="text-[10px] text-slate-400">Duyduğu melodik motifi kendi sesiyle tam perdesinde tekrarlama</p>
              </div>

              {/* 5. Enstrüman Çalma Düzeyi */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">5. Enstrüman Çalma Düzeyi</span>
                  <span className="font-extrabold text-pink-600 font-mono">{instrument}/100</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-pink-500 h-full rounded-full transition-all duration-500" style={{ width: `${instrument}%` }} />
                </div>
                <p className="text-[10px] text-slate-400">
                  {student.instrumentInfo?.playsInstrument
                    ? `${student.instrumentInfo.instrumentName || 'Enstrüman'} teknik hakimiyet ve performans notu`
                    : 'Enstrüman bilgisi yok (Temel koordinasyon)'}
                </p>
              </div>
            </div>
          </div>

          {/* Strengths Badges */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Öne Çıkan Yetenek Alanları & Güçlü Yönler
            </span>
            <div className="flex flex-wrap gap-2">
              {strengthsToDisplay.map((str, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold border border-slate-200 flex items-center gap-1.5 shadow-2xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {str}
                </span>
              ))}
            </div>
          </div>

          {/* Observations & Zümre Guidance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 space-y-1.5">
              <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                Öğretmen Değerlendirme & Gözlem Notu
              </span>
              <p className="text-xs text-slate-700 leading-relaxed italic">
                "{ms.notes || 'Öğrenci müziksel işitme çalışmalarına çok istekli katılmış, özellikle ritm ve tiz ses ayırt etmede yüksek başarı göstermiştir.'}"
              </p>
            </div>

            <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 space-y-1.5">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                Müzik Zümresi Enstrüman & Branş Önerisi
              </span>
              <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                🎯 {ms.recommendations || 'Keman, Piyano, Yan Flüt veya Okul Korosu Solistliği için yüksek potansiyele sahiptir.'}
              </p>
            </div>
          </div>

          {/* Footer Signatures */}
          <div className="pt-6 border-t border-slate-200">
            <div className="flex items-start justify-between text-xs text-slate-600 gap-4">
              {/* Sol: Müzik Zümre Öğretmeni */}
              <div className="space-y-1 min-w-[180px]">
                {isEditingSignatures ? (
                  <div className="space-y-1 bg-blue-50/60 p-2 rounded-xl border border-blue-200">
                    <span className="text-[10px] font-bold text-blue-800 block">Öğretmen İsim & Unvan</span>
                    <input
                      type="text"
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      placeholder="Öğretmen İsim Soyisim"
                      className="w-full text-xs font-bold text-slate-800 border border-blue-300 rounded px-1.5 py-1 bg-white"
                    />
                    <input
                      type="text"
                      value={teacherTitle}
                      onChange={(e) => setTeacherTitle(e.target.value)}
                      placeholder="Görevi (Müzik Zümre Öğretmeni)"
                      className="w-full text-[11px] text-slate-600 border border-slate-300 rounded px-1.5 py-0.5 bg-white"
                    />
                  </div>
                ) : (
                  <div>
                    <p className="font-extrabold text-slate-900 text-sm">{teacherName}</p>
                    <p className="text-[11px] font-medium text-slate-600">{teacherTitle}</p>
                    <p className="text-[10px] text-slate-400 mt-1">İmza & Kaşe</p>
                  </div>
                )}
              </div>

              {/* Orta: Düzenleme Butonu (PDF ve baskıda no-print ile gizlenir) */}
              <div className="no-print self-center text-center">
                <button
                  type="button"
                  onClick={() => {
                    if (isEditingSignatures) {
                      const curr = loadAppSettings();
                      saveAppSettings({
                        ...curr,
                        teacherName,
                        teacherTitle,
                        principalName,
                        principalTitle
                      });
                    }
                    setIsEditingSignatures(!isEditingSignatures);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-300"
                  title="PDF çıktısındaki isimleri ve unvanları düzenleyin"
                >
                  <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isEditingSignatures ? 'İsimleri Kaydet' : 'İmzaları Düzenle'}</span>
                </button>
              </div>

              {/* Sağ: Okul Müdürü */}
              <div className="space-y-1 text-right min-w-[180px]">
                {isEditingSignatures ? (
                  <div className="space-y-1 bg-blue-50/60 p-2 rounded-xl border border-blue-200 text-right">
                    <span className="text-[10px] font-bold text-blue-800 block">Müdür İsim & Unvan</span>
                    <input
                      type="text"
                      value={principalName}
                      onChange={(e) => setPrincipalName(e.target.value)}
                      placeholder="Okul Müdürü İsim Soyisim"
                      className="w-full text-xs font-bold text-slate-800 border border-blue-300 rounded px-1.5 py-1 bg-white text-right"
                    />
                    <input
                      type="text"
                      value={principalTitle}
                      onChange={(e) => setPrincipalTitle(e.target.value)}
                      placeholder="Unvan (Okul Müdürü)"
                      className="w-full text-[11px] text-slate-600 border border-slate-300 rounded px-1.5 py-0.5 bg-white text-right"
                    />
                  </div>
                ) : (
                  <div>
                    <p className="font-extrabold text-slate-900 text-sm">{principalName}</p>
                    <p className="text-[11px] font-medium text-slate-600">{principalTitle}</p>
                    <p className="text-[10px] text-slate-400 mt-1">Onay & Mühür</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
