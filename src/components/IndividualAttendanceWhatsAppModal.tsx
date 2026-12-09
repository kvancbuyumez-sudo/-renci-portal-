import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  MessageCircle,
  Phone,
  Copy,
  Check,
  Send,
  User,
  Calendar,
  Sparkles,
  AlertTriangle,
  Music,
  ChevronLeft,
  ChevronRight,
  Edit2,
  FileText
} from 'lucide-react';
import { Student, Ensemble, EnsembleAttendanceRecord, AttendanceStatus } from '../types';
import {
  normalizePhoneForWhatsApp,
  formatDisplayPhone,
  isValidPhoneNumber
} from '../utils/whatsappGroupUtils';

interface IndividualAttendanceWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  record: EnsembleAttendanceRecord | null;
  ensemble: Ensemble | null;
  schoolName?: string;
  allEnsembleStudents?: Student[];
  onSelectStudent?: (student: Student) => void;
  onUpdateStudent?: (student: Student) => void;
  onShowNotification?: (msg: string) => void;
}

type MessageTemplateType = 'attendance' | 'absent' | 'praise' | 'homework' | 'custom';

export const IndividualAttendanceWhatsAppModal: React.FC<IndividualAttendanceWhatsAppModalProps> = ({
  isOpen,
  onClose,
  student,
  record,
  ensemble,
  schoolName = 'Özel Bilim & Sanat Koleji',
  allEnsembleStudents = [],
  onSelectStudent,
  onUpdateStudent,
  onShowNotification
}) => {
  if (!isOpen || !student || !record || !ensemble) return null;

  const currentStatus: AttendanceStatus = (record.records?.[student.id] as AttendanceStatus) || 'geldi';

  // Available phone numbers for this student
  const motherPhone = student.parentInfo?.motherPhone ? normalizePhoneForWhatsApp(student.parentInfo.motherPhone) : '';
  const fatherPhone = student.parentInfo?.fatherPhone ? normalizePhoneForWhatsApp(student.parentInfo.fatherPhone) : '';
  const studentPhone = student.studentPhone ? normalizePhoneForWhatsApp(student.studentPhone) : '';

  // Determine initial recipient target
  const defaultTarget = motherPhone
    ? 'mother'
    : fatherPhone
    ? 'father'
    : studentPhone
    ? 'student'
    : 'custom';

  const [recipientTarget, setRecipientTarget] = useState<'mother' | 'father' | 'student' | 'custom'>(defaultTarget);
  const [customPhone, setCustomPhone] = useState<string>('');
  const [isEditingPhone, setIsEditingPhone] = useState<boolean>(!motherPhone && !fatherPhone && !studentPhone);
  const [savePhoneToStudent, setSavePhoneToStudent] = useState<boolean>(true);

  // Template type: if student was absent, default to 'absent', otherwise 'attendance'
  const [selectedTemplate, setSelectedTemplate] = useState<MessageTemplateType>(
    currentStatus === 'gelmedi' ? 'absent' : 'attendance'
  );
  const [message, setMessage] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Formatted date
  const formattedDate = useMemo(() => {
    try {
      const d = new Date(record.date);
      if (isNaN(d.getTime())) return record.date;
      return d.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        weekday: 'long'
      });
    } catch {
      return record.date;
    }
  }, [record.date]);

  // Status label
  const statusLabel = useMemo(() => {
    switch (currentStatus) {
      case 'geldi':
        return 'Provaya / Derse Katıldı';
      case 'gec':
        return 'Provaya Geç Katıldı';
      case 'gelmedi':
        return 'Provaya Katılmadı (Devamsız)';
      case 'izinli':
        return 'İzinli';
      case 'raporlu':
        return 'Sağlık Raporlu';
      default:
        return 'Katılım Sağladı';
    }
  }, [currentStatus]);

  // Current active phone number
  const activePhone = useMemo(() => {
    if (recipientTarget === 'mother') return motherPhone;
    if (recipientTarget === 'father') return fatherPhone;
    if (recipientTarget === 'student') return studentPhone;
    return normalizePhoneForWhatsApp(customPhone);
  }, [recipientTarget, motherPhone, fatherPhone, studentPhone, customPhone]);

  // Generate message based on template
  const generateMessage = (tpl: MessageTemplateType): string => {
    const studentName = student.fullName;
    const grade = student.grade ? `(${student.grade})` : '';
    const ensembleName = ensemble.name;
    const topic = record.songTitle || record.topic || 'Repertuvar & Prova Çalışması';
    const note = record.generalNote || record.notes?.[student.id];

    switch (tpl) {
      case 'attendance':
        return `🎵 *${schoolName} - ${ensembleName}*
📅 *Ders / Prova Tarihi:* ${formattedDate}

Sayın Velimiz,
Öğrencimiz *${studentName}* ${grade}, bugünkü *${ensembleName}* çalışmamıza zamanında katılım sağlamıştır (${statusLabel}).

📌 *Çalışılan Konu / Eser:* ${topic}
${note ? `📝 *Eğitmen Değerlendirmesi:* ${note}\n` : ''}
Öğrencimizin müzikal gelişimine ve topluluk çalışmalarımıza verdiğiniz destek için teşekkür eder, iyi günler dileriz.`;

      case 'absent':
        return `⚠️ *${schoolName} - ${ensembleName}*
📅 *Ders / Prova Tarihi:* ${formattedDate}

Sayın Velimiz,
Öğrencimiz *${studentName}* ${grade}, ${formattedDate} tarihindeki *${ensembleName}* provamıza katılım sağlamamıştır (Devamsız).

📌 *Bugün Çalışılan Konu / Eser:* ${topic}
${note ? `📝 *Eğitmen Notu:* ${note}\n` : ''}
Öğrencimizin topluluk uyumu ve eser hazırlıklarının aksamaması adına provalara düzenli katılımını önemle rica ederiz.
İyi günler dileriz.`;

      case 'praise':
        return `🌟 *${schoolName} - ${ensembleName}*
📅 *Ders / Prova Tarihi:* ${formattedDate}

Sayın Velimiz,
Öğrencimiz *${studentName}* ${grade}, bugünkü *${ensembleName}* provamızdaki yüksek dikkati, gayreti ve performansı ile öne çıkmıştır.

📌 *Çalışılan Konu:* ${topic}
${note ? `📝 *Öğretmen Gözlem Notu:* ${note}\n` : ''}
Öğrencimizin bu başarılı katılımından dolayı kendisini tebrik eder, desteğiniz için içtenlikle teşekkür ederiz.`;

      case 'homework':
        return `🎶 *${schoolName} - ${ensembleName}*
📅 *Ders / Prova Tarihi:* ${formattedDate}

Değerli Velimiz ve Sevgili Öğrencimiz *${studentName}*,
Bugünkü provamızda çalıştığımız *${topic}* eserinin bir sonraki provaya kadar evde metronom eşliğinde tekrar edilmesi ve partisyon notalarının hazır getirilmesi rica olunur.

${note ? `📝 *Çalışma Notu:* ${note}\n` : ''}
Müzik dolu ve verimli çalışmalar dileriz!`;

      case 'custom':
        return `Sayın Velimiz / Sevgili Öğrencimiz ${studentName},

${formattedDate} tarihindeki ${ensembleName} provamız hakkında:
`;
      default:
        return '';
    }
  };

  // Reset or change template when student changes
  useEffect(() => {
    const tpl = currentStatus === 'gelmedi' ? 'absent' : 'attendance';
    setSelectedTemplate(tpl);
    setMessage(generateMessage(tpl));

    const defTarget = motherPhone
      ? 'mother'
      : fatherPhone
      ? 'father'
      : studentPhone
      ? 'student'
      : 'custom';
    setRecipientTarget(defTarget);
    setIsEditingPhone(!motherPhone && !fatherPhone && !studentPhone);
  }, [student.id, record.id, currentStatus]);

  const handleSelectTemplate = (tpl: MessageTemplateType) => {
    setSelectedTemplate(tpl);
    setMessage(generateMessage(tpl));
  };

  // Student navigation (Next / Previous student from attendance roster)
  const sessionStudents = useMemo(() => {
    if (!record.records) return [];
    const ids = Object.keys(record.records);
    return allEnsembleStudents.filter((s) => ids.includes(s.id));
  }, [record.records, allEnsembleStudents]);

  const currentIndex = sessionStudents.findIndex((s) => s.id === student.id);
  const prevStudent = currentIndex > 0 ? sessionStudents[currentIndex - 1] : null;
  const nextStudent = currentIndex >= 0 && currentIndex < sessionStudents.length - 1 ? sessionStudents[currentIndex + 1] : null;

  // Send WhatsApp
  const handleSendWhatsApp = () => {
    const cleanPhone = normalizePhoneForWhatsApp(activePhone);

    // Save phone to student profile if new
    if (savePhoneToStudent && recipientTarget === 'custom' && cleanPhone && onUpdateStudent) {
      const updated: Student = {
        ...student,
        studentPhone: student.studentPhone || cleanPhone,
        parentInfo: {
          ...student.parentInfo,
          motherPhone: student.parentInfo?.motherPhone || cleanPhone
        }
      };
      onUpdateStudent(updated);
    }

    // Copy to clipboard as safe backup
    navigator.clipboard.writeText(message);

    const waUrl = cleanPhone
      ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;

    window.open(waUrl, 'armoni_whatsapp_tab');
    onShowNotification?.(`✓ ${student.fullName} için WhatsApp açıldı ve mesaj panoya kopyalandı!`);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      onShowNotification?.('✓ Mesaj panoya kopyalandı!');
    } catch {
      // fallback
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-2xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px] font-bold border border-emerald-400/30">
                  Bireysel WhatsApp Bilgilendirmesi
                </span>
                <span className="text-[11px] text-emerald-100/80 truncate">
                  {ensemble.name}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                {student.fullName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Previous & Next Student buttons */}
            {sessionStudents.length > 1 && onSelectStudent && (
              <div className="flex items-center gap-1 mr-2 bg-black/20 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  disabled={!prevStudent}
                  onClick={() => prevStudent && onSelectStudent(prevStudent)}
                  className={`p-1 rounded-lg text-white transition-colors ${
                    prevStudent ? 'hover:bg-white/20 cursor-pointer' : 'opacity-30 cursor-not-allowed'
                  }`}
                  title={prevStudent ? `Önceki: ${prevStudent.fullName}` : 'Önceki öğrenci yok'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-bold px-1.5 text-emerald-200 font-mono">
                  {currentIndex + 1} / {sessionStudents.length}
                </span>
                <button
                  type="button"
                  disabled={!nextStudent}
                  onClick={() => nextStudent && onSelectStudent(nextStudent)}
                  className={`p-1 rounded-lg text-white transition-colors ${
                    nextStudent ? 'hover:bg-white/20 cursor-pointer' : 'opacity-30 cursor-not-allowed'
                  }`}
                  title={nextStudent ? `Sonraki: ${nextStudent.fullName}` : 'Sonraki öğrenci yok'}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/70">
          {/* Student & Attendance Status Summary Card */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                alt={student.fullName}
                className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 truncate">
                  {student.fullName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {student.studentNumber ? `#${student.studentNumber} • ` : ''}{student.grade || 'Üye'} • {ensemble.name}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>{formattedDate}</span>
                </p>
              </div>
            </div>

            {/* Attendance Status Pill */}
            <div className="flex sm:flex-col items-start sm:items-end justify-between gap-1 shrink-0">
              <span
                className={`text-xs font-black px-3 py-1 rounded-xl shadow-2xs inline-flex items-center gap-1.5 ${
                  currentStatus === 'geldi'
                    ? 'bg-emerald-600 text-white'
                    : currentStatus === 'gec'
                    ? 'bg-purple-600 text-white'
                    : currentStatus === 'gelmedi'
                    ? 'bg-rose-600 text-white'
                    : currentStatus === 'raporlu'
                    ? 'bg-blue-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {currentStatus === 'geldi' ? '✓ Derse Geldi' : currentStatus === 'gec' ? '⏱ Geç Kaldı' : currentStatus === 'gelmedi' ? '✗ Katılmadı (Devamsız)' : currentStatus === 'raporlu' ? '🏥 Raporlu' : '📝 İzinli'}
              </span>

              {(record.songTitle || record.topic) && (
                <span className="text-[11px] font-medium text-slate-600 max-w-[200px] truncate">
                  🎵 {record.songTitle || record.topic}
                </span>
              )}
            </div>
          </div>

          {/* Recipient Selection (Anne / Baba / Öğrenci / Özel Numara) */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-emerald-600" />
                Mesaj İletilecek Numara / Kişi:
              </span>
              {activePhone && (
                <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                  {formatDisplayPhone(activePhone)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* Anne */}
              <button
                type="button"
                onClick={() => {
                  setRecipientTarget('mother');
                  setIsEditingPhone(false);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  recipientTarget === 'mother'
                    ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-800">👩 Anne</span>
                  {motherPhone ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  ) : (
                    <span className="text-[9px] text-slate-400 font-semibold">Yok</span>
                  )}
                </div>
                <p className="text-xs font-bold truncate mt-0.5">
                  {student.parentInfo?.motherName || 'Anne'}
                </p>
                <p className="text-[10px] font-mono text-slate-500 truncate mt-0.5">
                  {motherPhone ? formatDisplayPhone(motherPhone) : 'Numara kayıtlı değil'}
                </p>
              </button>

              {/* Baba */}
              <button
                type="button"
                onClick={() => {
                  setRecipientTarget('father');
                  setIsEditingPhone(false);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  recipientTarget === 'father'
                    ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-800">👨 Baba</span>
                  {fatherPhone ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  ) : (
                    <span className="text-[9px] text-slate-400 font-semibold">Yok</span>
                  )}
                </div>
                <p className="text-xs font-bold truncate mt-0.5">
                  {student.parentInfo?.fatherName || 'Baba'}
                </p>
                <p className="text-[10px] font-mono text-slate-500 truncate mt-0.5">
                  {fatherPhone ? formatDisplayPhone(fatherPhone) : 'Numara kayıtlı değil'}
                </p>
              </button>

              {/* Öğrenci */}
              <button
                type="button"
                onClick={() => {
                  setRecipientTarget('student');
                  setIsEditingPhone(false);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  recipientTarget === 'student'
                    ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-800">🎓 Öğrenci</span>
                  {studentPhone ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  ) : (
                    <span className="text-[9px] text-slate-400 font-semibold">Yok</span>
                  )}
                </div>
                <p className="text-xs font-bold truncate mt-0.5">
                  {student.fullName}
                </p>
                <p className="text-[10px] font-mono text-slate-500 truncate mt-0.5">
                  {studentPhone ? formatDisplayPhone(studentPhone) : 'Numara kayıtlı değil'}
                </p>
              </button>
            </div>

            {/* Custom Phone Option */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setRecipientTarget('custom');
                  setIsEditingPhone(true);
                }}
                className={`text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  recipientTarget === 'custom' ? 'text-emerald-700' : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Farklı / Özel Bir Numaraya Gönder</span>
              </button>

              {recipientTarget === 'custom' && (
                <div className="flex items-center gap-2 flex-1 max-w-sm">
                  <input
                    type="tel"
                    placeholder="Örn: 0532 123 45 67"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs font-bold font-mono rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                    autoFocus
                  />
                </div>
              )}
            </div>
          </div>

          {/* Quick Message Templates */}
          <div className="space-y-2">
            <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Hazır Şablon Seçin:
            </span>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleSelectTemplate('attendance')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  selectedTemplate === 'attendance'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                📌 Derse Katılım Bilgisi
              </button>

              <button
                type="button"
                onClick={() => handleSelectTemplate('absent')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  selectedTemplate === 'absent'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                ⚠️ Devamsızlık Bildirimi
              </button>

              <button
                type="button"
                onClick={() => handleSelectTemplate('praise')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  selectedTemplate === 'praise'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                🌟 Tebrik & Teşekkür
              </button>

              <button
                type="button"
                onClick={() => handleSelectTemplate('homework')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  selectedTemplate === 'homework'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                🎶 Ev Çalışması & Hazırlık
              </button>

              <button
                type="button"
                onClick={() => handleSelectTemplate('custom')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  selectedTemplate === 'custom'
                    ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                ✍️ Özel Mesaj
              </button>
            </div>
          </div>

          {/* Editable Message Box */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                WhatsApp Mesaj Metni (Düzenlenebilir):
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {message.length} karakter
              </span>
            </div>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={7}
              className="w-full p-3 text-xs leading-relaxed rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600 bg-slate-50/50 font-sans resize-y"
              placeholder="Mesaj metnini buraya yazın..."
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>* WhatsApp'ta kalın görünmesi için kelimelerin başına ve sonuna yıldız (*) koyabilirsiniz.</span>
              <button
                type="button"
                onClick={handleCopy}
                className="text-slate-600 hover:text-emerald-700 font-bold flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Kopyalandı' : 'Metni Kopyala'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            {activePhone ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {formatDisplayPhone(activePhone)} numarasına gönderilecek.
              </span>
            ) : (
              <span className="text-amber-700 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Numara seçilmedi; WhatsApp Web genel sohbetinde açılacak.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Kapat
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
              <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>

            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>WhatsApp ile Gönder</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
