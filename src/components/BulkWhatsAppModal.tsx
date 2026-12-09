import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  MessageCircle,
  Send,
  Users,
  Check,
  Copy,
  Phone,
  AlertTriangle,
  Calendar,
  FileText,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Search,
  CheckSquare,
  Square,
  Clock,
  ArrowRight
} from 'lucide-react';
import { getActiveSchoolName } from '../utils/storage';

export interface BulkWhatsAppRecipient {
  id: string;
  name: string;
  phone: string;
  displayPhone: string;
  waPhone: string;
  source: string; // 'Anne' | 'Baba' | 'Öğrenci' | 'Veli' | 'Manuel'
  studentName?: string;
  grade?: string;
  status?: string; // 'geldi' | 'gelmedi' | 'izinli' | 'raporlu' | 'üye'
}

interface BulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  ensembleName?: string;
  recipients: BulkWhatsAppRecipient[];
  initialTemplate?: 'attendance_all' | 'attendance_absent' | 'attendance_present' | 'rehearsal_reminder' | 'custom';
  defaultMessage?: string;
  date?: string;
  topic?: string;
  generalNote?: string;
  onShowNotification?: (msg: string) => void;
}

export const BulkWhatsAppModal: React.FC<BulkWhatsAppModalProps> = ({
  isOpen,
  onClose,
  title,
  ensembleName = 'Müzik Kulübü',
  recipients,
  initialTemplate = 'rehearsal_reminder',
  defaultMessage,
  date,
  topic,
  generalNote,
  onShowNotification
}) => {
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<'all' | 'present' | 'absent' | 'excused'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>(initialTemplate);
  const [customMessage, setCustomMessage] = useState<string>('');
  const [sentRecipientIds, setSentRecipientIds] = useState<Set<string>>(new Set());
  const [currentStepperIndex, setCurrentStepperIndex] = useState<number>(0);
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const schoolName = useMemo(() => getActiveSchoolName(), []);
  const todayStr = useMemo(() => date || new Date().toISOString().split('T')[0], [date]);

  // Initialize selected recipients when opened
  useEffect(() => {
    if (isOpen) {
      const valid = recipients.filter((r) => Boolean(r.waPhone));
      setSelectedRecipientIds(new Set(valid.map((r) => r.id)));
      setSentRecipientIds(new Set());
      setCurrentStepperIndex(0);
      setSearchQuery('');

      if (defaultMessage) {
        setCustomMessage(defaultMessage);
        setSelectedTemplateKey('custom');
      } else {
        applyTemplate(initialTemplate);
      }
    }
  }, [isOpen, recipients, initialTemplate, defaultMessage]);

  const applyTemplate = (templateKey: string) => {
    setSelectedTemplateKey(templateKey);
    const safeTopic = topic || 'Haftalık Müzik ve Koro Çalışması';
    const safeEns = ensembleName || 'Müzik Topluluğu';

    switch (templateKey) {
      case 'attendance_absent':
        setCustomMessage(
          `Sayın Velimiz,\n\n${schoolName} bünyesindeki *${safeEns}* topluluğumuzun *${todayStr}* tarihindeki çalışmasına öğrencimiz *{ogrenci}* katılamamıştır.\n\nÇalışılan Konu: ${safeTopic}\n\nÖğrencimizin ders tekrarı ve varsa ek çalışma notları hakkında bilgi almak için iletişime geçebilirsiniz.\n\nİyi günler dileriz.\n_Müzik Bölümü_`
        );
        break;

      case 'attendance_present':
        setCustomMessage(
          `Değerli Velimiz,\n\n${schoolName} bünyesindeki *${safeEns}* topluluğumuzun *${todayStr}* tarihindeki çalışmasına öğrencimiz *{ogrenci}* başarıyla katılmıştır.\n\nBugünkü Çalışma: ${safeTopic}\n\nÖğrencimizin gayreti ve derse gösterdiği ilgi için teşekkür eder, iyi çalışmalar dileriz.\n_Müzik Bölümü_`
        );
        break;

      case 'attendance_all':
        setCustomMessage(
          `Değerli Velimiz,\n\n${schoolName} bünyesindeki *${safeEns}* grubumuzun *${todayStr}* tarihli ders ve prova yoklama özeti çıkarılmıştır.\n\nÇalışılan Eser / Konu: ${safeTopic}\n\nÖğrencilerimizin düzenli prova katılımları topluluk başarısı için büyük önem taşımaktadır.\n\nİyi günler dileriz.\n_Müzik Bölümü_`
        );
        break;

      case 'rehearsal_reminder':
        setCustomMessage(
          `Değerli Velimiz ve Sevgili Öğrencimiz,\n\n${schoolName} bünyesindeki *${safeEns}* prova çalışmamız planlanan gün ve saatinde müzik atölyesinde gerçekleştirilecektir.\n\n📌 Konu: ${safeTopic}\n🎵 Lütfen enstrüman ve nota partisyonlarınızı eksiksiz hazır bulundurunuz.\n\nİyi çalışmalar dileriz.\n_Müzik Bölümü_`
        );
        break;

      default:
        break;
    }
  };

  // Filtered recipients
  const filteredRecipients = useMemo(() => {
    return recipients.filter((r) => {
      if (activeFilter === 'present' && !(r.status === 'geldi' || r.status === 'gec')) return false;
      if (activeFilter === 'absent' && r.status !== 'gelmedi') return false;
      if (activeFilter === 'excused' && !(r.status === 'izinli' || r.status === 'raporlu')) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = r.name.toLowerCase().includes(query);
        const matchStudent = (r.studentName || '').toLowerCase().includes(query);
        const matchPhone = r.phone.includes(query.replace(/\D/g, ''));
        if (!matchName && !matchStudent && !matchPhone) return false;
      }

      return true;
    });
  }, [recipients, activeFilter, searchQuery]);

  const selectedList = useMemo(() => {
    return recipients.filter((r) => selectedRecipientIds.has(r.id) && Boolean(r.waPhone));
  }, [recipients, selectedRecipientIds]);

  // Counts
  const presentCount = useMemo(() => recipients.filter((r) => r.status === 'geldi' || r.status === 'gec').length, [recipients]);
  const absentCount = useMemo(() => recipients.filter((r) => r.status === 'gelmedi').length, [recipients]);
  const excusedCount = useMemo(() => recipients.filter((r) => r.status === 'izinli' || r.status === 'raporlu').length, [recipients]);

  // Toggle selection
  const handleToggleSelectAll = () => {
    const validFiltered = filteredRecipients.filter((r) => Boolean(r.waPhone));
    const allSelected = validFiltered.every((r) => selectedRecipientIds.has(r.id));
    const next = new Set(selectedRecipientIds);

    if (allSelected) {
      validFiltered.forEach((r) => next.delete(r.id));
    } else {
      validFiltered.forEach((r) => next.add(r.id));
    }
    setSelectedRecipientIds(next);
  };

  const handleToggleRecipient = (id: string) => {
    const next = new Set(selectedRecipientIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedRecipientIds(next);
  };

  // Build personalized message for a recipient
  const getPersonalizedMessage = (recipient: BulkWhatsAppRecipient): string => {
    let msg = customMessage;
    const stdName = recipient.studentName || recipient.name;
    msg = msg.replace(/\{ogrenci\}/gi, stdName);
    msg = msg.replace(/\{veli\}/gi, recipient.name);
    msg = msg.replace(/\{kulup\}/gi, ensembleName || 'Müzik Topluluğu');
    msg = msg.replace(/\{tarih\}/gi, todayStr);
    msg = msg.replace(/\{konu\}/gi, topic || 'Prova');
    return msg;
  };

  // Send to individual recipient (reusing single tab 'armoni_whatsapp_tab')
  const handleSendToRecipient = (recipient: BulkWhatsAppRecipient) => {
    if (!recipient.waPhone) {
      alert('Bu kişinin telefon numarası bulunamadı.');
      return;
    }
    const msg = getPersonalizedMessage(recipient);
    const url = `https://wa.me/${recipient.waPhone}?text=${encodeURIComponent(msg)}`;
    
    // Reuse tab to avoid opening dozens of empty tabs
    window.open(url, 'armoni_whatsapp_tab');

    setSentRecipientIds((prev) => new Set([...prev, recipient.id]));
    if (onShowNotification) {
      onShowNotification(`✓ WhatsApp açıldı: ${recipient.name}`);
    }
  };

  // Next recipient stepper sender
  const currentStepperRecipient = selectedList[currentStepperIndex] || selectedList[0];

  const handleStepNextSend = () => {
    if (!currentStepperRecipient) return;
    handleSendToRecipient(currentStepperRecipient);
    if (currentStepperIndex < selectedList.length - 1) {
      setCurrentStepperIndex((prev) => prev + 1);
    }
  };

  // Send group broadcast or open WhatsApp Web with safe URL length
  const handleOpenWhatsAppWeb = () => {
    const rawMsg = customMessage.replace(/\{ogrenci\}/gi, 'Öğrencimiz');
    navigator.clipboard.writeText(rawMsg);

    // Keep URL safe and below 1200 chars to avoid 414 URI Too Long error
    const safeText = rawMsg.length > 1200 ? rawMsg.substring(0, 1150) + '...' : rawMsg;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(safeText)}`;
    
    window.open(url, 'armoni_whatsapp_tab');
    if (onShowNotification) {
      onShowNotification('✓ WhatsApp açıldı ve tam mesaj panoya kopyalandı!');
    }
  };

  // Copy all comma-separated numbers
  const handleCopyNumbers = () => {
    const nums = selectedList.map((r) => r.displayPhone.replace(/\s+/g, '')).filter(Boolean);
    if (nums.length === 0) {
      alert('Kopyalanacak geçerli telefon numarası bulunmuyor.');
      return;
    }
    navigator.clipboard.writeText(nums.join(', '));
    setCopiedType('numbers');
    setTimeout(() => setCopiedType(null), 2500);
    if (onShowNotification) {
      onShowNotification(`✓ ${nums.length} telefon numarası panoya kopyalandı.`);
    }
  };

  // Copy message text
  const handleCopyMessage = () => {
    const rawMsg = customMessage.replace(/\{ogrenci\}/gi, 'Öğrencimiz');
    navigator.clipboard.writeText(rawMsg);
    setCopiedType('message');
    setTimeout(() => setCopiedType(null), 2500);
    if (onShowNotification) {
      onShowNotification('✓ Mesaj metni panoya kopyalandı.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-850 via-teal-900 to-emerald-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black truncate">{title}</h3>
              <p className="text-xs text-emerald-200/80 truncate">
                {ensembleName} • {selectedList.length} Seçili Kişi • Tek Pencerede Güvenli Gönderim
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: 2 Columns */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50">
          {/* LEFT COLUMN: Message Editor & Templates */}
          <div className="w-full lg:w-1/2 flex flex-col overflow-y-auto p-5 bg-white space-y-4">
            {/* Quick Templates */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Hazır Mesaj Şablonları
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => applyTemplate('rehearsal_reminder')}
                  className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                    selectedTemplateKey === 'rehearsal_reminder'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300 ring-1 ring-emerald-400'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 mb-1" />
                  <span className="block text-[11px]">Prova & Ders Hatırlatma</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyTemplate('attendance_absent')}
                  className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                    selectedTemplateKey === 'attendance_absent'
                      ? 'bg-rose-50 text-rose-900 border-rose-300 ring-1 ring-rose-400'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 mb-1" />
                  <span className="block text-[11px]">Devamsızlık Bildirimi</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyTemplate('attendance_present')}
                  className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                    selectedTemplateKey === 'attendance_present'
                      ? 'bg-blue-50 text-blue-900 border-blue-300 ring-1 ring-blue-400'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 mb-1" />
                  <span className="block text-[11px]">Katılım Teşekkür Mesajı</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyTemplate('attendance_all')}
                  className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                    selectedTemplateKey === 'attendance_all'
                      ? 'bg-purple-50 text-purple-900 border-purple-300 ring-1 ring-purple-400'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-purple-600 mb-1" />
                  <span className="block text-[11px]">Genel Yoklama Özeti</span>
                </button>
              </div>
            </div>

            {/* Message Textarea */}
            <div className="flex-1 flex flex-col space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                  Gönderilecek WhatsApp Metni
                </label>
                <span className="text-[10px] text-slate-400 font-medium">
                  {customMessage.length} karakter
                </span>
              </div>
              <textarea
                rows={9}
                value={customMessage}
                onChange={(e) => {
                  setCustomMessage(e.target.value);
                  setSelectedTemplateKey('custom');
                }}
                className="w-full p-3.5 rounded-2xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 text-xs text-slate-800 leading-relaxed font-sans"
                placeholder="Velilere iletilecek mesajınızı buraya yazınız..."
              />
              <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-700">Kişiselleştirme Değişkenleri:</span>
                <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-800">
                  {'{ogrenci}'}
                </code>
                <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-800">
                  {'{veli}'}
                </code>
                <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-800">
                  {'{kulup}'}
                </code>
                <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-800">
                  {'{tarih}'}
                </code>
              </div>
            </div>

            {/* Quick Action Toolbar */}
            <div className="pt-2 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedType === 'message' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'message' ? 'Kopyalandı!' : 'Metni Kopyala'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyNumbers}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedType === 'numbers' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'numbers' ? 'Numaralar Alındı!' : 'Numaraları Kopyala'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleOpenWhatsAppWeb}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                title="Grup sohbeti veya durum paylaşımı için WhatsApp'ı açar"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Grup İçin WhatsApp'ı Aç</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Recipient Selection & 1-by-1 Stepper Dispatch */}
          <div className="w-full lg:w-1/2 flex flex-col overflow-hidden bg-slate-50">
            {/* Filter pills & search */}
            <div className="p-3.5 bg-white border-b border-slate-200 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                      activeFilter === 'all'
                        ? 'bg-slate-800 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Tümü ({recipients.length})
                  </button>
                  {presentCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilter('present')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                        activeFilter === 'present'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      ✓ Gelenler ({presentCount})
                    </button>
                  )}
                  {absentCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilter('absent')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                        activeFilter === 'absent'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      ✗ Gelmeyenler ({absentCount})
                    </button>
                  )}
                  {excusedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilter('excused')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                        activeFilter === 'excused'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'text-amber-700 hover:bg-amber-100'
                      }`}
                    >
                      İzinliler ({excusedCount})
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold shrink-0 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tümünü Seç / Kaldır</span>
                </button>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Kişi, öğrenci veya numara ara..."
                  className="w-full pl-8 pr-3 py-1 bg-slate-50 focus:bg-white rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none"
                />
              </div>
            </div>

            {/* Stepper Quick-Sender Hero Card */}
            {selectedList.length > 0 && (
              <div className="p-3 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-emerald-500/10 border-b border-emerald-200 shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase text-emerald-800 block">
                      Hızlı Sıralı Gönderici ({sentRecipientIds.size}/{selectedList.length} Gönderildi)
                    </span>
                    <p className="text-xs font-bold text-slate-800 truncate">
                      Sıradaki: <span className="text-emerald-900">{currentStepperRecipient?.name || 'Tamamlandı'}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStepNextSend}
                    disabled={!currentStepperRecipient}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>WhatsApp'ta Aç & İlerle</span>
                    <ArrowRight className="w-3 h-3 text-emerald-200" />
                  </button>
                </div>
              </div>
            )}

            {/* Recipient List Scrollable */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
              {filteredRecipients.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Filtreye uygun kişi bulunamadı.
                </div>
              ) : (
                filteredRecipients.map((rec, index) => {
                  const isSelected = selectedRecipientIds.has(rec.id);
                  const isSent = sentRecipientIds.has(rec.id);
                  const hasPhone = Boolean(rec.waPhone);

                  return (
                    <div
                      key={rec.id}
                      onClick={() => {
                        if (hasPhone) handleToggleRecipient(rec.id);
                      }}
                      className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${
                        !hasPhone
                          ? 'bg-slate-50/50 border-slate-200 opacity-60'
                          : isSelected
                          ? 'bg-white border-emerald-300 shadow-2xs'
                          : 'bg-white/60 border-slate-200 hover:bg-white cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!hasPhone}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            if (hasPhone) handleToggleRecipient(rec.id);
                          }}
                          className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {rec.name}
                            </span>
                            {rec.studentName && rec.studentName !== rec.name && (
                              <span className="text-[10px] text-slate-500 font-medium truncate">
                                (Öğr: {rec.studentName})
                              </span>
                            )}
                            {rec.status && (
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded ${
                                  rec.status === 'geldi' || rec.status === 'gec'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : rec.status === 'gelmedi'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {rec.status === 'geldi' ? 'Geldi' : rec.status === 'gec' ? 'Geç' : rec.status === 'gelmedi' ? 'Gelmedi' : 'İzinli'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                            <span className="font-mono font-bold text-emerald-800">
                              {rec.displayPhone || 'Numara Yok'}
                            </span>
                            <span>•</span>
                            <span>{rec.source}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 shrink-0">
                        {isSent && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            İletildi
                          </span>
                        )}

                        {hasPhone ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSendToRecipient(rec);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Bu kişiye özel WhatsApp mesajı aç"
                          >
                            <Send className="w-3 h-3 text-emerald-700" />
                            <span>WhatsApp</span>
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                            Numara Yok
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
