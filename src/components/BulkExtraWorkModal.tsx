import React, { useState } from 'react';
import { Student, ExtraWorkSession } from '../types';
import { Clock, Calendar, CheckCircle, X, Users, Sparkles, BookOpen, Music, Paperclip, FileText, Image as ImageIcon, Trash2 } from 'lucide-react';

interface BulkExtraWorkModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudents: Student[];
  onSaveBulkExtraWork: (extraWorkData: {
    date: string;
    time: string;
    durationMinutes: number;
    topic: string;
    contentNotes: string;
    outcome: string;
    nextGoals: string;
    attachmentName?: string;
    attachmentUrl?: string;
    attachmentType?: 'pdf' | 'image';
  }) => void;
}

export const BulkExtraWorkModal: React.FC<BulkExtraWorkModalProps> = ({
  isOpen,
  onClose,
  selectedStudents,
  onSaveBulkExtraWork
}) => {
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('16:00');
  const [durationMinutes, setDurationMinutes] = useState<number>(40);
  const [repeatWeekly, setRepeatWeekly] = useState<boolean>(false);
  const [repeatWeeksCount, setRepeatWeeksCount] = useState<number>(4);
  const [topic, setTopic] = useState<string>('');
  const [contentNotes, setContentNotes] = useState<string>('');
  const [outcome, setOutcome] = useState<string>('');
  const [nextGoals, setNextGoals] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [attachmentType, setAttachmentType] = useState<'pdf' | 'image'>('pdf');

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type.includes('pdf') || file.name.endsWith('.pdf');
    const type: 'pdf' | 'image' = isPdf ? 'pdf' : 'image';
    setAttachmentName(file.name);
    setAttachmentType(type);

    const reader = new FileReader();
    reader.onload = (uploadEvt) => {
      if (typeof uploadEvt.target?.result === 'string') {
        setAttachmentUrl(uploadEvt.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert('Lütfen çalışma konusunu girin.');
      return;
    }

    const datesToSave: string[] = [date];
    if (repeatWeekly && repeatWeeksCount > 1) {
      const [year, month, day] = date.split('-').map(Number);
      const baseDate = new Date(year, month - 1, day);
      for (let i = 1; i < repeatWeeksCount; i++) {
        const nextDate = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
        const y = nextDate.getFullYear();
        const m = String(nextDate.getMonth() + 1).padStart(2, '0');
        const d = String(nextDate.getDate()).padStart(2, '0');
        datesToSave.push(`${y}-${m}-${d}`);
      }
    }

    datesToSave.forEach((d) => {
      onSaveBulkExtraWork({
        date: d,
        time,
        durationMinutes: Number(durationMinutes) || 40,
        topic,
        contentNotes: contentNotes || 'Ders dışı bireysel/grup enstrüman ve nota etüdü yapıldı.',
        outcome: outcome || 'Öğrenci hedeflenen pasajı başarıyla kavradı.',
        nextGoals: nextGoals || 'Metronom eşliğinde hızlandırma etütlerine devam edilecek.',
        attachmentName: attachmentName || undefined,
        attachmentUrl: attachmentUrl || undefined,
        attachmentType: attachmentName ? attachmentType : undefined
      });
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
              <Clock className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold">
                {selectedStudents.length === 1
                  ? `${selectedStudents[0].fullName} - Ek Çalışma (Etüt) Ekle`
                  : `Seçilen Öğrencilere Ek Çalışma (Etüt) Ekle (${selectedStudents.length} Öğrenci)`}
              </h3>
              <p className="text-[11px] text-slate-400">
                Tarih, saat, süre ve içerik bilgisi seçili öğrencilerin etüt kayıtlarına eklenecektir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected Students Preview */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2 flex-wrap max-h-24 overflow-y-auto">
          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 shrink-0">
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            Hedef Öğrenciler:
          </span>
          {selectedStudents.map((std) => (
            <span
              key={std.id}
              className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs"
            >
              {std.fullName} <span className="text-slate-400 text-[10px]">({std.grade})</span>
            </span>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Date, Time, Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" /> Başlangıç Tarihi *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-600" /> Saat *
              </label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Süre (Dakika) *
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value={20}>20 Dakika</option>
                <option value={30}>30 Dakika</option>
                <option value={35}>35 Dakika (Öğle Arası)</option>
                <option value={40}>40 Dakika (1 Ders)</option>
                <option value={45}>45 Dakika</option>
                <option value={60}>60 Dakika</option>
                <option value={90}>90 Dakika (Blok)</option>
              </select>
            </div>
          </div>

          {/* Quick Preset Buttons for Lunch and After School */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Hızlı Saat Şablonları:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTime('12:30');
                  setDurationMinutes(35);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  time === '12:30'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                }`}
              >
                🍱 Öğle Arası Etüdü (12:30)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTime('15:30');
                  setDurationMinutes(40);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  time === '15:30'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                }`}
              >
                🔔 Okul Çıkışı 1 (15:30)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTime('16:15');
                  setDurationMinutes(40);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  time === '16:15'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                }`}
              >
                🔔 Okul Çıkışı 2 (16:15)
              </button>
            </div>
          </div>

          {/* Weekly Recurrence Option */}
          <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-200/80 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={repeatWeekly}
                  onChange={(e) => setRepeatWeekly(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-xs font-bold text-indigo-950">
                  🔁 Her Hafta Aynı Gün ve Saatte Yinele (Haftalık Düzenli Etüt)
                </span>
              </div>
              <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                Otomatik Takvim
              </span>
            </label>

            {repeatWeekly && (
              <div className="flex items-center gap-2 pl-6 pt-1 animate-in fade-in">
                <span className="text-xs text-indigo-800 font-medium">Tekrar Sayısı:</span>
                <div className="flex items-center gap-1.5">
                  {[4, 8, 12, 16].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setRepeatWeeksCount(w)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        repeatWeeksCount === w
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                      }`}
                    >
                      {w} Hafta ({w} Oturum)
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Topic */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Music className="w-3.5 h-3.5 text-indigo-600" />
              Çalışma Konusu / Eser Adı / Etüt *
            </label>
            <input
              type="text"
              required
              placeholder="Örn: Suzuki Keman 1. Pozisyon Parmak Geçişleri ve Arşe Hızı"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            />
          </div>

          {/* Content Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Yapılan Çalışmanın Detayları & Uygulanan Egzersizler *
            </label>
            <textarea
              rows={2}
              required
              placeholder="Hangi parmak numaraları çalışıldı, ritm vuruşları, metronom hızları, entonasyon düzeltmeleri..."
              value={contentNotes}
              onChange={(e) => setContentNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs leading-relaxed"
            />
          </div>

          {/* Outcome & Next Goals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kavrama Durumu & Sonuç *
              </label>
              <textarea
                rows={2}
                required
                placeholder="Örn: Pasajı temiz çaldı, entonasyon düzeldi."
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sonraki Hedef & Ev Ödevi *
              </label>
              <textarea
                rows={2}
                required
                placeholder="Örn: 80 bpm hızında günde 15 dk metronomla tekrar."
                value={nextGoals}
                onChange={(e) => setNextGoals(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {/* Attachment Input (PDF / PNG / JPEG) */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
                Ödev / Katılım Dosyası Ekle (PDF, Nota, Görsel)
              </span>
              <span className="text-[10px] text-slate-400 font-normal">İsteğe Bağlı</span>
            </label>

            {attachmentName ? (
              <div className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-indigo-200">
                <div className="flex items-center gap-2 min-w-0">
                  {attachmentType === 'pdf' ? (
                    <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {attachmentName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentName('');
                    setAttachmentUrl('');
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                  title="Dosyayı kaldır"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 p-3 bg-white border border-dashed border-slate-300 hover:border-indigo-400 rounded-lg text-xs font-semibold text-slate-600 hover:text-indigo-600 cursor-pointer transition-colors">
                <Paperclip className="w-4 h-4" />
                <span>PDF veya Nota Görseli Seç</span>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Ek Çalışmayı Kaydet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
