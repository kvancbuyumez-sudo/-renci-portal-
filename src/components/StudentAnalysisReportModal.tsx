import React, { useState, useRef } from 'react';
import { Student, Ensemble, CalendarEvent } from '../types';
import { getActiveSchoolName, getActiveSchoolLogo } from '../utils/storage';
import {
  X,
  Printer,
  Share2,
  Mail,
  MessageCircle,
  FileText,
  Award,
  CheckCircle,
  AlertTriangle,
  Clock,
  Calendar,
  Music,
  Users,
  Sparkles,
  ChevronRight,
  TrendingUp,
  UserCheck,
  CheckCircle2,
  XCircle,
  Download,
  Compass,
  MessageSquare
} from 'lucide-react';
import { TalentRadarChart } from './TalentRadarChart';
import {
  exportTalentMapExactPdf,
  shareStudentTalentWhatsApp,
  shareStudentTalentEmail
} from '../utils/pdfTalentMapExport';

interface StudentAnalysisReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  initialStudentId?: string | null;
  ensembles: Ensemble[];
  calendarEvents: CalendarEvent[];
  schoolName?: string;
  portalTitle?: string;
}

export const StudentAnalysisReportModal: React.FC<StudentAnalysisReportModalProps> = ({
  isOpen,
  onClose,
  students,
  initialStudentId,
  ensembles,
  calendarEvents,
  schoolName,
  portalTitle = 'Müzik Zümre Portalı'
}) => {
  const effectiveSchoolName = getActiveSchoolName(schoolName);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || students[0]?.id || ''
  );
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const currentStudent =
    students.find((s) => s.id === selectedStudentId) || students[0];

  if (!currentStudent) return null;

  // 1. Ensembles & Attendance calculation
  const assignedEnsembles = ensembles.filter((e) =>
    (currentStudent.assignedEnsembleIds || []).includes(e.id) ||
    (e.studentIds || []).includes(currentStudent.id)
  );

  let totalRehearsalsCount = 0;
  let attendedCount = 0;
  let absentCount = 0;
  let excusedCount = 0;

  interface RehearsalLogItem {
    ensembleName: string;
    date: string;
    topic?: string;
    status: 'geldi' | 'gelmedi' | 'izinli' | 'raporlu' | 'gec';
    note?: string;
  }

  const studentRehearsalLogs: RehearsalLogItem[] = [];

  assignedEnsembles.forEach((ens) => {
    (ens.attendanceHistory || []).forEach((att) => {
      const status = att.records?.[currentStudent.id];
      if (status) {
        totalRehearsalsCount++;
        if (status === 'geldi') attendedCount++;
        else if (status === 'gelmedi') absentCount++;
        else if (status === 'izinli' || status === 'raporlu') excusedCount++;

        studentRehearsalLogs.push({
          ensembleName: ens.name,
          date: att.date,
          topic: att.topic || 'Genel Koro/Topluluk Provası',
          status: status,
          note: att.notes?.[currentStudent.id]
        });
      }
    });
  });

  // Sort logs by date descending
  studentRehearsalLogs.sort((a, b) => b.date.localeCompare(a.date));

  const attendanceRate =
    totalRehearsalsCount > 0
      ? Math.round((attendedCount / totalRehearsalsCount) * 100)
      : 100;

  // 2. Events where student is assigned
  const studentEvents = calendarEvents.filter(
    (ev) =>
      (ev.assignedStudentIds && ev.assignedStudentIds.includes(currentStudent.id)) ||
      (ev.relatedStudentId === currentStudent.id) ||
      (ev.assignedEnsembleIds &&
        assignedEnsembles.some((e) => ev.assignedEnsembleIds?.includes(e.id)))
  );

  // 3. Ear test & skill scores
  const musicSkills = currentStudent.musicSkills;
  const singlePitch = musicSkills?.singlePitchScore ?? musicSkills?.rhythmScore ?? 85;
  const twoPitch = musicSkills?.twoPitchScore ?? musicSkills?.pitchDiscriminationScore ?? 80;
  const rhythmScore = musicSkills?.rhythmRepetitionScore ?? musicSkills?.solfegeScore ?? 85;
  const melodyScore = musicSkills?.melodyRepetitionScore ?? musicSkills?.vocalAccuracyScore ?? 85;
  const instrumentScore = musicSkills?.instrumentScore ?? (currentStudent.instrumentInfo.playsInstrument ? 85 : 75);

  const averageEarScore = Math.round(
    (singlePitch + twoPitch + rhythmScore + melodyScore + instrumentScore) / 5
  );

  // 4. Progress assessments
  const latestAssessment = currentStudent.progressAssessments?.[0];
  const extraWorkSessions = currentStudent.extraWorkSessions || [];

  // Generate WhatsApp / Email friendly text
  const generateFullSummaryText = () => {
    let t = `🎵 ${effectiveSchoolName.toUpperCase()} - MÜZİK DERSİ ÖĞRENCİ GELİŞİM VE ANALİZ RAPORU\n`;
    t += `📅 Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')}\n`;
    t += `👤 Öğrenci: ${currentStudent.fullName} | No: ${currentStudent.studentNumber} | Sınıf: ${currentStudent.grade}\n`;
    if (currentStudent.instrumentInfo.playsInstrument && currentStudent.instrumentInfo.instrumentName) {
      t += `🎻 Enstrüman: ${currentStudent.instrumentInfo.instrumentName} (${currentStudent.instrumentInfo.level || 'Başlangıç'})\n`;
      if (currentStudent.instrumentInfo.instructorName) {
        t += `👨‍🏫 Eğitmen: ${currentStudent.instrumentInfo.instructorName}\n`;
      }
    }
    t += `\n📊 1. KULAK TESTİ & MÜZİKSEL DUYUM DEĞERLENDİRMESİ\n`;
    t += `• Tek Ses Duyum: ${singlePitch} / 100\n`;
    t += `• 2 Ses Duyum: ${twoPitch} / 100\n`;
    t += `• Ritm Tekrarı: ${rhythmScore} / 100\n`;
    t += `• Ezgi Tekrarı: ${melodyScore} / 100\n`;
    t += `• Çalma/Söyleme Becerisi: ${instrumentScore} / 100\n`;
    t += `⭐ Genel Duyum Ortalaması: %${averageEarScore}\n`;
    if (musicSkills?.notes) {
      t += `📝 Kulak Testi Kanaati: ${musicSkills.notes}\n`;
    }

    t += `\n🎼 2. KULÜP / TOPLULUK DEVAM DURUMU\n`;
    if (assignedEnsembles.length > 0) {
      t += `• Kayıtlı Topluluklar: ${assignedEnsembles.map((e) => e.name).join(', ')}\n`;
      t += `• Katılım Oranı: %${attendanceRate} (${totalRehearsalsCount} provada ${attendedCount} katılım, ${absentCount} devamsızlık)\n`;
    } else {
      t += `• Henüz atanmış koro/orkestra kulübü bulunmamaktadır.\n`;
    }

    t += `\n🎭 3. ETKİNLİK VE SAHNE GÖREVLERİ\n`;
    if (studentEvents.length > 0) {
      studentEvents.forEach((ev, i) => {
        t += `• ${ev.date} | ${ev.title} (${ev.location || 'Okul Sahnesi'})\n`;
      });
    } else {
      t += `• Planlanan genel konser ve törenler takip edilmektedir.\n`;
    }

    t += `\n📚 4. EK ÇALIŞMALAR (BİREYSEL ETÜTLER)\n`;
    if (extraWorkSessions.length > 0) {
      extraWorkSessions.slice(0, 3).forEach((ws) => {
        t += `• ${ws.date} (${ws.durationMinutes} dk) - ${ws.topic}: ${ws.outcome || 'Başarıyla tamamlandı'}\n`;
      });
    } else {
      t += `• Rutin ders programı kapsamında devam edilmektedir.\n`;
    }

    t += `\n💬 5. VELİ GÖRÜŞMELERİ VE İLETİŞİM NOTLARI\n`;
    const parentMeetings = currentStudent.parentMeetings || [];
    if (parentMeetings.length > 0) {
      parentMeetings.slice(0, 3).forEach((m) => {
        t += `• ${m.date} | ${m.person} (${m.topic}): ${m.discussionSummary} [Karar: ${m.actionDecisions || '-'}]\n`;
      });
    } else {
      t += `• Kayıtlı veli görüşmesi bulunmamaktadır.\n`;
    }

    t += `\n🎵 6. ÇALDIĞI ESERLER & ŞARKI REPERTUARI\n`;
    const repertoire = currentStudent.instrumentInfo?.repertoireSongs || [];
    if (repertoire.length > 0) {
      repertoire.forEach((song) => {
        t += `• ${song.title} ${song.composer ? `(${song.composer})` : ''} ${song.notes ? `[${song.notes}]` : ''}\n`;
      });
    } else {
      t += `• Henüz repertuar eseri kaydedilmemiştir.\n`;
    }

    t += `\n🌟 7. ÖĞRETMEN DÖNEM SONU KANAATİ & TAVSİYELERİ\n`;
    t += `Öğrencimiz ${currentStudent.fullName}, müzik derslerimize aktif olarak katılmakta, müzikal algısı ve ritmik duyumuyla üstün bir gayret göstermektedir.\n`;
    if (latestAssessment?.teacherComment) {
      t += `Öğretmen Notu: "${latestAssessment.teacherComment}"\n`;
    }
    t += `\nSaygılarımızla,\nMüzik Bölümü Zümre Başkanlığı`;
    return t;
  };

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportTalentMapExactPdf(reportRef.current, currentStudent, effectiveSchoolName);
    } catch (err) {
      console.warn('PDF export fallback to print:', err);
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    const rawPhone =
      currentStudent.parentInfo?.motherPhone ||
      currentStudent.parentInfo?.fatherPhone ||
      '';
    // Clean phone number (strip spaces, dashes, leading 0 to 90 if needed)
    let cleaned = rawPhone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '9' + cleaned;
    } else if (cleaned.length === 10) {
      cleaned = '90' + cleaned;
    }

    const text = encodeURIComponent(generateFullSummaryText());
    const url = cleaned
      ? `https://web.whatsapp.com/send?phone=${cleaned}&text=${text}`
      : `https://web.whatsapp.com/send?text=${text}`;

    window.open(url, '_blank');
  };

  const handleShareEmail = () => {
    const email =
      currentStudent.parentInfo?.motherEmail ||
      currentStudent.parentInfo?.fatherEmail ||
      '';
    const subject = encodeURIComponent(
      `${effectiveSchoolName} - ${currentStudent.fullName} Müzik Dersi Kapsamlı Gelişim ve Analiz Raporu`
    );
    const body = encodeURIComponent(generateFullSummaryText());
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateFullSummaryText());
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6 print:p-0 print:bg-white print:fixed print:inset-0 print:overflow-visible"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Container */}
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden border border-slate-200 print:border-none print:shadow-none print:rounded-none max-h-[92vh] print:max-h-none"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar (Hidden on Print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4 shrink-0 print:hidden border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-500/20 text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Öğrenci Müzik Analiz & Gelişim Raporu</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Resmi Format
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Kulak testi, provalar, etkinlikler, etütler ve devamsızlıklar tek sayfada
              </p>
            </div>
          </div>

          {/* Student Selector */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-800/90 px-3 py-1.5 rounded-xl border border-slate-700">
              <Users className="w-4 h-4 text-slate-400" />
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-hidden cursor-pointer"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                    {s.fullName} ({s.grade} - #{s.studentNumber})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Header Strip (Hidden on Print) */}
        <div className="px-6 py-3 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="text-xs text-slate-600 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>
              <strong>{currentStudent.fullName}</strong> için veliye iletilebilecek A4 PDF ve mesaj formatı hazırlandı.
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="Resmi Logolu PDF Olarak İndir"
            >
              <Download className="w-4 h-4 text-white" />
              <span>{isExportingPdf ? 'PDF Hazırlanıyor...' : 'PDF İndir'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="A4 PDF Olarak Yazdır"
            >
              <Printer className="w-4 h-4 text-blue-400" />
              <span>Yazdır</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="WhatsApp İle Veliye Gönder"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp İle Gönder</span>
            </button>

            <button
              type="button"
              onClick={handleShareEmail}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="Veliye E-Posta Gönder"
            >
              <Mail className="w-4 h-4" />
              <span>Veliye E-Posta</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedSuccess ? (
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>{copiedSuccess ? 'Kopyalandı!' : 'Metni Kopyala'}</span>
            </button>
          </div>
        </div>

        {/* Printable & Scrollable Report Content */}
        <div
          ref={reportRef}
          className="p-6 sm:p-8 overflow-y-auto space-y-6 print:p-0 print:overflow-visible print:space-y-4 print:text-[11px]"
        >
          {/* Institutional Report Header */}
          <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 text-white flex items-center justify-center font-bold text-2xl shadow-sm print:w-12 print:h-12 print:text-xl overflow-hidden p-1 shrink-0">
                {getActiveSchoolLogo() ? (
                  <img
                    src={getActiveSchoolLogo()}
                    alt="Logo"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-2xl">🎼</span>
                )}
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight uppercase">
                  {effectiveSchoolName}
                </h1>
                <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                  MÜZİK ZÜMRESİ ÖĞRENCİ YETENEK & GELİŞİM RAPORU
                </p>
                <p className="text-[11px] text-slate-500">
                  Eğitim Öğretim Yılı • Kulak Testi, Provalar ve Gelişim Çizelgesi
                </p>
              </div>
            </div>

            <div className="text-right sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 text-xs text-slate-500 space-y-0.5">
              <p>
                <strong className="text-slate-700">Rapor Tarihi:</strong>{' '}
                {new Date().toLocaleDateString('tr-TR')}
              </p>
              <p>
                <strong className="text-slate-700">Belge No:</strong> MZ-
                {new Date().getFullYear()}-{currentStudent.studentNumber}
              </p>
              <span className="inline-block px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">
                ✓ Doğrulanmış Zümre Kaydı
              </span>
            </div>
          </div>

          {/* Student Profile Card (Summary) */}
          <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-20 h-20 rounded-2xl bg-white border-2 border-slate-200 overflow-hidden shadow-xs shrink-0 flex items-center justify-center font-bold text-slate-700 text-xl">
              {currentStudent.photoUrl ? (
                <img
                  src={currentStudent.photoUrl}
                  alt={currentStudent.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{currentStudent.fullName.slice(0, 2).toUpperCase()}</span>
              )}
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full text-xs">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Öğrenci Adı Soyadı</p>
                <p className="font-extrabold text-slate-900 text-sm">{currentStudent.fullName}</p>
                <p className="text-slate-500">
                  No: <strong>#{currentStudent.studentNumber}</strong> | Sınıf: <strong>{currentStudent.grade}</strong>
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Enstrüman Yetkinliği</p>
                {currentStudent.instrumentInfo.playsInstrument && currentStudent.instrumentInfo.instrumentName ? (
                  <div>
                    <p className="font-bold text-blue-700">
                      🎻 {currentStudent.instrumentInfo.instrumentName}
                    </p>
                    <p className="text-slate-500">
                      Seviye: {currentStudent.instrumentInfo.level || 'Orta'} (
                      {currentStudent.instrumentInfo.experienceYears || 1} Yıl)
                    </p>
                    {currentStudent.instrumentInfo.instructorName && (
                      <p className="text-[11px] text-slate-500">
                        Eğitmen: {currentStudent.instrumentInfo.instructorName}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-slate-600 font-medium">
                    Genel Müzik Eğitimi & Solfej
                  </p>
                )}
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Veli İletişim Bilgileri</p>
                <p className="font-semibold text-slate-800">
                  Anne: {currentStudent.parentInfo.motherName || '-'} ({currentStudent.parentInfo.motherPhone || '-'})
                </p>
                <p className="font-semibold text-slate-800">
                  Baba: {currentStudent.parentInfo.fatherName || '-'} ({currentStudent.parentInfo.fatherPhone || '-'})
                </p>
              </div>
            </div>
          </div>

          {/* Section 1: Kulak Testi ve Müziksel Yetenek Değerlendirmesi & Çok Eksenli Radar */}
          <div className="space-y-4 bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>1. KULAK TESTİ & MÜZİKSEL DUYUM DEĞERLENDİRMESİ</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  5 Boyutlu Müziksel İşitme, Çok Eksenli Kulak Radarı ve İcra Yetkinliği Karnesi
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                  <span>Yetenek İndeksi:</span>
                  <span>%{averageEarScore}</span>
                </div>

                {/* Direct Action buttons for Ear Test PDF, WhatsApp and Email */}
                <button
                  type="button"
                  onClick={() => exportTalentMapExactPdf(null, currentStudent)}
                  className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs print:hidden"
                  title="Resmi Çok Eksenli Radarlı A4 Kulak Haritası PDF Çıktısı Al"
                >
                  <Download className="w-3 h-3" />
                  <span>Kulak Haritası PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => shareStudentTalentWhatsApp(currentStudent)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs print:hidden"
                  title="Kulak Testini PDF İle WhatsApp'tan Veliye Gönder"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => shareStudentTalentEmail(currentStudent)}
                  className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs print:hidden"
                  title="Kulak Testini PDF İle E-Postadan Veliye Gönder"
                >
                  <Mail className="w-3 h-3" />
                  <span>E-Posta</span>
                </button>
              </div>
            </div>

            {/* 2-Column Section: 5 Progress Bars (Left) and Çok Eksenli Kulak Radarı (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* Left Column: 5 Criteria Bars */}
              <div className="lg:col-span-7 space-y-2.5">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">1. Tek Ses Duyum (Pitch)</span>
                    <span className="font-black text-blue-700">{singlePitch} / 100</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full transition-all duration-300" style={{ width: `${singlePitch}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400">Tekil piyano frekansı algılama ve işitme</p>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">2. 2 Ses Duyum (Aralık)</span>
                    <span className="font-black text-purple-700">{twoPitch} / 100</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-purple-600 h-full rounded-full transition-all duration-300" style={{ width: `${twoPitch}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400">Armonik aralık ve tiz/pes ayrımı</p>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">3. Ritm Tekrarı</span>
                    <span className="font-black text-emerald-700">{rhythmScore} / 100</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-600 h-full rounded-full transition-all duration-300" style={{ width: `${rhythmScore}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400">Metronomik senkron & motor vuruş hafızası</p>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">4. Ezgi Tekrarı</span>
                    <span className="font-black text-amber-700">{melodyScore} / 100</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-600 h-full rounded-full transition-all duration-300" style={{ width: `${melodyScore}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400">Melodik hat belleği ve doğru perdeden ses verme</p>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">5. Çalma / Söyleme Becerisi</span>
                    <span className="font-black text-pink-700">{instrumentScore} / 100</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-pink-600 h-full rounded-full transition-all duration-300" style={{ width: `${instrumentScore}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400">İcrada doğruluk, tuşe ve koordinasyon</p>
                </div>
              </div>

              {/* Right Column: Çok Eksenli Kulak Radarı */}
              <div className="lg:col-span-5 bg-white rounded-2xl p-3 border border-slate-200 flex flex-col items-center justify-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 mb-1 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" /> Çok Eksenli Kulak Radarı
                </span>
                <TalentRadarChart
                  rhythmScore={singlePitch}
                  pitchDiscriminationScore={twoPitch}
                  solfegeScore={rhythmScore}
                  vocalAccuracyScore={melodyScore}
                  instrumentScore={instrumentScore}
                  size={210}
                  showLabels={true}
                />
              </div>
            </div>

            {musicSkills?.notes && (
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900">
                <p className="font-bold mb-0.5">Kulak Testi & Yetenek Gözlem Notu:</p>
                <p>{musicSkills.notes}</p>
              </div>
            )}

            {musicSkills?.recommendations && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                <p>
                  <strong>Zümre Alan / Enstrüman Yönlendirmesi:</strong> {musicSkills.recommendations}
                </p>
              </div>
            )}
          </div>

          {/* Section 2: Klüp ve Topluluk Devamsızlıkları & Prova Katılımı */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                <span>2. KULÜP / TOPLULUK DEVAMSIZLIKLARI VE PROVALAR</span>
              </h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-slate-500">
                  Toplam Prova: <strong>{totalRehearsalsCount}</strong>
                </span>
                <span className="font-semibold text-emerald-700">
                  Katıldı: <strong>{attendedCount}</strong>
                </span>
                <span className="font-semibold text-rose-700">
                  Devamsız: <strong>{absentCount}</strong>
                </span>
                <span className="font-semibold text-amber-700">
                  İzinli/Raporlu: <strong>{excusedCount}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-full font-black text-[11px] bg-purple-100 text-purple-800">
                  Katılım: %{attendanceRate}
                </span>
              </div>
            </div>

            {assignedEnsembles.length > 0 ? (
              <div className="space-y-2">
                {/* Ensemble memberships pills */}
                <div className="flex flex-wrap gap-2">
                  {assignedEnsembles.map((ens) => {
                    const role = ens.studentRoles?.[currentStudent.id] || 'Aktif Üye';
                    return (
                      <div
                        key={ens.id}
                        className="px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs flex items-center gap-2"
                      >
                        <span className="font-extrabold text-purple-900">{ens.name}</span>
                        <span className="text-[10px] bg-white px-2 py-0.5 rounded-md font-semibold text-purple-700 border border-purple-200">
                          {role}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ({ens.rehearsalDay} {ens.rehearsalTime})
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Table of Rehearsals & Attendance */}
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                      <tr>
                        <th className="p-2.5">Tarih</th>
                        <th className="p-2.5">Koro / Topluluk</th>
                        <th className="p-2.5">Prova Konusu</th>
                        <th className="p-2.5">Katılım Durumu</th>
                        <th className="p-2.5">Açıklama / Mazeret</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentRehearsalLogs.length > 0 ? (
                        studentRehearsalLogs.slice(0, 5).map((log, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-2.5 font-mono text-slate-600">{log.date}</td>
                            <td className="p-2.5 font-bold text-slate-800">{log.ensembleName}</td>
                            <td className="p-2.5 text-slate-600">{log.topic}</td>
                            <td className="p-2.5">
                              {log.status === 'geldi' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  <CheckCircle2 className="w-3 h-3" /> Katıldı
                                </span>
                              ) : log.status === 'gelmedi' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                  <XCircle className="w-3 h-3" /> Devamsız
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                  <Clock className="w-3 h-3" /> İzinli / Raporlu
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-slate-500 italic">
                              {log.note || '-'}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-slate-400">
                            Kayıtlı prova yoklaması bulunmamaktadır.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Öğrencinin henüz kayıtlı olduğu koro veya orkestra kulübü bulunmamaktadır.
              </div>
            )}
          </div>

          {/* Section 3: Etkinlikler, Konserler ve Sahne Görevleri */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Music className="w-4 h-4 text-blue-600" />
                <span>3. ETKİNLİKLER, KONSERLER VE SAHNE GÖREVLERİ</span>
              </h3>
              <span className="text-xs text-slate-500 font-semibold">
                Toplam Görev: {studentEvents.length}
              </span>
            </div>

            {studentEvents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {studentEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-blue-50/50 border border-blue-200/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-blue-950">{ev.title}</span>
                      <span className="font-mono text-[10px] text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                        {ev.date} {ev.time ? `• ${ev.time}` : ''}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px]">
                      Mekan / Konum: {ev.location || 'Okul Konser Salonu'}
                    </p>
                    {ev.description && (
                      <p className="text-slate-500 text-[11px] italic">
                        {ev.description}
                      </p>
                    )}
                    {ev.repertoireSongs && ev.repertoireSongs.length > 0 && (
                      <p className="text-blue-800 text-[10px] font-semibold">
                        Çalınan Parçalar: {ev.repertoireSongs.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Bu döneme ait özel sahne görevi veya konser ataması bulunmuyor.
              </div>
            )}
          </div>

          {/* Section 4: Bireysel Ek Çalışmalar & Etütler */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>4. EK ÇALIŞMALAR (BİREYSEL & GRUP ETÜTLERİ)</span>
              </h3>
              <span className="text-xs text-slate-500 font-semibold">
                {extraWorkSessions.length} Oturum Tamamlandı
              </span>
            </div>

            {extraWorkSessions.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {extraWorkSessions.map((ws) => (
                  <div
                    key={ws.id}
                    className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-emerald-950">{ws.topic}</span>
                      <span className="text-[10px] font-bold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                        {ws.date} • {ws.durationMinutes} dk
                      </span>
                    </div>
                    <p className="text-slate-700 text-[11px]">{ws.contentNotes}</p>
                    <p className="text-emerald-800 font-medium text-[11px]">
                      Kazanım: {ws.outcome}
                    </p>
                    {ws.nextGoals && (
                      <p className="text-slate-500 text-[10px] italic">
                        Sonraki Hedef: {ws.nextGoals}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Kayıtlı ek çalışma / etüt bulunmamaktadır.
              </div>
            )}
          </div>

          {/* Section 5: Gelişim Takibi & Pedagojik Kanaat */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>5. DÖNEMSEL GELİŞİM TAKİBİ & ÖĞRETMEN KANAATİ</span>
              </h3>
            </div>

            {latestAssessment ? (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold">Müziksel İşitme</p>
                    <p className="text-base font-black text-blue-700">{latestAssessment.earAccuracy} / 5</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold">Ritm Doğruluğu</p>
                    <p className="text-base font-black text-emerald-700">{latestAssessment.rhythmAccuracy} / 5</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold">Ses & Entonasyon</p>
                    <p className="text-base font-black text-purple-700">{latestAssessment.vocalPitch} / 5</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold">Nota Okuma</p>
                    <p className="text-base font-black text-amber-700">{latestAssessment.notationReading} / 5</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200 col-span-2 sm:col-span-1">
                    <p className="text-[10px] text-slate-400 font-bold">Derse Katılım</p>
                    <p className="text-base font-black text-rose-700">{latestAssessment.classEngagement} / 5</p>
                  </div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <p className="font-extrabold text-slate-800 mb-1">Müzik Zümresi Pedagojik Değerlendirme & Yorumu:</p>
                  <p className="text-slate-600 leading-relaxed">
                    {latestAssessment.teacherComment ||
                      `${currentStudent.fullName}, dönem boyunca ders içi aktivitelere ve müzik çalışmalarına yüksek motivasyonla katılmıştır.`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600">
                <p className="font-bold text-slate-800 mb-1">Müzik Zümresi Genel Değerlendirmesi:</p>
                <p>
                  {currentStudent.fullName}, müzik derslerimizde ritmik ve melodik egzersizlere düzenli katılım sağlamakta,
                  duyum ve solfej yeteneğiyle gelişimini istikrarlı bir şekilde sürdürmektedir.
                </p>
              </div>
            )}
          </div>

          {/* Section 6: Veli Görüşmeleri ve İletişim Kayıtları */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <span>6. VELİ GÖRÜŞMELERİ VE İLETİŞİM KAYITLARI</span>
              </h3>
              <span className="text-xs text-slate-500 font-semibold">
                Toplam: {(currentStudent.parentMeetings || []).length} Görüşme
              </span>
            </div>

            {(currentStudent.parentMeetings || []).length > 0 ? (
              <div className="space-y-2">
                {(currentStudent.parentMeetings || []).map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-blue-50/40 border border-blue-200/80 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-blue-950">{m.topic}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-blue-700 border border-blue-200">
                          Görüşülen: {m.person}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-600">
                        {m.date} {m.time ? `• ${m.time}` : ''}
                      </span>
                    </div>

                    <p className="text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Görüşme Özeti:</strong> {m.discussionSummary}
                    </p>

                    {m.actionDecisions && (
                      <p className="text-emerald-800 font-medium">
                        <strong>Alınan Kararlar:</strong> {m.actionDecisions}
                      </p>
                    )}

                    {m.followUpDate && (
                      <p className="text-slate-500 text-[10.5px]">
                        Takip Tarihi: {m.followUpDate}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Kayıtlı veli görüşmesi bulunmamaktadır.
              </div>
            )}
          </div>

          {/* Section 7: Enstrüman & Çaldığı Eserler / Şarkı Dağarcığı */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Music className="w-4 h-4 text-amber-600" />
                <span>7. ÇALDIĞI ESERLER & ŞARKI REPERTUARI</span>
              </h3>
              <span className="text-xs text-slate-500 font-semibold">
                Toplam: {(currentStudent.instrumentInfo?.repertoireSongs || []).length} Eser
              </span>
            </div>

            {(currentStudent.instrumentInfo?.repertoireSongs || []).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(currentStudent.instrumentInfo?.repertoireSongs || []).map((song) => (
                  <div
                    key={song.id}
                    className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-amber-950">{song.title}</span>
                      {song.composer && (
                        <span className="text-[10px] text-amber-800 bg-white px-2 py-0.5 rounded border border-amber-200">
                          {song.composer}
                        </span>
                      )}
                    </div>
                    {song.notes && (
                      <p className="text-slate-600 text-[11px] italic">{song.notes}</p>
                    )}
                    {song.fileName && (
                      <p className="text-[10px] text-indigo-700 font-semibold flex items-center gap-1">
                        📄 Nota Belgesi: {song.fileName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Öğrenciye ait kayıtlı çaldığı eser bilgisi bulunmamaktadır.
              </div>
            )}
          </div>

          {/* Section 8: Verilen Çalışmalar, Ödevler & Görevler (Etüt, Kulüp ve Ders Görevleri) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>8. VERİLEN ÇALIŞMALAR, ETÜT & KULÜP ÖDEVLERİ</span>
              </h3>
              <span className="text-xs text-slate-500 font-semibold">
                Toplam Kayıt: {extraWorkSessions.length + (currentStudent.instrumentInfo?.repertoireSongs || []).length}
              </span>
            </div>

            {extraWorkSessions.length > 0 || (currentStudent.instrumentInfo?.repertoireSongs || []).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {extraWorkSessions.map((ws) => (
                  <div
                    key={`hw-${ws.id}`}
                    className="p-3 rounded-xl bg-teal-50/50 border border-teal-200/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-teal-950">📚 {ws.topic} (Etüt & Çalışma)</span>
                      <span className="text-[10px] font-mono text-teal-800 bg-white px-2 py-0.5 rounded border border-teal-200">
                        {ws.date}
                      </span>
                    </div>
                    {ws.contentNotes && <p className="text-slate-600 text-[11px]">{ws.contentNotes}</p>}
                    {ws.nextGoals && (
                      <p className="text-teal-900 font-semibold text-[10.5px]">
                        🎯 Sonraki Hedef / Ödev: {ws.nextGoals}
                      </p>
                    )}
                  </div>
                ))}
                {(currentStudent.instrumentInfo?.repertoireSongs || []).map((song) => (
                  <div
                    key={`song-hw-${song.id}`}
                    className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-indigo-950">🎵 {song.title}</span>
                      <span className="text-[10px] text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200">
                        Enstrüman Repertuvarı
                      </span>
                    </div>
                    {song.notes && <p className="text-slate-600 text-[11px]">{song.notes}</p>}
                    {song.fileName && (
                      <p className="text-indigo-800 text-[10px] font-semibold">
                        📄 Çalışma Notası: {song.fileName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Öğrenciye ait kayıtlı özel etüt veya çalışma ödevi bulunmamaktadır.
              </div>
            )}
          </div>

          {/* Official Signatures Section for A4 Print */}
          <div className="pt-6 border-t border-slate-300 grid grid-cols-2 gap-8 text-center text-xs">
            <div>
              <p className="font-bold text-slate-900">Müzik Zümre Başkanı / Öğretmeni</p>
              <p className="text-slate-500 text-[10px] mt-0.5">Kaşe & İmza</p>
              <div className="h-14 flex items-end justify-center">
                <span className="text-slate-400 italic text-[11px]">İmza: .......................................</span>
              </div>
            </div>

            <div>
              <p className="font-bold text-slate-900">Öğrenci Velisi</p>
              <p className="text-slate-500 text-[10px] mt-0.5">Adı Soyadı & İmza</p>
              <div className="h-14 flex items-end justify-center">
                <span className="text-slate-400 italic text-[11px]">İmza: .......................................</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info (Hidden on print) */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 print:hidden">
          <span>
            💡 İpucu: <strong>"PDF / Yazdır Çıktısı Al"</strong> butonuna basarak doğrudan A4 kağıdına yazdırabilir veya PDF olarak bilgisayarınıza kaydedebilirsiniz.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
