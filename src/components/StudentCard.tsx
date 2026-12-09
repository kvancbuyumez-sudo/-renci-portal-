import React from 'react';
import { Student } from '../types';
import { Music, Award, CheckCircle, Clock, Phone, Sparkles, MessageSquare, PlusCircle, FileText, MessageCircle } from 'lucide-react';

interface StudentCardProps {
  student: Student;
  onClick?: () => void;
  onOpenDetailModal?: (student: Student) => void;
  onOpenMeetingModal?: (student: Student) => void;
  onOpenExtraWorkModal?: (student: Student) => void;
  onOpenAnalysisReport?: (student: Student) => void;
  onOpenDirectMessage?: (student: Student) => void;
  onOpenParentLetter?: (student: Student) => void;
  isSelected?: boolean;
  onToggleSelect?: (e: React.MouseEvent) => void;
  onSelectStudent?: (studentId: string) => void;
  ensembleNames?: Record<string, string>;
  searchQuery?: string;
}

// Generate initials and consistent background color
function getInitials(name: string): string {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}.${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getAvatarBg(name: string): { bg: string; text: string } {
  const colors = [
    { bg: 'bg-blue-100', text: 'text-blue-800' },
    { bg: 'bg-orange-100', text: 'text-orange-800' },
    { bg: 'bg-emerald-100', text: 'text-emerald-800' },
    { bg: 'bg-purple-100', text: 'text-purple-800' },
    { bg: 'bg-indigo-100', text: 'text-indigo-800' },
    { bg: 'bg-amber-100', text: 'text-amber-800' }
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return colors[sum % colors.length];
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  onClick,
  onOpenDetailModal,
  onOpenMeetingModal,
  onOpenExtraWorkModal,
  onOpenAnalysisReport,
  onOpenDirectMessage,
  onOpenParentLetter,
  isSelected = false,
  onToggleSelect,
  onSelectStudent,
  ensembleNames = {},
  searchQuery = ''
}) => {
  const [showZoom, setShowZoom] = React.useState(false);
  const latestAssessment = student.progressAssessments?.[0];
  const lastExtraWork = student.extraWorkSessions?.[0];
  const avatarColors = getAvatarBg(student.fullName);

  // Check if search matches phone numbers
  const matchedPhone = React.useMemo(() => {
    const q = (searchQuery || '').trim();
    const qDigits = q.replace(/\D/g, '');
    if (!qDigits || qDigits.length < 3) return null;
    if (student.studentPhone && student.studentPhone.replace(/\D/g, '').includes(qDigits)) {
      return { label: 'Öğrenci Tel', phone: student.studentPhone };
    }
    if (student.parentInfo?.motherPhone && student.parentInfo.motherPhone.replace(/\D/g, '').includes(qDigits)) {
      return { label: 'Anne Tel', phone: student.parentInfo.motherPhone };
    }
    if (student.parentInfo?.fatherPhone && student.parentInfo.fatherPhone.replace(/\D/g, '').includes(qDigits)) {
      return { label: 'Baba Tel', phone: student.parentInfo.fatherPhone };
    }
    return null;
  }, [searchQuery, student]);

  const handleClick = () => {
    if (onOpenDetailModal) {
      onOpenDetailModal(student);
    } else if (onClick) {
      onClick();
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleSelect) {
      onToggleSelect(e);
    } else if (onSelectStudent) {
      onSelectStudent(student.id);
    }
  };

  const instrumentEmoji = student.instrumentInfo.playsInstrument
    ? student.instrumentInfo.instrumentName?.toLowerCase().includes('keman')
      ? '🎻'
      : student.instrumentInfo.instrumentName?.toLowerCase().includes('gitar')
      ? '🎸'
      : student.instrumentInfo.instrumentName?.toLowerCase().includes('piyano')
      ? '🎹'
      : student.instrumentInfo.instrumentName?.toLowerCase().includes('davul') ||
        student.instrumentInfo.instrumentName?.toLowerCase().includes('bateri')
      ? '🥁'
      : student.instrumentInfo.instrumentName?.toLowerCase().includes('flüt')
      ? '🪈'
      : student.instrumentInfo.instrumentName?.toLowerCase().includes('bağlama')
      ? '🪕'
      : '🎼'
    : '';

  const lessonStatus =
    student.instrumentInfo?.lessonStatus || student.lessonStatus || 'Devam Ediyor';

  return (
    <div
      onClick={handleClick}
      className={`group relative bg-white p-4 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between hover:border-blue-400 hover:shadow-md ${
        isSelected
          ? 'border-blue-400 ring-2 ring-blue-100 bg-blue-50/20'
          : 'border-slate-200/90 shadow-xs'
      }`}
    >
      {/* Selection checkbox top-left */}
      <div
        onClick={handleCheckboxClick}
        className="absolute top-3 left-3 z-10"
        title="Seç"
      >
        <div
          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
            isSelected
              ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
              : 'bg-white/90 border-slate-300 hover:border-blue-500 text-transparent'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5 fill-current" />
        </div>
      </div>

      {/* Grade badge top-right */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80">
          {student.grade}
        </span>
      </div>

      {/* Top Center: Circular Avatar with border & hover-to-zoom */}
      <div className="flex flex-col items-center pt-2">
        <div
          className="relative"
          onMouseEnter={() => setShowZoom(true)}
          onMouseLeave={() => setShowZoom(false)}
        >
          <div className="w-20 h-20 bg-slate-100 rounded-full mb-3 overflow-hidden border-2 border-white shadow-xs transition-all duration-300 hover:ring-4 hover:ring-blue-400/50 flex items-center justify-center cursor-zoom-in">
            {student.photoUrl ? (
              <img
                src={student.photoUrl}
                alt={student.fullName}
                className="w-full h-full object-cover object-center"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <div className={`w-full h-full flex items-center justify-center font-bold text-sm ${avatarColors.bg} ${avatarColors.text}`}>
                {getInitials(student.fullName)}
              </div>
            )}
          </div>

          {/* Enlarged Photo Popover on Hover */}
          {showZoom && student.photoUrl && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none animate-in zoom-in-90 fade-in duration-200">
              <div className="w-56 h-56 bg-white p-2 rounded-2xl shadow-2xl border-2 border-blue-500 overflow-hidden flex flex-col items-center relative">
                <img
                  src={student.photoUrl}
                  alt={student.fullName}
                  className="w-full h-full object-cover rounded-xl"
                />
                <div className="absolute bottom-3 inset-x-3 bg-slate-950/85 backdrop-blur-xs text-white text-center py-1.5 px-2.5 rounded-xl text-[11px] font-bold truncate shadow-lg">
                  <p className="truncate">{student.fullName}</p>
                  <p className="text-[9px] text-slate-300 font-normal">#{student.studentNumber} • {student.grade}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Student Name */}
        <p className="text-xs font-bold text-slate-800 uppercase tracking-tight text-center truncate w-full group-hover:text-blue-600 transition-colors">
          {student.fullName}
        </p>

        {/* Instrument & Number Subtitle */}
        <div className="mt-1 flex flex-col items-center justify-center w-full">
          <p className="text-[10px] text-slate-500 text-center truncate w-full">
            No: {student.studentNumber}
          </p>

          {/* Eşleşen Telefon Numarası Vurgusu */}
          {matchedPhone && (
            <div className="mt-1 flex items-center justify-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10px] font-bold animate-in fade-in">
              <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>{matchedPhone.label}: {matchedPhone.phone}</span>
            </div>
          )}

          {/* Enstrüman çalıyorsa: Çaldığı enstrüman ve devam/ara verdi/bıraktı durumu */}
          {student.instrumentInfo.playsInstrument ? (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1 w-full">
              {student.instrumentInfo.instrumentName?.trim() && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200/80 truncate max-w-[130px]">
                  {instrumentEmoji && <span>{instrumentEmoji}</span>}
                  <span className="truncate">{student.instrumentInfo.instrumentName}</span>
                </span>
              )}
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${
                  lessonStatus === 'Devam Ediyor'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : lessonStatus === 'Ara Verdi'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                ● {lessonStatus}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Ensemble & Instructor tags */}
      <div className="mt-3 space-y-1.5">
        {student.instrumentInfo.playsInstrument && student.instrumentInfo.instructorName && (
          <div className="bg-slate-50 border border-slate-200/70 rounded-lg px-2 py-1 text-[10px] text-slate-600 truncate flex items-center justify-between">
            <span className="text-slate-400">Eğitmen:</span>
            <span className="font-semibold text-slate-700 truncate ml-1">{student.instrumentInfo.instructorName}</span>
          </div>
        )}

        {/* Skill Scores Pills (Tek Ses, 2 Ses, Ritm, Ezgi, Çalgı) */}
        {student.musicSkills && (
          <div className="bg-slate-50/80 border border-slate-200/80 rounded-lg p-1.5 grid grid-cols-5 gap-0.5 text-[8px] text-center">
            <div className="flex flex-col" title={`1. Tek Ses Duyum: ${student.musicSkills.rhythmScore}/100`}>
              <span className="text-slate-500 font-medium">Tek Ses</span>
              <span className="font-bold text-blue-700">{student.musicSkills.rhythmScore}</span>
            </div>
            <div className="flex flex-col border-l border-slate-200" title={`2. 2 Ses Duyum: ${student.musicSkills.pitchDiscriminationScore}/100`}>
              <span className="text-purple-600 font-medium">2 Ses</span>
              <span className="font-bold text-purple-700">{student.musicSkills.pitchDiscriminationScore}</span>
            </div>
            <div className="flex flex-col border-l border-slate-200" title={`3. Ritm Tekrarı: ${student.musicSkills.solfegeScore}/100`}>
              <span className="text-emerald-600 font-medium">Ritm</span>
              <span className="font-bold text-emerald-700">{student.musicSkills.solfegeScore}</span>
            </div>
            <div className="flex flex-col border-l border-slate-200" title={`4. Ezgi Tekrarı: ${student.musicSkills.vocalAccuracyScore}/100`}>
              <span className="text-amber-600 font-medium">Ezgi</span>
              <span className="font-bold text-amber-700">{student.musicSkills.vocalAccuracyScore}</span>
            </div>
            <div className="flex flex-col border-l border-slate-200" title={`5. Çalma Düzeyi: ${student.musicSkills.instrumentScore}/100`}>
              <span className="text-pink-600 font-medium">Çalgı</span>
              <span className="font-bold text-pink-700">{student.musicSkills.instrumentScore}</span>
            </div>
          </div>
        )}

        {student.assignedEnsembleIds.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {student.assignedEnsembleIds.map((ensId) => {
              const fallbackName = ensId === 'ens-koro' ? 'Okul Korosu'
                : ensId === 'ens-orkestra' ? 'Çoksesli Orkestra'
                : ensId === 'ens-keman' ? 'Keman Grubu'
                : ensId === 'ens-gitar' ? 'Gitar Topluluğu'
                : ensId === 'ens-davul' ? 'Ritm & Perküsyon'
                : ensId.replace(/^ens-/, '');
              const name = ensembleNames[ensId] || fallbackName;

              return (
                <span
                  key={ensId}
                  className="px-2 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200 truncate max-w-full"
                  title={name}
                >
                  {name}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Footer Info */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
        {student.musicSkills ? (
          <div className="flex items-center gap-1" title="Genel Müzik Yetenek ve Kulak Ortalaması">
            <Award className="w-3 h-3 text-amber-500" />
            <span className="font-bold text-slate-800">
              Kulak: {Math.round(
                (student.musicSkills.rhythmScore +
                  student.musicSkills.pitchDiscriminationScore +
                  student.musicSkills.solfegeScore +
                  student.musicSkills.vocalAccuracyScore +
                  student.musicSkills.instrumentScore) /
                  5
              )}
            </span>
            <span className="text-slate-400">/100</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-[10.5px] font-medium text-slate-400">
            <span>#{student.studentNumber}</span>
            {student.instrumentInfo.playsInstrument && student.instrumentInfo.instrumentName?.trim() && (
              <>
                <span>•</span>
                <span className="truncate max-w-[90px]">
                  {student.instrumentInfo.instrumentName}
                </span>
              </>
            )}
          </div>
        )}

        {lastExtraWork ? (
          <div className="flex items-center gap-1 text-blue-600 font-medium truncate" title={`Son Ek Çalışma: ${lastExtraWork.topic || lastExtraWork.date}`}>
            <Clock className="w-3 h-3 shrink-0" />
            <span className="truncate">{lastExtraWork.date}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-slate-400 truncate">
            <Phone className="w-3 h-3 shrink-0" />
            <span className="truncate">{student.parentInfo.motherPhone ? 'Anne Kayıtlı' : 'Baba Kayıtlı'}</span>
          </div>
        )}
      </div>

      {/* Quick Action Buttons: Veli Görüşmesi, Ek Çalışma & Veliye Analiz Raporu */}
      <div className="mt-2 pt-2 border-t border-dashed border-slate-200 space-y-1.5" onClick={(e) => e.stopPropagation()}>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenMeetingModal) {
                onOpenMeetingModal(student);
              } else if (onOpenDetailModal) {
                onOpenDetailModal(student);
              }
            }}
            className="px-2 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center gap-1 border border-blue-200/80 transition-colors shadow-2xs cursor-pointer"
            title="Öğrenciye veli görüşme detayı ekle"
          >
            <MessageSquare className="w-3 h-3 text-blue-600 shrink-0" />
            <span className="truncate">+ Veli Görüşmesi</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenExtraWorkModal) {
                onOpenExtraWorkModal(student);
              } else if (onOpenDetailModal) {
                onOpenDetailModal(student);
              }
            }}
            className="px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center gap-1 border border-indigo-200/80 transition-colors shadow-2xs cursor-pointer"
            title="Öğrenciye ek çalışma (etüt) ekle"
          >
            <PlusCircle className="w-3 h-3 text-indigo-600 shrink-0" />
            <span className="truncate">+ Ek Çalışma</span>
          </button>
        </div>

        {onOpenAnalysisReport && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAnalysisReport(student);
            }}
            className="w-full px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center gap-1.5 border border-emerald-200/80 transition-colors shadow-2xs cursor-pointer"
            title="Kulak testi, provalar, etkinlikler, etütler ve devamsızlıkları içeren resmi PDF & WhatsApp veli analiz raporu"
          >
            <FileText className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>📊 Veliye Analiz Raporu (PDF / WhatsApp)</span>
          </button>
        )}

        {onOpenParentLetter && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenParentLetter(student);
            }}
            className="w-full px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[10px] font-bold flex items-center justify-center gap-1.5 border border-indigo-200/80 transition-colors shadow-2xs cursor-pointer"
            title="Velisine antetli mektup yaz, logo ekle, PDF indir ve WhatsApp / Mail ile gönder"
          >
            <FileText className="w-3 h-3 text-indigo-600 shrink-0" />
            <span>✉️ Veli Bilgilendirme Mektubu Yaz</span>
          </button>
        )}

        {onOpenDirectMessage && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDirectMessage(student);
            }}
            className="w-full px-2 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[10px] font-bold flex items-center justify-center gap-1.5 border border-teal-200/80 transition-colors shadow-2xs cursor-pointer"
            title="Öğrenciye doğrudan WhatsApp veya SMS ile mesaj gönder"
          >
            <MessageCircle className="w-3 h-3 text-teal-600 shrink-0" />
            <span>💬 Öğrenciye Mesaj {student.studentPhone ? `(${student.studentPhone})` : ''}</span>
          </button>
        )}
      </div>
    </div>
  );
};
