import React, { useState } from 'react';
import {
  X,
  Users,
  Plus,
  Sparkles,
  Music,
  GraduationCap,
  Calendar,
  Check
} from 'lucide-react';
import { Ensemble } from '../types';

interface ArchiveClubCreateModalProps {
  onClose: () => void;
  onSaveEnsemble: (ensemble: Ensemble) => void;
  onSuccessNotification?: (msg: string) => void;
}

const COLOR_OPTIONS = [
  { label: 'Zümrüt Yeşili', value: 'emerald', bg: 'bg-emerald-500' },
  { label: 'Klasik Mavi', value: 'blue', bg: 'bg-blue-500' },
  { label: 'Asil Mor', value: 'purple', bg: 'bg-purple-500' },
  { label: 'Sıcak Amber', value: 'amber', bg: 'bg-amber-500' },
  { label: 'Gül Pembesi', value: 'rose', bg: 'bg-rose-500' },
  { label: 'İndigo', value: 'indigo', bg: 'bg-indigo-500' },
  { label: 'Turkuaz', value: 'teal', bg: 'bg-teal-500' }
];

export const ArchiveClubCreateModal: React.FC<ArchiveClubCreateModalProps> = ({
  onClose,
  onSaveEnsemble,
  onSuccessNotification
}) => {
  const [name, setName] = useState<string>('');
  const [type, setType] = useState<Ensemble['type']>('koro');
  const [conductorOrLeader, setConductorOrLeader] = useState<string>('Müzik Zümre Öğretmeni');
  const [selectedColor, setSelectedColor] = useState<string>('emerald');
  const [rehearsalSchedule, setRehearsalSchedule] = useState<string>('Çarşamba 15:30 - 16:30');
  const [description, setDescription] = useState<string>('');
  const [targetGradesInput, setTargetGradesInput] = useState<string>('5, 6, 7, 8. Sınıflar');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Lütfen topluluk veya kulüp adını giriniz.');
      return;
    }

    const cleanGrades = targetGradesInput
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    const newEnsemble: Ensemble = {
      id: `ens-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      type: type,
      conductorOrLeader: conductorOrLeader.trim() || undefined,
      color: selectedColor,
      rehearsalDay: 'Çarşamba',
      rehearsalTime: rehearsalSchedule.trim() || '15:30 - 16:30',
      location: 'Müzik Atölyesi',
      description: description.trim() || `${name.trim()} çalışmaları ve nota arşivi`,
      targetGrades: cleanGrades.length > 0 ? cleanGrades : undefined,
      studentIds: [],
      studentRoles: {},
      repertoire: []
    };

    onSaveEnsemble(newEnsemble);

    if (onSuccessNotification) {
      onSuccessNotification(`"${name}" topluluğu başarıyla oluşturuldu ve arşive klasör olarak eklendi!`);
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Yeni Kulüp / Topluluk & Koro Ekle
              </h3>
              <p className="text-xs text-slate-400">
                Arşivde ayrı bir klasör ve çalışma alanı oluşturun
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Kulüp / Topluluk / Koro Adı:
            </label>
            <input
              type="text"
              required
              placeholder="Örn: Gitar & Mandolin Kulübü, Çocuk Korosu, Gençlik Orkestrası..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none"
            />
          </div>

          {/* Type Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'koro', label: 'Koro', icon: Music },
              { id: 'orkestra', label: 'Orkestra', icon: Sparkles },
              { id: 'kulup', label: 'Kulüp', icon: Users },
              { id: 'bando', label: 'Bando / Ritm', icon: Music }
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = type === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setType(t.id as Ensemble['type'])}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'
                  }`}
                >
                  <Icon className="w-4 h-4 text-emerald-600" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Instructor & Target Grades */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Eğitmen / Koro Şefi / Sorumlu:
              </label>
              <input
                type="text"
                value={conductorOrLeader}
                onChange={(e) => setConductorOrLeader(e.target.value)}
                placeholder="Örn: Müzik Öğretmeni"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                Hedef Sınıflar:
              </label>
              <input
                type="text"
                value={targetGradesInput}
                onChange={(e) => setTargetGradesInput(e.target.value)}
                placeholder="Örn: 5, 6, 7, 8"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Rehearsal schedule */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              Çalışma / Prova Saati & Yeri:
            </label>
            <input
              type="text"
              value={rehearsalSchedule}
              onChange={(e) => setRehearsalSchedule(e.target.value)}
              placeholder="Örn: Çarşamba 15:30 - Müzik Atölyesi"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-emerald-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Topluluk Açıklaması & Hedefleri:
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Topluluk faaliyetleri, repertuvar hedefleri ve konser planları..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-emerald-500"
            />
          </div>

          {/* Color theme */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Klasör Renk Teması:
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_OPTIONS.map((c) => {
                const isSelected = selectedColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSelectedColor(c.value)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                      isSelected
                        ? 'border-slate-800 bg-slate-100 ring-2 ring-slate-800/10'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full ${c.bg}`} />
                    <span className="text-slate-700 text-[11px]">{c.label}</span>
                    {isSelected && <Check className="w-3 h-3 text-slate-800" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Kulüp & Klasörünü Oluştur</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
