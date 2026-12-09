import React, { useState } from 'react';
import { Student, Ensemble } from '../types';
import { X, Users, Check, Plus, Music } from 'lucide-react';

interface BulkAssignEnsembleModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  selectedStudentIds: string[];
  ensembles: Ensemble[];
  onSaveEnsembles: (updatedEnsembles: Ensemble[], updatedStudents: Student[]) => void;
  onCreateNewEnsemble?: (name: string, type: Ensemble['type']) => void;
}

export const BulkAssignEnsembleModal: React.FC<BulkAssignEnsembleModalProps> = ({
  isOpen,
  onClose,
  students,
  selectedStudentIds,
  ensembles,
  onSaveEnsembles
}) => {
  const [selectedEnsembleId, setSelectedEnsembleId] = useState<string>(ensembles[0]?.id || '');
  const [actionType, setActionType] = useState<'assign' | 'remove'>('assign');
  const [memberRole, setMemberRole] = useState<string>('Topluluk Üyesi');
  const [newEnsembleName, setNewEnsembleName] = useState<string>('');
  const [newEnsembleType, setNewEnsembleType] = useState<Ensemble['type']>('muzik_kulubu');
  const [showCreateInline, setShowCreateInline] = useState<boolean>(false);

  if (!isOpen) return null;

  const targetStudents = students.filter((s) => selectedStudentIds.includes(s.id));

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();

    let targetEnsId = selectedEnsembleId;
    let localEnsembles = [...ensembles];

    if (showCreateInline && newEnsembleName.trim()) {
      const created: Ensemble = {
        id: `ens-${Date.now()}`,
        name: newEnsembleName.trim(),
        type: newEnsembleType,
        rehearsalDay: 'Çarşamba',
        rehearsalTime: '15:30 - 17:00',
        location: 'Müzik Salonu',
        description: 'Öğretmen tarafından oluşturuldu',
        studentIds: [],
        studentRoles: {},
        repertoire: []
      };
      localEnsembles.push(created);
      targetEnsId = created.id;
    }

    if (!targetEnsId) return;

    // Update Ensembles and Students
    const updatedEnsembles = localEnsembles.map((ens) => {
      if (ens.id === targetEnsId) {
        if (actionType === 'assign') {
          const newStudentIds = Array.from(new Set([...ens.studentIds, ...selectedStudentIds]));
          const newRoles = { ...ens.studentRoles };
          selectedStudentIds.forEach((sid) => {
            newRoles[sid] = memberRole.trim() || 'Topluluk Üyesi';
          });
          return { ...ens, studentIds: newStudentIds, studentRoles: newRoles };
        } else {
          // Remove
          const newStudentIds = ens.studentIds.filter((sid) => !selectedStudentIds.includes(sid));
          const newRoles = { ...ens.studentRoles };
          selectedStudentIds.forEach((sid) => {
            delete newRoles[sid];
          });
          return { ...ens, studentIds: newStudentIds, studentRoles: newRoles };
        }
      }
      return ens;
    });

    const updatedStudents = students.map((st) => {
      if (selectedStudentIds.includes(st.id)) {
        let currentAssigned = st.assignedEnsembleIds || [];
        if (actionType === 'assign') {
          if (!currentAssigned.includes(targetEnsId)) {
            currentAssigned = [...currentAssigned, targetEnsId];
          }
        } else {
          currentAssigned = currentAssigned.filter((id) => id !== targetEnsId);
        }
        return { ...st, assignedEnsembleIds: currentAssigned };
      }
      return st;
    });

    onSaveEnsembles(updatedEnsembles, updatedStudents);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Toplu Kulüp / Topluluk Ataması</h2>
              <p className="text-[11px] text-slate-300">
                Seçilen {targetStudents.length} öğrencinin müzik topluluğunu belirleyin
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-6 space-y-5 bg-slate-50">
          {/* Action toggle */}
          <div className="flex bg-slate-200/80 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActionType('assign')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                actionType === 'assign'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Topluluğa Ekle / Ata
            </button>
            <button
              type="button"
              onClick={() => setActionType('remove')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                actionType === 'remove'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Topluluktan Çıkar
            </button>
          </div>

          {/* Selected Students Preview */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Seçili Öğrenciler ({targetStudents.length})
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {targetStudents.map((s) => (
                <span
                  key={s.id}
                  className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1"
                >
                  <span>{s.fullName}</span>
                  <span className="text-[10px] text-slate-400">({s.grade})</span>
                </span>
              ))}
            </div>
          </div>

          {/* Choose or Create Ensemble */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">
                {actionType === 'assign' ? 'Hangi Topluluğa Eklensin?' : 'Hangi Topluluktan Çıkarılsın?'}
              </label>
              {actionType === 'assign' && (
                <button
                  type="button"
                  onClick={() => setShowCreateInline(!showCreateInline)}
                  className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showCreateInline ? 'Listeden Seç' : 'Yeni Topluluk Yaz'}
                </button>
              )}
            </div>

            {!showCreateInline ? (
              <div>
                <select
                  value={selectedEnsembleId}
                  onChange={(e) => setSelectedEnsembleId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  {ensembles.map((ens) => (
                    <option key={ens.id} value={ens.id}>
                      {ens.name} ({ens.type.toUpperCase()} - {ens.studentIds.length} Üye)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-2 p-3 bg-blue-50/50 rounded-xl border border-blue-200">
                <input
                  type="text"
                  placeholder="Yeni Topluluk / Kulüp Adı (Örn: Ritim Grubu)"
                  value={newEnsembleName}
                  onChange={(e) => setNewEnsembleName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                />
                <select
                  value={newEnsembleType}
                  onChange={(e) => setNewEnsembleType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option value="koro">Koro Topluluğu</option>
                  <option value="keman">Keman / Yaylı Grubu</option>
                  <option value="gitar">Gitar Topluluğu</option>
                  <option value="davul_ritm">Bateri & Ritm</option>
                  <option value="orkestra">Okul Orkestrası</option>
                  <option value="bando">Okul Bandosu</option>
                  <option value="muzik_kulubu">Müzik Kulübü</option>
                </select>
              </div>
            )}

            {actionType === 'assign' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Öğrencilere Verilecek Rol / Görev
                </label>
                <input
                  type="text"
                  placeholder="Örn: Korist, 1. Keman, Ritimci, Solist..."
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              İptal
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md transition-all ${
                actionType === 'assign'
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {actionType === 'assign' ? 'Topluluğa Ata & Kaydet' : 'Topluluktan Çıkar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
