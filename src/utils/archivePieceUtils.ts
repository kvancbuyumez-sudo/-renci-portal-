import { ArchiveItem, ArchiveSubPiece } from '../types';

/**
 * Transforms an ArchiveSubPiece into a standalone ArchiveItem object.
 * This ensures 100% interoperability with existing preview modals, print utilities,
 * share/send modals, and homework assignment modals without breaking changes.
 */
export function subPieceToArchiveItem(parent: ArchiveItem, piece: ArchiveSubPiece): ArchiveItem {
  const ext = piece.fileType === 'image' ? 'png' : piece.fileType === 'pdf' ? 'pdf' : 'doc';
  const fileName = piece.fileName || `${piece.title.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ]/g, '_')}.${ext}`;

  return {
    id: `${parent.id}__piece__${piece.id}`,
    title: `${piece.title} (${parent.title})`,
    category: parent.category,
    fileType: piece.fileType,
    fileUrl: piece.fileUrl,
    fileName: fileName,
    fileSize: piece.fileSize || parent.fileSize,
    targetGrade: parent.targetGrade,
    ensembleId: piece.assignedEnsembleId || parent.ensembleId,
    ensembleName: piece.assignedEnsembleName || parent.ensembleName,
    uploadedAt: parent.uploadedAt,
    authorOrComposer: piece.composer || parent.authorOrComposer || 'Müzik Zümresi',
    tags: [
      ...parent.tags,
      piece.title,
      piece.keySignature || '',
      piece.difficulty || '',
      parent.instrument || ''
    ].filter(Boolean),
    description: piece.notes
      ? `${piece.notes} • Metod / Dosya: ${parent.title} ${piece.pageNumber ? `(${piece.pageNumber})` : ''}`
      : `${parent.title} metodundaki ${piece.title} notası/etüdü.`,
    annotatedCanvasData: piece.annotatedCanvasData,
    thumbnailUrl: piece.thumbnailUrl || (piece.fileType === 'image' ? piece.fileUrl : undefined)
  };
}

/**
 * Flatten all pieces from all archive items into a flat list for "Tüm Notaları Tek Tek Listele" mode.
 */
export interface FlattenedArchivePiece {
  parentItem: ArchiveItem;
  piece: ArchiveSubPiece;
}

export function getAllFlattenedPieces(archiveItems: ArchiveItem[]): FlattenedArchivePiece[] {
  const result: FlattenedArchivePiece[] = [];

  archiveItems.forEach((item) => {
    if (item.pieces && item.pieces.length > 0) {
      item.pieces.forEach((piece) => {
        result.push({
          parentItem: item,
          piece: piece
        });
      });
    }
  });

  return result;
}
