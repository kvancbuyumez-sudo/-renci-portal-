import React, { useState } from 'react';
import {
  X,
  FolderPlus,
  Folder,
  Check,
  Users,
  Music,
  ArrowRight
} from 'lucide-react';
import { ArchiveItem, ArchiveSubPiece, Ensemble } from '../types';

interface ArchiveMoveFolderModalProps {
  item: ArchiveItem;
  piece?: ArchiveSubPiece | null;
  ensembles: Ensemble[];
  onClose: () => void;
  onSaveArchiveItem: (item: ArchiveItem) => void;
  onSavePieceAssignment?: (parentItem: ArchiveItem, updatedPiece: ArchiveSubPiece) => void;
  onSaveEnsemble?: (ensemble: Ensemble) => void;
  onSuccessNotification?: (msg: string) => void;
}

export const ArchiveMoveFolderModal: React.FC<ArchiveMoveFolderModalProps> = ({
  item,
  piece,
  ensembles,
  onClose,
  onSaveArchiveItem,
  onSavePieceAssignment,
  onSaveEnsemble,
  onSuccessNotification
}) => {
  const initialEnsembleId = piece ? (piece.assignedEnsembleId || 'none') : (item.ensembleId || 'none');
  const [selectedEnsembleId, setSelectedEnsembleId] = useState<string>(initialEnsembleId);

  const handleSave = () => {
    const chosenEns = selectedEnsembleId === 'none' ? undefined : ensembles.find((e) => e.id === selectedEnsembleId);

    // Sync into ensemble's repertoireWorks so it is immediately available in the ensemble view
    if (chosenEns && onSaveEnsemble) {
      const existingRep = chosenEns.repertoireWorks || [];
      const pieceTitle = piece ? piece.title : item.title;
      const alreadyExists = existingRep.some(
        (r) => r.title.toLowerCase() === pieceTitle.toLowerCase()
      );
      if (!alreadyExists) {
        const fileUrl = piece?.fileUrl || item.fileUrl;
        const fileName = piece?.fileName || item.fileName || `${pieceTitle}.pdf`;
        const fileType = (piece?.fileType === 'pdf' || item.fileType === 'pdf') ? 'pdf' : 'image';
        const newRepItem = {
          id: `rep-arch-${Date.now()}`,
          title: pieceTitle,
          composer: (piece ? piece.composer : item.authorOrComposer) || '',
          dateWorked: new Date().toLocaleDateString('tr-TR'),
          attachmentName: fileName,
          attachmentUrl: fileUrl,
          attachmentType: fileType as 'pdf' | 'image',
          notes: `Arşivden "${item.title}" içerisinden atandı.`
        };
        onSaveEnsemble({
          ...chosenEns,
          repertoireWorks: [newRepItem, ...existingRep]
        });
      }
    }

    if (piece) {
      const updatedPiece: ArchiveSubPiece = {
        ...piece,
        assignedEnsembleId: chosenEns?.id,
        assignedEnsembleName: chosenEns?.name
      };

      if (onSavePieceAssignment) {
        onSavePieceAssignment(item, updatedPiece);
      } else {
        // Fallback: update parent item pieces
        const updatedPieces = (item.pieces || []).map((p) => (p.id === piece.id ? updatedPiece : p));
        onSaveArchiveItem({
          ...item,
          pieces: updatedPieces
        });
      }

      if (onSuccessNotification) {
        if (chosenEns) {
          onSuccessNotification(`"${piece.title}" notası "${chosenEns.name}" topluluğuna atandı!`);
        } else {
          onSuccessNotification(`"${piece.title}" notasının topluluk ataması kaldırıldı.`);
        }
      }
    } else {
      let updatedItem: ArchiveItem;

      if (selectedEnsembleId === 'none') {
        updatedItem = {
          ...item,
          ensembleId: undefined,
          ensembleName: undefined
        };
        if (onSuccessNotification) {
          onSuccessNotification(`"${item.title}" genel arşive taşındı.`);
        }
      } else {
        updatedItem = {
          ...item,
          ensembleId: chosenEns?.id,
          ensembleName: chosenEns?.name
        };
        if (onSuccessNotification) {
          onSuccessNotification(
            `"${item.title}" belgesi "${chosenEns?.name}" klasörüne başarıyla taşındı!`
          );
        }
      }

      onSaveArchiveItem(updatedItem);
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              {piece ? <Users className="w-5 h-5" /> : <FolderPlus className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {piece ? 'Notayı Topluluğa / Kulübe Ata' : 'Klasöre / Kulübe Taşı'}
              </h3>
              <p className="text-xs text-slate-400 truncate max-w-xs">
                {piece ? `${piece.title} (${item.title})` : item.title}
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

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-slate-600">
            {piece
              ? `"${piece.title}" notasını atamak istediğiniz kulüp veya topluluğu seçiniz:`
              : 'Bu nota veya ders belgesinin arşivleneceği kulüp veya koro klasörünü seçiniz:'}
          </p>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {/* General Archive / Atama Yok option */}
            <div
              onClick={() => setSelectedEnsembleId('none')}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                selectedEnsembleId === 'none'
                  ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-400/20 text-blue-950 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <Folder className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold block">
                    {piece ? 'Topluluk Ataması Yok (Genel Metod İçeriği)' : 'Genel Arşiv (Klasörsüz)'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {piece ? 'Herhangi bir topluluğa özel bağlanmaz' : 'Tüm sınıflar ve genel nota bankası'}
                  </span>
                </div>
              </div>
              {selectedEnsembleId === 'none' && <Check className="w-4 h-4 text-blue-600" />}
            </div>

            {/* Ensembles list */}
            {ensembles.map((ens) => {
              const isSelected = selectedEnsembleId === ens.id;
              return (
                <div
                  key={ens.id}
                  onClick={() => setSelectedEnsembleId(ens.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/20 text-emerald-950 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">{ens.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {ens.type.toUpperCase()} • {ens.studentIds?.length || 0} Öğrenci
                        {ens.conductorOrLeader ? ` • ${ens.conductorOrLeader}` : ''}
                      </span>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-emerald-600" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
          >
            <span>{piece ? 'Topluluğa Ata' : 'Klasöre Kaydet'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
