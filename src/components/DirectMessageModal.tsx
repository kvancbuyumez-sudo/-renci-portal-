import React, { useState, useEffect } from 'react';
import { Student } from '../types';
import {
  X,
  Send,
  MessageCircle,
  Phone,
  Copy,
  Check,
  Sparkles,
  Music,
  User,
  Calendar,
  Clock,
  Edit2
} from 'lucide-react';

interface DirectMessageModalProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStudentPhone?: (studentId: string, newPhone: string) => void;
}

export const DirectMessageModal: React.FC<DirectMessageModalProps> = ({
  student,
  isOpen,
  onClose,
  onUpdateStudentPhone
}) => {
  const [phone, setPhone] = useState<string>('');
  const [isEditingPhone, setIsEditingPhone] = useState<boolean>(false);
  const [tempPhone, setTempPhone] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('prova');
  const [message, setMessage] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (student) {
      const studentNumber = student.studentPhone || '';
      setPhone(studentNumber);
      setTempPhone(studentNumber);
      setIsEditingPhone(!studentNumber);

      const instrumentName = student.instrumentInfo?.playsInstrument
        ? student.instrumentInfo.instrumentName || 'enstrüman'
        : 'müzik';

      // Default message
      setMessage(
        `Merhaba ${student.fullName}, yarınki ${instrumentName} provamıza partisyon notalarını ve enstrümanını hazırlayarak zamanında katılmanı bekliyoruz. İyi çalışmalar!`
      );
      setSelectedTemplate('prova');
    }
  }, [student, isOpen]);

  if (!isOpen || !student) return null;

  const instrumentName = student.instrumentInfo?.playsInstrument
    ? student.instrumentInfo.instrumentName || 'enstrümanını'
    : 'müzik notasını';

  const handleTemplateSelect = (key: string) => {
    setSelectedTemplate(key);
    switch (key) {
      case 'prova':
        setMessage(
          `Merhaba ${student.fullName}, yarınki okul müzik provamıza ${instrumentName} ve partisyon notalarını hazır bulundurarak katılmanı önemle rica ederiz. İyi çalışmalar dileriz!`
        );
        break;
      case 'calisma':
        setMessage(
          `Merhaba ${student.fullName}, bu haftaki ${instrumentName} dersinde çalıştığımız bölümleri metronom eşliğinde günlük en az 15-20 dakika pratik yapmayı unutma. Bir sonraki derste kontrol edeceğiz!`
        );
        break;
      case 'etut':
        setMessage(
          `Merhaba ${student.fullName}, seninle belirlediğimiz bireysel müzik ek çalışması (etüt) için müzik atölyesinde hazır bulunmanı rica ediyoruz. Görüşmek üzere!`
        );
        break;
      case 'tebrik':
        setMessage(
          `Tebrikler ${student.fullName}! Bugün müzik dersindeki ve ${instrumentName} performansındaki gayretin çok başarılıydı. Bu ritm ve azimle devam etmeni dilerim!`
        );
        break;
      case 'bos':
        setMessage(`Merhaba ${student.fullName}, `);
        break;
      default:
        break;
    }
  };

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempPhone.trim()) return;
    setPhone(tempPhone.trim());
    setIsEditingPhone(false);
    if (onUpdateStudentPhone && student) {
      onUpdateStudentPhone(student.id, tempPhone.trim());
    }
  };

  const cleanPhone = phone.replace(/\D/g, '');
  // Format for WhatsApp: if starts with 0, drop 0 and add 90, if starts with 5 add 905
  let waPhone = cleanPhone;
  if (waPhone.startsWith('0')) {
    waPhone = '90' + waPhone.substring(1);
  } else if (waPhone.length === 10 && waPhone.startsWith('5')) {
    waPhone = '90' + waPhone;
  }

  const handleOpenWhatsApp = () => {
    if (!cleanPhone) {
      setIsEditingPhone(true);
      return;
    }
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600/30 text-emerald-400 border border-emerald-500/30">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                Öğrenciye Doğrudan Mesaj Gönder
              </h2>
              <p className="text-xs text-slate-300">
                {student.fullName} (#{student.studentNumber} • {student.grade})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50">
          {/* Student Phone Card / Input */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <Phone className="w-4 h-4 text-emerald-600" />
                <span>Öğrenci İletişim Numarası</span>
              </div>
              {phone && !isEditingPhone && (
                <button
                  type="button"
                  onClick={() => setIsEditingPhone(true)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" /> Numarayı Güncelle
                </button>
              )}
            </div>

            {isEditingPhone ? (
              <form onSubmit={handleSavePhone} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="tel"
                    placeholder="Örn: 0532 123 45 67 (Öğrencinin Kendi Telefonu)"
                    value={tempPhone}
                    onChange={(e) => setTempPhone(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold font-mono bg-white focus:border-emerald-600 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                  >
                    Kaydet
                  </button>
                  {phone && (
                    <button
                      type="button"
                      onClick={() => setIsEditingPhone(false)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      İptal
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                  ⚠️ Öğrencinin telefon numarası kaydedildiğinde profilinde kalıcı olarak saklanacak ve dilediğiniz zaman tek tıkla mesaj atabileceksiniz.
                </p>
              </form>
            ) : (
              <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-xs font-bold text-emerald-950 font-mono tracking-wide">
                    {phone}
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md font-medium">
                    Öğrenci Hattı
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${phone}`}
                    className="p-1.5 rounded-lg bg-white text-slate-700 hover:text-emerald-700 border border-slate-200 shadow-2xs text-xs font-bold transition-all"
                    title="Öğrenciyi Ara"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`sms:${phone}?body=${encodeURIComponent(message)}`}
                    className="px-2.5 py-1 rounded-lg bg-white text-slate-700 hover:text-blue-700 border border-slate-200 shadow-2xs text-[11px] font-bold transition-all"
                    title="SMS Gönder"
                  >
                    SMS
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Quick Message Templates */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600 block">
              Öğrenciye Özel Hızlı Mesaj Şablonları:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleTemplateSelect('prova')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  selectedTemplate === 'prova'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                🎵 Prova / Konser
              </button>
              <button
                type="button"
                onClick={() => handleTemplateSelect('calisma')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  selectedTemplate === 'calisma'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                🎻 Enstrüman Çalışma / Ödev
              </button>
              <button
                type="button"
                onClick={() => handleTemplateSelect('etut')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  selectedTemplate === 'etut'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ⏰ Ek Çalışma / Etüt
              </button>
              <button
                type="button"
                onClick={() => handleTemplateSelect('tebrik')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  selectedTemplate === 'tebrik'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                🌟 Tebrik / Motivasyon
              </button>
              <button
                type="button"
                onClick={() => handleTemplateSelect('bos')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  selectedTemplate === 'bos'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ✏️ Serbest Metin
              </button>
            </div>
          </div>

          {/* Message Text Area */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Gönderilecek Mesaj Metni:
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Metni Kopyala</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Öğrenciye iletmek istediğiniz mesajı buraya yazabilirsiniz..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none transition-all resize-none leading-relaxed"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>{message.length} karakter</span>
              <span>WhatsApp Web / Mobil ile anında açılır</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Kapat
          </button>

          <div className="flex items-center gap-2">
            <a
              href={`sms:${phone}?body=${encodeURIComponent(message)}`}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
            >
              SMS Olarak Gönder
            </a>

            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm shadow-emerald-200"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp ile Öğrenciye Gönder</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
