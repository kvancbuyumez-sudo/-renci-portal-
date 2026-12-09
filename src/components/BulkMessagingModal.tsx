import React, { useState, useMemo } from 'react';
import { Student, Ensemble } from '../types';
import { sortGradeList } from '../utils/gradeUtils';
import {
  X,
  Send,
  Mail,
  MessageCircle,
  Users,
  Copy,
  CheckCircle,
  Sparkles,
  FileText
} from 'lucide-react';

interface BulkMessagingModalProps {
  students: Student[];
  ensembles: Ensemble[];
  preSelectedStudentIds?: string[];
  isOpen: boolean;
  onClose: () => void;
}

export const BulkMessagingModal: React.FC<BulkMessagingModalProps> = ({
  students,
  ensembles,
  preSelectedStudentIds = [],
  isOpen,
  onClose
}) => {
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(preSelectedStudentIds);
  const [recipientRole, setRecipientRole] = useState<'both' | 'mother' | 'father' | 'student' | 'all_recipients'>('both');
  const [filterType, setFilterType] = useState<'all' | 'ensemble' | 'grade'>('all');
  const [filterValue, setFilterValue] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('prova');
  const [customSubject, setCustomSubject] = useState<string>('Müzik Zümresi Bilgilendirmesi');
  const [messageBody, setMessageBody] = useState<string>(
    'Sayın Velimiz,\n\nÖğrencimizin yer aldığı okul müzik topluluğu provalarımız planlandığı şekilde devam etmektedir. Yarınki provaya enstrümanı ve nota çalışma fasikülü ile katılması önemle rica olunur.\n\nİyi çalışmalar dileriz,\nMüzik Bölümü & Zümre Başkanlığı'
  );
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  // Sync pre-selected student ids when opening modal
  React.useEffect(() => {
    if (preSelectedStudentIds.length > 0) {
      setSelectedStudentIds(preSelectedStudentIds);
    } else {
      setSelectedStudentIds(students.map((s) => s.id));
    }
  }, [preSelectedStudentIds, students, isOpen]);

  // Apply templates
  const handleTemplateChange = (templateKey: string) => {
    setSelectedTemplate(templateKey);
    if (templateKey === 'prova') {
      setCustomSubject('Okul Müzik Topluluğu Prova Hatırlatması');
      setMessageBody(
        'Sayın Velimiz,\n\nÖğrencimizin dahil olduğu okul müzik provalarımız saat 15:30’da Müzik Salonunda gerçekleştirilecektir. Öğrencimizin partisyon notalarını ve enstrümanını yanında bulundurması rica olunur.\n\nSevgi ve saygılarımızla,\nMüzik Zümresi'
      );
    } else if (templateKey === 'ek_calisma') {
      setCustomSubject('Bireysel Müzik Ek Çalışması & Etüt Bildirimi');
      setMessageBody(
        'Sayın Velimiz,\n\nÖğrencimiz ile tören ve konser performansına hazırlık amacıyla bireysel ek enstrüman/solfej çalışması planlanmıştır. Belirlenen saatte müzik atölyesinde bulunacaktır.\n\nİyi günler dileriz,\nMüzik Öğretmenliği'
      );
    } else if (templateKey === 'bakim') {
      setCustomSubject('Enstrüman Bakımı & Nota Temini Hakkında');
      setMessageBody(
        'Sayın Velimiz,\n\nÖğrencimizin ders içi enstrüman performansını artırmak amacıyla enstrüman tellerinin yenilenmesi ve ders nota metotlarının kontrol edilmesi tavsiye edilmektedir.\n\nTeşekkür ederiz,\nMüzik Zümre Başkanlığı'
      );
    } else if (templateKey === 'konser') {
      setCustomSubject('Okul Müzik Konseri & Tören Daveti');
      setMessageBody(
        'Değerli Velilerimiz,\n\nÖğrencilerimizin dönem boyunca hazırladığı Koro, Keman, Gitar ve Ritm gösterilerinin yer alacağı Yıl Sonu Bahar Konserimize tüm velilerimiz davetlidir.\n\nTarih: Konser Salonu\nMüzik & Sanat Bölümü'
      );
    } else {
      setCustomSubject('Müzik Dersi Genel Bilgilendirmesi');
      setMessageBody('');
    }
  };

  // Filtered student list
  const filteredStudents = useMemo(() => {
    if (filterType === 'ensemble' && filterValue) {
      const ens = ensembles.find((e) => e.id === filterValue);
      return ens ? students.filter((s) => ens.studentIds.includes(s.id)) : students;
    }
    if (filterType === 'grade' && filterValue) {
      return students.filter((s) => s.grade === filterValue);
    }
    return students;
  }, [students, ensembles, filterType, filterValue]);

  // Compute recipient emails and phones
  const recipientData = useMemo(() => {
    const emails: string[] = [];
    const phoneList: { name: string; studentName: string; phone: string; person: string }[] = [];

    students.forEach((s) => {
      if (selectedStudentIds.includes(s.id)) {
        if (recipientRole === 'student' || recipientRole === 'all_recipients') {
          if (s.studentEmail) emails.push(s.studentEmail);
          if (s.studentPhone) {
            phoneList.push({
              name: s.fullName,
              studentName: s.fullName,
              phone: s.studentPhone,
              person: 'Öğrenci Kendi Hattı'
            });
          }
        }
        if (recipientRole === 'both' || recipientRole === 'mother' || recipientRole === 'all_recipients') {
          if (s.parentInfo.motherEmail) emails.push(s.parentInfo.motherEmail);
          if (s.parentInfo.motherPhone) {
            phoneList.push({
              name: s.parentInfo.motherName,
              studentName: s.fullName,
              phone: s.parentInfo.motherPhone,
              person: 'Anne'
            });
          }
        }
        if (recipientRole === 'both' || recipientRole === 'father' || recipientRole === 'all_recipients') {
          if (s.parentInfo.fatherEmail) emails.push(s.parentInfo.fatherEmail);
          if (s.parentInfo.fatherPhone) {
            phoneList.push({
              name: s.parentInfo.fatherName,
              studentName: s.fullName,
              phone: s.parentInfo.fatherPhone,
              person: 'Baba'
            });
          }
        }
      }
    });

    return {
      uniqueEmails: Array.from(new Set(emails)),
      phoneList
    };
  }, [students, selectedStudentIds, recipientRole]);

  const handleSelectAllFiltered = () => {
    const ids = filteredStudents.map((s) => s.id);
    setSelectedStudentIds(Array.from(new Set([...selectedStudentIds, ...ids])));
  };

  const handleDeselectAllFiltered = () => {
    const idsToRemove = new Set(filteredStudents.map((s) => s.id));
    setSelectedStudentIds(selectedStudentIds.filter((id) => !idsToRemove.has(id)));
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(`Konu: ${customSubject}\n\n${messageBody}`);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  const handleSendBulkEmail = () => {
    if (recipientData.uniqueEmails.length === 0) {
      alert('Seçilen öğrencilerin veli e-posta adresi bulunamadı.');
      return;
    }
    const bccList = recipientData.uniqueEmails.join(',');
    const mailtoUrl = `mailto:?bcc=${encodeURIComponent(bccList)}&subject=${encodeURIComponent(
      customSubject
    )}&body=${encodeURIComponent(messageBody)}`;
    window.location.href = mailtoUrl;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Toplu Mesaj & E-Posta Gönderme Modülü</h2>
              <p className="text-xs text-slate-300">
                Seçilen öğrenci velilerine (Anne/Baba) duyuru, prova ve ek çalışma bildirimi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {/* Filter & Target Selection Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                1. Hedef Kitle ve Veli Rolü Seçimi
              </h3>

              {/* Recipient Role Toggle */}
              <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                <button
                  onClick={() => setRecipientRole('both')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    recipientRole === 'both' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Anne ve Baba
                </button>
                <button
                  onClick={() => setRecipientRole('mother')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    recipientRole === 'mother' ? 'bg-pink-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sadece Anne
                </button>
                <button
                  onClick={() => setRecipientRole('father')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    recipientRole === 'father' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sadece Baba
                </button>
                <button
                  onClick={() => setRecipientRole('student')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    recipientRole === 'student' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Öğrencilerin kendi kayıtlı cep telefonlarına gönder"
                >
                  Öğrenci Kendi Hattı
                </button>
                <button
                  onClick={() => setRecipientRole('all_recipients')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    recipientRole === 'all_recipients' ? 'bg-purple-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Hem veliler hem öğrenciler dahil tüm telefonlar"
                >
                  Tümü (Veli + Öğrenci)
                </button>
              </div>
            </div>

            {/* Quick Filter Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Filtre Türü</label>
                <select
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value as 'all' | 'ensemble' | 'grade');
                    setFilterValue('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
                >
                  <option value="all">Tüm Öğrenciler ({students.length})</option>
                  <option value="ensemble">Topluluk / Kulübe Göre</option>
                  <option value="grade">Sınıf Şubesine Göre</option>
                </select>
              </div>

              {filterType === 'ensemble' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Topluluk Seçin</label>
                  <select
                    value={filterValue}
                    onChange={(e) => setFilterValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
                  >
                    <option value="">Topluluk Seçiniz...</option>
                    {ensembles.map((ens) => (
                      <option key={ens.id} value={ens.id}>
                        {ens.name} ({ens.studentIds.length} Öğrenci)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {filterType === 'grade' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sınıf Seçin</label>
                  <select
                    value={filterValue}
                    onChange={(e) => setFilterValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
                  >
                    <option value="">Sınıf Seçiniz...</option>
                    {sortGradeList(Array.from(new Set(students.map((s) => s.grade).filter(Boolean)))).map((g) => (
                      <option key={g} value={g}>
                        {g} Sınıfı
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-end gap-2 sm:col-span-1">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="flex-1 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold text-center"
                >
                  Hepsini Seç
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAllFiltered}
                  className="flex-1 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold text-center"
                >
                  Seçimi Kaldır
                </button>
              </div>
            </div>

            {/* Recipient Student Checkbox Chips */}
            <div className="max-h-36 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap gap-2">
              {filteredStudents.map((student) => {
                const isChecked = selectedStudentIds.includes(student.id);
                return (
                  <button
                    type="button"
                    key={student.id}
                    onClick={() => {
                      if (isChecked) {
                        setSelectedStudentIds(selectedStudentIds.filter((id) => id !== student.id));
                      } else {
                        setSelectedStudentIds([...selectedStudentIds, student.id]);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                      isChecked
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-[9px] ${
                        isChecked ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-300'
                      }`}
                    >
                      {isChecked && '✓'}
                    </div>
                    <span>{student.fullName}</span>
                    <span className="text-[10px] text-slate-400">({student.grade})</span>
                  </button>
                );
              })}
            </div>

            {/* Recipient Summary Stats */}
            <div className="flex items-center justify-between text-xs text-slate-600 bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100">
              <span className="font-bold text-indigo-950">
                Seçilen Öğrenci Sayısı: {selectedStudentIds.length}
              </span>
              <span>
                Hazır E-Posta: <strong className="text-indigo-900">{recipientData.uniqueEmails.length}</strong> •
                Telefon: <strong className="text-indigo-900">{recipientData.phoneList.length}</strong>
              </span>
            </div>
          </div>

          {/* Section 2: Mesaj Şablonu ve İçerik */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                2. Mesaj Şablonu ve Metin Hazırlama
              </h3>
            </div>

            {/* Template Buttons */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'prova', label: '🎼 Prova Hatırlatması' },
                { key: 'ek_calisma', label: '🎻 Bireysel Ek Çalışma' },
                { key: 'bakim', label: '🛠️ Enstrüman & Nota Temini' },
                { key: 'konser', label: '🎉 Bahar Konseri Daveti' },
                { key: 'custom', label: '✍️ Serbest Mesaj' }
              ].map((tmpl) => (
                <button
                  type="button"
                  key={tmpl.key}
                  onClick={() => handleTemplateChange(tmpl.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    selectedTemplate === tmpl.key
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tmpl.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mesaj / E-Posta Başlığı
              </label>
              <input
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mesaj Metni</label>
              <textarea
                rows={5}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Velilere iletmek istediğiniz mesajınızı yazınız..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 3: WhatsApp Web & E-Posta Gönderim Listesi */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                Veli İletişim Listesi ({recipientData.phoneList.length} Veli)
              </h3>
              <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                WhatsApp Web veya E-Posta ile Gönderin
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Aşağıdaki veli listesinden dilediğiniz veliye doğrudan <strong>WhatsApp Web</strong> veya <strong>E-Posta</strong> ile mesajınızı ulaştırabilirsiniz:
            </p>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
              {recipientData.phoneList.map((item, idx) => {
                const formatted = item.phone.replace(/\D/g, '');
                const waNumber = formatted.startsWith('0')
                  ? `90${formatted.slice(1)}`
                  : formatted.startsWith('90')
                  ? formatted
                  : `90${formatted}`;
                
                const isStudentRecipient = item.person.includes('Öğrenci');
                const customMsg = isStudentRecipient
                  ? `Sevgili ${item.studentName},\n\n${messageBody}`
                  : `Sayın Velimiz (${item.name}),\n\n${item.studentName} öğrencimiz hakkında:\n${messageBody}`;
                const waWebUrl = `https://web.whatsapp.com/send?phone=${waNumber}&text=${encodeURIComponent(customMsg)}`;
                const waDirectUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(customMsg)}`;

                // Find student for email
                const studentObj = students.find((s) => s.fullName === item.studentName);
                const targetEmail = isStudentRecipient
                  ? studentObj?.studentEmail
                  : item.person === 'Anne' 
                  ? studentObj?.parentInfo?.motherEmail 
                  : studentObj?.parentInfo?.fatherEmail;
                const mailUrl = targetEmail 
                  ? `mailto:${targetEmail}?subject=${encodeURIComponent(customSubject)}&body=${encodeURIComponent(customMsg)}` 
                  : null;

                return (
                  <div key={idx} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {item.name} <span className="text-slate-400 font-normal">({item.person})</span>
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Öğrenci: <strong>{item.studentName}</strong> • Tel: {item.phone}
                        {targetEmail && <span className="text-blue-600 ml-1">({targetEmail})</span>}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* WhatsApp Web Button */}
                      <a
                        href={waWebUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors"
                        title="WhatsApp Web üzerinden bilgisayarda doğrudan sohbet aç"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Web
                      </a>

                      {/* WhatsApp App/wa.me Button */}
                      <a
                        href={waDirectUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        title="WhatsApp Mobil / Standart Bağlantı"
                      >
                        wa.me
                      </a>

                      {/* Mail Button */}
                      {mailUrl ? (
                        <a
                          href={mailUrl}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                          title="Veliye E-Posta Gönder"
                        >
                          <Mail className="w-3.5 h-3.5" /> Mail At
                        </a>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">E-posta yok</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            {copiedSuccess ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copiedSuccess ? 'Kopyalandı!' : 'Metni Kopyala'}
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
            >
              Kapat
            </button>
            <button
              type="button"
              onClick={handleSendBulkEmail}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-md shadow-blue-200 transition-all active:scale-95"
            >
              <Mail className="w-4 h-4" /> Toplu E-Posta Gönder (BCC)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
