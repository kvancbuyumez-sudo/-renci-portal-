import React, { useState, useMemo } from 'react';
import { ArchiveItem, ArchiveSubPiece, Ensemble, Student, ArchiveHomeworkAssignment } from '../types';
import {
  FileText,
  Upload,
  Plus,
  Search,
  BookOpen,
  Music,
  Image as ImageIcon,
  Edit3,
  Trash2,
  Tag,
  Download,
  Sparkles,
  CheckCircle,
  FolderPlus,
  Layers,
  GraduationCap,
  FileCheck,
  ExternalLink,
  X,
  Printer,
  Share2,
  Mail,
  FileSpreadsheet,
  FileCode,
  SlidersHorizontal,
  Users,
  Eye,
  Check,
  Folder,
  ArrowRight,
  Send,
  Calendar,
  ChevronRight,
  Sliders,
  UserCheck,
  Clock,
  ArrowLeft,
  Volume2
} from 'lucide-react';
import {
  printArchiveDocument,
  shareArchiveItemWhatsApp,
  shareArchiveItemEmail,
  shareBulkArchiveItemsWhatsApp,
  shareBulkArchiveItemsEmail,
  downloadArchiveFile,
  isPngOrJpeg
} from '../utils/archiveShareUtils';
import { subPieceToArchiveItem } from '../utils/archivePieceUtils';
import { ArchiveDocumentPreviewModal } from './ArchiveDocumentPreviewModal';
import { ArchiveSendModal } from './ArchiveSendModal';
import { ArchiveAssignHomeworkModal } from './ArchiveAssignHomeworkModal';
import { ArchiveClubCreateModal } from './ArchiveClubCreateModal';
import { ArchiveMoveFolderModal } from './ArchiveMoveFolderModal';
import { ArchiveMethodDetailView } from './ArchiveMethodDetailView';
import { ArchiveAllPiecesView } from './ArchiveAllPiecesView';
import { ArchivePieceFormModal } from './ArchivePieceFormModal';
import { ArchiveItemEditModal } from './ArchiveItemEditModal';
import { BulkArchiveEditModal } from './BulkArchiveEditModal';
import { ComprehensiveReportsView } from './ComprehensiveReportsView';
import { loadWeeklySchedule } from '../utils/storage';
import { getEnsembleMembers } from '../utils/ensembleRosterExport';

interface ArchiveViewProps {
  archiveItems: ArchiveItem[];
  ensembles?: Ensemble[];
  students?: Student[];
  weeklySlots?: any[];
  initialSubTab?: 'all' | 'methods' | 'all-pieces' | 'clubs' | 'homework' | 'reports' | 'settings';
  onOpenAnnotator: (item: ArchiveItem) => void;
  onSaveArchiveItem: (item: ArchiveItem) => void;
  onDeleteArchiveItem: (itemId: string) => void;
  onSaveEnsemble?: (ensemble: Ensemble) => void;
  onDeleteEnsemble?: (ensembleId: string) => void;
  onUpdateStudents?: (students: Student[]) => void;
  onOpenStudentModal?: (student: Student) => void;
  onOpenSheetMusicBooklet?: () => void;
}

export const ARCHIVE_CATEGORIES = [
  'Tümü',
  'Koro Notaları',
  'Enstrüman Notaları',
  'Orkestra & Topluluk Notaları',
  'Ders Planları (PDF, Excel, Word)',
  'Kulüp & Zümre Belgeleri',
  'Sınıf Materyalleri',
  'Ders Kitapları & Fasiküller',
  'Teori & Solfej',
  'Etkinlik & Konser Belgeleri',
  'Diğer'
] as const;

export const GRADE_LEVELS = [
  'Tümü',
  'Okul Öncesi',
  '1. Sınıf',
  '2. Sınıf',
  '3. Sınıf',
  '4. Sınıf',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf',
  'Lise & Kulüpler'
] as const;

interface MultiUploadItem {
  id: string;
  title: string;
  category: string;
  fileType: ArchiveItem['fileType'];
  fileUrl: string;
  thumbnailUrl?: string;
  fileName: string;
  fileSize?: string;
  targetGrade: string;
  ensembleId?: string;
  ensembleName?: string;
  authorOrComposer: string;
  tags: string[];
  description: string;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  archiveItems,
  ensembles = [],
  students = [],
  weeklySlots,
  initialSubTab = 'all',
  onOpenAnnotator,
  onSaveArchiveItem,
  onDeleteArchiveItem,
  onSaveEnsemble,
  onDeleteEnsemble,
  onUpdateStudents,
  onOpenStudentModal,
  onOpenSheetMusicBooklet
}) => {
  // Navigation Subtabs: 'all' | 'methods' | 'all-pieces' | 'clubs' | 'homework' | 'reports' | 'settings'
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'methods' | 'all-pieces' | 'clubs' | 'homework' | 'reports' | 'settings'>(initialSubTab);
  const [openClubFolder, setOpenClubFolder] = useState<Ensemble | null>(null);
  const [openMethodItem, setOpenMethodItem] = useState<ArchiveItem | null>(null);

  React.useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [selectedGrade, setSelectedGrade] = useState<string>('Tümü');
  const [selectedClub, setSelectedClub] = useState<string>('Tüm Kulüpler');
  const [selectedFileType, setSelectedFileType] = useState<string>('Tümü');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Action States
  const [showMultiUploadModal, setShowMultiUploadModal] = useState<boolean>(false);
  const [itemToDelete, setItemToDelete] = useState<ArchiveItem | null>(null);
  const [itemToEdit, setItemToEdit] = useState<ArchiveItem | null>(null);
  const [showBulkEditModal, setShowBulkEditModal] = useState<boolean>(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState<boolean>(false);
  const [selectedArchiveIds, setSelectedArchiveIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Interactive Modals
  const [activePreviewItem, setActivePreviewItem] = useState<ArchiveItem | null>(null);
  const [itemToSend, setItemToSend] = useState<ArchiveItem | null>(null);
  const [itemToAssignHomework, setItemToAssignHomework] = useState<ArchiveItem | null>(null);
  const [itemToMoveFolder, setItemToMoveFolder] = useState<ArchiveItem | null>(null);
  const [pieceToMoveFolder, setPieceToMoveFolder] = useState<ArchiveSubPiece | null>(null);
  const [isCreateClubModalOpen, setIsCreateClubModalOpen] = useState<boolean>(false);

  // Piece Form Modal States
  const [showPieceFormModal, setShowPieceFormModal] = useState<boolean>(false);
  const [pieceToEdit, setPieceToEdit] = useState<ArchiveSubPiece | null>(null);
  const [parentForPieceForm, setParentForPieceForm] = useState<ArchiveItem | null>(null);

  // Multi Material Creation State
  const [uploadMode, setUploadMode] = useState<'files' | 'manual'>('files');
  const [saveAsMethodCollection, setSaveAsMethodCollection] = useState<boolean>(false);
  const [batchInstrument, setBatchInstrument] = useState<string>('Keman');
  const [batchCustomTitle, setBatchCustomTitle] = useState<string>('');
  const [batchTargetGrade, setBatchTargetGrade] = useState<string>('Tümü');
  const [batchCategory, setBatchCategory] = useState<string>('Enstrüman Notaları');
  const [batchEnsembleId, setBatchEnsembleId] = useState<string>('none');
  const [multiUploadItems, setMultiUploadItems] = useState<MultiUploadItem[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState<boolean>(false);

  // Manual multi rows state
  const [manualRows, setManualRows] = useState<
    Array<{
      title: string;
      category: string;
      targetGrade: string;
      ensembleId: string;
      ensembleName: string;
      description: string;
      tags: string;
      fileUrl: string;
    }>
  >([
    {
      title: '',
      category: 'Koro Notaları',
      targetGrade: '5. Sınıf',
      ensembleId: 'none',
      ensembleName: 'Genel Arşiv',
      description: '',
      tags: 'nota, koro',
      fileUrl:
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80'
    }
  ]);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Dynamic club options including registered ensembles
  const clubFilterOptions = useMemo(() => {
    const list = ['Tüm Kulüpler', 'Bağımsız / Genel Arşiv'];
    ensembles.forEach((e) => {
      if (!list.includes(e.name)) list.push(e.name);
    });
    return list;
  }, [ensembles]);

  // Total homework count across all items
  const allHomeworkAssignments = useMemo(() => {
    const list: (ArchiveHomeworkAssignment & { archiveItem: ArchiveItem })[] = [];
    archiveItems.forEach((item) => {
      if (item.assignedHomework && item.assignedHomework.length > 0) {
        item.assignedHomework.forEach((hw) => {
          list.push({ ...hw, archiveItem: item });
        });
      }
    });
    return list.sort((a, b) => new Date(b.assignedDate).getTime() - new Date(a.assignedDate).getTime());
  }, [archiveItems]);

  const selectedItems = useMemo(() => {
    return archiveItems.filter((i) => selectedArchiveIds.includes(i.id));
  }, [archiveItems, selectedArchiveIds]);

  // Main filtered items for 'all' tab or active folder
  const filteredItems = useMemo(() => {
    return archiveItems.filter((item) => {
      // If a specific folder is open
      if (openClubFolder) {
        const matchesFolder =
          item.ensembleId === openClubFolder.id ||
          (item.ensembleName && item.ensembleName.toLowerCase().includes(openClubFolder.name.toLowerCase()));
        if (!matchesFolder) return false;
      } else {
        // Club Filter
        if (selectedClub !== 'Tüm Kulüpler') {
          if (selectedClub === 'Bağımsız / Genel Arşiv') {
            if (item.ensembleName && item.ensembleName !== 'Bağımsız' && item.ensembleName !== 'Genel Arşiv') {
              return false;
            }
          } else {
            if (!item.ensembleName || !item.ensembleName.toLowerCase().includes(selectedClub.toLowerCase())) {
              return false;
            }
          }
        }
      }

      // Category filter
      if (selectedCategory !== 'Tümü' && item.category !== selectedCategory) {
        return false;
      }

      // Grade level filter
      if (selectedGrade !== 'Tümü' && item.targetGrade !== selectedGrade) {
        return false;
      }

      // File type filter
      if (selectedFileType !== 'Tümü') {
        if (selectedFileType === 'Görseller (PNG/JPEG)' && !isPngOrJpeg(item)) {
          return false;
        }
        if (selectedFileType === 'PDF Notalar' && item.fileType !== 'pdf') {
          return false;
        }
        if (selectedFileType === 'Office (Excel/Word)' && item.fileType !== 'excel' && item.fileType !== 'word') {
          return false;
        }
        if (selectedFileType === 'Ses (Audio)' && item.fileType !== 'audio' && !item.audioUrl) {
          return false;
        }
        if (selectedFileType === 'Video (MP4)' && item.fileType !== 'video' && !item.videoUrl) {
          return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesAuthor = (item.authorOrComposer || '').toLowerCase().includes(q);
        const matchesDesc = (item.description || '').toLowerCase().includes(q);
        const matchesTags = item.tags.some((t) => t.toLowerCase().includes(q));
        const matchesEnsemble = (item.ensembleName || '').toLowerCase().includes(q);
        const matchesInstrument = (item.instrument || '').toLowerCase().includes(q);

        if (!matchesTitle && !matchesAuthor && !matchesDesc && !matchesTags && !matchesEnsemble && !matchesInstrument) {
          return false;
        }
      }

      // If Subtab is 'methods', only show items that are method books or collections
      if (activeSubTab === 'methods') {
        if (!item.isMethodOrCollection && (!item.pieces || item.pieces.length === 0)) {
          return false;
        }
      }

      return true;
    });
  }, [
    archiveItems,
    openClubFolder,
    activeSubTab,
    selectedClub,
    selectedCategory,
    selectedGrade,
    selectedFileType,
    searchQuery
  ]);

  // Method items list & total pieces count
  const methodItems = useMemo(() => {
    return archiveItems.filter((i) => i.isMethodOrCollection || (i.pieces && i.pieces.length > 0));
  }, [archiveItems]);

  const totalPiecesCount = useMemo(() => {
    return archiveItems.reduce((acc, curr) => acc + (curr.pieces?.length || 0), 0);
  }, [archiveItems]);

  // Keep openMethodItem in sync with archiveItems
  const currentOpenMethod = useMemo(() => {
    if (!openMethodItem) return null;
    return archiveItems.find((a) => a.id === openMethodItem.id) || openMethodItem;
  }, [openMethodItem, archiveItems]);

  // Sub-piece CRUD and Assignment Handlers
  const handleSavePiece = (parentItem: ArchiveItem, updatedPiece: ArchiveSubPiece, isNew: boolean) => {
    const currentPieces = parentItem.pieces || [];
    let newPieces: ArchiveSubPiece[];
    if (isNew) {
      newPieces = [...currentPieces, updatedPiece];
    } else {
      newPieces = currentPieces.map((p) => (p.id === updatedPiece.id ? updatedPiece : p));
    }

    const updatedParent: ArchiveItem = {
      ...parentItem,
      isMethodOrCollection: true,
      pieces: newPieces
    };

    onSaveArchiveItem(updatedParent);
    if (openMethodItem && openMethodItem.id === parentItem.id) {
      setOpenMethodItem(updatedParent);
    }
    showNotification(`"${updatedPiece.title}" notası "${parentItem.title}" metoduna kaydedildi!`);
  };

  const handleDeletePiece = (parentItem: ArchiveItem, pieceId: string) => {
    if (!confirm('Bu notayı metod dosyasından kaldırmak istediğinize emin misiniz?')) return;
    const currentPieces = parentItem.pieces || [];
    const updatedPieces = currentPieces.filter((p) => p.id !== pieceId);

    const updatedParent: ArchiveItem = {
      ...parentItem,
      pieces: updatedPieces
    };

    onSaveArchiveItem(updatedParent);
    if (openMethodItem && openMethodItem.id === parentItem.id) {
      setOpenMethodItem(updatedParent);
    }
    showNotification('Nota metod dosyasından kaldırıldı.');
  };

  const handleSavePieceAssignment = (parentItem: ArchiveItem, updatedPiece: ArchiveSubPiece) => {
    const currentPieces = parentItem.pieces || [];
    const updatedPieces = currentPieces.map((p) => (p.id === updatedPiece.id ? updatedPiece : p));

    const updatedParent: ArchiveItem = {
      ...parentItem,
      pieces: updatedPieces
    };

    onSaveArchiveItem(updatedParent);
    if (openMethodItem && openMethodItem.id === parentItem.id) {
      setOpenMethodItem(updatedParent);
    }
  };

  const handlePrintMethodSummary = (method: ArchiveItem) => {
    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (!printWindow) {
      alert('Yazdırma penceresi açılamadı. Lütfen tarayıcı açılır pencere engelleyicinizi kontrol edin.');
      return;
    }

    const piecesHtml = (method.pieces || [])
      .map(
        (p, i) => `
      <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13px;">
        <td style="padding: 10px 12px; font-weight: bold;">#${p.pieceNumber || i + 1}</td>
        <td style="padding: 10px 12px; font-weight: bold; color: #1e3a8a;">${p.title}</td>
        <td style="padding: 10px 12px;">${p.pageNumber || '-'}</td>
        <td style="padding: 10px 12px;">${p.keySignature || '-'}</td>
        <td style="padding: 10px 12px;">${p.tempo || '-'}</td>
        <td style="padding: 10px 12px;">${p.difficulty || '-'}</td>
        <td style="padding: 10px 12px; color: #047857; font-weight: bold;">${p.assignedEnsembleName || '-'}</td>
      </tr>
    `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${method.title} - Metod İndeksi & Notalar</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 15px; }
            .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start; }
            h1 { margin: 0 0 6px 0; font-size: 22px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background: #f8fafc; text-align: left; padding: 10px 12px; border-bottom: 2px solid #cbd5e1; font-size: 12px; text-transform: uppercase; color: #475569; }
            .footer { margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>${method.title}</h1>
              <div style="font-size: 13px; color: #475569;">
                ${method.instrument ? `Enstrüman: <strong>${method.instrument}</strong> • ` : ''}
                ${method.authorOrComposer ? `Besteci / Yazar: <strong>${method.authorOrComposer}</strong> • ` : ''}
                ${method.targetGrade ? `Düzey: <strong>${method.targetGrade}</strong> • ` : ''}
                ${method.ensembleName ? `Kulüp: <strong>${method.ensembleName}</strong>` : ''}
              </div>
              ${method.description ? `<p style="font-size: 12px; color: #64748b; margin-top: 4px;">${method.description}</p>` : ''}
            </div>
            <div style="background: #eff6ff; padding: 8px 14px; border-radius: 8px; border: 1px solid #bfdbfe; font-weight: bold; color: #1d4ed8;">
              ${method.pieces?.length || 0} Nota & Etüt
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nota / Eser Adı</th>
                <th>Sayfa</th>
                <th>Tonalite</th>
                <th>Tempo</th>
                <th>Zorluk</th>
                <th>Topluluk</th>
              </tr>
            </thead>
            <tbody>
              ${piecesHtml}
            </tbody>
          </table>
          <div class="footer">
            <span>TED Koleji Müzik Bölümü Arşivi</span>
            <span>Yazdırma Tarihi: ${new Date().toLocaleDateString('tr-TR')}</span>
          </div>
          <script>
            (function() {
              var printTriggered = false;
              var windowClosed = false;
              function safeClose() {
                if (windowClosed) return;
                windowClosed = true;
                try { window.close(); } catch (e) {}
              }
              window.addEventListener('afterprint', function() { setTimeout(safeClose, 150); });
              window.onafterprint = function() { setTimeout(safeClose, 150); };
              if (window.matchMedia) {
                var mql = window.matchMedia('print');
                var onChange = function(e) {
                  if (!e.matches && printTriggered) setTimeout(safeClose, 200);
                };
                if (mql && mql.addEventListener) mql.addEventListener('change', onChange);
                else if (mql && mql.addListener) mql.addListener(onChange);
              }
              window.onload = function() {
                setTimeout(function() {
                  printTriggered = true;
                  var beforePrint = Date.now();
                  window.focus();
                  window.print();
                  if (Date.now() - beforePrint > 500) setTimeout(safeClose, 200);
                }, 250);
              };
            })();
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Bulk selection handlers
  const handleToggleSelect = (id: string) => {
    setSelectedArchiveIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    if (selectedArchiveIds.length === filteredItems.length && filteredItems.length > 0) {
      setSelectedArchiveIds([]);
    } else {
      setSelectedArchiveIds(filteredItems.map((item) => item.id));
    }
  };

  // Delete Single
  const handleConfirmSingleDelete = () => {
    if (!itemToDelete) return;
    onDeleteArchiveItem(itemToDelete.id);
    setSelectedArchiveIds((prev) => prev.filter((id) => id !== itemToDelete.id));
    showNotification(`"${itemToDelete.title}" arşivden başarıyla silindi.`);
    setItemToDelete(null);
  };

  // Delete Bulk
  const handleConfirmBulkDelete = () => {
    selectedArchiveIds.forEach((id) => {
      onDeleteArchiveItem(id);
    });
    showNotification(`${selectedArchiveIds.length} adet materyal arşivden kalıcı olarak silindi.`);
    setSelectedArchiveIds([]);
    setIsBulkDeleting(false);
  };

  // File Upload Handlers
  const handleBatchFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessingFiles(true);
    const newItems: MultiUploadItem[] = [];

    const chosenEns = ensembles.find((ens) => ens.id === batchEnsembleId);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const lower = file.name.toLowerCase();

      let detectedType: ArchiveItem['fileType'] = 'other';
      if (lower.endsWith('.pdf') || file.type === 'application/pdf') detectedType = 'pdf';
      else if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) detectedType = 'excel';
      else if (lower.endsWith('.docx') || lower.endsWith('.doc')) detectedType = 'word';
      else if (lower.endsWith('.pptx') || lower.endsWith('.ppt')) detectedType = 'pptx';
      else if (
        lower.endsWith('.mp4') ||
        lower.endsWith('.mov') ||
        lower.endsWith('.webm') ||
        lower.endsWith('.mkv') ||
        file.type.startsWith('video/')
      ) {
        detectedType = 'video';
      } else if (
        file.type.startsWith('image/') ||
        lower.endsWith('.png') ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.webp') ||
        lower.endsWith('.jfif') ||
        lower.endsWith('.pjpeg') ||
        lower.endsWith('.bmp')
      ) {
        detectedType = 'image';
      } else if (lower.endsWith('.mp3') || lower.endsWith('.wav') || lower.endsWith('.m4a') || lower.endsWith('.ogg') || file.type.startsWith('audio/')) {
        detectedType = 'audio';
      }

      const fileUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      const sizeStr = `${sizeMb} MB`;

      // Şarkı, nota veya metod ismi girilmişse onu kullan; yoksa temiz dosya adını al
      let finalTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);
      const customTitle = batchCustomTitle.trim();
      if (customTitle) {
        if (files.length === 1 && multiUploadItems.length === 0) {
          finalTitle = customTitle;
        } else {
          finalTitle = `${customTitle} (${multiUploadItems.length + i + 1}. Bölüm / Sayfa)`;
        }
      }

      newItems.push({
        id: `multi-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 4)}`,
        title: finalTitle,
        category: batchCategory,
        fileType: detectedType,
        fileUrl: fileUrl,
        thumbnailUrl: detectedType === 'image' ? fileUrl : undefined,
        fileName: file.name,
        fileSize: sizeStr,
        targetGrade: batchTargetGrade,
        ensembleId: chosenEns?.id,
        ensembleName: chosenEns?.name || (openClubFolder ? openClubFolder.name : undefined),
        authorOrComposer: 'Müzik Zümresi',
        tags: ['arşiv', detectedType],
        description: `${finalTitle} materyali arşive yüklendi.`
      });
    }

    setMultiUploadItems((prev) => [...prev, ...newItems]);
    setIsProcessingFiles(false);
  };

  const handleRemoveStagedItem = (id: string) => {
    setMultiUploadItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveAllStagedFiles = () => {
    if (multiUploadItems.length === 0) return;

    if (saveAsMethodCollection) {
      const methodTitle = batchCustomTitle.trim() || 'Yeni Enstrüman Metodu';
      const chosenEns = ensembles.find((ens) => ens.id === batchEnsembleId);

      const primaryFileType = multiUploadItems[0]?.fileType || 'image';
      const primaryExt = primaryFileType === 'image' ? 'png' : primaryFileType;

      const pieces: ArchiveSubPiece[] = multiUploadItems.map((staged, idx) => ({
        id: `piece-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
        title: staged.title,
        pieceNumber: idx + 1,
        pageNumber: `Sayfa ${idx + 1}`,
        difficulty: 'Başlangıç',
        fileType: staged.fileType,
        fileUrl: staged.fileUrl,
        thumbnailUrl: staged.thumbnailUrl || (staged.fileType === 'image' ? staged.fileUrl : undefined),
        fileName: staged.fileName,
        fileSize: staged.fileSize,
        assignedEnsembleId: staged.ensembleId,
        assignedEnsembleName: staged.ensembleName,
        notes: staged.description
      }));

      const newMethodItem: ArchiveItem = {
        id: `arch-method-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        title: methodTitle,
        category: batchCategory || 'Enstrüman Notaları',
        isMethodOrCollection: true,
        instrument: batchInstrument,
        fileType: primaryFileType,
        fileUrl: multiUploadItems[0]?.fileUrl || '',
        thumbnailUrl: multiUploadItems[0]?.fileUrl || '',
        fileName: multiUploadItems[0]?.fileName || `${methodTitle}.${primaryExt}`,
        fileSize: `${multiUploadItems.length} Nota / Görsel`,
        targetGrade: batchTargetGrade,
        ensembleId: chosenEns?.id,
        ensembleName: chosenEns?.name,
        uploadedAt: new Date().toISOString().split('T')[0],
        authorOrComposer: 'Müzik Zümresi',
        tags: ['metod', 'etüt', batchInstrument.toLowerCase()].filter(Boolean),
        description: `${methodTitle} (${batchInstrument}) metod kitabı. İçerisinde ${pieces.length} adet nota ve görsel bulunmaktadır.`,
        pieces: pieces
      };

      onSaveArchiveItem(newMethodItem);
      showNotification(`"${methodTitle}" metod dosyası ve ${pieces.length} nota oluşturuldu!`);
      setMultiUploadItems([]);
      setShowMultiUploadModal(false);
      setOpenMethodItem(newMethodItem);
      return;
    }

    multiUploadItems.forEach((staged) => {
      const newItem: ArchiveItem = {
        id: `arch-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        title: staged.title,
        category: staged.category,
        fileType: staged.fileType,
        fileUrl: staged.fileUrl,
        thumbnailUrl: staged.thumbnailUrl || (staged.fileType === 'image' ? staged.fileUrl : undefined),
        fileName: staged.fileName,
        fileSize: staged.fileSize,
        targetGrade: staged.targetGrade,
        ensembleId: staged.ensembleId,
        ensembleName: staged.ensembleName,
        uploadedAt: new Date().toISOString().split('T')[0],
        authorOrComposer: staged.authorOrComposer,
        tags: staged.tags,
        description: staged.description
      };
      onSaveArchiveItem(newItem);
    });

    showNotification(`${multiUploadItems.length} yeni materyal başarıyla arşive eklendi!`);
    setMultiUploadItems([]);
    setShowMultiUploadModal(false);
  };

  const handleSaveManualRows = (e: React.FormEvent) => {
    e.preventDefault();
    const validRows = manualRows.filter((r) => r.title.trim().length > 0);
    if (validRows.length === 0) return;

    validRows.forEach((r) => {
      const chosenEns = ensembles.find((e) => e.id === r.ensembleId);
      const newItem: ArchiveItem = {
        id: `arch-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        title: r.title.trim(),
        category: r.category,
        fileType: 'image',
        fileUrl: r.fileUrl,
        fileName: `${r.title.toLowerCase().replace(/\s+/g, '_')}.png`,
        fileSize: '1.2 MB',
        targetGrade: r.targetGrade,
        ensembleId: chosenEns?.id,
        ensembleName: chosenEns?.name || (r.ensembleName !== 'Genel Arşiv' ? r.ensembleName : undefined),
        uploadedAt: new Date().toISOString().split('T')[0],
        authorOrComposer: 'Müzik Zümresi',
        tags: r.tags.split(',').map((t) => t.trim()).filter(Boolean),
        description: r.description
      };
      onSaveArchiveItem(newItem);
    });

    showNotification(`${validRows.length} adet materyal arşive eklendi!`);
    setShowMultiUploadModal(false);
  };

  /**
   * CRITICAL REQUIREMENT:
   * "önizlemesadece png ve jpeglerde gösterebilirsin"
   * Only show visual image rendering for PNG and JPEG files!
   * Non-image formats (PDF, Excel, Word, PPT, Audio) show clean format cards.
   */
  const renderCardThumbnail = (item: ArchiveItem) => {
    // 0. Method or nested collection folder
    if (item.isMethodOrCollection || (item.pieces && item.pieces.length > 0)) {
      return (
        <div
          onClick={() => setOpenMethodItem(item)}
          className="w-full h-full bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 flex flex-col items-center justify-center p-4 text-indigo-100 cursor-pointer relative overflow-hidden group/method"
        >
          <div className="absolute top-2 left-2 z-10">
            <span className="px-2 py-0.5 rounded-md text-[9px] font-black bg-indigo-600/90 text-white shadow-xs backdrop-blur-xs flex items-center gap-1">
              <BookOpen className="w-3 h-3" /> METOD DOSYASI
            </span>
          </div>
          <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-400/30 mb-2 shadow-inner group-hover/method:scale-110 transition-transform">
            <Folder className="w-10 h-10 text-indigo-400" />
          </div>
          <span className="text-xs font-bold text-indigo-200 text-center line-clamp-1">
            {item.instrument || 'Enstrüman'} Metodu
          </span>
          <span className="text-[10px] text-indigo-300/80 mt-0.5 font-semibold">
            {item.pieces?.length || 0} Adet Nota & Etüt
          </span>
          <span className="mt-1 text-[10px] bg-indigo-500/30 text-indigo-200 px-2.5 py-0.5 rounded-full border border-indigo-400/20">
            Dosyayı aç ➔
          </span>
        </div>
      );
    }

    // 1. Strict PNG or JPEG check
    if (isPngOrJpeg(item)) {
      return (
        <div
          onClick={() => setActivePreviewItem(item)}
          className="w-full h-full relative cursor-pointer group/thumb"
        >
          <img
            src={item.annotatedCanvasData || item.thumbnailUrl || item.fileUrl}
            alt={item.title}
            className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-2 left-2 z-10">
            <span className="px-2 py-0.5 rounded-md text-[9px] font-black bg-emerald-600/90 text-white shadow-xs backdrop-blur-xs">
              GÖRSEL (PNG/JPG)
            </span>
          </div>
        </div>
      );
    }

    // 2. Excel format card
    if (item.fileType === 'excel') {
      return (
        <div
          onClick={() => setActivePreviewItem(item)}
          className="w-full h-full bg-gradient-to-br from-emerald-900 to-slate-950 flex flex-col items-center justify-center p-4 text-emerald-100 cursor-pointer"
        >
          <div className="p-3 bg-emerald-500/20 rounded-2xl border border-emerald-400/30 mb-2 shadow-inner">
            <FileSpreadsheet className="w-10 h-10 text-emerald-400" />
          </div>
          <span className="text-xs font-bold text-emerald-300">Excel Tablosu & Plan</span>
          <span className="text-[10px] text-emerald-200/70 mt-0.5">Ders & Not Çizelgesi</span>
        </div>
      );
    }

    // 3. Word format card
    if (item.fileType === 'word') {
      return (
        <div
          onClick={() => setActivePreviewItem(item)}
          className="w-full h-full bg-gradient-to-br from-blue-900 to-slate-950 flex flex-col items-center justify-center p-4 text-blue-100 cursor-pointer"
        >
          <div className="p-3 bg-blue-500/20 rounded-2xl border border-blue-400/30 mb-2 shadow-inner">
            <FileText className="w-10 h-10 text-blue-400" />
          </div>
          <span className="text-xs font-bold text-blue-300">Word Dökümanı</span>
          <span className="text-[10px] text-blue-200/70 mt-0.5">Ders Planı & Zümre Belgesi</span>
        </div>
      );
    }

    // 4. Audio format card
    if (item.fileType === 'audio') {
      return (
        <div
          onClick={() => setActivePreviewItem(item)}
          className="w-full h-full bg-gradient-to-br from-purple-900 to-slate-950 flex flex-col items-center justify-center p-4 text-purple-100 cursor-pointer"
        >
          <div className="p-3 bg-purple-500/20 rounded-2xl border border-purple-400/30 mb-2 shadow-inner">
            <Volume2 className="w-10 h-10 text-purple-400" />
          </div>
          <span className="text-xs font-bold text-purple-300">Ses & Müzik Kaydı</span>
          <span className="text-[10px] text-purple-200/70 mt-0.5">Eşlik & Prova Kaydı</span>
        </div>
      );
    }

    // 5. Default PDF sheet music card
    return (
      <div
        onClick={() => setActivePreviewItem(item)}
        className="w-full h-full bg-gradient-to-br from-slate-900 to-slate-950 flex flex-col items-center justify-center p-4 text-slate-100 cursor-pointer"
      >
        <div className="p-3 bg-amber-500/20 rounded-2xl border border-amber-400/30 mb-2 shadow-inner">
          <Music className="w-10 h-10 text-amber-400" />
        </div>
        <span className="text-xs font-bold text-amber-300">PDF Nota & Partisyon</span>
        <span className="text-[10px] text-slate-400 mt-0.5">Açmak veya yazdırmak için tıklayın</span>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-700 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BANNER */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
              <BookOpen className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Müzik Arşivi, Nota Bankası & Kulüp Klasörleri
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
            Koro ve enstrüman notalarını, PDF ders planlarını ve kulüp belgelerini ayrı ayrı klasörleyin, PNG/JPEG olarak önizleyin, öğrencilere veya velilere toplu/bireysel gönderin ve tek tıkla ödev olarak atayın.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {selectedArchiveIds.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowBulkEditModal(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                title="Seçilen dosyaların isimlerini tek tek veya topluca düzenle"
              >
                <Edit3 className="w-4 h-4 text-indigo-600" />
                <span>Toplu İsim Düzenle ({selectedArchiveIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => shareBulkArchiveItemsWhatsApp(selectedItems)}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                title="Seçilen tüm notaları WhatsApp ile toplu paylaş"
              >
                <Share2 className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp Toplu Paylaş</span>
              </button>

              <button
                type="button"
                onClick={() => shareBulkArchiveItemsEmail(selectedItems)}
                className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                title="Seçilen tüm notaları E-posta ile toplu gönder"
              >
                <Mail className="w-4 h-4 text-amber-600" />
                <span>E-Posta Toplu Paylaş</span>
              </button>

              <button
                type="button"
                onClick={() => setIsBulkDeleting(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Seçilenleri Sil ({selectedArchiveIds.length})
              </button>
            </>
          )}

          {onOpenSheetMusicBooklet && (
            <button
              type="button"
              onClick={onOpenSheetMusicBooklet}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
              title="Kapaklı Nota Kitapçığı ve Fasikül oluştur, belgeleri önizle ve PDF olarak yazdır"
            >
              <BookOpen className="w-4 h-4" />
              <span>Nota Kitapçığı Oluştur</span>
            </button>
          )}

          {onSaveEnsemble && (
            <button
              onClick={() => setIsCreateClubModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Yeni Kulüp / Topluluk Ekle
            </button>
          )}

          <button
            onClick={() => {
              if (openClubFolder) {
                setBatchEnsembleId(openClubFolder.id);
              }
              setBatchCustomTitle('');
              setShowMultiUploadModal(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Yeni Nota / Belge Ekle
          </button>
        </div>
      </div>

      {/* TOP NAVIGATION TABS (Tüm Belgeler / Metodlar / Tüm Notalar / Kulüpler / Atanan Ödevler) */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('all');
              setOpenClubFolder(null);
              setOpenMethodItem(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'all' && !openClubFolder && !openMethodItem
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Folder className="w-4 h-4" />
            <span>Tüm Arşiv ({archiveItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('methods');
              setOpenClubFolder(null);
              setOpenMethodItem(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'methods' && !openMethodItem
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Metodlar & Albümler ({methodItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('all-pieces');
              setOpenClubFolder(null);
              setOpenMethodItem(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'all-pieces' && !openMethodItem
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Music className="w-4 h-4" />
            <span>Tüm Notalar (Tek Tek) ({totalPiecesCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('clubs');
              setOpenClubFolder(null);
              setOpenMethodItem(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              (activeSubTab === 'clubs' || openClubFolder) && !openMethodItem
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Kulüpler & Korolar ({ensembles.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('homework');
              setOpenClubFolder(null);
              setOpenMethodItem(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'homework' && !openMethodItem
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Atanan Ödevler ({allHomeworkAssignments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('reports');
              setOpenClubFolder(null);
              setOpenMethodItem(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'reports' && !openMethodItem
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="Öğrenci, veli, ders ve enstrüman şarkı repertuvarı raporları"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Raporlama Merkezi</span>
          </button>
        </div>

        {openClubFolder && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-bold">
            <span>Aktif Klasör: {openClubFolder.name}</span>
            <button
              onClick={() => setOpenClubFolder(null)}
              className="text-emerald-900 hover:text-emerald-700 underline text-[11px] cursor-pointer"
            >
              (Klasörden Çık)
            </button>
          </div>
        )}
      </div>

      {/* ======================= ACTIVE METHOD DETAIL VIEW ======================= */}
      {currentOpenMethod ? (
        <ArchiveMethodDetailView
          method={currentOpenMethod}
          item={currentOpenMethod}
          ensembles={ensembles}
          students={students}
          onBack={() => setOpenMethodItem(null)}
          onEditMethod={(method) => setItemToEdit(method)}
          onAddPiece={() => {
            setParentForPieceForm(currentOpenMethod);
            setPieceToEdit(null);
            setShowPieceFormModal(true);
          }}
          onEditPiece={(piece) => {
            setParentForPieceForm(currentOpenMethod);
            setPieceToEdit(piece);
            setShowPieceFormModal(true);
          }}
          onDeletePiece={(pieceId) => handleDeletePiece(currentOpenMethod, pieceId)}
          onPreviewPiece={(piece) => setActivePreviewItem(subPieceToArchiveItem(currentOpenMethod, piece))}
          onSendPiece={(piece) => setItemToSend(subPieceToArchiveItem(currentOpenMethod, piece))}
          onPrintPiece={(piece) => printArchiveDocument(subPieceToArchiveItem(currentOpenMethod, piece))}
          onAssignPieceToEnsemble={(piece) => {
            setItemToMoveFolder(currentOpenMethod);
            setPieceToMoveFolder(piece);
          }}
          onAssignHomeworkPiece={(piece) => setItemToAssignHomework(subPieceToArchiveItem(currentOpenMethod, piece))}
          onAssignMethodToEnsemble={() => {
            setItemToMoveFolder(currentOpenMethod);
            setPieceToMoveFolder(null);
          }}
          onPrintMethodSummary={() => handlePrintMethodSummary(currentOpenMethod)}
          onSendEntireMethod={() => setItemToSend(currentOpenMethod)}
        />
      ) : activeSubTab === 'all-pieces' ? (
        /* ======================= ALL PIECES FLATTENED LIST VIEW ======================= */
        <ArchiveAllPiecesView
          archiveItems={archiveItems}
          ensembles={ensembles}
          onOpenMethod={(item) => setOpenMethodItem(item)}
          onPreviewPiece={(parent, piece) => setActivePreviewItem(subPieceToArchiveItem(parent, piece))}
          onSendPiece={(parent, piece) => setItemToSend(subPieceToArchiveItem(parent, piece))}
          onPrintPiece={(parent, piece) => printArchiveDocument(subPieceToArchiveItem(parent, piece))}
          onAssignPieceToEnsemble={(parent, piece) => {
            setItemToMoveFolder(parent);
            setPieceToMoveFolder(piece);
          }}
          onAssignHomeworkPiece={(parent, piece) => setItemToAssignHomework(subPieceToArchiveItem(parent, piece))}
        />
      ) : (
        <>

      {/* ======================= TAB 2: CLUBS & ENSEMBLE FOLDERS DIRECTORY ======================= */}
      {activeSubTab === 'clubs' && !openClubFolder && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Kulüp, Koro ve Topluluk Klasörleri
              </h2>
              <p className="text-xs text-slate-500">
                Her topluluğun notasını ve çalışma evrakını kendi özel klasöründe yönetin
              </p>
            </div>

            {onSaveEnsemble && (
              <button
                type="button"
                onClick={() => setIsCreateClubModalOpen(true)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" /> Yeni Topluluk / Kulüp Ekle
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {ensembles.map((ens) => {
              const ensItems = archiveItems.filter(
                (i) => i.ensembleId === ens.id || (i.ensembleName && i.ensembleName.toLowerCase().includes(ens.name.toLowerCase()))
              );
              const memberCount = students ? getEnsembleMembers(ens, students).length : (ens.studentIds?.length || 0);

              return (
                <div
                  key={ens.id}
                  onClick={() => setOpenClubFolder(ens)}
                  className="group bg-white rounded-3xl border border-slate-200 hover:border-emerald-400 p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-emerald-500/10 to-transparent rounded-bl-full pointer-events-none" />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100 group-hover:scale-105 transition-transform">
                        <Folder className="w-6 h-6 fill-emerald-100" />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600">
                        {ens.type}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {ens.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {ens.conductorOrLeader || 'Müzik Zümresi'}
                      </p>
                    </div>

                    {ens.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {ens.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3 text-slate-500 font-medium">
                      <span>👥 {memberCount} Öğrenci</span>
                      <span>🎼 {ensItems.length} Belge</span>
                    </div>

                    <span className="text-emerald-600 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      <span>Aç</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================= OPEN FOLDER BREADCRUMB & BANNER ======================= */}
      {openClubFolder && (
        <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
              <button
                type="button"
                onClick={() => setOpenClubFolder(null)}
                className="hover:underline flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Tüm Klasörler
              </button>
              <span>/</span>
              <span>{openClubFolder.type.toUpperCase()}</span>
            </div>

            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Folder className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
              <span>{openClubFolder.name} Klasörü</span>
            </h2>

            <p className="text-xs text-slate-300">
              Sorumlu: <strong>{openClubFolder.conductorOrLeader || 'Müzik Zümresi'}</strong> • {students ? getEnsembleMembers(openClubFolder, students).length : (openClubFolder.studentIds?.length || 0)} Kayıtlı Öğrenci • {filteredItems.length} Nota & Materyal
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setBatchEnsembleId(openClubFolder.id);
                setBatchCustomTitle('');
                setShowMultiUploadModal(true);
              }}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> Bu Klasöre Nota / Belge Ekle
            </button>

            <button
              type="button"
              onClick={() => setOpenClubFolder(null)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Klasörden Çık
            </button>
          </div>
        </div>
      )}

      {/* ======================= TAB 3: HOMEWORK ASSIGNMENTS DASHBOARD ======================= */}
      {activeSubTab === 'homework' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Arşivden Atanan Ödevler & Nota Çalışmaları
              </h2>
              <p className="text-xs text-slate-500">
                Öğrencilere arşiv belgelerinden atadığınız tüm ödevlerin teslim ve takip çizelgesi
              </p>
            </div>

            <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold">
              Toplam {allHomeworkAssignments.length} Aktif Ödev
            </span>
          </div>

          {allHomeworkAssignments.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
                <BookOpen className="w-8 h-8" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Henüz Atanmış Bir Ödev Yok</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Herhangi bir nota veya ders belgesi kartındaki "Ödev Ata" butonuna tıklayarak öğrencilere veya kulüp üyelerine çalışma ödevi tanımlayabilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => setActiveSubTab('all')}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
              >
                Arşiv Notalarını Görüntüle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allHomeworkAssignments.map((hw) => (
                <div
                  key={hw.id}
                  className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs hover:shadow-md transition-all space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900">
                        {hw.status}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-600" />
                        Son Teslim: {hw.dueDate}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">
                      {hw.documentTitle}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      {hw.instructions}
                    </p>

                    <div className="space-y-1 text-xs text-slate-500">
                      {hw.targetEnsembleName && (
                        <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                          <Users className="w-3.5 h-3.5" />
                          <span>{hw.targetEnsembleName}</span>
                        </div>
                      )}
                      {hw.targetGrade && (
                        <div className="flex items-center gap-1.5 font-bold text-blue-700">
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>{hw.targetGrade} Sınıfı</span>
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400">
                        Atanan Öğrenci Sayısı: <strong className="text-slate-700">{hw.assignedStudentIds.length}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActivePreviewItem(hw.archiveItem)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Notayı Aç
                    </button>

                    <button
                      type="button"
                      onClick={() => setItemToSend(hw.archiveItem)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Hatırlatma Gönder
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================= TAB: COMPREHENSIVE REPORTS CENTER ======================= */}
      {activeSubTab === 'reports' && !openClubFolder && !openMethodItem && (
        <ComprehensiveReportsView
          students={students || []}
          ensembles={ensembles || []}
          weeklySlots={weeklySlots || loadWeeklySchedule()}
          onOpenStudentModal={onOpenStudentModal}
        />
      )}

      {/* ======================= TAB 1 & ACTIVE FOLDER: ARCHIVE DOCUMENTS GRID ======================= */}
      {(activeSubTab === 'all' || openClubFolder) && (
        <div className="space-y-5">
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3.5">
            {/* Search Input & Quick Stats */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-lg">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Nota, eser adı, besteci, ders planı veya etiket ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                  Gösterilen: <strong className="text-slate-900">{filteredItems.length}</strong> / {archiveItems.length} Belge
                </span>
                {filteredItems.length > 0 && (
                  <button
                    onClick={handleSelectAllFiltered}
                    className="text-blue-600 hover:text-blue-700 text-xs font-bold px-2 py-1 rounded-lg hover:bg-blue-50 cursor-pointer"
                  >
                    {selectedArchiveIds.length === filteredItems.length ? 'Seçimi Temizle' : 'Tümünü Seç'}
                  </button>
                )}
              </div>
            </div>

            {/* COMBOBOX CONTROLS: Sınıf, Kategori, Kulüp, Dosya Türü */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              {/* 1. SINIF COMBOBOX */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-600" /> Sınıf Düzeyi:
                </label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-xs font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all cursor-pointer"
                >
                  {GRADE_LEVELS.map((grade) => (
                    <option key={grade} value={grade}>
                      {grade === 'Tümü' ? 'Tümü (Tüm Sınıflar)' : grade}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. KATEGORİ COMBOBOX */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-amber-500" /> Kategori:
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-xs font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all cursor-pointer"
                >
                  {ARCHIVE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'Tümü' ? 'Tümü (Tüm Kategoriler)' : cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. KULÜP & TOPLULUK COMBOBOX */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" /> Kulüp / Klasör:
                </label>
                <select
                  disabled={Boolean(openClubFolder)}
                  value={openClubFolder ? openClubFolder.name : selectedClub}
                  onChange={(e) => setSelectedClub(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-xs font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all cursor-pointer disabled:opacity-60"
                >
                  {clubFilterOptions.map((club) => (
                    <option key={club} value={club}>
                      {club}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. DOSYA TÜRÜ COMBOBOX */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-purple-600" /> Dosya Formatı:
                </label>
                <select
                  value={selectedFileType}
                  onChange={(e) => setSelectedFileType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-xs font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all cursor-pointer"
                >
                  <option value="Tümü">Tüm Formatlar (PDF, Görsel, Excel, vb.)</option>
                  <option value="Görseller (PNG/JPEG)">Görseller (PNG/JPEG - Önizlemeli)</option>
                  <option value="PDF Notalar">PDF Nota & Partisyonlar</option>
                  <option value="Office (Excel/Word)">Ders Planları (Excel / Word)</option>
                  <option value="Ses (Audio)">Ses Dosyaları (MP3/WAV)</option>
                  <option value="Video (MP4)">Video Kayıtları (MP4)</option>
                </select>
              </div>
            </div>
          </div>

          {/* EMPTY STATE */}
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Search className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-800">
                  Arama Kriterlerine Uygun Materyal Bulunamadı
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Farklı bir filtre seçebilir veya yukarıdaki "+ Yeni Nota / Belge Ekle" butonunu kullanarak arşive materyal yükleyebilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Tümü');
                  setSelectedGrade('Tümü');
                  setSelectedClub('Tüm Kulüpler');
                  setSelectedFileType('Tümü');
                  setSearchQuery('');
                  setOpenClubFolder(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Filtreleri Sıfırla
              </button>
            </div>
          ) : (
            /* ARCHIVE CARDS GRID */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredItems.map((item) => {
                const isSelected = selectedArchiveIds.includes(item.id);
                const hasHomework = item.assignedHomework && item.assignedHomework.length > 0;

                return (
                  <div
                    key={item.id}
                    className={`group bg-white rounded-3xl border transition-all duration-200 overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                        : 'border-slate-200 shadow-2xs hover:shadow-md hover:border-slate-300'
                    }`}
                  >
                    {/* Visual Header / Format Card */}
                    <div className="relative h-44 bg-slate-900 overflow-hidden">
                      {renderCardThumbnail(item)}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-black/20 pointer-events-none" />

                      {/* Selection Checkbox */}
                      <div className="absolute top-3 left-3 z-10">
                        <button
                          type="button"
                          onClick={() => handleToggleSelect(item.id)}
                          className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-md'
                              : 'bg-black/50 backdrop-blur-xs text-white/60 hover:text-white border border-white/30'
                          }`}
                        >
                          {isSelected ? '✓' : ''}
                        </button>
                      </div>

                      {/* Badges: Sınıf & Kategori & Kulüp */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 flex-wrap justify-end">
                        {item.targetGrade && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500 text-white shadow-xs">
                            {item.targetGrade}
                          </span>
                        )}
                        {item.ensembleName && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white shadow-xs">
                            {item.ensembleName}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-600 text-white uppercase tracking-wider shadow-xs">
                          {item.category}
                        </span>
                      </div>

                      {/* Quick Preview Hover Trigger */}
                      <div
                        className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/45 backdrop-blur-2xs cursor-pointer"
                        onClick={() => setActivePreviewItem(item)}
                      >
                        <span className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isPngOrJpeg(item) ? 'Görseli Önizle' : 'Belge Detayı'}</span>
                        </span>
                      </div>

                      {/* Bottom title & metadata */}
                      <div className="absolute bottom-2.5 left-3 right-3 text-white pointer-events-none">
                        <h3 className="text-sm font-bold truncate">{item.title}</h3>
                        <p className="text-[11px] text-blue-200 truncate">
                          {item.authorOrComposer || 'Müzik Zümresi'} {item.fileSize ? `• ${item.fileSize}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Card Content & Action Bar */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        {/* Homework Badge */}
                        {hasHomework && (
                          <div className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <BookOpen className="w-3 h-3 text-amber-600" />
                              Ödev Atandı ({item.assignedHomework!.length})
                            </span>
                            <span className="text-[10px] text-amber-700">
                              Son: {item.assignedHomework![0].dueDate}
                            </span>
                          </div>
                        )}

                        {item.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1">
                          {item.tags.map((t, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* ACTION BAR: Gönder, Ödev Ata, Klasör, Yazdır, WhatsApp, E-posta, İndir, Sil */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        {/* Prominent Method Folder Action */}
                        {(item.isMethodOrCollection || (item.pieces && item.pieces.length > 0)) && (
                          <button
                            type="button"
                            onClick={() => setOpenMethodItem(item)}
                            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs hover:shadow-md transition-all cursor-pointer"
                          >
                            <Folder className="w-4 h-4 text-blue-200" />
                            <span>Dosyanın İçine Gir ({item.pieces?.length || 0} Nota & Etüt)</span>
                            <ArrowRight className="w-3.5 h-3.5 text-blue-200" />
                          </button>
                        )}

                        {/* Primary Workflow Actions: Gönder & Ödev Ata */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setItemToSend(item)}
                            className="py-1.5 px-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1 border border-blue-200 transition-colors cursor-pointer"
                            title="Öğrenciye veya veliye toplu/bireysel gönder"
                          >
                            <Send className="w-3.5 h-3.5" /> Gönder
                          </button>

                          <button
                            type="button"
                            onClick={() => setItemToAssignHomework(item)}
                            className="py-1.5 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center gap-1 border border-amber-200 transition-colors cursor-pointer"
                            title="Ödev Olarak Ata"
                          >
                            <BookOpen className="w-3.5 h-3.5" /> Ödev Ata
                          </button>
                        </div>

                        {/* Secondary Actions Toolbar */}
                        <div className="flex items-center justify-between gap-1 pt-1">
                          {/* Left: Share, Folder & Print Tools */}
                          <div className="flex items-center gap-1">
                            {/* Klasöre Taşı */}
                            <button
                              type="button"
                              onClick={() => setItemToMoveFolder(item)}
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors cursor-pointer"
                              title="Kulüp / Koro Klasörüne Taşı"
                            >
                              <FolderPlus className="w-3.5 h-3.5 text-indigo-600" />
                            </button>

                            {/* Yazdır (Print) */}
                            <button
                              type="button"
                              onClick={() => printArchiveDocument(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                              title="Yazıcıdan Temiz Çıktı Al"
                            >
                              <Printer className="w-3.5 h-3.5 text-blue-600" />
                            </button>

                            {/* WhatsApp */}
                            <button
                              type="button"
                              onClick={() => shareArchiveItemWhatsApp(item)}
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer"
                              title="WhatsApp ile Paylaş"
                            >
                              <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                            </button>

                            {/* E-posta */}
                            <button
                              type="button"
                              onClick={() => shareArchiveItemEmail(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                              title="E-posta İle Gönder"
                            >
                              <Mail className="w-3.5 h-3.5 text-amber-600" />
                            </button>

                            {/* İndir */}
                            <button
                              type="button"
                              onClick={() => downloadArchiveFile(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                              title="Dosyayı Bilgisayara İndir"
                            >
                              <Download className="w-3.5 h-3.5 text-slate-600" />
                            </button>
                          </div>

                          {/* Right: Önizle, Düzenle, Sil */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setActivePreviewItem(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                              title={isPngOrJpeg(item) ? 'Görseli Önizle' : 'Belge Detayı'}
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setItemToEdit(item)}
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors cursor-pointer"
                              title="Dosya / Metod İsmini ve Detayları Düzenle"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                            </button>

                            {item.fileType === 'pdf' && (
                              <button
                                type="button"
                                onClick={() => onOpenAnnotator(item)}
                                className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-colors cursor-pointer"
                                title="Üzerine Not Al (Çizim & Düzenle)"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-purple-600" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setItemToDelete(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Materyali Sil"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      </>
      )}

      {/* ======================= MODAL: SINGLE DELETE CONFIRM ======================= */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-800">Materyali Sil</h3>
              <p className="text-xs text-slate-500">
                "<strong className="text-slate-700">{itemToDelete.title}</strong>" başlıklı arşiv materyalini silmek istediğinize emin misiniz?
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: BULK DELETE CONFIRM ======================= */}
      {isBulkDeleting && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-800">Toplu Materyal Silme</h3>
              <p className="text-xs text-slate-500">
                Seçtiğiniz <span className="font-bold text-rose-600">{selectedArchiveIds.length}</span> adet arşiv materyali kalıcı olarak silinecektir. Bu işlem geri alınamaz.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsBulkDeleting(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer"
              >
                Seçilenleri Kalıcı Olarak Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: MULTI MATERIAL & FILE UPLOAD ======================= */}
      {showMultiUploadModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <FolderPlus className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-sm font-bold">Yeni Nota, Ders Planı & Kulüp Belgesi Ekle</h3>
                  <p className="text-[11px] text-slate-400">
                    PDF, PNG/JPEG görseller, Excel/Word ders planları ve kulüp tutanaklarını kolayca arşivleyin
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowMultiUploadModal(false);
                  setMultiUploadItems([]);
                  setBatchCustomTitle('');
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher: Dosya Yükle vs Manuel Giriş */}
            <div className="px-6 pt-4 flex gap-2 border-b border-slate-100 bg-slate-50 shrink-0">
              <button
                onClick={() => setUploadMode('files')}
                className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  uploadMode === 'files'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Dosya Yükle (PDF, PNG, JPG, Excel, Word)
              </button>
              <button
                onClick={() => setUploadMode('manual')}
                className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  uploadMode === 'manual'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> Manuel Materyal / Not Girişi
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {uploadMode === 'files' ? (
                <div className="space-y-4">
                  {/* Batch Controls: Song/Sheet Music/Method Name & Category & Club */}
                  <div className="bg-gradient-to-br from-blue-50/70 via-white to-blue-50/40 p-4 sm:p-5 rounded-2xl border border-blue-200/80 shadow-xs space-y-3.5">
                    {/* Primary Song/Sheet/Method Name Input */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Music className="w-4 h-4 text-blue-600" />
                          <span>Şarkı, Nota veya Metod İsmi</span>
                        </label>
                        <span className="text-[11px] text-blue-600 font-medium">
                          {multiUploadItems.length > 0 ? `${multiUploadItems.length} dosya eklendi` : 'Dosyaya verilecek isim'}
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          value={batchCustomTitle}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBatchCustomTitle(val);
                            if (multiUploadItems.length === 1 && val.trim()) {
                              setMultiUploadItems((prev) =>
                                prev.map((item) => ({ ...item, title: val.trim() }))
                              );
                            }
                          }}
                          placeholder="Örn: Çemberimde Gül Oya, Beyer Piyano Metodu Op. 101, 23 Nisan Şarkısı..."
                          className="w-full pl-3.5 pr-20 py-2.5 rounded-xl border border-blue-200 bg-white text-xs font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all shadow-2xs"
                        />
                        {batchCustomTitle && (
                          <button
                            type="button"
                            onClick={() => setBatchCustomTitle('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-semibold text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            Temizle
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                        <span>💡 Yükleyeceğiniz nota veya metoda bu başlık verilir. Aşağıdaki listeden tek tek de düzenleyebilirsiniz.</span>
                      </p>
                    </div>

                    {/* Secondary Selectors: Kategori, Kulüp/Klasör, Sınıf Düzeyi */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-blue-100">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                          <Tag className="w-3.5 h-3.5 text-blue-500" /> Kategori
                        </label>
                        <select
                          value={batchCategory}
                          onChange={(e) => setBatchCategory(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none transition-all cursor-pointer"
                        >
                          {ARCHIVE_CATEGORIES.filter((c) => c !== 'Tümü').map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-emerald-600" /> Kulüp / Klasör
                        </label>
                        <select
                          value={batchEnsembleId}
                          onChange={(e) => setBatchEnsembleId(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none transition-all cursor-pointer"
                        >
                          <option value="none">Genel Arşiv (Klasörsüz)</option>
                          {ensembles.map((ens) => (
                            <option key={ens.id} value={ens.id}>
                              {ens.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <GraduationCap className="w-3.5 h-3.5 text-amber-500" /> Sınıf Düzeyi
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">İsteğe Bağlı</span>
                        </label>
                        <select
                          value={batchTargetGrade}
                          onChange={(e) => setBatchTargetGrade(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 focus:border-blue-500 outline-none transition-all cursor-pointer"
                        >
                          <option value="Tümü">Tüm Sınıflar / Genel</option>
                          {GRADE_LEVELS.filter((g) => g !== 'Tümü').map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Method Folder Checkbox & Instrument Selector */}
                    <div className="p-3.5 bg-indigo-50/90 rounded-2xl border border-indigo-200/90 space-y-2.5">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveAsMethodCollection}
                          onChange={(e) => setSaveAsMethodCollection(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <strong className="text-xs font-bold text-indigo-950 block">
                            📚 Bu Yüklemeyi "Metod Dosyası" Olarak Grupla (İçerisine girip parçaları tek tek yönetme)
                          </strong>
                          <span className="text-[11px] text-indigo-700 block mt-0.5 leading-snug">
                            Yüklediğiniz tüm sayfalar/notalar tek bir metod albümünün içerisine eklenir. Arşivde dosyanın içine girip her notayı ayrı ayrı görüntüleyebilir, yazdırabilir, gönderebilir veya topluluklara atayabilirsiniz.
                          </span>
                        </div>
                      </label>

                      {saveAsMethodCollection && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-indigo-200/80">
                          <div>
                            <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                              Enstrüman:
                            </label>
                            <select
                              value={batchInstrument}
                              onChange={(e) => setBatchInstrument(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg border border-indigo-300 bg-white text-xs font-bold text-indigo-950 focus:border-indigo-600 outline-none"
                            >
                              <option value="Keman">🎻 Keman Metodu</option>
                              <option value="Piyano">🎹 Piyano Metodu</option>
                              <option value="Gitar">🎸 Gitar Metodu</option>
                              <option value="Flüt / Yan Flüt">🪈 Flüt Metodu</option>
                              <option value="Viyolonsel (Çello)">🎻 Viyolonsel (Çello)</option>
                              <option value="Bağlama">🪕 Bağlama Metodu</option>
                              <option value="Klarnet">🎺 Klarnet Metodu</option>
                              <option value="Bateri / Ritim">🥁 Bateri & Ritim</option>
                              <option value="Koro / Ses Eğitimi">🎤 Koro & Ses Eğitimi</option>
                              <option value="Solfej / Teori">🎼 Solfej & Müzik Teorisi</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                              Metod Başlığı:
                            </label>
                            <input
                              type="text"
                              value={batchCustomTitle}
                              onChange={(e) => setBatchCustomTitle(e.target.value)}
                              placeholder="Örn: Suzuki Keman Okulu 1. Kitap"
                              className="w-full px-3 py-1.5 rounded-lg border border-indigo-300 bg-white text-xs font-bold text-indigo-950 focus:border-indigo-600 outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dropzone */}
                  <label className="border-2 border-dashed border-blue-200 hover:border-blue-400 bg-blue-50/20 hover:bg-blue-50/40 rounded-3xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
                    <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
                      <Upload className="w-7 h-7" />
                    </div>
                    <span className="text-sm font-bold text-slate-800">
                      Dosyaları buraya bırakın veya bilgisayarınızdan seçin
                    </span>
                    <span className="text-xs text-slate-400 mt-1">
                      Desteklenen formatlar: PNG, JPG, JPEG (Önizlemeli), PDF, MP3 (Ses), MP4 (Video), Excel (.xlsx, .csv), Word (.docx)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.docx,.doc,.pptx,.ppt,.mp3,.wav,.m4a,.mp4,.mov,.webm,.csv"
                      onChange={handleBatchFilesSelected}
                      className="hidden"
                    />
                  </label>

                  {/* Processing Indicator */}
                  {isProcessingFiles && (
                    <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-center gap-2 text-xs font-bold text-slate-600 animate-pulse">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>Dosyalar işleniyor ve hazırlanıyor...</span>
                    </div>
                  )}

                  {/* Staged files preview list */}
                  {multiUploadItems.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <span>Hazırlanan Dosyalar ({multiUploadItems.length})</span>
                          <span className="text-[11px] text-slate-400 font-normal">İsimleri aşağıdan da düzenleyebilirsiniz</span>
                        </span>
                        {multiUploadItems.length > 1 && batchCustomTitle.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              const title = batchCustomTitle.trim();
                              setMultiUploadItems((prev) =>
                                prev.map((item, idx) => ({
                                  ...item,
                                  title: `${title} (${idx + 1}. Bölüm / Sayfa)`
                                }))
                              );
                            }}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                          >
                            İsmi Tüm Dosyalara Uygula
                          </button>
                        )}
                      </div>
                      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                        {multiUploadItems.map((staged) => (
                          <div
                            key={staged.id}
                            className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span className="p-2 bg-white rounded-xl border border-slate-200 text-slate-600 font-bold uppercase text-[10px] shrink-0">
                                {staged.fileType}
                              </span>
                              <div className="min-w-0 flex-1 space-y-1">
                                <input
                                  type="text"
                                  value={staged.title}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setMultiUploadItems((prev) =>
                                      prev.map((item) =>
                                        item.id === staged.id ? { ...item, title: val } : item
                                      )
                                    );
                                  }}
                                  placeholder="Şarkı, nota veya metod ismi..."
                                  className="w-full font-bold text-slate-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:border-blue-500 outline-none"
                                />
                                <div className="flex items-center gap-2 text-[11px] text-slate-400 truncate">
                                  <span className="truncate">{staged.fileName}</span>
                                  {staged.fileSize && <span>({staged.fileSize})</span>}
                                  <span>•</span>
                                  <span>{staged.category}</span>
                                  {staged.ensembleName && (
                                    <>
                                      <span>•</span>
                                      <span className="text-emerald-600 font-semibold truncate">{staged.ensembleName}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveStagedItem(staged.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0 transition-colors"
                              title="Listeden Kaldır"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* MANUAL ROWS MODE */
                <form onSubmit={handleSaveManualRows} className="space-y-4">
                  <div className="space-y-3">
                    {manualRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2 text-xs"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Şarkı, Nota veya Metod İsmi *"
                            required
                            value={row.title}
                            onChange={(e) => {
                              const updated = [...manualRows];
                              updated[idx].title = e.target.value;
                              setManualRows(updated);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          />
                          <select
                            value={row.category}
                            onChange={(e) => {
                              const updated = [...manualRows];
                              updated[idx].category = e.target.value;
                              setManualRows(updated);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          >
                            {ARCHIVE_CATEGORIES.filter((c) => c !== 'Tümü').map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={row.targetGrade}
                            onChange={(e) => {
                              const updated = [...manualRows];
                              updated[idx].targetGrade = e.target.value;
                              setManualRows(updated);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          >
                            {GRADE_LEVELS.filter((g) => g !== 'Tümü').map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                          <select
                            value={row.ensembleId}
                            onChange={(e) => {
                              const chosen = ensembles.find((ens) => ens.id === e.target.value);
                              const updated = [...manualRows];
                              updated[idx].ensembleId = e.target.value;
                              updated[idx].ensembleName = chosen ? chosen.name : 'Genel Arşiv';
                              setManualRows(updated);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          >
                            <option value="none">Genel Arşiv (Klasörsüz)</option>
                            {ensembles.map((ens) => (
                              <option key={ens.id} value={ens.id}>
                                {ens.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <input
                          type="text"
                          placeholder="Açıklama / Öğretmen Notu"
                          value={row.description}
                          onChange={(e) => {
                            const updated = [...manualRows];
                            updated[idx].description = e.target.value;
                            setManualRows(updated);
                          }}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setManualRows((prev) => [
                        ...prev,
                        {
                          title: '',
                          category: 'Koro Notaları',
                          targetGrade: '5. Sınıf',
                          ensembleId: 'none',
                          ensembleName: 'Genel Arşiv',
                          description: '',
                          tags: 'nota, ders',
                          fileUrl:
                            'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80'
                        }
                      ])
                    }
                    className="w-full py-2 border border-dashed border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    + Bir Satır Daha Ekle
                  </button>
                </form>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                {uploadMode === 'files'
                  ? `${multiUploadItems.length} dosya hazırlandı`
                  : `${manualRows.filter((r) => r.title.trim()).length} materyal tanımlandı`}
              </span>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowMultiUploadModal(false);
                    setMultiUploadItems([]);
                    setBatchCustomTitle('');
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>

                {uploadMode === 'files' ? (
                  <button
                    type="button"
                    disabled={multiUploadItems.length === 0}
                    onClick={handleSaveAllStagedFiles}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer"
                  >
                    Tümünü Arşive Kaydet ({multiUploadItems.length})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveManualRows}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer"
                  >
                    Kaydet ve Arşive Ekle
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: PREVIEW (Strictly PNG/JPEG or Info Card) ======================= */}
      {activePreviewItem && (
        <ArchiveDocumentPreviewModal
          item={activePreviewItem}
          onClose={() => setActivePreviewItem(null)}
          onEditItem={(item) => setItemToEdit(item)}
          onOpenAnnotator={onOpenAnnotator}
          onOpenSendModal={(item) => setItemToSend(item)}
          onOpenHomeworkModal={(item) => setItemToAssignHomework(item)}
        />
      )}

      {/* ======================= MODAL: SEND TO INDIVIDUAL OR BULK ======================= */}
      {itemToSend && (
        <ArchiveSendModal
          item={itemToSend}
          students={students}
          ensembles={ensembles}
          onClose={() => setItemToSend(null)}
          onSendSuccess={(count, channel) => {
            showNotification(`"${itemToSend.title}" belgesi ${count} kişiye ${channel} üzerinden iletildi.`);
            setItemToSend(null);
          }}
        />
      )}

      {/* ======================= MODAL: ASSIGN AS HOMEWORK ======================= */}
      {itemToAssignHomework && (
        <ArchiveAssignHomeworkModal
          item={itemToAssignHomework}
          students={students}
          ensembles={ensembles}
          onClose={() => setItemToAssignHomework(null)}
          onSaveArchiveItem={onSaveArchiveItem}
          onUpdateStudents={onUpdateStudents}
          onSuccessNotification={showNotification}
        />
      )}

      {/* ======================= MODAL: MOVE TO FOLDER / ASSIGN ENSEMBLE ======================= */}
      {itemToMoveFolder && (
        <ArchiveMoveFolderModal
          item={itemToMoveFolder}
          piece={pieceToMoveFolder}
          ensembles={ensembles}
          onClose={() => {
            setItemToMoveFolder(null);
            setPieceToMoveFolder(null);
          }}
          onSaveArchiveItem={onSaveArchiveItem}
          onSavePieceAssignment={handleSavePieceAssignment}
          onSuccessNotification={showNotification}
        />
      )}

      {/* ======================= MODAL: ADD / EDIT PIECE IN METHOD ======================= */}
      {showPieceFormModal && parentForPieceForm && (
        <ArchivePieceFormModal
          parentMethod={parentForPieceForm}
          pieceToEdit={pieceToEdit}
          ensembles={ensembles}
          onClose={() => {
            setShowPieceFormModal(false);
            setPieceToEdit(null);
            setParentForPieceForm(null);
          }}
          onSavePiece={handleSavePiece}
        />
      )}

      {/* ======================= MODAL: CREATE NEW CLUB / ENSEMBLE ======================= */}
      {isCreateClubModalOpen && onSaveEnsemble && (
        <ArchiveClubCreateModal
          onClose={() => setIsCreateClubModalOpen(false)}
          onSaveEnsemble={onSaveEnsemble}
          onSuccessNotification={showNotification}
        />
      )}

      {/* ======================= MODAL: EDIT ARCHIVE ITEM METADATA & NAME ======================= */}
      {itemToEdit && (
        <ArchiveItemEditModal
          item={itemToEdit}
          isOpen={Boolean(itemToEdit)}
          ensembles={ensembles}
          onClose={() => setItemToEdit(null)}
          onSave={(updated) => {
            onSaveArchiveItem(updated);
            if (openMethodItem && openMethodItem.id === updated.id) {
              setOpenMethodItem(updated);
            }
            if (activePreviewItem && activePreviewItem.id === updated.id) {
              setActivePreviewItem(updated);
            }
            showNotification(`"${updated.title}" başarıyla güncellendi.`);
          }}
        />
      )}

      {/* ======================= MODAL: BULK EDIT ARCHIVE ITEMS ======================= */}
      {showBulkEditModal && selectedItems.length > 0 && (
        <BulkArchiveEditModal
          selectedItems={selectedItems}
          ensembles={ensembles}
          isOpen={showBulkEditModal}
          onClose={() => setShowBulkEditModal(false)}
          onSaveBulk={(updatedItems) => {
            updatedItems.forEach((it) => onSaveArchiveItem(it));
            setSelectedArchiveIds([]);
            showNotification(`${updatedItems.length} dosya başarıyla güncellendi.`);
          }}
        />
      )}

      {/* ======================= FLOATING BOTTOM ACTION BAR FOR MULTIPLE SELECTION ======================= */}
      {selectedArchiveIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
            <span className="text-xs font-bold">
              {selectedArchiveIds.length} materyal seçildi
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700 hidden sm:block"></div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowBulkEditModal(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Seçilen materyallerin isimlerini düzenle"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>İsimleri Düzenle</span>
            </button>

            <button
              type="button"
              onClick={() => shareBulkArchiveItemsWhatsApp(selectedItems)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="WhatsApp ile toplu paylaş"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => shareBulkArchiveItemsEmail(selectedItems)}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="E-posta ile toplu gönder"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>E-Posta</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBulkDeleting(true)}
              className="px-3 py-1.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Sil</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedArchiveIds([])}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Seçimi Temizle"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
