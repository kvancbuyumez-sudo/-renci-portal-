import React, { useState } from 'react';
import { DepartmentMinutes } from '../types';
import {
  Printer,
  X,
  MessageCircle,
  Download,
  Copy,
  Check,
  Share2,
  FileText,
  Building,
  CheckCircle2,
  Send,
  Phone,
  Paperclip
} from 'lucide-react';
import { normalizePhoneForWhatsApp } from '../utils/whatsappGroupUtils';

interface ZumrePrintModalProps {
  minutes: DepartmentMinutes | null;
  onClose: () => void;
  onShowNotification?: (msg: string) => void;
}

export const ZumrePrintModal: React.FC<ZumrePrintModalProps> = ({
  minutes,
  onClose,
  onShowNotification
}) => {
  const [copied, setCopied] = useState(false);
  const [showWhatsAppShare, setShowWhatsAppShare] = useState(false);
  const [selectedRecipientPhone, setSelectedRecipientPhone] = useState<string>('');

  if (!minutes) return null;

  // Format full text for copying or export
  const formatFullText = () => {
    let text = `T.C.\nMİLLÎ EĞİTİM BAKANLIĞI\n${minutes.schoolName.toUpperCase()}\n`;
    text += `${minutes.academicYear} EĞİTİM-ÖĞRETİM YILI ${minutes.term.toUpperCase()} MÜZİK DERSİ ZÜMRE TOPLANTI TUTANAĞI\n\n`;
    text += `Toplantı No: ${minutes.meetingNo || '1'}\n`;
    text += `Toplantı Tarihi: ${minutes.date} - ${minutes.meetingTime || '14:30'}\n`;
    text += `Toplantı Yeri: ${minutes.meetingPlace || 'Müzik Atölyesi'}\n`;
    text += `Zümre Başkanı: ${minutes.chairPerson} (${minutes.chairPersonBranch || 'Müzik Öğretmeni'})\n`;
    text += `Katılanlar: ${minutes.attendees?.join(', ')}\n\n`;

    text += `GÜNDEM MADDELERİ:\n`;
    minutes.agendaItems?.forEach((item, i) => {
      text += `${item}\n`;
    });

    if (minutes.discussions && minutes.discussions.length > 0) {
      text += `\nGÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ:\n\n`;
      minutes.discussions.forEach((disc) => {
        text += `Madde ${disc.itemNumber}: ${disc.title}\n`;
        text += `Görüşme: ${disc.discussion}\n`;
        text += `Karar: ${disc.decision}\n\n`;
      });
    }

    text += `\nALINAN KARARLAR:\n`;
    minutes.decisions?.forEach((dec, i) => {
      text += `${i + 1}. ${dec}\n`;
    });

    text += `\nZümre Başkanı: ${minutes.chairPerson}\n`;
    if (minutes.teachers && minutes.teachers.length > 0) {
      text += `Zümre Öğretmenleri: ${minutes.teachers.map((t) => t.name).join(', ')}\n`;
    }
    text += `İnceleyen: ${minutes.vicePrincipal || 'Müdür Yardımcısı'}\n`;
    text += `UYGUNDUR: ${minutes.principal || 'Okul Müdürü'}\n`;

    return text;
  };

  const handleCopyText = async () => {
    const text = formatFullText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onShowNotification?.('Zümre tutanağı panoya kopyalandı.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onShowNotification?.('Panoya kopyalanamadı.');
    }
  };

  // Download as Word (.doc)
  const handleDownloadWord = () => {
    const header = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${minutes.title}</title>
      <style>
        body { font-family: 'Times New Roman', Times, serif; font-size: 12pt; line-height: 1.3; color: #000; }
        h1 { font-size: 14pt; text-align: center; margin-bottom: 2pt; font-weight: bold; }
        h2 { font-size: 13pt; text-align: center; margin-bottom: 2pt; font-weight: bold; }
        h3 { font-size: 12pt; text-align: center; margin-bottom: 15pt; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 12pt; }
        th, td { border: 1px solid #000; padding: 5pt; font-size: 10.5pt; text-align: left; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
      </style>
      </head><body>
    `;

    let content = `
      <div class="center">
        <h1>T.C.</h1>
        <h2>MİLLÎ EĞİTİM BAKANLIĞI</h2>
        <h2>${minutes.schoolName.toUpperCase()} MÜDÜRLÜĞÜ</h2>
        <h3>${minutes.academicYear} EĞİTİM-ÖĞRETİM YILI ${minutes.term.toUpperCase()} MÜZİK DERSİ ZÜMRE TOPLANTI TUTANAĞI</h3>
      </div>

      <table>
        <tr><td class="bold" width="25%">Toplantı No / Tarih:</td><td>${minutes.meetingNo || '1'} / ${minutes.date} (${minutes.meetingTime || '14:30'})</td></tr>
        <tr><td class="bold">Toplantı Yeri:</td><td>${minutes.meetingPlace || 'Müzik Atölyesi'}</td></tr>
        <tr><td class="bold">Zümre Başkanı:</td><td>${minutes.chairPerson} (${minutes.chairPersonBranch || 'Müzik Öğretmeni'})</td></tr>
        <tr><td class="bold">Katılımcılar:</td><td>${minutes.attendees?.join(', ')}</td></tr>
      </table>

      <h3>GÜNDEM MADDELERİ</h3>
      <ol>
        ${minutes.agendaItems?.map((item) => `<li>${item}</li>`).join('')}
      </ol>
    `;

    if (minutes.discussions && minutes.discussions.length > 0) {
      content += `<h3>GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ VE ALINAN KARARLAR</h3>`;
      minutes.discussions.forEach((disc) => {
        content += `
          <p><strong>Madde ${disc.itemNumber}: ${disc.title}</strong></p>
          <p style="text-indent: 20pt; text-align: justify;">${disc.discussion}</p>
          <p style="background: #f0f0f0; padding: 4pt; font-weight: bold;">KARAR: ${disc.decision}</p>
          <br/>
        `;
      });
    }

    content += `
      <h3>ALINAN GENEL KARARLAR</h3>
      <ol>
        ${minutes.decisions?.map((dec) => `<li>${dec}</li>`).join('')}
      </ol>
      <br/><br/>

      <table style="border: none;">
        <tr style="border: none;">
          <td style="border: none; text-align: center; width: 50%;">
            <strong>${minutes.chairPerson}</strong><br/>
            Zümre Başkanı<br/><br/><br/>
            (İmza)
          </td>
          <td style="border: none; text-align: center; width: 50%;">
            <strong>${minutes.teachers?.[0]?.name || 'Zümre Üyesi'}</strong><br/>
            Müzik Öğretmeni<br/><br/><br/>
            (İmza)
          </td>
        </tr>
        <tr style="border: none;">
          <td style="border: none; text-align: center; padding-top: 30pt;">
            İnceledi<br/>
            <strong>${minutes.vicePrincipal || 'Müdür Yardımcısı'}</strong><br/>
            Müdür Yardımcısı<br/><br/>
            (İmza)
          </td>
          <td style="border: none; text-align: center; padding-top: 30pt;">
            UYGUNDUR<br/>
            .../.../202...<br/>
            <strong>${minutes.principal || 'Okul Müdürü'}</strong><br/>
            Okul Müdürü<br/><br/>
            (Mühür / İmza)
          </td>
        </tr>
      </table>
    `;

    const footer = `</body></html>`;
    const fullHtml = header + content + footer;

    const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${minutes.academicYear}_${minutes.term.replace(/\s+/g, '_')}_Muzik_Zumre_Tutanagi.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowNotification?.('Zümre tutanağı Word belgesi olarak indirildi.');
  };

  // Launch WhatsApp share
  const handleLaunchWhatsApp = (targetPhone?: string) => {
    let msg = `🎵 *${minutes.schoolName.toUpperCase()}*\n`;
    msg += `*${minutes.academicYear} ${minutes.term} Müzik Zümre Toplantı Tutanağı*\n\n`;
    msg += `📅 *Tarih:* ${minutes.date} (${minutes.meetingTime || '14:30'})\n`;
    msg += `📍 *Yer:* ${minutes.meetingPlace || 'Müzik Atölyesi'}\n`;
    msg += `👤 *Zümre Başkanı:* ${minutes.chairPerson}\n`;
    if (minutes.vicePrincipal) msg += `🏛️ *Müdür Yrd.:* ${minutes.vicePrincipal}\n`;
    if (minutes.principal) msg += `🎓 *Okul Müdürü:* ${minutes.principal}\n\n`;

    msg += `📋 *Önemli Zümre Kararları:*\n`;
    minutes.decisions?.slice(0, 5).forEach((dec, idx) => {
      msg += `• ${dec}\n`;
    });

    if (minutes.decisions && minutes.decisions.length > 5) {
      msg += `• ...ve ${minutes.decisions.length - 5} karar daha.\n`;
    }

    msg += `\n_İşbu tutanak Türkiye Yüzyılı Maarif Modeline uygun olarak onaylanmıştır._`;

    const encodedText = encodeURIComponent(msg);
    let url = '';

    if (targetPhone) {
      const cleanPhone = normalizePhoneForWhatsApp(targetPhone);
      url = `https://wa.me/${cleanPhone}?text=${encodedText}`;
    } else {
      url = `https://api.whatsapp.com/send?text=${encodedText}`;
    }

    // Reuse window target to avoid multiple tabs
    window.open(url, 'armoni_whatsapp_tab', 'noopener,noreferrer');
    onShowNotification?.('WhatsApp penceresi açıldı.');
  };

  // Collect recipient options with phones
  const recipientOptions = [
    {
      name: minutes.chairPerson,
      role: 'Zümre Başkanı',
      phone: minutes.chairPersonPhone
    },
    ...(minutes.teachers || []).map((t) => ({
      name: t.name,
      role: t.role || 'Zümre Öğretmeni',
      phone: t.phone
    })),
    {
      name: minutes.vicePrincipal || 'Müdür Yardımcısı',
      role: 'Müdür Yardımcısı',
      phone: minutes.vicePrincipalPhone
    },
    {
      name: minutes.principal || 'Okul Müdürü',
      role: 'Okul Müdürü',
      phone: minutes.principalPhone
    }
  ].filter((r) => Boolean(r.name));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[96vh] flex flex-col overflow-hidden border border-slate-300">
        {/* TOP TOOLBAR - HIDDEN DURING PRINT */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-400" />
            <h3 className="text-xs sm:text-sm font-bold">
              Resmi Zümre Tutanağı • Baskı & Paylaşım
            </h3>
            {minutes.maarifModelAligned && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950">
                Maarif Modeli
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Resmi Yazdır veya PDF olarak kaydet"
            >
              <Printer className="w-3.5 h-3.5" /> Yazdır / PDF
            </button>

            <button
              onClick={handleDownloadWord}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Microsoft Word (.doc) belgesi olarak indir"
            >
              <Download className="w-3.5 h-3.5" /> Word İndir
            </button>

            <button
              onClick={() => setShowWhatsAppShare(!showWhatsAppShare)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="WhatsApp üzerinden zümre öğretmenlerine ve müdüre ilet"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp ile Gönder
            </button>

            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Tüm metni kopyala"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Kopyalandı' : 'Kopyala'}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* WHATSAPP SHARE DRAWER / PANEL */}
        {showWhatsAppShare && (
          <div className="px-5 py-3.5 bg-emerald-50 border-b border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 print:hidden animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span className="font-bold">WhatsApp İletim Paneli:</span>
              <span className="text-emerald-700">Kime göndermek istersiniz?</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleLaunchWhatsApp()}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Send className="w-3.5 h-3.5" /> WhatsApp Web'de Paylaş
              </button>

              {/* Direct recipient buttons */}
              {recipientOptions
                .filter((r) => Boolean(r.phone))
                .slice(0, 4)
                .map((rec, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleLaunchWhatsApp(rec.phone)}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 font-semibold flex items-center gap-1 cursor-pointer"
                    title={`${rec.role}: ${rec.phone}`}
                  >
                    <Phone className="w-3 h-3 text-emerald-600" />
                    <span>{rec.name.split(' ')[0]} ({rec.role})</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* PRINTABLE OFFICIAL DOCUMENT BODY */}
        <div className="p-6 sm:p-12 overflow-y-auto space-y-6 text-slate-900 bg-white font-serif leading-relaxed print:p-0 print:overflow-visible print:m-0 print:border-none print:shadow-none">
          {/* OFFICIAL MEB HEADER */}
          <div className="text-center space-y-1 pb-4 border-b-2 border-slate-900">
            <h1 className="text-sm font-black tracking-wider uppercase">T.C.</h1>
            <h2 className="text-sm font-black tracking-wide uppercase">MİLLÎ EĞİTİM BAKANLIĞI</h2>
            <h2 className="text-base font-black tracking-wide uppercase text-slate-900">
              {minutes.schoolName.toUpperCase()} MÜDÜRLÜĞÜ
            </h2>
            <h3 className="text-sm font-bold uppercase text-slate-700 pt-1">
              {minutes.academicYear} EĞİTİM VE ÖĞRETİM YILI {minutes.term.toUpperCase()}
            </h3>
            <h3 className="text-sm font-black uppercase tracking-tight text-blue-950">
              MÜZİK DERSİ ZÜMRE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI
            </h3>
            {minutes.maarifModelAligned && (
              <p className="text-[10px] text-slate-500 font-sans tracking-wide">
                (Türkiye Yüzyılı Maarif Modeli Müzik Dersi Öğretim Programı ve 2024/54 Sayılı MEB Genelgesi Esas Alınmıştır)
              </p>
            )}
          </div>

          {/* MEETING METADATA TABLE */}
          <div className="border border-slate-900 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-300 divide-x divide-slate-300">
              <div className="p-2 bg-slate-50 font-bold">Toplantı No:</div>
              <div className="p-2 font-mono">{minutes.meetingNo || '1'}</div>
              <div className="p-2 bg-slate-50 font-bold">Toplantı Tarihi / Saati:</div>
              <div className="p-2">{minutes.date} - {minutes.meetingTime || '14:30'}</div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-300 divide-x divide-slate-300">
              <div className="p-2 bg-slate-50 font-bold">Toplantı Yeri:</div>
              <div className="p-2">{minutes.meetingPlace || 'Müzik Atölyesi / Zümre Odası'}</div>
              <div className="p-2 bg-slate-50 font-bold">Zümre Başkanı:</div>
              <div className="p-2 font-semibold">{minutes.chairPerson} ({minutes.chairPersonBranch || 'Müzik'})</div>
            </div>
            <div className="p-2 bg-slate-50 border-b border-slate-300 font-bold">
              Toplantıya Katılanlar:
            </div>
            <div className="p-2.5 text-[11px] leading-relaxed">
              {minutes.attendees && minutes.attendees.length > 0
                ? minutes.attendees.join(', ')
                : minutes.chairPerson}
            </div>
          </div>

          {/* GÜNDEM MADDELERİ */}
          <div className="space-y-2 text-xs">
            <h4 className="font-black uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-1 text-center">
              GÜNDEM MADDELERİ
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 pl-2 leading-relaxed">
              {minutes.agendaItems?.map((a, i) => (
                <li key={i} className="pl-1">
                  {a.replace(/^\d+\.\s*/, '')}
                </li>
              ))}
            </ol>
          </div>

          {/* GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ VE KARARLAR */}
          <div className="space-y-4 text-xs pt-2">
            <h4 className="font-black uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-1 text-center">
              GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ VE ALINAN KARARLAR
            </h4>

            {minutes.discussions && minutes.discussions.length > 0 ? (
              <div className="space-y-4">
                {minutes.discussions.map((disc, idx) => (
                  <div key={idx} className="space-y-1.5 border-b border-slate-200 pb-3">
                    <p className="font-bold text-slate-950 underline decoration-slate-400">
                      Madde {disc.itemNumber}: {disc.title}
                    </p>
                    <p className="text-justify leading-relaxed indent-4 text-slate-800">
                      {disc.discussion}
                    </p>
                    <div className="p-2 bg-slate-50 border-l-2 border-slate-800 font-semibold text-slate-900 text-[11px]">
                      <strong>KARAR {disc.itemNumber}:</strong> {disc.decision}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-600 italic">
                Gündem maddeleri yukarıda belirtilen sıra dahilinde ayrıntılı olarak görüşülmüş ve aşağıdaki kararlar alınmıştır.
              </p>
            )}
          </div>

          {/* ALINAN KARARLAR ÖZETİ */}
          <div className="space-y-2 text-xs pt-2">
            <h4 className="font-black uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-1 text-center">
              ALINAN GENEL KARARLAR
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 pl-2 leading-relaxed">
              {minutes.decisions?.map((d, i) => (
                <li key={i} className="pl-1 font-semibold text-slate-800">
                  {d}
                </li>
              ))}
            </ol>
          </div>

          {/* EKLİ DOSYALAR (VARSA) */}
          {minutes.attachments && minutes.attachments.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1">
                Ekli Resmi Belgeler:
              </h4>
              <ul className="list-disc list-inside space-y-0.5 text-slate-600 font-sans text-[11px]">
                {minutes.attachments.map((att) => (
                  <li key={att.id}>
                    {att.fileName} ({att.fileType.toUpperCase()} - {att.fileSize})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* İMZA BÖLÜMÜ (MEB STANDARDI) */}
          <div className="pt-8 space-y-8 font-sans text-xs break-inside-avoid">
            {/* ZÜMRE ÖĞRETMENLERİ VE BAŞKAN İMZALARI */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-center">
              <div className="space-y-1">
                <p className="font-bold text-slate-950">{minutes.chairPerson}</p>
                <p className="text-[11px] text-slate-600">Zümre Başkanı / {minutes.chairPersonBranch || 'Müzik'}</p>
                <div className="h-10"></div>
                <p className="text-slate-400 text-[10px]">İmza</p>
              </div>

              {minutes.teachers && minutes.teachers.length > 0 ? (
                minutes.teachers
                  .filter((t) => t.name !== minutes.chairPerson)
                  .map((teacher, idx) => (
                    <div key={idx} className="space-y-1">
                      <p className="font-bold text-slate-950">{teacher.name}</p>
                      <p className="text-[11px] text-slate-600">{teacher.role || 'Zümre Üyesi'} / {teacher.branch || 'Müzik'}</p>
                      <div className="h-10"></div>
                      <p className="text-slate-400 text-[10px]">İmza</p>
                    </div>
                  ))
              ) : (
                <div className="space-y-1">
                  <p className="font-bold text-slate-950">Müzik Öğretmeni</p>
                  <p className="text-[11px] text-slate-600">Zümre Üyesi</p>
                  <div className="h-10"></div>
                  <p className="text-slate-400 text-[10px]">İmza</p>
                </div>
              )}
            </div>

            {/* İNCELEYEN VE ONAY MAKAMI (MÜDÜR YARDIMCISI VE OKUL MÜDÜRÜ) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-4 border-t border-slate-300">
              {/* Müdür Yardımcısı */}
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">İnceledi</p>
                <p className="font-bold text-slate-950">{minutes.vicePrincipal || 'Ahmet Yılmaz'}</p>
                <p className="text-[11px] text-slate-600">{minutes.vicePrincipalTitle || 'Müdür Yardımcısı'}</p>
                <div className="h-10"></div>
                <p className="text-slate-400 text-[10px]">İmza</p>
              </div>

              {/* Okul Müdürü */}
              <div className="text-center space-y-1">
                <p className="text-[11px] font-black text-slate-900 uppercase tracking-wider">UYGUNDUR</p>
                <p className="text-[10px] text-slate-500 font-mono">... / ... / {minutes.academicYear.split('-')[0] || '2025'}</p>
                <p className="font-black text-slate-950 pt-1">{minutes.principal || 'Mehmet Demir'}</p>
                <p className="text-[11px] text-slate-600">{minutes.principalTitle || 'Okul Müdürü'}</p>
                <div className="h-10"></div>
                <p className="text-slate-400 text-[10px]">Mühür & İmza</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
