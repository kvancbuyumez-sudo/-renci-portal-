import React, { useState, useEffect } from 'react';
import { Student, Ensemble, MusicSkillsAssessment, StudentSongPiece } from '../types';
import { X, Upload, Music, User, Phone, Mail, Sparkles, Check, Plus, Award, Volume2, Sliders, CheckCircle2, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { GRADE_LEVELS, SECTION_LETTERS } from '../utils/gradeUtils';
import { TalentRadarChart } from './TalentRadarChart';
import { StudentRepertoireSection } from './StudentRepertoireSection';
import { compressImage } from '../utils/imageCompressor';
import { checkStudentDuplicate, mergeTwoStudents } from '../utils/studentDeduplication';

interface StudentFormModalProps {
  studentToEdit?: Student | null;
  existingStudents?: Student[];
  ensembles: Ensemble[];
  isOpen: boolean;
  onClose: () => void;
  onSaveStudent: (student: Student) => void;
  onCreateEnsemble?: (ensemble: Ensemble) => void;
  onOpenImportModal?: () => void;
}

const SAMPLE_AVATARS = [
  'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80'
];

// Helper to retrieve the last saved/selected grade from previous registrations
const getLastSavedGradeConfig = () => {
  try {
    const savedLevel = localStorage.getItem('musicapp_last_grade_level') || 'Okul Öncesi';
    const savedSection = localStorage.getItem('musicapp_last_grade_section') || 'A';
    const savedUseCustom = localStorage.getItem('musicapp_last_use_custom_grade') === 'true';
    const savedCustomText = localStorage.getItem('musicapp_last_custom_grade_text') || '';
    let defaultGrade = '';
    if (savedUseCustom && savedCustomText) {
      defaultGrade = savedCustomText;
    } else if (savedLevel === 'Okul Öncesi') {
      defaultGrade = `Okul Öncesi - ${savedSection}`;
    } else if (savedLevel.includes('Lise Hazırlık')) {
      defaultGrade = `Hazırlık - ${savedSection}`;
    } else {
      const numMatch = savedLevel.match(/\d+/);
      const num = numMatch ? numMatch[0] : '5';
      defaultGrade = `${num}-${savedSection}`;
    }
    return {
      level: savedLevel,
      section: savedSection,
      useCustom: savedUseCustom,
      customText: savedCustomText,
      grade: defaultGrade
    };
  } catch {
    return {
      level: 'Okul Öncesi',
      section: 'A',
      useCustom: false,
      customText: '',
      grade: 'Okul Öncesi - A'
    };
  }
};

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  studentToEdit,
  existingStudents = [],
  ensembles,
  isOpen,
  onClose,
  onSaveStudent,
  onCreateEnsemble,
  onOpenImportModal
}) => {
  const initialGradeConfig = getLastSavedGradeConfig();
  const [formData, setFormData] = useState<Partial<Student>>({
    fullName: '',
    studentNumber: '',
    grade: initialGradeConfig.grade,
    photoUrl: SAMPLE_AVATARS[0],
    studentPhone: '',
    studentEmail: '',
    instrumentInfo: {
      playsInstrument: false,
      instrumentName: '',
      instructorName: '',
      institution: '',
      experienceYears: 1,
      level: 'Başlangıç',
      hasOwnInstrument: false,
      notes: '',
      repertoireSongs: []
    },
    parentInfo: {
      motherName: '',
      motherPhone: '',
      motherEmail: '',
      motherJob: '',
      fatherName: '',
      fatherPhone: '',
      fatherEmail: '',
      fatherJob: '',
      emergencyNote: ''
    },
    assignedEnsembleIds: [],
    generalNotes: ''
  });

  // Grade & Section state - initialized to last saved grade
  const [selectedLevel, setSelectedLevel] = useState<string>(initialGradeConfig.level);
  const [selectedSection, setSelectedSection] = useState<string>(initialGradeConfig.section);
  const [useCustomGrade, setUseCustomGrade] = useState<boolean>(initialGradeConfig.useCustom);
  const [customGradeText, setCustomGradeText] = useState<string>(initialGradeConfig.customText);

  // Açık uçlu kulüp / topluluk ataması
  const [customClubName, setCustomClubName] = useState<string>('');
  const [customClubType, setCustomClubType] = useState<Ensemble['type']>('muzik_kulubu');
  const [customClubRole, setCustomClubRole] = useState<string>('');

  // İsteğe bağlı Müzik Yetenek ve Kulak Değerlendirmesi
  const [enableMusicSkills, setEnableMusicSkills] = useState<boolean>(false);
  const [musicSkillsData, setMusicSkillsData] = useState<{
    rhythmScore: number;
    solfegeScore: number;
    pitchDiscriminationScore: number;
    instrumentScore: number;
    vocalAccuracyScore: number;
    notes: string;
    recommendations: string;
  }>({
    rhythmScore: 80,
    solfegeScore: 75,
    pitchDiscriminationScore: 80,
    instrumentScore: 75,
    vocalAccuracyScore: 75,
    notes: '',
    recommendations: ''
  });

  useEffect(() => {
    if (studentToEdit) {
      setFormData(studentToEdit);
      if (studentToEdit.musicSkills) {
        setEnableMusicSkills(true);
        setMusicSkillsData({
          rhythmScore: studentToEdit.musicSkills.rhythmScore ?? 80,
          solfegeScore: studentToEdit.musicSkills.solfegeScore ?? 75,
          pitchDiscriminationScore: studentToEdit.musicSkills.pitchDiscriminationScore ?? 80,
          instrumentScore: studentToEdit.musicSkills.instrumentScore ?? 75,
          vocalAccuracyScore: studentToEdit.musicSkills.vocalAccuracyScore ?? 75,
          notes: studentToEdit.musicSkills.notes ?? '',
          recommendations: studentToEdit.musicSkills.recommendations ?? ''
        });
      } else {
        setEnableMusicSkills(false);
      }
      if (studentToEdit.grade.toLowerCase().includes('öncesi') || studentToEdit.grade.toLowerCase().includes('anaokul')) {
        setSelectedLevel('Okul Öncesi');
        const matchSec = studentToEdit.grade.match(/[-/\s]([A-F])/i) || studentToEdit.grade.match(/([A-F])$/i);
        if (matchSec) setSelectedSection(matchSec[1].toUpperCase());
      } else {
        const match = studentToEdit.grade.match(/(\d+)/);
        if (match) {
          setSelectedLevel(`${match[1]}. Sınıf`);
        }
        const secMatch = studentToEdit.grade.match(/[-/\s]([A-F])/i) || studentToEdit.grade.match(/([A-F])$/i);
        if (secMatch) setSelectedSection(secMatch[1].toUpperCase());
      }
    } else {
      const lastCfg = getLastSavedGradeConfig();
      setFormData({
        fullName: '',
        studentNumber: '',
        grade: lastCfg.grade,
        gender: undefined,
        photoUrl: SAMPLE_AVATARS[Math.floor(Math.random() * SAMPLE_AVATARS.length)],
        studentPhone: '',
        studentEmail: '',
        instrumentInfo: {
          playsInstrument: false,
          instrumentName: '',
          instructorName: '',
          institution: '',
          experienceYears: 1,
          level: 'Başlangıç',
          hasOwnInstrument: false,
          notes: '',
          repertoireSongs: []
        },
        parentInfo: {
          motherName: '',
          motherPhone: '',
          motherEmail: '',
          motherJob: '',
          fatherName: '',
          fatherPhone: '',
          fatherEmail: '',
          fatherJob: '',
          emergencyNote: ''
        },
        assignedEnsembleIds: [],
        generalNotes: ''
      });
      setSelectedLevel(lastCfg.level);
      setSelectedSection(lastCfg.section);
      setUseCustomGrade(lastCfg.useCustom);
      setCustomGradeText(lastCfg.customText);
      setEnableMusicSkills(false);
      setMusicSkillsData({
        rhythmScore: 80,
        solfegeScore: 75,
        pitchDiscriminationScore: 80,
        instrumentScore: 75,
        vocalAccuracyScore: 75,
        notes: '',
        recommendations: ''
      });
    }
  }, [studentToEdit, isOpen]);

  const handleGradeChange = (level: string, section: string) => {
    setSelectedLevel(level);
    setSelectedSection(section);
    let finalGrade = '';
    if (level === 'Okul Öncesi') {
      finalGrade = `Okul Öncesi - ${section}`;
    } else if (level.includes('Lise Hazırlık')) {
      finalGrade = `Hazırlık - ${section}`;
    } else {
      const numMatch = level.match(/\d+/);
      const num = numMatch ? numMatch[0] : '5';
      finalGrade = `${num}-${section}`;
    }
    setFormData((prev) => ({ ...prev, grade: finalGrade }));
    try {
      localStorage.setItem('musicapp_last_grade_level', level);
      localStorage.setItem('musicapp_last_grade_section', section);
      localStorage.setItem('musicapp_last_use_custom_grade', 'false');
      localStorage.setItem('musicapp_last_final_grade', finalGrade);
    } catch {
      // ignore
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedUrl = await compressImage(file, 360, 360, 0.82);
        setFormData((prev) => ({
          ...prev,
          photoUrl: compressedUrl
        }));
      } catch {
        const reader = new FileReader();
        reader.onload = (loadEvt) => {
          if (loadEvt.target?.result) {
            setFormData((prev) => ({
              ...prev,
              photoUrl: loadEvt.target?.result as string
            }));
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleToggleEnsemble = (ensembleId: string) => {
    const current = formData.assignedEnsembleIds || [];
    if (current.includes(ensembleId)) {
      setFormData({
        ...formData,
        assignedEnsembleIds: current.filter((id) => id !== ensembleId)
      });
    } else {
      setFormData({
        ...formData,
        assignedEnsembleIds: [...current, ensembleId]
      });
    }
  };

  const handleCreateAndAssignClub = () => {
    if (!customClubName.trim()) return;
    const newId = `ens-custom-${Date.now()}`;
    const newEns: Ensemble = {
      id: newId,
      name: customClubName.trim(),
      type: customClubType,
      rehearsalDay: 'Çarşamba',
      rehearsalTime: '15:30 - 16:30',
      location: 'Müzik Atölyesi',
      description: 'Açık uçlu oluşturulan çalışma grubu / topluluk.',
      studentIds: [studentToEdit?.id || 'temp-id'],
      studentRoles: customClubRole ? { [studentToEdit?.id || 'temp-id']: customClubRole } : {},
      repertoire: ['Yeni Repertuvar'],
      notes: 'Açık uçlu topluluk.'
    };

    if (onCreateEnsemble) {
      onCreateEnsemble(newEns);
    }

    setFormData((prev) => ({
      ...prev,
      assignedEnsembleIds: [...(prev.assignedEnsembleIds || []), newId]
    }));

    setCustomClubName('');
    setCustomClubRole('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.studentNumber) {
      alert('Lütfen öğrenci adı ve okul numarasını giriniz.');
      return;
    }

    const finalGrade = useCustomGrade && customGradeText.trim()
      ? customGradeText.trim()
      : formData.grade || 'Okul Öncesi - A';

    // Persist last registered class so next new student registration pre-selects it
    try {
      localStorage.setItem('musicapp_last_grade_level', selectedLevel);
      localStorage.setItem('musicapp_last_grade_section', selectedSection);
      localStorage.setItem('musicapp_last_use_custom_grade', useCustomGrade ? 'true' : 'false');
      localStorage.setItem('musicapp_last_custom_grade_text', customGradeText);
      localStorage.setItem('musicapp_last_final_grade', finalGrade);
    } catch {
      // ignore
    }

    const finalStudent: Student = {
      id: studentToEdit ? studentToEdit.id : `std-${Date.now()}`,
      fullName: formData.fullName || '',
      studentNumber: formData.studentNumber || '',
      grade: finalGrade,
      gender: formData.gender,
      uniformSize: formData.uniformSize,
      photoUrl: formData.photoUrl || SAMPLE_AVATARS[0],
      studentPhone: formData.studentPhone?.trim() || '',
      studentEmail: formData.studentEmail?.trim() || '',
      lessonStatus: formData.instrumentInfo?.playsInstrument
        ? (formData.instrumentInfo?.lessonStatus || 'Devam Ediyor')
        : undefined,
      instrumentInfo: {
        playsInstrument: formData.instrumentInfo?.playsInstrument || false,
        instrumentName: formData.instrumentInfo?.instrumentName || '',
        instructorName: formData.instrumentInfo?.instructorName || '',
        institution: formData.instrumentInfo?.institution || '',
        experienceYears: Number(formData.instrumentInfo?.experienceYears) || 1,
        level: formData.instrumentInfo?.level || 'Başlangıç',
        lessonStatus: formData.instrumentInfo?.lessonStatus || 'Devam Ediyor',
        hasOwnInstrument: formData.instrumentInfo?.hasOwnInstrument || false,
        notes: formData.instrumentInfo?.notes || '',
        repertoireSongs: formData.instrumentInfo?.repertoireSongs || []
      },
      parentInfo: formData.parentInfo || {
        motherName: '',
        motherPhone: '',
        motherEmail: '',
        fatherName: '',
        fatherPhone: '',
        fatherEmail: ''
      },
      progressAssessments: studentToEdit?.progressAssessments || [],
      extraWorkSessions: studentToEdit?.extraWorkSessions || [],
      parentMeetings: studentToEdit?.parentMeetings || [],
      musicSkills: enableMusicSkills
        ? {
            rhythmScore: Number(musicSkillsData.rhythmScore),
            solfegeScore: Number(musicSkillsData.solfegeScore),
            pitchDiscriminationScore: Number(musicSkillsData.pitchDiscriminationScore),
            instrumentScore: Number(musicSkillsData.instrumentScore),
            vocalAccuracyScore: Number(musicSkillsData.vocalAccuracyScore),
            evaluationDate: new Date().toISOString().split('T')[0],
            notes: musicSkillsData.notes,
            recommendations: musicSkillsData.recommendations
          }
        : undefined,
      assignedEnsembleIds: formData.assignedEnsembleIds || [],
      generalNotes: formData.generalNotes || '',
      createdAt: studentToEdit?.createdAt || new Date().toISOString().split('T')[0]
    };

    // Duplicate check for new registration or number collision
    if (existingStudents && existingStudents.length > 0) {
      const dupCheck = checkStudentDuplicate(
        existingStudents,
        {
          studentNumber: finalStudent.studentNumber,
          fullName: finalStudent.fullName,
          grade: finalStudent.grade
        },
        studentToEdit?.id
      );

      if (dupCheck.isDuplicate && dupCheck.matchedStudent) {
        const dup = dupCheck.matchedStudent;
        const msg =
          dupCheck.reason === 'number'
            ? `Okul Numarası (${dup.studentNumber}) "${dup.fullName}" isimli öğrenciye ait!`
            : `"${dup.fullName}" isimli öğrenci (${dup.grade}) zaten sistemde kayıtlı!`;

        const doMerge = confirm(
          `⚠️ DİKKAT: MÜKERRER (AYNI) KAYIT TESPİT EDİLDİ!\n\n` +
          `${msg}\n\n` +
          `Aynı öğrenciyi mükerrer olarak yeniden eklemek yerine, girdiğiniz yeni bilgileri mevcut öğrenci kaydı ile BİRLEŞTİRMEK ister misiniz?\n\n` +
          `• [Tamam] = Bilgileri birleştir (Önceki eserler, fotoğraflar ve etütler korunur)\n` +
          `• [İptal] = Kaydetmeyi iptal et`
        );

        if (doMerge) {
          const merged = mergeTwoStudents(dup, finalStudent);
          onSaveStudent(merged);
          onClose();
          return;
        } else {
          return;
        }
      }
    }

    onSaveStudent(finalStudent);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-600/30 text-blue-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {studentToEdit ? 'Öğrenci Bilgilerini Düzenle' : 'Yeni Öğrenci Kaydı'}
              </h2>
              <p className="text-xs text-slate-300">
                Sınıf şubesi (Okul Öncesi A-E dahil), enstrüman ve veli iletişim bilgileri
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50">
          {/* Quick Excel Bulk Import Banner */}
          {!studentToEdit && onOpenImportModal && (
            <div className="p-3.5 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-blue-500/10 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>Tek tek girmek zaman mı alıyor?</span>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-bold">HIZLI YÜKLE</span>
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Fotoğraf, veli, enstrüman ve sınıf bilgilerini Excel şablonuyla toplu içe aktarabilirsiniz.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImportModal();
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 transition-colors shadow-2xs cursor-pointer flex items-center gap-1.5 w-full sm:w-auto justify-center"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel ile Toplu Yükle</span>
              </button>
            </div>
          )}

          {/* Section 1: Temel Öğrenci Bilgileri & Sınıf/Şube Seçimi */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              Temel Bilgiler & Sınıf Şube Belirleme
            </h3>

            {/* Photo Picker */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-3 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <img
                src={formData.photoUrl || SAMPLE_AVATARS[0]}
                alt="Öğrenci Fotoğrafı"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-blue-500 shadow-md"
              />
              <div className="flex-1 space-y-2 text-center sm:text-left">
                <span className="text-xs font-semibold text-slate-700 block">Öğrenci Fotoğrafı</span>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <label className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs">
                    <Upload className="w-3.5 h-3.5" /> Fotoğraf Yükle
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <span className="text-[11px] text-slate-400">veya avatar seçin:</span>
                </div>
                {/* Sample Avatars */}
                <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-1">
                  {SAMPLE_AVATARS.map((url, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setFormData({ ...formData, photoUrl: url })}
                      className={`w-7 h-7 rounded-lg overflow-hidden border-2 transition-all ${
                        formData.photoUrl === url ? 'border-blue-600 scale-110' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="Avatar" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Öğrenci Adı Soyadı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Defne Yılmaz"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Okul Numarası *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 104"
                  value={formData.studentNumber}
                  onChange={(e) => setFormData({ ...formData, studentNumber: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold font-mono bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Cinsiyet *</span>
                  {formData.gender && (
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        formData.gender === 'Kız'
                          ? 'bg-pink-100 text-pink-700 border border-pink-200'
                          : 'bg-blue-100 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {formData.gender}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: 'Kız' })}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                      formData.gender === 'Kız'
                        ? 'bg-pink-600 text-white border-pink-600 shadow-xs ring-2 ring-pink-300'
                        : 'bg-white hover:bg-pink-50 text-slate-700 border-slate-200 hover:border-pink-300'
                    }`}
                  >
                    <span>👧 Kız</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: 'Erkek' })}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                      formData.gender === 'Erkek'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-2 ring-blue-300'
                        : 'bg-white hover:bg-blue-50 text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <span>👦 Erkek</span>
                  </button>
                </div>
              </div>
            </div>

            {/* İletişim Numarası & Mail Adresi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  İletişim Numarası
                </label>
                <input
                  type="tel"
                  placeholder="Örn: 0532 123 45 67"
                  value={formData.studentPhone || ''}
                  onChange={(e) => setFormData({ ...formData, studentPhone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold font-mono bg-white focus:border-blue-600 focus:outline-none text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mail Adresi
                </label>
                <input
                  type="email"
                  placeholder="Örn: ogrenci@gmail.com"
                  value={formData.studentEmail || ''}
                  onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:border-blue-600 focus:outline-none text-slate-700"
                />
              </div>
            </div>

            {/* Sınıf & Şube Seçim Alanı (Okul Öncesi A,B,C,D,E dahil) */}
            <div className="p-3.5 bg-blue-50/40 rounded-xl border border-blue-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Sınıf & Şube Seçimi (Okul Öncesi A, B, C, D, E & Tüm Kademeler)
                </span>
                <button
                  type="button"
                  onClick={() => setUseCustomGrade(!useCustomGrade)}
                  className="text-[11px] text-blue-700 hover:underline font-semibold"
                >
                  {useCustomGrade ? 'Listeden Seç' : 'Serbest Metin Gir'}
                </button>
              </div>

              {!useCustomGrade ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      1. Sınıf Seviyesi / Kademe
                    </label>
                    <select
                      value={selectedLevel}
                      onChange={(e) => handleGradeChange(e.target.value, selectedSection)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white focus:border-blue-600 focus:outline-none"
                    >
                      {GRADE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      2. Şube (A, B, C, D, E, F)
                    </label>
                    <div className="flex items-center gap-1.5">
                      {SECTION_LETTERS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => handleGradeChange(selectedLevel, sec)}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-all border ${
                            selectedSection === sec
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {sec}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sonuç Göstergesi */}
                  <div className="sm:col-span-2 flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-blue-200">
                    <span className="text-xs text-slate-600">Kayıt Edilecek Sınıf & Şube:</span>
                    <span className="text-xs font-black text-blue-700 px-3 py-0.5 rounded-md bg-blue-100">
                      {formData.grade}
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Özel Sınıf / Şube Adı
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Okul Öncesi - C veya 5-D Müzik"
                    value={customGradeText}
                    onChange={(e) => {
                      setCustomGradeText(e.target.value);
                      setFormData((prev) => ({ ...prev, grade: e.target.value }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Genel Notlar / Öğrenci Hakkında
              </label>
              <input
                type="text"
                placeholder="Örn: Ritim duygusu parlak, tören marşlarında aktif."
                value={formData.generalNotes}
                onChange={(e) => setFormData({ ...formData, generalNotes: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          </div>

          {/* Section 2: Enstrüman Eğitimi ve Müziksel Geçmiş */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-blue-600" />
                Enstrüman Eğitimi & Müziksel Geçmiş
              </h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.instrumentInfo?.playsInstrument || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      instrumentInfo: {
                        ...formData.instrumentInfo!,
                        playsInstrument: e.target.checked
                      }
                    })
                  }
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600"
                />
                <span className="text-xs font-bold text-slate-700">Enstrüman Çalıyor</span>
              </label>
            </div>

            {formData.instrumentInfo?.playsInstrument ? (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Enstrüman Adı *
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Keman, Piyano, Gitar, Bateri, Orff Çalgıları"
                      value={formData.instrumentInfo?.instrumentName || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          instrumentInfo: {
                            ...formData.instrumentInfo!,
                            playsInstrument: true,
                            instrumentName: e.target.value
                          }
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Dersi Aldığı Öğretmen / Eğitmen
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Prof. Gülşen Şen / Özel Eğitmen"
                      value={formData.instrumentInfo?.instructorName || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          instrumentInfo: {
                            ...formData.instrumentInfo!,
                            playsInstrument: true,
                            instructorName: e.target.value
                          }
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Eğitim Kurumu
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Konservatuvar, Müzik Kursu, Özel Ders"
                      value={formData.instrumentInfo?.institution || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          instrumentInfo: {
                            ...formData.instrumentInfo!,
                            playsInstrument: true,
                            institution: e.target.value
                          }
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Deneyim (Yıl)</label>
                      <input
                        type="number"
                        min="0"
                        max="15"
                        value={formData.instrumentInfo?.experienceYears || 1}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            instrumentInfo: {
                              ...formData.instrumentInfo!,
                              playsInstrument: true,
                              experienceYears: parseInt(e.target.value, 10) || 0
                            }
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Seviye</label>
                      <select
                        value={formData.instrumentInfo?.level || 'Başlangıç'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            instrumentInfo: {
                              ...formData.instrumentInfo!,
                              playsInstrument: true,
                              level: e.target.value as any
                            }
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="Başlangıç">Başlangıç</option>
                        <option value="Orta">Orta</option>
                        <option value="İleri">İleri</option>
                        <option value="Akademik/Konservatuvar">Akademik</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ders Devam Durumu
                      </label>
                      <select
                        value={formData.instrumentInfo?.lessonStatus || 'Devam Ediyor'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            instrumentInfo: {
                              ...formData.instrumentInfo!,
                              playsInstrument: true,
                              lessonStatus: e.target.value as any
                            }
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
                      >
                        <option value="Devam Ediyor">🟢 Devam Ediyor</option>
                        <option value="Ara Verdi">🟡 Ara Verdi</option>
                        <option value="Bıraktı">🔴 Bıraktı</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.instrumentInfo?.hasOwnInstrument || false}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          instrumentInfo: {
                            ...formData.instrumentInfo!,
                            playsInstrument: true,
                            hasOwnInstrument: e.target.checked
                          }
                        })
                      }
                      className="w-4 h-4 rounded text-blue-600 accent-blue-600"
                    />
                    <span className="text-xs text-slate-700 font-medium">Kişisel enstrümanı mevcut</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Enstrüman Metodu & Ek Bilgiler
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Suzuki 3. kitap, bareli akorlar, bateride 4/4 rock ritmleri..."
                    value={formData.instrumentInfo?.notes || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        instrumentInfo: {
                          ...formData.instrumentInfo!,
                          playsInstrument: true,
                          notes: e.target.value
                        }
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>

                {/* Çalabildiği Şarkılar, Eserler ve Notalar (PDF / PNG / JPEG / Kamera) */}
                <StudentRepertoireSection
                  songs={formData.instrumentInfo?.repertoireSongs || []}
                  instrumentName={formData.instrumentInfo?.instrumentName}
                  onChange={(updatedSongs) =>
                    setFormData({
                      ...formData,
                      instrumentInfo: {
                        ...formData.instrumentInfo!,
                        playsInstrument: true,
                        repertoireSongs: updatedSongs
                      }
                    })
                  }
                />
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                Öğrenci henüz enstrüman çalmıyorsa bu seçeneği kapalı tutabilirsiniz.
              </p>
            )}
          </div>

          {/* Section 3: Veli İletişim Bilgileri */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-600" />
                Veli İletişim Bilgileri (Anne & Baba)
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                Anne ve baba iletişim kanalları
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Anne */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-900 block border-b border-slate-200 pb-1">
                  Anne Bilgileri
                </span>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Anne Adı Soyadı</label>
                  <input
                    type="text"
                    placeholder="Örn: Ebru Yılmaz"
                    value={formData.parentInfo?.motherName || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parentInfo: {
                          ...formData.parentInfo!,
                          motherName: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Anne Telefonu</label>
                  <input
                    type="tel"
                    placeholder="0532 000 00 00"
                    value={formData.parentInfo?.motherPhone || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parentInfo: {
                          ...formData.parentInfo!,
                          motherPhone: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Anne E-Postası</label>
                  <input
                    type="email"
                    placeholder="anne@example.com"
                    value={formData.parentInfo?.motherEmail || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parentInfo: {
                          ...formData.parentInfo!,
                          motherEmail: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                </div>
              </div>

              {/* Baba */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-900 block border-b border-slate-200 pb-1">
                  Baba Bilgileri
                </span>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Baba Adı Soyadı</label>
                  <input
                    type="text"
                    placeholder="Örn: Murat Yılmaz"
                    value={formData.parentInfo?.fatherName || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parentInfo: {
                          ...formData.parentInfo!,
                          fatherName: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Baba Telefonu</label>
                  <input
                    type="tel"
                    placeholder="0533 000 00 00"
                    value={formData.parentInfo?.fatherPhone || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parentInfo: {
                          ...formData.parentInfo!,
                          fatherPhone: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Baba E-Postası</label>
                  <input
                    type="email"
                    placeholder="baba@example.com"
                    value={formData.parentInfo?.fatherEmail || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parentInfo: {
                          ...formData.parentInfo!,
                          fatherEmail: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Acil Durum & Servis / Ulaşım Notu
              </label>
              <input
                type="text"
                placeholder="Örn: Koro provaları sonrası velisi özel araçla alacaktır."
                value={formData.parentInfo?.emergencyNote || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    parentInfo: {
                      ...formData.parentInfo!,
                      emergencyNote: e.target.value
                    }
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          </div>

          {/* Section 4: Açık Uçlu Kulüp & Topluluk Atamaları */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Kulüp / Topluluk Ataması (Açık Uçlu)
              </h3>
              <span className="text-[11px] text-blue-600 font-semibold">
                İster listeden seçin, ister yeni topluluk yazıp ekleyin
              </span>
            </div>

            {/* Mevcut Kulüpler */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ensembles.map((ens) => {
                const isChecked = formData.assignedEnsembleIds?.includes(ens.id);
                return (
                  <button
                    type="button"
                    key={ens.id}
                    onClick={() => handleToggleEnsemble(ens.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      isChecked
                        ? 'bg-blue-50 border-blue-400 text-blue-950 font-bold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">{ens.name}</p>
                      <p className="text-[10px] text-slate-400 font-normal">
                        {ens.rehearsalDay} • {ens.rehearsalTime}
                      </p>
                    </div>
                    {isChecked ? (
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-slate-300" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Açık Uçlu Yeni Kulüp / Bölüm Ekleme Kutusu */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Plus className="w-4 h-4 text-blue-600" />
                <span>Açık Uçlu Yeni Kulüp / Topluluk Yaz & Ata</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Kulüp / Topluluk Adı (Örn: Ritim Grubu, Bando, Gitar Kulübü)"
                  value={customClubName}
                  onChange={(e) => setCustomClubName(e.target.value)}
                  className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                />
                <select
                  value={customClubType}
                  onChange={(e) => setCustomClubType(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option value="muzik_kulubu">Müzik Kulübü</option>
                  <option value="koro">Koro</option>
                  <option value="keman">Keman Topluluğu</option>
                  <option value="gitar">Gitar Topluluğu</option>
                  <option value="davul_ritm">Bateri & Ritm</option>
                  <option value="orkestra">Orkestra</option>
                  <option value="bando">Bando</option>
                  <option value="diger">Diğer Topluluk</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Öğrenci Rolü (Örn: Solist, 1. Keman, Ritim Şefi, Üye)"
                  value={customClubRole}
                  onChange={(e) => setCustomClubRole(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={handleCreateAndAssignClub}
                  disabled={!customClubName.trim()}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Oluştur & Ata
                </button>
              </div>
            </div>
          </div>

          {/* Section 5: Müziksel Kulak & Yetenek Değerlendirmesi (İsteğe Bağlı) */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Müzik Yetenek & Kulak Değerlendirmesi (İsteğe Bağlı)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Ritm, solfej, tiz-pes (incelik-kalınlık) ses duyumu puanlaması ve anlık yetenek haritası
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={enableMusicSkills}
                  onChange={(e) => setEnableMusicSkills(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                <span className="ml-2.5 text-xs font-bold text-slate-700">
                  {enableMusicSkills ? 'Puanlama Aktif' : 'Puanlama Ekle'}
                </span>
              </label>
            </div>

            {enableMusicSkills && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 animate-in fade-in">
                {/* Sliders and Score Inputs (7 Cols) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* 1. Tek Ses Duyum */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-blue-600" />
                        <span>1. Tek Ses Duyum</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={musicSkillsData.rhythmScore}
                          onChange={(e) =>
                            setMusicSkillsData({
                              ...musicSkillsData,
                              rhythmScore: Math.min(100, Math.max(0, Number(e.target.value) || 0))
                            })
                          }
                          className="w-14 px-2 py-0.5 rounded border border-slate-300 font-bold text-right text-xs bg-white text-blue-700"
                        />
                        <span className="text-[10px] text-slate-400 font-bold">/100</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={musicSkillsData.rhythmScore}
                      onChange={(e) =>
                        setMusicSkillsData({
                          ...musicSkillsData,
                          rhythmScore: Number(e.target.value)
                        })
                      }
                      className="w-full accent-blue-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-400">Tekil piyano/enstrüman perdesini net algılama ve işitme</p>
                  </div>

                  {/* 2. 2 Ses Duyum */}
                  <div className="bg-purple-50/50 p-3.5 rounded-xl border border-purple-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-purple-900 flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-purple-600" />
                        <span>2. 2 Ses Duyum</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={musicSkillsData.pitchDiscriminationScore}
                          onChange={(e) =>
                            setMusicSkillsData({
                              ...musicSkillsData,
                              pitchDiscriminationScore: Math.min(100, Math.max(0, Number(e.target.value) || 0))
                            })
                          }
                          className="w-14 px-2 py-0.5 rounded border border-purple-300 font-bold text-right text-xs bg-white text-purple-800"
                        />
                        <span className="text-[10px] text-purple-400 font-bold">/100</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={musicSkillsData.pitchDiscriminationScore}
                      onChange={(e) =>
                        setMusicSkillsData({
                          ...musicSkillsData,
                          pitchDiscriminationScore: Number(e.target.value)
                        })
                      }
                      className="w-full accent-purple-600 h-2 bg-purple-200 rounded-lg cursor-pointer"
                    />
                    <p className="text-[10px] text-purple-600/80">Eşzamanlı veya ardışık 2 sesi ve aralıkları ayırt edebilme</p>
                  </div>

                  {/* 3. Ritm Tekrarı */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        <span>3. Ritm Tekrarı</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={musicSkillsData.solfegeScore}
                          onChange={(e) =>
                            setMusicSkillsData({
                              ...musicSkillsData,
                              solfegeScore: Math.min(100, Math.max(0, Number(e.target.value) || 0))
                            })
                          }
                          className="w-14 px-2 py-0.5 rounded border border-slate-300 font-bold text-right text-xs bg-white text-emerald-700"
                        />
                        <span className="text-[10px] text-slate-400 font-bold">/100</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={musicSkillsData.solfegeScore}
                      onChange={(e) =>
                        setMusicSkillsData({
                          ...musicSkillsData,
                          solfegeScore: Number(e.target.value)
                        })
                      }
                      className="w-full accent-emerald-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-400">Verilen vuruş ve ritmik kalıpları doğru tekrarlama</p>
                  </div>

                  {/* 4. Ezgi Tekrarı */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                        <span>4. Ezgi Tekrarı</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={musicSkillsData.vocalAccuracyScore}
                          onChange={(e) =>
                            setMusicSkillsData({
                              ...musicSkillsData,
                              vocalAccuracyScore: Math.min(100, Math.max(0, Number(e.target.value) || 0))
                            })
                          }
                          className="w-14 px-2 py-0.5 rounded border border-slate-300 font-bold text-right text-xs bg-white text-amber-700"
                        />
                        <span className="text-[10px] text-slate-400 font-bold">/100</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={musicSkillsData.vocalAccuracyScore}
                      onChange={(e) =>
                        setMusicSkillsData({
                          ...musicSkillsData,
                          vocalAccuracyScore: Number(e.target.value)
                        })
                      }
                      className="w-full accent-amber-500 h-2 bg-slate-200 rounded-lg cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-400">Duyduğu melodik motifi kendi sesiyle tam perdesinde tekrarlama</p>
                  </div>

                  {/* 5. Enstrüman Bilgisi & Çalma Düzeyi Notu */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-pink-600" />
                        <span>5. Enstrüman Bilgisi & Çalma Düzeyi Notu</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={musicSkillsData.instrumentScore}
                          onChange={(e) =>
                            setMusicSkillsData({
                              ...musicSkillsData,
                              instrumentScore: Math.min(100, Math.max(0, Number(e.target.value) || 0))
                            })
                          }
                          className="w-14 px-2 py-0.5 rounded border border-slate-300 font-bold text-right text-xs bg-white text-pink-700"
                        />
                        <span className="text-[10px] text-slate-400 font-bold">/100</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={musicSkillsData.instrumentScore}
                      onChange={(e) =>
                        setMusicSkillsData({
                          ...musicSkillsData,
                          instrumentScore: Number(e.target.value)
                        })
                      }
                      className="w-full accent-pink-500 h-2 bg-slate-200 rounded-lg cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-400">
                      {formData.instrumentInfo?.playsInstrument
                        ? `${formData.instrumentInfo.instrumentName || 'Enstrüman'} icra ve çalma düzeyi notu`
                        : 'Enstrüman bilgisi yok ise temel koordinasyon puanı'}
                    </p>
                  </div>

                  {/* Observation Notes & Recommendations */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Öğretmen Gözlem Notu
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Örn: Tiz sesleri çok rahat ayırıyor, ritmik vuruşları sağlam..."
                        value={musicSkillsData.notes}
                        onChange={(e) =>
                          setMusicSkillsData({
                            ...musicSkillsData,
                            notes: e.target.value
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Zümre Enstrüman / Kulüp Önerisi
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Örn: Keman, Yan Flüt, Okul Korosu için tavsiye edilir..."
                        value={musicSkillsData.recommendations}
                        onChange={(e) =>
                          setMusicSkillsData({
                            ...musicSkillsData,
                            recommendations: e.target.value
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Radar Preview & Summary (5 Cols) */}
                <div className="lg:col-span-5 flex flex-col items-center justify-between bg-slate-50/80 p-4 rounded-2xl border border-slate-200">
                  <div className="w-full text-center space-y-1 mb-2">
                    <span className="text-[10px] font-bold text-purple-600 uppercase tracking-widest">
                      Canlı Yetenek Haritası Önizlemesi
                    </span>
                    <h4 className="text-xs font-bold text-slate-800">
                      Öğrenci Çok Eksenli İşitme Radarı
                    </h4>
                  </div>

                  {/* Radar SVG Graphic */}
                  <TalentRadarChart
                    rhythmScore={musicSkillsData.rhythmScore}
                    pitchDiscriminationScore={musicSkillsData.pitchDiscriminationScore}
                    solfegeScore={musicSkillsData.solfegeScore}
                    vocalAccuracyScore={musicSkillsData.vocalAccuracyScore}
                    instrumentScore={musicSkillsData.instrumentScore}
                    size={240}
                    showLabels={true}
                  />

                  {/* Quick Average Stat */}
                  <div className="w-full mt-3 bg-white p-3 rounded-xl border border-slate-200 text-center space-y-0.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Hesaplanan Yetenek Skoru</span>
                    <div className="text-xl font-black text-slate-800">
                      {Math.round(
                        (musicSkillsData.rhythmScore +
                          musicSkillsData.pitchDiscriminationScore +
                          musicSkillsData.solfegeScore +
                          musicSkillsData.vocalAccuracyScore +
                          musicSkillsData.instrumentScore) /
                          5
                      )}
                      <span className="text-xs font-normal text-slate-400"> / 100</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Submit Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-200"
            >
              {studentToEdit ? 'Değişiklikleri Kaydet' : 'Öğrenciyi Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
