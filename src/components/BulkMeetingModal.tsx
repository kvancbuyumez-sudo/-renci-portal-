import React, { useState } from 'react';
import { Student, ParentMeetingRecord } from '../types';
import { MessageSquare, Calendar, Clock, User, CheckCircle, X, Users, Send } from 'lucide-react';

interface BulkMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudents: Student[];
  onSaveBulkMeeting: (meetingData: {
    date: string;
    time: string;
    person: 'Anne' | 'Baba' | 'Her İkisi' | 'Diğer';
    topic: string;
    discussionSummary: string;
    actionDecisions: string;
  }) => void;
}

export const BulkMeetingModal: React.FC<BulkMeetingModalProps> = ({
  isOpen,
  onClose,
  selectedStudents,
  onSaveBulkMeeting
}) => {
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('14:30');
  const [person, setPerson] = useState<'Anne' | 'Baba' | 'Her İkisi' | 'Diğer'>('Anne');
  const [topic, setTopic] = useState<string>('');
  const [discussionSummary, setDiscussionSummary] = useState<string>('');
  const [actionDecisions, setActionDecisions] = useState<string>('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert('Lütfen bir görüşme konusu girin.');
      return;
    }

    onSaveBulkMeeting({
      date,
      time,
      person,
      topic,
      discussionSummary: discussionSummary || 'Veli ile ders gelişimi ve müzik motivasyonu üzerine görüşüldü.',
      actionDecisions: actionDecisions || 'Alınan kararlar doğrultusunda takip edilecek.'
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
              <MessageSquare className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold">
                {selectedStudents.length === 1
                  ? `${selectedStudents[0].fullName} - Veli Görüşmesi Detayı Ekle`
                  : `Seçilen Öğrencilere Veli Görüşmesi Ekle (${selectedStudents.length} Öğrenci)`}
              </h3>
              <p className="text-[11px] text-slate-400">
                Tarih, saat ve görüşme tutanağı seçili öğrencilerin veli kayıtlarına işlenecektir.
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
            <Users className="w-3.5 h-3.5 text-blue-600" />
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
          {/* Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" /> Görüşme Tarihi *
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
                <Clock className="w-3.5 h-3.5 text-blue-600" /> Görüşme Saati *
              </label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              />
            </div>
          </div>

          {/* Person & Topic */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-emerald-600" /> Görüşülen Kişi
              </label>
              <select
                value={person}
                onChange={(e) => setPerson(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="Anne">Anne</option>
                <option value="Baba">Baba</option>
                <option value="Her İkisi">Anne & Baba</option>
                <option value="Diğer">Diğer Veli / Vasi</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Görüşme Konusu *
              </label>
              <input
                type="text"
                required
                placeholder="Örn: 23 Nisan Sahne Solo Seçimi ve Ev Çalışma Disiplini"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              />
            </div>
          </div>

          {/* Discussion Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Görüşme Detayları, Gözlemler & Konuşulanlar *
            </label>
            <textarea
              rows={3}
              required
              placeholder="Veliye aktarılan konular, öğrencinin solfej ve çalgı yeteneği gelişimi, ders içi motivasyonu..."
              value={discussionSummary}
              onChange={(e) => setDiscussionSummary(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs leading-relaxed"
            />
          </div>

          {/* Action Decisions */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Alınan Kararlar, Ödev & Takip Planı *
            </label>
            <textarea
              rows={2}
              required
              placeholder="Örn: Haftada 3 gün 25 dk parmak etütleri yapılacak, koro provasına düzenli katılım sağlanacak..."
              value={actionDecisions}
              onChange={(e) => setActionDecisions(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs leading-relaxed"
            />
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
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Görüşme Detaylarını Kaydet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
