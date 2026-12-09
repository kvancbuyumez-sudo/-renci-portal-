import React, { useState, useMemo } from 'react';
import {
  X,
  Share2,
  Mail,
  Users,
  User,
  Search,
  CheckCircle,
  Copy,
  Music,
  FileDown,
  Calendar,
  Phone,
  MessageSquare,
  Sparkles,
  ExternalLink,
  Check,
  AlertCircle,
  FileText,
  Send,
  Download
} from 'lucide-react';
import { Ensemble, Student } from '../types';
import { generateSheetMusicPdf, exportSheetMusicAsPdf } from '../utils/sheetMusicPdfExport';

interface EnsembleShareSheetMusicModalProps {
  item: {
    title: string;
    composer?: string;
    url: string;
    type: 'pdf' | 'image';
    name?: string;
    dateWorked?: string;
  };
  ensemble: Ensemble;
  students: Student[];
  initialMode?: 'toplu' | 'bireysel';
  onClose: () => void;
  onShowNotification?: (msg: string) => void;
}

export const EnsembleShareSheetMusicModal: React.FC<EnsembleShareSheetMusicModalProps> = ({
  item,
  ensemble,
  students,
  initialMode = 'toplu',
  onClose,
  onShowNotification
}) => {
  const [sendMode, setSendMode] = useState<'toplu' | 'bireysel'>(initialMode);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(() =>
    students.map((s) => s.id)
  );

  const defaultDate = item.dateWorked || new Date().toISOString().split('T')[0];
  const [customTeacherNote, setCustomTeacherNote] = useState<string>(
    `${ensemble.name} çalışmamız kapsamında "${item.title}" eserinin notası/partisyonu ekte paylaşılmıştır. Lütfen sonraki provamıza kadar partisyonunuzu inceleyip çalışınız.`
  );

  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'info' | 'error';
    title: string;
    message: string;
    fileName?: string;
  } | null>(null);

  // Filter students based on search query
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter((s) => {
      const matchName = s.fullName.toLowerCase().includes(q);
      const matchNo = s.studentNumber?.toLowerCase().includes(q);
      const matchInst = s.instrumentInfo?.instrumentName?.toLowerCase().includes(q);
      const matchGrade = s.grade?.toLowerCase().includes(q);
      return matchName || matchNo || matchInst || matchGrade;
    });
  }, [students, searchQuery]);

  // Selected students list
  const selectedStudents = useMemo(() => {
    return students.filter((s) => selectedStudentIds.includes(s.id));
  }, [students, selectedStudentIds]);

  // Toggle selection
  const handleToggleSelect = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  // Select all or deselect all
  const handleSelectAll = () => {
    if (selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  // Generate Message Text for student or bulk
  const buildMessageText = (studentName?: string) => {
    const docName = item.name || `${item.title.replace(/\s+/g, '_')}.pdf`;
    const workDate = item.dateWorked || defaultDate;

    const lines = [
      studentName
        ? `Sayın Velimiz ve Sevgili ${studentName},`
        : `Sayın Velilerimiz ve Sevgili ${ensemble.name} Üyelerimiz,`,
      ``,
      `Müzik zümremiz ve topluluk çalışmalarımız kapsamında "${item.title}" eserinin çalışma notası/ödev belgesi hazırlanmış ve sizinle paylaşılmıştır.`,
      ``,
      `• Eser / Ödev: ${item.title}`,
      `• Çalışma Tarihi: ${workDate}`,
      `• Ekli Belge: ${docName}`,
      `• Topluluk: ${ensemble.name}`,
      item.composer ? `• Besteci / Düzenleme: ${item.composer}` : null,
      ``,
      `ÖĞRETMEN NOTU & ÇALIŞMA YÖNERGESİ:`,
      `${customTeacherNote}`,
      ``,
      `İyi çalışmalar dileriz.`,
      `${ensemble.name} Müzik Zümresi.`
    ].filter((line) => line !== null);

    return lines.join('\n');
  };

  // Convert & Download PDF directly
  const handleDownloadPdf = async (studentName?: string) => {
    setIsGeneratingPdf(true);
    try {
      const result = await generateSheetMusicPdf({
        title: item.title,
        composer: item.composer,
        ensembleName: ensemble.name,
        category: 'Nota Partisyonu & Çalışma Ödevi',
        teacherNote: customTeacherNote,
        studentName: studentName,
        fileUrl: item.url,
        fileType: item.type,
        fileName: item.name,
        dateStr: defaultDate
      });
      result.download();

      setStatusBanner({
        type: 'success',
        title: 'PDF Belgesi Dönüştürüldü ve İndirildi',
        message: `"${result.fileName}" dosyası cihazınıza indirildi. Velilere mesaj gönderirken bu PDF dosyasını ek olarak yükleyebilirsiniz.`,
        fileName: result.fileName
      });

      if (onShowNotification) {
        onShowNotification(`"${result.fileName}" PDF belgesi başarıyla indirildi.`);
      }
      return result;
    } catch (err) {
      console.warn('PDF export fallback:', err);
      // Fallback direct download
      if (item.url) {
        const a = document.createElement('a');
        a.href = item.url;
        a.download = item.name || `${item.title}_belge.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      return null;
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Web Share API with Files support
  const handleWebShareWithFile = async (studentName?: string) => {
    setIsGeneratingPdf(true);
    try {
      const result = await generateSheetMusicPdf({
        title: item.title,
        composer: item.composer,
        ensembleName: ensemble.name,
        category: 'Nota Partisyonu & Çalışma Ödevi',
        teacherNote: customTeacherNote,
        studentName: studentName,
        fileUrl: item.url,
        fileType: item.type,
        fileName: item.name,
        dateStr: defaultDate
      });

      const messageText = buildMessageText(studentName);

      if (navigator.canShare && navigator.canShare({ files: [result.file] })) {
        await navigator.share({
          title: `${ensemble.name} - ${item.title}`,
          text: messageText,
          files: [result.file]
        });
        setStatusBanner({
          type: 'success',
          title: 'Dosya ve Mesaj Paylaşıldı',
          message: 'PDF belgesi ve bilgilendirme mesajı başarıyla paylaşıldı.'
        });
      } else {
        // Fallback: download PDF and copy message
        result.download();
        try {
          await navigator.clipboard.writeText(messageText);
        } catch {}
        setStatusBanner({
          type: 'info',
          title: 'PDF İndirildi ve Mesaj Kopyalandı',
          message: `PDF cihazınıza indirildi ve mesaj panoya kopyalandı. WhatsApp veya Mail uygulamasını açarak dosyayı ekleyebilirsiniz.`,
          fileName: result.fileName
        });
      }
    } catch (err) {
      console.warn('Share error:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Bulk WhatsApp send
  const handleBulkWhatsApp = async () => {
    const pdfResult = await handleDownloadPdf();
    const text = buildMessageText();

    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 3000);
    } catch {}

    const waUrl = `https://web.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    setStatusBanner({
      type: 'success',
      title: 'WhatsApp ve PDF Hazırlandı',
      message: `PDF belgesi indirildi (${pdfResult?.fileName || 'PDF'}), mesaj metni panoya kopyalandı ve WhatsApp Web açıldı. İndirilen PDF dosyasını mesaja ekleyerek gönderebilirsiniz.`,
      fileName: pdfResult?.fileName
    });
  };

  // Bulk Email send (mailto to selected members)
  const handleBulkEmail = async () => {
    const pdfResult = await handleDownloadPdf();

    const emails = selectedStudents
      .map(
        (s) =>
          s.parentInfo?.motherEmail ||
          s.parentInfo?.fatherEmail ||
          s.studentEmail ||
          ''
      )
      .filter(Boolean);

    const uniqueEmails = Array.from(new Set(emails));
    const subject = encodeURIComponent(`[${ensemble.name}] Nota & Çalışma Ödevi: ${item.title}`);
    const body = encodeURIComponent(buildMessageText());

    const bccQuery = uniqueEmails.length > 0 ? `?bcc=${encodeURIComponent(uniqueEmails.join(','))}&` : '?';
    window.location.href = `mailto:${bccQuery}subject=${subject}&body=${body}`;

    setStatusBanner({
      type: 'success',
      title: 'E-Posta ve PDF Hazırlandı',
      message: `"${pdfResult?.fileName || 'PDF'}" indirildi. ${uniqueEmails.length} veli için e-posta istemciniz açıldı. İndirilen PDF'i e-postanıza ekleyebilirsiniz.`,
      fileName: pdfResult?.fileName
    });
  };

  // Individual Student WhatsApp send
  const handleSendSingleWhatsApp = async (student: Student, specificPhone?: string) => {
    const phone =
      specificPhone ||
      student.parentInfo?.motherPhone ||
      student.parentInfo?.fatherPhone ||
      student.studentPhone ||
      '';

    if (!phone) {
      setStatusBanner({
        type: 'error',
        title: 'Telefon Numarası Bulunamadı',
        message: `${student.fullName} için kayıtlı veli veya öğrenci telefon numarası bulunamadı.`
      });
      return;
    }

    const pdfResult = await handleDownloadPdf(student.fullName);
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const formattedPhone = cleanPhone.startsWith('90')
      ? cleanPhone
      : cleanPhone.startsWith('0')
      ? `9${cleanPhone}`
      : cleanPhone.length === 10
      ? `90${cleanPhone}`
      : cleanPhone;

    const messageText = buildMessageText(student.fullName);

    try {
      await navigator.clipboard.writeText(messageText);
    } catch {}

    const waUrl = `https://web.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(messageText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    setStatusBanner({
      type: 'success',
      title: `${student.fullName} İçin WhatsApp Hazır`,
      message: `Nota PDF'i indirildi (${pdfResult?.fileName || 'PDF'}). Veli mesajı panoya kopyalanıp WhatsApp Web açıldı. İndirilen PDF dosyasını sohbete sürükleyebilirsiniz.`,
      fileName: pdfResult?.fileName
    });
  };

  // Individual Student Email send
  const handleSendSingleEmail = async (student: Student, specificEmail?: string) => {
    const email =
      specificEmail ||
      student.parentInfo?.motherEmail ||
      student.parentInfo?.fatherEmail ||
      student.studentEmail ||
      '';

    if (!email) {
      setStatusBanner({
        type: 'error',
        title: 'E-Posta Bulunamadı',
        message: `${student.fullName} için kayıtlı veli veya öğrenci e-posta adresi bulunamadı.`
      });
      return;
    }

    const pdfResult = await handleDownloadPdf(student.fullName);
    const subject = encodeURIComponent(`[${ensemble.name}] Nota & Çalışma Ödevi: ${item.title}`);
    const body = encodeURIComponent(buildMessageText(student.fullName));

    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;

    setStatusBanner({
      type: 'success',
      title: `${student.fullName} İçin E-Posta Hazır`,
      message: `Nota PDF'i indirildi (${pdfResult?.fileName || 'PDF'}). ${student.fullName} velisine e-posta taslağı açıldı.`,
      fileName: pdfResult?.fileName
    });
  };

  // Copy template text to clipboard
  const handleCopyTemplate = (studentName?: string) => {
    const text = buildMessageText(studentName);
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 3000);
    setStatusBanner({
      type: 'info',
      title: 'Mesaj Metni Kopyalandı',
      message: 'Ödev ve nota bildirim mesajı panoya kopyalandı. İstediğiniz yere yapıştırabilirsiniz.'
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">
                  Notayı & Ödevi Velilere Gönder (PDF Dönüştürmeli)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {ensemble.name}
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate mt-0.5">
                {item.title} {item.composer ? `• Besteci: ${item.composer}` : ''} • Prova Tarihi: {defaultDate}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PDF & Material Action Banner */}
        <div className="px-6 py-3.5 bg-gradient-to-r from-indigo-50 via-purple-50 to-blue-50 border-b border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0 shadow-xs">
              <Music className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">
                  Gönderilecek Partisyon Belgesi
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Otomatik PDF Çevirisi Aktif
                </span>
              </div>
              <p className="text-xs font-black text-slate-900 truncate mt-0.5">
                {item.title} {item.composer ? `(${item.composer})` : ''}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Dosya: {item.name || 'Nota_Partisyonu.png'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => handleDownloadPdf()}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              title="Notayı antetli A4 PDF formatına çevirip bilgisayarınıza indirir"
            >
              <FileDown className="w-4 h-4" />
              <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'Notayı PDF’e Çevir & İndir'}</span>
            </button>

            {typeof navigator !== 'undefined' && 'canShare' in navigator && (
              <button
                type="button"
                onClick={() => handleWebShareWithFile()}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                title="Cihazın paylaşım menüsüyle doğrudan PDF ekli paylaş"
              >
                <Share2 className="w-4 h-4" />
                <span>PDF Dosyasıyla Paylaş</span>
              </button>
            )}
          </div>
        </div>

        {/* Notification / Status Banner */}
        {statusBanner && (
          <div
            className={`mx-6 mt-4 p-3.5 rounded-2xl border text-xs flex items-start justify-between gap-3 animate-in fade-in duration-150 ${
              statusBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : statusBanner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : 'bg-blue-50 border-blue-200 text-blue-950'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {statusBanner.type === 'success' ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : statusBanner.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-bold">{statusBanner.title}</p>
                <p className="text-[11px] opacity-90 leading-relaxed">{statusBanner.message}</p>
                {statusBanner.fileName && (
                  <span className="inline-block mt-1 font-mono text-[10px] bg-white/80 px-2 py-0.5 rounded border border-current/20">
                    Ekli Belge: {statusBanner.fileName}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-current opacity-60 hover:opacity-100 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mode Selector Tabs (Toplu / Bireysel) */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="inline-flex p-1 bg-slate-200/80 rounded-2xl">
            <button
              type="button"
              onClick={() => setSendMode('toplu')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                sendMode === 'toplu'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Toplu Gönderim ({selectedStudents.length} / {students.length} Seçili)</span>
            </button>
            <button
              type="button"
              onClick={() => setSendMode('bireysel')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                sendMode === 'bireysel'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Bireysel Gönderim (Öğrenciye Özel İsimli)</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-500 font-medium">
            {sendMode === 'toplu'
              ? 'Tüm velilere aynı anda PDF dönüştürüp WhatsApp ve Mail hazırlayın'
              : 'Öğrenci velilerine özel isimli mesaj ve kişiye özel PDF ile gönderin'}
          </span>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Teacher's Note & Message Preview Card */}
          <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                <span>Öğretmen Notu & Çalışma Yönergesi:</span>
              </label>
              <button
                type="button"
                onClick={() => handleCopyTemplate()}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedText ? '✓ Kopyalandı' : 'Şablon Mesajı Kopyala'}</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={customTeacherNote}
              onChange={(e) => setCustomTeacherNote(e.target.value)}
              placeholder="Öğrencilere iletmek istediğiniz yönerge ve çalışma notları..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
            />
          </div>

          {/* Search bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Öğrenci adı, numara veya sınıf ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:bg-white focus:border-indigo-500 outline-none"
              />
            </div>

            {sendMode === 'toplu' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  {selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0
                    ? 'Seçimi Kaldır'
                    : 'Tümünü Seç'}
                </button>
                <span className="text-xs font-bold text-slate-500">
                  {selectedStudentIds.length} / {students.length} Seçili
                </span>
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* TAB 1: TOPLU GÖNDERİM VIEW */}
          {/* ============================================================ */}
          {sendMode === 'toplu' && (
            <div className="space-y-4">
              {/* Action Buttons for Bulk */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                    Toplu Gönderim İşlemleri
                  </h4>
                  <p className="text-[11px] text-indigo-700">
                    {selectedStudents.length} öğrencinin velisine PDF ekli mesaj hazırlandı
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleBulkWhatsApp}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    title="PDF belgesini indirir ve WhatsApp Web'i açar"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>WhatsApp ile Toplu Gönder</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkEmail}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    title="PDF belgesini indirir ve BCC mail taslağı açar"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Toplu E-Posta Gönder</span>
                  </button>
                </div>
              </div>

              {/* Student Checklist */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {filteredStudents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Arama kriterine uygun öğrenci bulunamadı.
                  </div>
                ) : (
                  filteredStudents.map((std) => {
                    const isSelected = selectedStudentIds.includes(std.id);
                    const phone =
                      std.parentInfo?.motherPhone ||
                      std.parentInfo?.fatherPhone ||
                      std.studentPhone ||
                      '';
                    const email =
                      std.parentInfo?.motherEmail ||
                      std.parentInfo?.fatherEmail ||
                      std.studentEmail ||
                      '';

                    return (
                      <div
                        key={std.id}
                        onClick={() => handleToggleSelect(std.id)}
                        className={`p-3 flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50/40 hover:bg-indigo-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="w-4 h-4 rounded text-indigo-600 cursor-pointer pointer-events-none"
                          />
                          <img
                            src={std.photoUrl}
                            alt={std.fullName}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-800 block truncate">
                              {std.fullName}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                              <span>No: {std.studentNumber}</span>
                              <span>•</span>
                              <span>{std.grade}</span>
                              {std.instrumentInfo?.instrumentName && (
                                <>
                                  <span>•</span>
                                  <span className="text-indigo-600 font-semibold">
                                    {std.instrumentInfo.instrumentName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-slate-500 shrink-0">
                          {phone ? (
                            <span className="text-emerald-700 font-mono">📱 {phone}</span>
                          ) : (
                            <span className="text-rose-400">Tel Yok</span>
                          )}
                          {email ? (
                            <span className="text-blue-700 hidden md:inline truncate max-w-[140px]">
                              ✉️ {email}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: BİREYSEL GÖNDERİM VIEW */}
          {/* ============================================================ */}
          {sendMode === 'bireysel' && (
            <div className="space-y-3">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Bireysel modda her öğrenciye özel isimli mesaj hazırlanır ve notası PDF olarak dönüştürülüp veliye iletilir.
                </span>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {filteredStudents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Öğrenci bulunamadı.
                  </div>
                ) : (
                  filteredStudents.map((std) => {
                    const motherPhone = std.parentInfo?.motherPhone;
                    const fatherPhone = std.parentInfo?.fatherPhone;
                    const motherEmail = std.parentInfo?.motherEmail;
                    const primaryPhone = motherPhone || fatherPhone || std.studentPhone;

                    return (
                      <div
                        key={std.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={std.photoUrl}
                            alt={std.fullName}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-extrabold text-slate-900 block truncate">
                              {std.fullName}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              <span>No: {std.studentNumber}</span>
                              <span>•</span>
                              <span>{std.grade}</span>
                              {std.instrumentInfo?.instrumentName && (
                                <>
                                  <span>•</span>
                                  <span className="text-indigo-600 font-bold">
                                    {std.instrumentInfo.instrumentName}
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 truncate">
                              {std.parentInfo?.motherName && (
                                <span>Anne: {std.parentInfo.motherName}</span>
                              )}
                              {std.parentInfo?.fatherName && (
                                <span>• Baba: {std.parentInfo.fatherName}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Individual Actions */}
                        <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(std.fullName)}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Öğrenciye özel antetli PDF belgesini indir"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF İndir</span>
                          </button>

                          <button
                            type="button"
                            disabled={!primaryPhone}
                            onClick={() => handleSendSingleWhatsApp(std)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                            title={primaryPhone ? `${primaryPhone} numarasına PDF ve mesaj gönder` : 'Telefon numarası kayıtlı değil'}
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>

                          <button
                            type="button"
                            disabled={!motherEmail && !std.parentInfo?.fatherEmail && !std.studentEmail}
                            onClick={() => handleSendSingleEmail(std)}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                            title="Veliye e-posta taslağı aç"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Mail</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyTemplate(std.fullName)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs transition-colors cursor-pointer"
                            title="Bu öğrenciye özel mesaj metnini panoya kopyala"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          <div className="flex items-center gap-2 text-slate-500 text-[11px]">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Tüm gönderimlerde nota görseli veya partisyonu A4 antetli PDF belgesi olarak dönüştürülüp eklenir.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
