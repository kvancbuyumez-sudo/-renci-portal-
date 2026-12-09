import React, { useState } from 'react';
import {
  Student,
  Ensemble,
  ProgressAssessment,
  ExtraWorkSession,
  ParentMeetingRecord,
  LessonStatus,
  StudentSongPiece
} from '../types';
import {
  X,
  Music,
  User,
  Phone,
  Mail,
  Calendar,
  Award,
  Plus,
  Share2,
  CheckCircle,
  MessageCircle,
  Clock,
  BookOpen,
  Sparkles,
  Edit,
  Trash2,
  Users,
  Volume2,
  Sliders,
  MapPin,
  Compass,
  FileText,
  Paperclip,
  Image as ImageIcon,
  ExternalLink,
  Download
} from 'lucide-react';
import { TalentRadarChart } from './TalentRadarChart';
import { TalentMapModal } from './TalentMapModal';
import { DirectMessageModal } from './DirectMessageModal';
import { StudentRepertoireSection } from './StudentRepertoireSection';

interface StudentModalProps {
  student: Student | null;
  ensembles: Ensemble[];
  isOpen: boolean;
  onClose: () => void;
  onUpdateStudent: (updated: Student) => void;
  onEditStudent?: (student: Student) => void;
  onEditStudentModal?: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onOpenParentLetter?: (student: Student) => void;
  initialTab?: TabType;
  openAddForm?: boolean;
}

type TabType = 'instrument' | 'parents' | 'skills' | 'progress' | 'extraWork' | 'meetings' | 'ensembles';

export const StudentModal: React.FC<StudentModalProps> = ({
  student,
  ensembles,
  isOpen,
  onClose,
  onUpdateStudent,
  onEditStudent,
  onEditStudentModal,
  onDeleteStudent,
  onOpenParentLetter,
  initialTab = 'instrument',
  openAddForm = false
}) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);

  // Safe handler to trigger full student edit modal
  const handleTriggerEdit = () => {
    if (!student) return;
    if (onEditStudentModal) {
      onEditStudentModal(student);
    } else if (onEditStudent) {
      onEditStudent(student);
    }
  };

  // Sync activeTab and open form when initialTab changes
  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
      if (initialTab === 'meetings' && openAddForm) {
        setShowAddMeeting(true);
      }
      if (initialTab === 'extraWork' && openAddForm) {
        setShowAddExtraWork(true);
      }
    }
  }, [isOpen, initialTab, openAddForm]);

  // Inline instrument editing state
  const [isEditingInstrument, setIsEditingInstrument] = useState(false);
  const [isDirectMessageOpen, setIsDirectMessageOpen] = useState(false);
  const [lessonStatus, setLessonStatus] = useState<LessonStatus>(student?.lessonStatus || 'Devam Ediyor');

  const handleUpdateStudentPhone = (studentId: string, newPhone: string) => {
    if (!student || student.id !== studentId) return;
    const updated: Student = {
      ...student,
      studentPhone: newPhone
    };
    if (onUpdateStudent) {
      onUpdateStudent(updated);
    }
  };
  const [instrumentForm, setInstrumentForm] = useState({
    playsInstrument: student?.instrumentInfo?.playsInstrument || false,
    instrumentName: student?.instrumentInfo?.instrumentName || '',
    instructorName: student?.instrumentInfo?.instructorName || '',
    institution: student?.instrumentInfo?.institution || '',
    experienceYears: student?.instrumentInfo?.experienceYears || 1,
    level: student?.instrumentInfo?.level || 'Başlangıç',
    hasOwnInstrument: student?.instrumentInfo?.hasOwnInstrument || false,
    notes: student?.instrumentInfo?.notes || ''
  });

  // Music skills active evaluation mode toggle
  const [isEvaluatingSkills, setIsEvaluatingSkills] = useState(Boolean(student?.musicSkills));

  // Music Skills Scoring State
  const [skillsScores, setSkillsScores] = useState({
    solfegeScore: student?.musicSkills?.solfegeScore ?? 80,
    rhythmScore: student?.musicSkills?.rhythmScore ?? 85,
    pitchDiscriminationScore: student?.musicSkills?.pitchDiscriminationScore ?? 80,
    instrumentScore: student?.musicSkills?.instrumentScore ?? (student?.instrumentInfo.playsInstrument ? 85 : 75),
    vocalAccuracyScore: student?.musicSkills?.vocalAccuracyScore ?? 75,
    hasInstrumentKnowledge: student?.musicSkills?.hasInstrumentKnowledge ?? student?.instrumentInfo?.playsInstrument ?? false,
    instrumentExperienceYears: student?.instrumentInfo?.experienceYears ?? 1,
    instrumentLevel: student?.instrumentInfo?.level ?? 'Başlangıç',
    instrumentName: student?.instrumentInfo?.instrumentName ?? '',
    evaluationDate: student?.musicSkills?.evaluationDate ?? new Date().toISOString().split('T')[0],
    notes: student?.musicSkills?.notes ?? '',
    recommendations: student?.musicSkills?.recommendations ?? ''
  });

  const [showTalentMapModal, setShowTalentMapModal] = useState(false);
  const [showConfirmRemoveSkills, setShowConfirmRemoveSkills] = useState(false);

  React.useEffect(() => {
    if (student) {
      setLessonStatus(student.lessonStatus || 'Devam Ediyor');
      setSkillsScores({
        solfegeScore: student.musicSkills?.solfegeScore ?? 80,
        rhythmScore: student.musicSkills?.rhythmScore ?? 85,
        pitchDiscriminationScore: student.musicSkills?.pitchDiscriminationScore ?? 80,
        instrumentScore: student.musicSkills?.instrumentScore ?? (student.instrumentInfo.playsInstrument ? 85 : 75),
        vocalAccuracyScore: student.musicSkills?.vocalAccuracyScore ?? 75,
        hasInstrumentKnowledge: student.musicSkills?.hasInstrumentKnowledge ?? student.instrumentInfo?.playsInstrument ?? false,
        instrumentExperienceYears: student.instrumentInfo?.experienceYears ?? 1,
        instrumentLevel: student.instrumentInfo?.level ?? 'Başlangıç',
        instrumentName: student.instrumentInfo?.instrumentName ?? '',
        evaluationDate: student.musicSkills?.evaluationDate ?? new Date().toISOString().split('T')[0],
        notes: student.musicSkills?.notes ?? '',
        recommendations: student.musicSkills?.recommendations ?? ''
      });
      setInstrumentForm({
        playsInstrument: student.instrumentInfo?.playsInstrument || false,
        instrumentName: student.instrumentInfo?.instrumentName || '',
        instructorName: student.instrumentInfo?.instructorName || '',
        institution: student.instrumentInfo?.institution || '',
        experienceYears: student.instrumentInfo?.experienceYears || 1,
        level: student.instrumentInfo?.level || 'Başlangıç',
        hasOwnInstrument: student.instrumentInfo?.hasOwnInstrument || false,
        notes: student.instrumentInfo?.notes || ''
      });
      setIsEditingInstrument(false);
      setIsEvaluatingSkills(Boolean(student.musicSkills));
    }
  }, [student]);

  // Form states for adding sub-records
  const [showAddAssessment, setShowAddAssessment] = useState(false);
  const [newAssessment, setNewAssessment] = useState<Omit<ProgressAssessment, 'id'>>({
    date: new Date().toISOString().split('T')[0],
    earAccuracy: 5,
    rhythmAccuracy: 5,
    vocalPitch: 4,
    notationReading: 4,
    classEngagement: 5,
    teacherComment: ''
  });

  const [showAddExtraWork, setShowAddExtraWork] = useState(false);
  const [extraWorkRepeatWeekly, setExtraWorkRepeatWeekly] = useState(false);
  const [extraWorkRepeatWeeksCount, setExtraWorkRepeatWeeksCount] = useState(4);
  const [newExtraWork, setNewExtraWork] = useState<Omit<ExtraWorkSession, 'id'>>({
    date: new Date().toISOString().split('T')[0],
    time: '16:00',
    durationMinutes: 40,
    topic: '',
    contentNotes: '',
    outcome: '',
    nextGoals: '',
    attachmentName: '',
    attachmentUrl: '',
    attachmentType: ''
  });

  const [showAddMeeting, setShowAddMeeting] = useState(false);
  const [newMeeting, setNewMeeting] = useState<Omit<ParentMeetingRecord, 'id'>>({
    date: new Date().toISOString().split('T')[0],
    time: '14:30',
    person: 'Anne',
    topic: '',
    discussionSummary: '',
    actionDecisions: '',
    sharedWithParent: true
  });

  const [shareSuccessMessage, setShareSuccessMessage] = useState<string | null>(null);

  if (!isOpen || !student) return null;

  // Add Progress Assessment
  const handleSaveAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    const assessment: ProgressAssessment = {
      ...newAssessment,
      id: `pa-${Date.now()}`
    };
    const updated: Student = {
      ...student,
      progressAssessments: [assessment, ...(student.progressAssessments || [])]
    };
    onUpdateStudent(updated);
    setShowAddAssessment(false);
    setNewAssessment({
      date: new Date().toISOString().split('T')[0],
      earAccuracy: 5,
      rhythmAccuracy: 5,
      vocalPitch: 4,
      notationReading: 4,
      classEngagement: 5,
      teacherComment: ''
    });
  };

  // Add Extra Work Session
  const handleSaveExtraWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExtraWork.topic.trim()) return;

    const datesToSave: string[] = [newExtraWork.date];
    if (extraWorkRepeatWeekly && extraWorkRepeatWeeksCount > 1) {
      const [year, month, day] = newExtraWork.date.split('-').map(Number);
      const baseDate = new Date(year, month - 1, day);
      for (let i = 1; i < extraWorkRepeatWeeksCount; i++) {
        const nextDate = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
        const y = nextDate.getFullYear();
        const m = String(nextDate.getMonth() + 1).padStart(2, '0');
        const d = String(nextDate.getDate()).padStart(2, '0');
        datesToSave.push(`${y}-${m}-${d}`);
      }
    }

    const newSessions: ExtraWorkSession[] = datesToSave.map((d, idx) => ({
      ...newExtraWork,
      id: `ews-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
      date: d
    }));

    const updated: Student = {
      ...student,
      extraWorkSessions: [...newSessions, ...(student.extraWorkSessions || [])]
    };
    onUpdateStudent(updated);
    setShowAddExtraWork(false);
    setExtraWorkRepeatWeekly(false);
    setNewExtraWork({
      date: new Date().toISOString().split('T')[0],
      time: '16:00',
      durationMinutes: 40,
      topic: '',
      contentNotes: '',
      outcome: '',
      nextGoals: '',
      attachmentName: '',
      attachmentUrl: '',
      attachmentType: ''
    });
  };

  const handleDeleteExtraWork = (sessionId: string) => {
    const updated: Student = {
      ...student,
      extraWorkSessions: (student.extraWorkSessions || []).filter((s) => s.id !== sessionId)
    };
    onUpdateStudent(updated);
  };

  const handleDeleteMeeting = (meetingId: string) => {
    const updated: Student = {
      ...student,
      parentMeetings: (student.parentMeetings || []).filter((m) => m.id !== meetingId)
    };
    onUpdateStudent(updated);
  };

  // Save Instrument Info inline
  const handleSaveInstrument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    const updated: Student = {
      ...student,
      lessonStatus,
      instrumentInfo: {
        playsInstrument: instrumentForm.playsInstrument,
        instrumentName: instrumentForm.playsInstrument ? instrumentForm.instrumentName.trim() : '',
        instructorName: instrumentForm.playsInstrument ? instrumentForm.instructorName.trim() : '',
        institution: instrumentForm.playsInstrument ? instrumentForm.institution.trim() : '',
        experienceYears: Number(instrumentForm.experienceYears) || 0,
        level: instrumentForm.level || 'Başlangıç',
        hasOwnInstrument: instrumentForm.hasOwnInstrument,
        notes: instrumentForm.notes || '',
        repertoireSongs: student.instrumentInfo.repertoireSongs || []
      }
    };
    onUpdateStudent(updated);
    setIsEditingInstrument(false);
    setShareSuccessMessage('Enstrüman, eğitmen ve ders devam bilgileri başarıyla güncellendi!');
    setTimeout(() => setShareSuccessMessage(null), 3000);
  };

  const handleUpdateRepertoire = (updatedSongs: StudentSongPiece[]) => {
    if (!student) return;
    const updated: Student = {
      ...student,
      instrumentInfo: {
        ...student.instrumentInfo,
        repertoireSongs: updatedSongs
      }
    };
    onUpdateStudent(updated);
  };

  // Remove / clear music skills evaluation
  const executeRemoveSkills = () => {
    if (!student) return;
    const updated: Student = {
      ...student
    };
    delete (updated as any).musicSkills;

    // Reset scoring state to clean defaults
    setSkillsScores({
      solfegeScore: 80,
      rhythmScore: 85,
      pitchDiscriminationScore: 80,
      instrumentScore: student.instrumentInfo?.playsInstrument ? 85 : 75,
      vocalAccuracyScore: 75,
      hasInstrumentKnowledge: Boolean(student.instrumentInfo?.playsInstrument),
      instrumentExperienceYears: student.instrumentInfo?.experienceYears ?? 1,
      instrumentLevel: student.instrumentInfo?.level ?? 'Başlangıç',
      instrumentName: student.instrumentInfo?.instrumentName ?? '',
      evaluationDate: new Date().toISOString().split('T')[0],
      notes: '',
      recommendations: ''
    });

    setIsEvaluatingSkills(false);
    setShowConfirmRemoveSkills(false);
    onUpdateStudent(updated);
    setShareSuccessMessage('Müzik yetenek ve kulak değerlendirmesi başarıyla kaldırıldı.');
    setTimeout(() => setShareSuccessMessage(null), 3500);
  };

  // Save Music Skills
  const handleSaveSkills = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    const updated: Student = {
      ...student,
      lessonStatus,
      instrumentInfo: {
        ...student.instrumentInfo,
        playsInstrument: Boolean(skillsScores.hasInstrumentKnowledge),
        instrumentName: skillsScores.hasInstrumentKnowledge ? (skillsScores.instrumentName || student.instrumentInfo?.instrumentName || '') : '',
        experienceYears: Number(skillsScores.instrumentExperienceYears) || student.instrumentInfo?.experienceYears || 1,
        level: (skillsScores.instrumentLevel as any) || student.instrumentInfo?.level || 'Başlangıç'
      },
      musicSkills: {
        solfegeScore: Number(skillsScores.solfegeScore),
        rhythmScore: Number(skillsScores.rhythmScore),
        pitchDiscriminationScore: Number(skillsScores.pitchDiscriminationScore),
        instrumentScore: Number(skillsScores.instrumentScore),
        vocalAccuracyScore: Number(skillsScores.vocalAccuracyScore),
        singlePitchScore: Number(skillsScores.rhythmScore), // 1. Tek Ses Duyum
        twoPitchScore: Number(skillsScores.pitchDiscriminationScore), // 2. 2 Ses Duyum
        rhythmRepetitionScore: Number(skillsScores.solfegeScore), // 3. Ritm Tekrarı
        melodyRepetitionScore: Number(skillsScores.vocalAccuracyScore), // 4. Ezgi Tekrarı
        hasInstrumentKnowledge: Boolean(skillsScores.hasInstrumentKnowledge),
        evaluationDate: skillsScores.evaluationDate,
        notes: skillsScores.notes,
        recommendations: skillsScores.recommendations
      }
    };
    onUpdateStudent(updated);
    setIsEvaluatingSkills(true);
    setShareSuccessMessage('Müzik yetenek, kulak ve enstrüman bilgisi başarıyla güncellendi!');
    setTimeout(() => setShareSuccessMessage(null), 3500);
  };

  // Add Parent Meeting with Time
  const handleSaveMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeeting.topic.trim()) return;
    const record: ParentMeetingRecord = {
      ...newMeeting,
      id: `pm-${Date.now()}`
    };
    const updated: Student = {
      ...student,
      parentMeetings: [record, ...(student.parentMeetings || [])]
    };
    onUpdateStudent(updated);
    setShowAddMeeting(false);
    setNewMeeting({
      date: new Date().toISOString().split('T')[0],
      time: '14:30',
      person: 'Anne',
      topic: '',
      discussionSummary: '',
      actionDecisions: '',
      sharedWithParent: true
    });
  };

  const getMeetingText = (meeting: ParentMeetingRecord) => {
    const timeStr = meeting.time ? ` Saat: ${meeting.time}` : '';
    return `Sayın Velimiz,\n\nÖğrencimiz ${student.fullName} (${student.grade} - #${student.studentNumber}) ile ilgili ${meeting.date}${timeStr} tarihli Müzik Zümresi veli görüşme tutanağımız aşağıdadır:\n\n📌 Görüşme Konusu: ${meeting.topic}\n📝 Görüşülen: ${meeting.person}\n💬 Değerlendirme & Gözlem: ${meeting.discussionSummary}\n🎯 Kararlaştırılan Kararlar: ${meeting.actionDecisions}\n\nMüzik Öğretmenliği & Sanat Bölümü`;
  };

  const getParentContact = (person: string) => {
    const phone =
      person === 'Baba'
        ? student.parentInfo.fatherPhone
        : student.parentInfo.motherPhone || student.parentInfo.fatherPhone;
    const email =
      person === 'Baba'
        ? student.parentInfo.fatherEmail
        : student.parentInfo.motherEmail || student.parentInfo.fatherEmail;

    const formattedPhone = phone ? phone.replace(/\D/g, '') : '';
    const recipientPhone = formattedPhone.startsWith('0')
      ? `90${formattedPhone.slice(1)}`
      : formattedPhone.startsWith('90')
      ? formattedPhone
      : `90${formattedPhone}`;

    return { phone: recipientPhone, email };
  };

  const handleShareMeetingWhatsAppWeb = (meeting: ParentMeetingRecord) => {
    const text = getMeetingText(meeting);
    const { phone } = getParentContact(meeting.person);
    if (phone && phone.length >= 10) {
      window.open(`https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`, '_blank');
    } else {
      navigator.clipboard.writeText(text);
      setShareSuccessMessage('Telefon numarası bulunamadı, metin panoya kopyalandı!');
      setTimeout(() => setShareSuccessMessage(null), 3000);
    }
  };

  const handleShareMeetingWaDirect = (meeting: ParentMeetingRecord) => {
    const text = getMeetingText(meeting);
    const { phone } = getParentContact(meeting.person);
    if (phone && phone.length >= 10) {
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
    } else {
      navigator.clipboard.writeText(text);
      setShareSuccessMessage('Telefon numarası bulunamadı, metin panoya kopyalandı!');
      setTimeout(() => setShareSuccessMessage(null), 3000);
    }
  };

  const handleShareMeetingEmail = (meeting: ParentMeetingRecord) => {
    const text = getMeetingText(meeting);
    const { email } = getParentContact(meeting.person);
    const subject = `Müzik Dersi Veli Görüşmesi: ${student.fullName} (${meeting.date})`;
    if (email) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    } else {
      navigator.clipboard.writeText(text);
      setShareSuccessMessage('Kayıtlı e-posta bulunamadı, metin panoya kopyalandı!');
      setTimeout(() => setShareSuccessMessage(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header with Student Bio */}
        <div className="p-6 bg-slate-900 text-white relative flex-shrink-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                alt={student.fullName}
                className="w-18 h-18 rounded-xl object-cover border-2 border-slate-700 shadow-md"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 text-blue-400 text-xs font-bold font-mono border border-slate-700">
                    #{student.studentNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700">
                    {student.grade} Sınıfı
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-white tracking-tight mt-1">
                  {student.fullName}
                </h1>
                <p className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
                  {student.instrumentInfo.playsInstrument ? (
                    <span className="text-blue-400 font-medium flex items-center gap-1.5 flex-wrap">
                      <Music className="w-3.5 h-3.5" />
                      <span>{student.instrumentInfo.instrumentName} ({student.instrumentInfo.level || 'Orta'})</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          (student.instrumentInfo.lessonStatus || student.lessonStatus) === 'Devam Ediyor'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : (student.instrumentInfo.lessonStatus || student.lessonStatus) === 'Ara Verdi'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        ● {student.instrumentInfo.lessonStatus || student.lessonStatus || 'Devam Ediyor'}
                      </span>
                    </span>
                  ) : null}
                </p>

                {student.assignedEnsembleIds && student.assignedEnsembleIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] text-slate-400 font-medium">Kulüpleri / Toplulukları:</span>
                    {student.assignedEnsembleIds.map((id) => {
                      const ens = ensembles.find((e) => e.id === id);
                      const fallbackName = id === 'ens-koro' ? 'Okul Korosu'
                        : id === 'ens-orkestra' ? 'Çoksesli Orkestra'
                        : id === 'ens-keman' ? 'Keman Grubu'
                        : id === 'ens-gitar' ? 'Gitar Topluluğu'
                        : id === 'ens-davul' ? 'Ritm & Perküsyon'
                        : id.replace(/^ens-/, '');
                      const name = ens?.name || fallbackName;

                      return (
                        <span
                          key={id}
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 shadow-2xs"
                        >
                          {name}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Actions in header */}
            <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
              {onOpenParentLetter && (
                <button
                  type="button"
                  onClick={() => onOpenParentLetter(student)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-indigo-950/40 cursor-pointer"
                  title="Velisine Özel Antetli Mektup Hazırla & Gönder"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Veli Mektubu</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDirectMessageOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-950/40 cursor-pointer"
                title="Öğrenciye Doğrudan WhatsApp veya SMS Mesajı Gönder"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Öğrenciye Mesaj</span>
              </button>
              <button
                onClick={handleTriggerEdit}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
                title="Tüm Bilgileri Düzenle"
              >
                <Edit className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">Düzenle</span>
              </button>
              <button
                onClick={() => {
                  if (confirm(`${student.fullName} isimli öğrenci kaydını silmek istediğinize emin misiniz?`)) {
                    onDeleteStudent(student.id);
                    onClose();
                  }
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white transition-colors border border-slate-700"
                title="Öğrenciyi Sil"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors border border-slate-700 ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 mt-6 overflow-x-auto no-scrollbar border-b border-slate-800 pb-1">
            {[
              { id: 'instrument', label: 'Enstrüman & Müzik', icon: Music },
              { id: 'skills', label: 'Solfej, Ritm & Enstrüman Puanlama', icon: Sparkles },
              { id: 'parents', label: 'Veli İletişim Bilgileri', icon: User },
              { id: 'meetings', label: 'Veli Görüşmeleri (Saatli)', icon: MessageCircle },
              { id: 'ensembles', label: 'Kulüp Üyelikleri & Devamsızlık Takibi', icon: Users },
              { id: 'progress', label: 'Gelişim Takibi', icon: Award },
              { id: 'extraWork', label: 'Ek Çalışmalar (Etüt)', icon: Clock }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 p-6 overflow-y-auto bg-slate-50 space-y-6">
          {shareSuccessMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              {shareSuccessMessage}
            </div>
          )}

          {/* TAB: Solfej, Ritm & Enstrüman Yetenek Puanlama */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              {!student.musicSkills && !isEvaluatingSkills ? (
                <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center mx-auto">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="text-base font-bold text-slate-800">
                      Müzik Yetenek ve Kulak Değerlendirmesi Henüz Yapılmamış
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Öğrenci kaydı sırasında yetenek değerlendirmesi aktif edilmediği için puanlama ve yetenek haritası oluşturulmamıştır. İstediğiniz zaman değerlendirme başlatıp ritm, solfej, tiz/pes kulağını puanlayabilirsiniz.
                    </p>
                  </div>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsEvaluatingSkills(true)}
                      className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-purple-200 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Yetenek Değerlendirmesini Başlat ve Puanla</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveSkills} className="space-y-6">
                {/* Header overview card */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 uppercase tracking-wide flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Müzik Yetenek ve Kulak Haritası
                      </span>
                      <span className="text-xs text-slate-400 font-medium">5 Boyutlu Değerlendirme</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">
                      Ritm, Solfej, İncelik-Kalınlık (Tiz/Pes) ve İcra Yetkinliği
                    </h3>
                    <p className="text-xs text-slate-500">
                      Öğrencinin işitme yetisi, ritm hafızası, ses ayırt etme ve motor becerilerini puanlayıp resmi Yetenek Haritası çıkartabilirsiniz.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap">
                    <button
                      type="button"
                      onClick={() => setShowTalentMapModal(true)}
                      className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-purple-200 transition-all cursor-pointer"
                    >
                      <Compass className="w-4 h-4" />
                      <span>Yetenek Haritasını Çıkart (A4)</span>
                    </button>

                    {/* Big Average Score Card */}
                    {(() => {
                      const avg = Math.round(
                        (Number(skillsScores.solfegeScore) +
                          Number(skillsScores.rhythmScore) +
                          Number(skillsScores.pitchDiscriminationScore) +
                          Number(skillsScores.instrumentScore) +
                          Number(skillsScores.vocalAccuracyScore)) /
                          5
                      );
                      const badgeColor =
                        avg >= 85
                          ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
                          : avg >= 70
                          ? 'text-blue-600 bg-blue-50 border-blue-200'
                          : avg >= 50
                          ? 'text-amber-600 bg-amber-50 border-amber-200'
                          : 'text-rose-600 bg-rose-50 border-rose-200';

                      return (
                        <div className={`px-4 py-2.5 rounded-xl border flex items-center gap-2.5 shrink-0 ${badgeColor}`}>
                          <Award className="w-7 h-7" />
                          <div>
                            <span className="text-[9px] uppercase font-bold tracking-wider opacity-75 block">
                              Yetenek İndeksi
                            </span>
                            <span className="text-xl font-black">{avg} <span className="text-xs font-normal">/ 100</span></span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* 2-Column Layout: Controls & Live Radar Chart */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: 5 Skill Sliders (7 Cols) */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* 1. Tek Ses Duyum */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                            👂
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">1. Tek Ses Duyum</h4>
                            <span className="text-[10px] text-slate-400">Tek ses frekansı işitme ve ayırt etme duyarlılığı</span>
                          </div>
                        </div>
                        <span className="text-base font-black text-blue-700 font-mono">
                          {skillsScores.rhythmScore} / 100
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={skillsScores.rhythmScore}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, rhythmScore: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                      />
                    </div>

                    {/* 2. 2 Ses Duyum */}
                    <div className="bg-purple-50/40 p-4 rounded-2xl border border-purple-200/80 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                            🎵
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-purple-950">2. 2 Ses Duyum</h4>
                            <span className="text-[10px] text-purple-600/80">İki ses aralığı, armoni ve tiz/pes ayrımı</span>
                          </div>
                        </div>
                        <span className="text-base font-black text-purple-700 font-mono">
                          {skillsScores.pitchDiscriminationScore} / 100
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={skillsScores.pitchDiscriminationScore}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, pitchDiscriminationScore: Number(e.target.value) })
                        }
                        className="w-full accent-purple-600 cursor-pointer h-2 bg-purple-200 rounded-lg"
                      />
                    </div>

                    {/* 3. Ritm Tekrarı */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                            🥁
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">3. Ritm Tekrarı</h4>
                            <span className="text-[10px] text-slate-400">Verilen tartım kalıbını eksiksiz tekrarlama & motor hafıza</span>
                          </div>
                        </div>
                        <span className="text-base font-black text-emerald-700 font-mono">
                          {skillsScores.solfegeScore} / 100
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={skillsScores.solfegeScore}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, solfegeScore: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                      />
                    </div>

                    {/* 4. Ezgi Tekrarı */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                            🎤
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">4. Ezgi Tekrarı</h4>
                            <span className="text-[10px] text-slate-400">Melodi çizgisi belleği, entonasyon ve doğru perdeden söyleme</span>
                          </div>
                        </div>
                        <span className="text-base font-black text-amber-700 font-mono">
                          {skillsScores.vocalAccuracyScore} / 100
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={skillsScores.vocalAccuracyScore}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, vocalAccuracyScore: Number(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 rounded-lg"
                      />
                    </div>

                    {/* 5. Enstrüman Bilgisi & Çalma Düzeyi Notu */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center font-bold">
                            🎻
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">5. Enstrüman Bilgisi & Çalma Düzeyi Notu</h4>
                            <span className="text-[10px] text-slate-400">Çalgı hakimiyeti, tuşe ve icra yetkinliği puanı</span>
                          </div>
                        </div>
                        <span className="text-base font-black text-pink-700 font-mono">
                          {skillsScores.instrumentScore} / 100
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={skillsScores.instrumentScore}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, instrumentScore: Number(e.target.value) })
                        }
                        className="w-full accent-pink-500 cursor-pointer h-2 bg-slate-200 rounded-lg"
                      />
                    </div>

                    {/* Enstrüman Bilgisi Varsa Kaç Yıllık ve Seviyesi Bölümü */}
                    <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                            🎺
                          </span>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">
                              Enstrüman Bilgisi, Deneyim & Seviye Detayı
                            </h4>
                            <p className="text-[10px] text-slate-500">
                              Yetenek haritası karnesinde resmi olarak yer alır
                            </p>
                          </div>
                        </div>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={skillsScores.hasInstrumentKnowledge}
                            onChange={(e) =>
                              setSkillsScores({
                                ...skillsScores,
                                hasInstrumentKnowledge: e.target.checked
                              })
                            }
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-xs font-bold text-slate-700">Enstrüman Bilgisi Var</span>
                        </label>
                      </div>

                      {skillsScores.hasInstrumentKnowledge && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-blue-200/60">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Enstrüman Adı
                            </label>
                            <input
                              type="text"
                              value={skillsScores.instrumentName}
                              onChange={(e) =>
                                setSkillsScores({ ...skillsScores, instrumentName: e.target.value })
                              }
                              placeholder="Örn: Piyano, Keman, Gitar"
                              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Kaç Yıllık Deneyimi Var?
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="20"
                              value={skillsScores.instrumentExperienceYears}
                              onChange={(e) =>
                                setSkillsScores({
                                  ...skillsScores,
                                  instrumentExperienceYears: Number(e.target.value)
                                })
                              }
                              placeholder="Örn: 2 Yıl"
                              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Çalma Seviyesi
                            </label>
                            <select
                              value={skillsScores.instrumentLevel}
                              onChange={(e) =>
                                setSkillsScores({
                                  ...skillsScores,
                                  instrumentLevel: e.target.value
                                })
                              }
                              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-semibold"
                            >
                              <option value="Başlangıç">Başlangıç / Temel</option>
                              <option value="Orta">Orta Seviye</option>
                              <option value="İleri">İleri Düzey</option>
                              <option value="Konservatuvar">Konservatuvar / İleri</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Live Radar Preview + Observations (5 Cols) */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Live SVG Radar Chart */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center">
                      <div className="w-full flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-purple-600" />
                          Çok Eksenli Kulak Radarı
                        </span>
                        <span className="text-[10px] text-purple-600 font-bold bg-purple-50 px-2 py-0.5 rounded">
                          Canlı Önizleme
                        </span>
                      </div>

                      <TalentRadarChart
                        rhythmScore={skillsScores.rhythmScore}
                        pitchDiscriminationScore={skillsScores.pitchDiscriminationScore}
                        solfegeScore={skillsScores.solfegeScore}
                        vocalAccuracyScore={skillsScores.vocalAccuracyScore}
                        instrumentScore={skillsScores.instrumentScore}
                        size={270}
                        showLabels={true}
                      />

                      <button
                        type="button"
                        onClick={() => setShowTalentMapModal(true)}
                        className="mt-3 w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>A4 Yetenek Karnesini Aç & Yazdır</span>
                      </button>
                    </div>

                    {/* Zümre Enstrüman / Kulüp Önerisi */}
                    <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200/80 space-y-1.5">
                      <label className="block text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                        Zümre Enstrüman & Alan Yönlendirmesi
                      </label>
                      <input
                        type="text"
                        value={skillsScores.recommendations}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, recommendations: e.target.value })
                        }
                        placeholder="Örn: Keman, Yan Flüt, Bando, Okul Korosu..."
                        className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-xs bg-white text-emerald-950 font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* Additional Details: Evaluation Date & Notes */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Değerlendirme Tarihi
                      </label>
                      <input
                        type="date"
                        value={skillsScores.evaluationDate}
                        onChange={(e) =>
                          setSkillsScores({ ...skillsScores, evaluationDate: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        İlgili Enstrüman
                      </label>
                      <input
                        type="text"
                        disabled
                        value={
                          student.instrumentInfo.playsInstrument
                            ? `${student.instrumentInfo.instrumentName} (${student.instrumentInfo.lessonStatus || student.lessonStatus || 'Devam Ediyor'})`
                            : 'Enstrüman Kaydı Yok'
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Öğretmen Gözlem ve Gelişim Notu
                    </label>
                    <textarea
                      rows={3}
                      value={skillsScores.notes}
                      onChange={(e) =>
                        setSkillsScores({ ...skillsScores, notes: e.target.value })
                      }
                      placeholder="Örn: Solfej okumasında 2. oktav aralıkları temiz. Tiz-pes ses farklarını anında fark ediyor. Ritmik kalıplarda aksak ölçüler çalışılmalı."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800"
                    />
                  </div>

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    {/* Share with Parent buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          const avg = Math.round(
                            (Number(skillsScores.solfegeScore) +
                              Number(skillsScores.rhythmScore) +
                              Number(skillsScores.pitchDiscriminationScore) +
                              Number(skillsScores.instrumentScore) +
                              Number(skillsScores.vocalAccuracyScore)) /
                              5
                          );
                          const reportText = `Sayın Velimiz,\n\nÖğrencimiz ${student.fullName} (${student.grade} - #${student.studentNumber}) için güncel Müzik Yetenek ve Kulak Haritası Raporu aşağıdadır:\n\n🥁 Ritm Kulağı: ${skillsScores.rhythmScore}/100\n👂 İncelik-Kalınlık (Tiz/Pes) Ayrımı: ${skillsScores.pitchDiscriminationScore}/100\n🎼 Solfej Kulağı: ${skillsScores.solfegeScore}/100\n🎤 Ses Belleği: ${skillsScores.vocalAccuracyScore}/100\n🎻 Enstrüman & Motor: ${skillsScores.instrumentScore}/100\n🏆 Yetenek İndeksi: ${avg}/100\n\n📝 Öğretmen Değerlendirmesi:\n${skillsScores.notes || 'Düzenli pratik ile ilerleme kaydediyor.'}\n\n🎯 Zümre Tavsiyesi: ${skillsScores.recommendations || 'Enstrüman ve koro çalışmalarına devamı önerilir.'}\n\nMüzik Bölümü & Sanat Zümresi`;
                          const parentPhone = student.parentInfo.motherPhone || student.parentInfo.fatherPhone;
                          const formatted = parentPhone ? parentPhone.replace(/\D/g, '') : '';
                          const waNumber = formatted.startsWith('0')
                            ? `90${formatted.slice(1)}`
                            : formatted.startsWith('90')
                            ? formatted
                            : `90${formatted}`;
                          if (waNumber.length >= 10) {
                            window.open(
                              `https://web.whatsapp.com/send?phone=${waNumber}&text=${encodeURIComponent(reportText)}`,
                              '_blank'
                            );
                          } else {
                            window.open(
                              `https://web.whatsapp.com/send?text=${encodeURIComponent(reportText)}`,
                              '_blank'
                            );
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp Web ile Gönder
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const avg = Math.round(
                            (Number(skillsScores.solfegeScore) +
                              Number(skillsScores.rhythmScore) +
                              Number(skillsScores.pitchDiscriminationScore) +
                              Number(skillsScores.instrumentScore) +
                              Number(skillsScores.vocalAccuracyScore)) /
                              5
                          );
                          const reportText = `Sayın Velimiz,\n\nÖğrencimiz ${student.fullName} (${student.grade} - #${student.studentNumber}) için güncel Müzik Yetenek ve Kulak Haritası Raporu aşağıdadır:\n\n🥁 Ritm Kulağı: ${skillsScores.rhythmScore}/100\n👂 İncelik-Kalınlık (Tiz/Pes) Ayrımı: ${skillsScores.pitchDiscriminationScore}/100\n🎼 Solfej Kulağı: ${skillsScores.solfegeScore}/100\n🎤 Ses Belleği: ${skillsScores.vocalAccuracyScore}/100\n🎻 Enstrüman & Motor: ${skillsScores.instrumentScore}/100\n🏆 Yetenek İndeksi: ${avg}/100\n\n📝 Öğretmen Değerlendirmesi:\n${skillsScores.notes || 'Düzenli pratik ile ilerleme kaydediyor.'}\n\n🎯 Zümre Tavsiyesi: ${skillsScores.recommendations || 'Enstrüman ve koro çalışmalarına devamı önerilir.'}\n\nMüzik Bölümü & Sanat Zümresi`;
                          const parentEmail = student.parentInfo.motherEmail || student.parentInfo.fatherEmail;
                          if (parentEmail) {
                            window.location.href = `mailto:${parentEmail}?subject=${encodeURIComponent(
                              `Müzik Yetenek Haritası Raporu: ${student.fullName}`
                            )}&body=${encodeURIComponent(reportText)}`;
                          } else {
                            navigator.clipboard.writeText(reportText);
                            setShareSuccessMessage('E-posta bulunamadı, yetenek raporu panoya kopyalandı!');
                            setTimeout(() => setShareSuccessMessage(null), 3000);
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-blue-600" /> Mail Gönder
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowTalentMapModal(true)}
                        className="px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Compass className="w-3.5 h-3.5 text-purple-600" /> Yetenek Haritası
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {student.musicSkills && (
                        showConfirmRemoveSkills ? (
                          <div className="flex items-center gap-1.5 bg-rose-50 px-2.5 py-1.5 rounded-xl border border-rose-200 shadow-2xs">
                            <span className="text-[11px] font-bold text-rose-800">Silinsin mi?</span>
                            <button
                              type="button"
                              onClick={executeRemoveSkills}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                            >
                              Evet, Kaldır
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowConfirmRemoveSkills(false)}
                              className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Vazgeç
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowConfirmRemoveSkills(true)}
                            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Değerlendirme ve puanlama verisini tamamen kaldır"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Değerlendirmeyi Kaldır</span>
                          </button>
                        )
                      )}
                      {!student.musicSkills && isEvaluatingSkills && (
                        <button
                          type="button"
                          onClick={() => setIsEvaluatingSkills(false)}
                          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      )}
                      <button
                        type="submit"
                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-200 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" /> Puanları Kaydet & Güncelle
                      </button>
                    </div>
                  </div>
                </div>
              </form>
              )}
            </div>
          )}

          {/* TAB 1: Enstrüman & Müziksel Geçmiş */}
          {activeTab === 'instrument' && (
            <div className="space-y-6">
              {isEditingInstrument ? (
                /* INLINE INSTRUMENT EDITING FORM */
                <div className="bg-white p-6 rounded-2xl border border-blue-200 shadow-sm space-y-5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Music className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-800">
                        Enstrüman ve Eğitmen Bilgilerini Düzenle
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingInstrument(false)}
                      className="text-xs text-slate-500 hover:text-slate-800 font-semibold px-2 py-1 rounded-md hover:bg-slate-100 transition-colors"
                    >
                      Vazgeç
                    </button>
                  </div>

                  <form onSubmit={handleSaveInstrument} className="space-y-4">
                    {/* Switch: Öğrenci Enstrüman Çalıyor mu? */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <label className="text-xs font-bold text-slate-800 block">
                          Öğrenci Aktif Enstrüman Çalıyor mu?
                        </label>
                        <span className="text-[11px] text-slate-500">
                          Öğrenci sonradan enstrümana başladıysa aktif edip çaldığı enstrümanı ekleyebilirsiniz.
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={instrumentForm.playsInstrument}
                          onChange={(e) =>
                            setInstrumentForm({
                              ...instrumentForm,
                              playsInstrument: e.target.checked
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>

                    {instrumentForm.playsInstrument ? (
                      <div className="space-y-4">
                        {/* Quick Selection Chips */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Hızlı Enstrüman Seçimi
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {['Piyano', 'Keman', 'Gitar', 'Bateri / Davul', 'Yan Flüt', 'Viyolonsel', 'Bağlama', 'Klarnet', 'Melodika / Orff'].map((inst) => (
                              <button
                                type="button"
                                key={inst}
                                onClick={() => setInstrumentForm({ ...instrumentForm, instrumentName: inst })}
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                                  instrumentForm.instrumentName === inst
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {inst}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Ders Devam Durumu - User requested */}
                          <div className="md:col-span-2 p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl">
                            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                              <span>Ders Devam Durumu *</span>
                              <span className="text-[10px] text-blue-700 font-normal">Kursa/eğitime devamlılık takibi</span>
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              <button
                                type="button"
                                onClick={() => setLessonStatus('Devam Ediyor')}
                                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                                  lessonStatus === 'Devam Ediyor'
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
                                <span>Devam Ediyor</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setLessonStatus('Ara Verdi')}
                                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                                  lessonStatus === 'Ara Verdi'
                                    ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <span className="w-2 h-2 rounded-full bg-amber-200"></span>
                                <span>Ara Verdi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setLessonStatus('Bıraktı')}
                                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                                  lessonStatus === 'Bıraktı'
                                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <span className="w-2 h-2 rounded-full bg-rose-200"></span>
                                <span>Bıraktı</span>
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Enstrüman Adı *
                            </label>
                            <input
                              type="text"
                              required={instrumentForm.playsInstrument}
                              value={instrumentForm.instrumentName}
                              onChange={(e) => setInstrumentForm({ ...instrumentForm, instrumentName: e.target.value })}
                              placeholder="Örn: Keman, Piyano, Gitar..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Dersi Aldığı Eğitmen / Hoca
                            </label>
                            <input
                              type="text"
                              value={instrumentForm.instructorName}
                              onChange={(e) => setInstrumentForm({ ...instrumentForm, instructorName: e.target.value })}
                              placeholder="Örn: Selin Öğretmen, Kurs Eğitmeni..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Kurum / Kurs / Okul
                            </label>
                            <input
                              type="text"
                              value={instrumentForm.institution}
                              onChange={(e) => setInstrumentForm({ ...instrumentForm, institution: e.target.value })}
                              placeholder="Örn: Okul İçi Kulüp, Özel Kurs, Konservatuvar..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Deneyim (Yıl)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={15}
                                value={instrumentForm.experienceYears}
                                onChange={(e) => setInstrumentForm({ ...instrumentForm, experienceYears: Number(e.target.value) })}
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Seviye
                              </label>
                              <select
                                value={instrumentForm.level}
                                onChange={(e) => setInstrumentForm({ ...instrumentForm, level: e.target.value as any })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                              >
                                <option value="Başlangıç">Başlangıç</option>
                                <option value="Orta">Orta Seviye</option>
                                <option value="İleri">İleri Seviye</option>
                                <option value="Konservatuvar">Konservatuvar / Sahne</option>
                              </select>
                            </div>
                          </div>

                          <div className="md:col-span-2">
                            <label className="flex items-center gap-2 cursor-pointer p-3 bg-slate-50 rounded-xl border border-slate-200">
                              <input
                                type="checkbox"
                                checked={instrumentForm.hasOwnInstrument}
                                onChange={(e) => setInstrumentForm({ ...instrumentForm, hasOwnInstrument: e.target.checked })}
                                className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                              />
                              <span className="text-xs font-semibold text-slate-800">
                                Öğrencinin kendine ait enstrümanı var mı? (Kişisel Enstrümanı Mevcut)
                              </span>
                            </label>
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Eğitmen Notları, Metot ve Eserler
                            </label>
                            <textarea
                              rows={2}
                              value={instrumentForm.notes}
                              onChange={(e) => setInstrumentForm({ ...instrumentForm, notes: e.target.value })}
                              placeholder="Örn: Suzuki 1. Kitap, temel parmak pozisyonları, haftada 2 gün pratik..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-500">
                        Enstrüman çalmıyor olarak kaydedilecek. Dilediğiniz zaman yukarıdaki anahtarı açarak enstrüman ekleyebilirsiniz.
                      </div>
                    )}

                    {/* Form Action Buttons */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={handleTriggerEdit}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5 text-slate-500" />
                        <span>Tüm Öğrenci Formunu Aç</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingInstrument(false)}
                          className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Vazgeç
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Enstrüman Bilgisini Kaydet</span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              ) : (
                /* READ-ONLY INSTRUMENT CARD WITH DIRECT EDIT BUTTON */
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Music className="w-4 h-4 text-blue-600" />
                      Enstrüman ve Eğitmen Detayları
                    </h3>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                          student.instrumentInfo.playsInstrument
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {student.instrumentInfo.playsInstrument ? 'Enstrüman Çalıyor' : 'Enstrüman Çalmıyor'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setInstrumentForm({
                            playsInstrument: student.instrumentInfo.playsInstrument || false,
                            instrumentName: student.instrumentInfo.instrumentName || '',
                            instructorName: student.instrumentInfo.instructorName || '',
                            institution: student.instrumentInfo.institution || '',
                            experienceYears: student.instrumentInfo.experienceYears || 1,
                            level: student.instrumentInfo.level || 'Başlangıç',
                            hasOwnInstrument: student.instrumentInfo.hasOwnInstrument || false,
                            notes: student.instrumentInfo.notes || ''
                          });
                          setIsEditingInstrument(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Enstrüman bilgilerini düzenle veya sonradan enstrüman ekle"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Düzenle / Değiştir</span>
                      </button>
                    </div>
                  </div>

                  {student.instrumentInfo.playsInstrument ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Ders Devam Durumu Göstergesi */}
                      <div className="md:col-span-2 p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Ders / Kurs Devam Durumu:</span>
                        {(() => {
                          const status = student.lessonStatus || 'Devam Ediyor';
                          if (status === 'Devam Ediyor') {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                Kursa / Derse Aktif Devam Ediyor
                              </span>
                            );
                          } else if (status === 'Ara Verdi') {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                Geçici Olarak Ara Verdi
                              </span>
                            );
                          } else {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                                Kursu / Dersi Bıraktı
                              </span>
                            );
                          }
                        })()}
                      </div>

                      <div className="p-4 bg-blue-50/50 rounded-lg border border-blue-100 space-y-1">
                        <span className="text-xs text-blue-700 font-semibold">Çaldığı Enstrüman</span>
                        <p className="text-base font-bold text-blue-950">
                          {student.instrumentInfo.instrumentName}
                        </p>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                        <span className="text-xs text-slate-500 font-semibold">Ders Aldığı Hoca / Eğitmen</span>
                        <p className="text-base font-bold text-slate-800">
                          {student.instrumentInfo.instructorName || 'Belirtilmedi'}
                        </p>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                        <span className="text-xs text-slate-500 font-semibold">Kurum / Kurs / Konservatuvar</span>
                        <p className="text-sm font-semibold text-slate-800">
                          {student.instrumentInfo.institution || 'Özel Ders / Okul'}
                        </p>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                        <span className="text-xs text-slate-500 font-semibold">Deneyim & Seviye</span>
                        <p className="text-sm font-semibold text-slate-800">
                          {student.instrumentInfo.experienceYears ? `${student.instrumentInfo.experienceYears} Yıl` : '1 Yıl'} • {student.instrumentInfo.level || 'Orta Seviye'}
                        </p>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1 md:col-span-2">
                        <span className="text-xs text-slate-500 font-semibold">Kendi Enstrümanı Var mı?</span>
                        <p className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                          {student.instrumentInfo.hasOwnInstrument ? (
                            <span className="text-emerald-600 flex items-center gap-1 font-bold">
                              <CheckCircle className="w-4 h-4" /> Evet, kişisel enstrümanı mevcut
                            </span>
                          ) : (
                            <span className="text-amber-700">Hayır, okul müzik odası enstrümanlarını kullanıyor</span>
                          )}
                        </p>
                      </div>

                      {student.instrumentInfo.notes && (
                        <div className="p-4 bg-blue-50/60 rounded-lg border border-blue-100 md:col-span-2 space-y-1">
                          <span className="text-xs text-blue-800 font-bold">Eğitmen Notları & Metot</span>
                          <p className="text-xs text-blue-950 leading-relaxed">
                            {student.instrumentInfo.notes}
                          </p>
                        </div>
                      )}

                      {/* Çalabildiği Şarkılar, Eserler ve Nota Dosyaları (PDF, PNG, JPEG, Canlı Kamera) */}
                      <div className="md:col-span-2 pt-3 border-t border-slate-200">
                        <StudentRepertoireSection
                          songs={student.instrumentInfo.repertoireSongs || []}
                          instrumentName={student.instrumentInfo.instrumentName}
                          onChange={handleUpdateRepertoire}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-3">
                      <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                        <Music className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">Öğrenci henüz aktif bir enstrüman çalmıyor olarak kayıtlı.</p>
                        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                          Enstrüman bilgilerini güncellemek veya eklemek için sağ üstteki "Düzenle / Değiştir" butonunu kullanabilirsiniz.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Veli ve Öğrenci İletişim Bilgileri */}
          {activeTab === 'parents' && (
            <div className="space-y-6">
              {/* Öğrenci Kendi Doğrudan İletişim Kartı */}
              <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span>Öğrenci Kendi İletişim Numarası</span>
                        <span className="text-[10px] text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md font-bold">
                          Doğrudan Hat (Öğrenciye Mesaj)
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Prova, konser, ders hazırlığı ve ödev hatırlatması için öğrenciye doğrudan mesaj gönderebilirsiniz.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsDirectMessageOpen(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Öğrenciye Mesaj Gönder</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-400 font-medium">Kayıtlı Öğrenci Cep Numarası</span>
                    <p className="text-base font-bold text-slate-900 font-mono tracking-wide">
                      {student.studentPhone || 'Henüz telefon numarası girilmedi'}
                    </p>
                    {student.studentEmail && (
                      <p className="text-xs text-slate-500">
                        Öğrenci E-Postası: <span className="font-semibold text-slate-700">{student.studentEmail}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    {student.studentPhone ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsDirectMessageOpen(true)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Mesajı
                        </button>
                        <a
                          href={`tel:${student.studentPhone}`}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" /> Ara
                        </a>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsDirectMessageOpen(true)}
                        className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> + Öğrenci Numarası Ekle & Mesaj At
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Anne Bilgileri Kartı */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-pink-50 text-pink-600">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">Anne İletişim Bilgileri</h4>
                        <p className="text-[11px] text-slate-400">{student.parentInfo.motherJob || 'Veli'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <span className="text-xs text-slate-400 font-medium">Adı Soyadı</span>
                      <p className="text-sm font-bold text-slate-800">
                        {student.parentInfo.motherName || 'Kayıtlı değil'}
                      </p>
                    </div>

                    <div>
                      <span className="text-xs text-slate-400 font-medium">Telefon Numarası</span>
                      <p className="text-sm font-bold text-slate-800 font-mono">
                        {student.parentInfo.motherPhone || 'Girilmedi'}
                      </p>
                    </div>

                    <div>
                      <span className="text-xs text-slate-400 font-medium">E-Posta Adresi</span>
                      <p className="text-xs font-semibold text-slate-700">
                        {student.parentInfo.motherEmail || 'Girilmedi'}
                      </p>
                    </div>

                    {/* Quick Contact Buttons */}
                    <div className="pt-2 flex flex-wrap gap-2">
                      {student.parentInfo.motherPhone && (
                        <>
                          <a
                            href={`https://wa.me/${student.parentInfo.motherPhone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                          <a
                            href={`tel:${student.parentInfo.motherPhone}`}
                            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" /> Ara
                          </a>
                        </>
                      )}
                      {student.parentInfo.motherEmail && (
                        <a
                          href={`mailto:${student.parentInfo.motherEmail}`}
                          className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" /> E-Posta
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Baba Bilgileri Kartı */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">Baba İletişim Bilgileri</h4>
                        <p className="text-[11px] text-slate-400">{student.parentInfo.fatherJob || 'Veli'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <span className="text-xs text-slate-400 font-medium">Adı Soyadı</span>
                      <p className="text-sm font-bold text-slate-800">
                        {student.parentInfo.fatherName || 'Kayıtlı değil'}
                      </p>
                    </div>

                    <div>
                      <span className="text-xs text-slate-400 font-medium">Telefon Numarası</span>
                      <p className="text-sm font-bold text-slate-800 font-mono">
                        {student.parentInfo.fatherPhone || 'Girilmedi'}
                      </p>
                    </div>

                    <div>
                      <span className="text-xs text-slate-400 font-medium">E-Posta Adresi</span>
                      <p className="text-xs font-semibold text-slate-700">
                        {student.parentInfo.fatherEmail || 'Girilmedi'}
                      </p>
                    </div>

                    {/* Quick Contact Buttons */}
                    <div className="pt-2 flex flex-wrap gap-2">
                      {student.parentInfo.fatherPhone && (
                        <>
                          <a
                            href={`https://wa.me/${student.parentInfo.fatherPhone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                          <a
                            href={`tel:${student.parentInfo.fatherPhone}`}
                            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" /> Ara
                          </a>
                        </>
                      )}
                      {student.parentInfo.fatherEmail && (
                        <a
                          href={`mailto:${student.parentInfo.fatherEmail}`}
                          className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" /> E-Posta
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Acil Durum / Veli Notu */}
              {student.parentInfo.emergencyNote && (
                <div className="p-4 bg-slate-100 rounded-xl border border-slate-200 text-xs text-slate-800 space-y-1">
                  <span className="font-bold">Özel Veli Notu / Servis & Ulaşım:</span>
                  <p>{student.parentInfo.emergencyNote}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Gelişim Takibi & Kriter Değerlendirmeleri */}
          {activeTab === 'progress' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Müziksel Yetenek & Gelişim Kayıtları</h3>
                  <p className="text-xs text-slate-400">Kulak, ritm, vokal, nota ve katılım değerlendirmesi</p>
                </div>
                <button
                  onClick={() => setShowAddAssessment(!showAddAssessment)}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Yeni Değerlendirme Ekle
                </button>
              </div>

              {/* Add Assessment Form */}
              {showAddAssessment && (
                <form
                  onSubmit={handleSaveAssessment}
                  className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-in slide-in-from-top-2"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Yeni Gelişim Puanlaması Formu
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tarih</label>
                      <input
                        type="date"
                        value={newAssessment.date}
                        onChange={(e) => setNewAssessment({ ...newAssessment, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        required
                      />
                    </div>

                    {[
                      { key: 'earAccuracy', label: 'Müzik Kulağı / İşitme (1-5)' },
                      { key: 'rhythmAccuracy', label: 'Ritm Duygusu & Eşlik (1-5)' },
                      { key: 'vocalPitch', label: 'Vokal / Ses Tınısı (1-5)' },
                      { key: 'notationReading', label: 'Nota & Dizek Okuma (1-5)' },
                      { key: 'classEngagement', label: 'Derse Katılım & Disiplin (1-5)' }
                    ].map((crit) => (
                      <div key={crit.key}>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">{crit.label}</label>
                        <select
                          value={(newAssessment as unknown as Record<string, number>)[crit.key]}
                          onChange={(e) =>
                            setNewAssessment({
                              ...newAssessment,
                              [crit.key]: Number(e.target.value)
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                        >
                          <option value={5}>⭐⭐⭐⭐⭐ (5 - Üstün Yetenek)</option>
                          <option value={4}>⭐⭐⭐⭐ (4 - Çok İyi)</option>
                          <option value={3}>⭐⭐⭐ (3 - Gelişiyor / Orta)</option>
                          <option value={2}>⭐⭐ (2 - Destek Gerekli)</option>
                          <option value={1}>⭐ (1 - Başlangıç)</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Öğretmen Gözlem Notu & Tavsiyeler
                    </label>
                    <textarea
                      rows={2}
                      value={newAssessment.teacherComment}
                      onChange={(e) => setNewAssessment({ ...newAssessment, teacherComment: e.target.value })}
                      placeholder="Örn: 2. keman partisyonunu çok temiz seslendirdi, evde ritmik metronom çalışmalarına devam edilmeli."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAssessment(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Kaydet
                    </button>
                  </div>
                </form>
              )}

              {/* Assessment Records List */}
              <div className="space-y-3">
                {student.progressAssessments && student.progressAssessments.length > 0 ? (
                  student.progressAssessments.map((pa) => (
                    <div
                      key={pa.id}
                      className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-600" />
                          Değerlendirme Tarihi: {pa.date}
                        </span>
                        <div className="flex items-center gap-1">
                          <Award className="w-4 h-4 text-blue-600" />
                          <span className="font-bold text-sm text-slate-800">
                            {(
                              (pa.earAccuracy +
                                pa.rhythmAccuracy +
                                pa.vocalPitch +
                                pa.notationReading +
                                pa.classEngagement) /
                              5
                            ).toFixed(1)}
                          </span>
                          <span className="text-xs text-slate-400">/5</span>
                        </div>
                      </div>

                      {/* Criteria Scores Bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                        <div className="p-2 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block font-medium">Müzik Kulağı</span>
                          <span className="font-bold text-slate-800 text-sm">{pa.earAccuracy}/5</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block font-medium">Ritm Duygusu</span>
                          <span className="font-bold text-slate-800 text-sm">{pa.rhythmAccuracy}/5</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block font-medium">Vokal / Ses</span>
                          <span className="font-bold text-slate-800 text-sm">{pa.vocalPitch}/5</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block font-medium">Nota Okuma</span>
                          <span className="font-bold text-slate-800 text-sm">{pa.notationReading}/5</span>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg col-span-2 sm:col-span-1">
                          <span className="text-[10px] text-slate-400 block font-medium">Katılım</span>
                          <span className="font-bold text-slate-800 text-sm">{pa.classEngagement}/5</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 bg-blue-50/50 p-3 rounded-lg border border-blue-100 leading-relaxed">
                        <span className="font-semibold text-blue-900">Öğretmen Notu: </span>
                        {pa.teacherComment}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center bg-white rounded-xl border border-dashed border-slate-300 text-slate-400 text-xs">
                    Henüz kayıtlı gelişim değerlendirmesi bulunmuyor.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Ek Çalışmalar (Etüt & Bireysel Çalışma) */}
          {activeTab === 'extraWork' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Bireysel Ek Çalışmalar & Etüt Kayıtları</h3>
                  <p className="text-xs text-slate-400">Yapılan çalışma tarihi, saati, konusu ve içerik notları</p>
                </div>
                <button
                  onClick={() => setShowAddExtraWork(!showAddExtraWork)}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Yeni Ek Çalışma Ekle
                </button>
              </div>

              {/* Add Extra Work Form */}
              {showAddExtraWork && (
                <form
                  onSubmit={handleSaveExtraWork}
                  className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-in slide-in-from-top-2"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Öğrenciyle Yapılan Ek Çalışma / Etüt Formu
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Başlangıç Tarihi</label>
                      <input
                        type="date"
                        value={newExtraWork.date}
                        onChange={(e) => setNewExtraWork({ ...newExtraWork, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Saat</label>
                      <input
                        type="text"
                        placeholder="Örn: 15:45"
                        value={newExtraWork.time}
                        onChange={(e) => setNewExtraWork({ ...newExtraWork, time: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Süre (Dakika)</label>
                      <input
                        type="number"
                        min="10"
                        max="180"
                        value={newExtraWork.durationMinutes}
                        onChange={(e) =>
                          setNewExtraWork({ ...newExtraWork, durationMinutes: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Hızlı Saat Şablonları:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setNewExtraWork((prev) => ({ ...prev, time: '12:30', durationMinutes: 35 }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          newExtraWork.time === '12:30'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        🍱 Öğle Arası Etüdü (12:30)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewExtraWork((prev) => ({ ...prev, time: '15:30', durationMinutes: 40 }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          newExtraWork.time === '15:30'
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
                        }`}
                      >
                        🔔 Okul Çıkışı 1 (15:30)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewExtraWork((prev) => ({ ...prev, time: '16:15', durationMinutes: 40 }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          newExtraWork.time === '16:15'
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
                        }`}
                      >
                        🔔 Okul Çıkışı 2 (16:15)
                      </button>
                    </div>
                  </div>

                  {/* Weekly Recurrence Checkbox */}
                  <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={extraWorkRepeatWeekly}
                          onChange={(e) => setExtraWorkRepeatWeekly(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                        />
                        <span className="text-xs font-bold text-blue-900">
                          🔁 Her Hafta Aynı Gün ve Saatte Yinele (Haftalık Düzenli Etüt)
                        </span>
                      </div>
                      <span className="text-[10px] text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200 font-semibold">
                        Düzenli Etüt
                      </span>
                    </label>

                    {extraWorkRepeatWeekly && (
                      <div className="flex items-center gap-2 pl-6 pt-1 animate-in fade-in">
                        <span className="text-xs text-blue-800 font-medium">Tekrar Sayısı:</span>
                        <div className="flex items-center gap-1.5">
                          {[4, 8, 12, 16].map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => setExtraWorkRepeatWeeksCount(w)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                extraWorkRepeatWeeksCount === w
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                  : 'bg-white hover:bg-blue-100 text-blue-800 border-blue-200'
                              }`}
                            >
                              {w} Hafta ({w} Oturum)
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Çalışma Konusu / Eser Adı
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 23 Nisan Solo Keman Partisyonu & Pozisyon Geçişleri"
                      value={newExtraWork.topic}
                      onChange={(e) => setNewExtraWork({ ...newExtraWork, topic: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Yapılan Çalışmanın İçeriği & Egzersizler
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Örn: Re majör dizisinde 3. pozisyon parmak açmaları ve arşe dağılımı çalışıldı."
                      value={newExtraWork.contentNotes}
                      onChange={(e) => setNewExtraWork({ ...newExtraWork, contentNotes: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Kavrama Durumu / Sonuç
                      </label>
                      <input
                        type="text"
                        placeholder="Örn: Partisyonu ezbere hatasız çaldı."
                        value={newExtraWork.outcome}
                        onChange={(e) => setNewExtraWork({ ...newExtraWork, outcome: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Bir Sonraki Hedef / Ev Ödevi
                      </label>
                      <input
                        type="text"
                        placeholder="Örn: Metronom 100 ile günlük 20 dk tekrar."
                        value={newExtraWork.nextGoals}
                        onChange={(e) => setNewExtraWork({ ...newExtraWork, nextGoals: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  {/* Attachment upload for PDF / image / sheet music */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Çalışma / Katılım Belgesi / Nota PDF'i Ekle (Opsiyonel)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer transition-colors shadow-2xs">
                        <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                        <span>PDF veya Görsel Yükle</span>
                        <input
                          type="file"
                          accept=".pdf,image/*,.doc,.docx"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                setNewExtraWork({
                                  ...newExtraWork,
                                  attachmentName: file.name,
                                  attachmentUrl: reader.result as string,
                                  attachmentType: file.type.includes('pdf') ? 'pdf' : 'image'
                                });
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      {newExtraWork.attachmentName && (
                        <span className="text-xs text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="font-semibold truncate max-w-xs">{newExtraWork.attachmentName}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setNewExtraWork({
                                ...newExtraWork,
                                attachmentName: '',
                                attachmentUrl: '',
                                attachmentType: ''
                              })
                            }
                            className="ml-1 text-slate-400 hover:text-rose-600 font-bold"
                          >
                            ✕
                          </button>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddExtraWork(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Ek Çalışmayı Kaydet
                    </button>
                  </div>
                </form>
              )}

              {/* Extra Work History List */}
              <div className="space-y-3">
                {student.extraWorkSessions && student.extraWorkSessions.length > 0 ? (
                  student.extraWorkSessions.map((session) => (
                    <div
                      key={session.id}
                      className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                            <Clock className="w-4 h-4" />
                          </span>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">{session.topic}</h4>
                            <p className="text-[11px] text-slate-400">
                              {session.date} • {session.time || '16:00'} ({session.durationMinutes} Dakika)
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteExtraWork(session.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Bu ek çalışma kaydını sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-xs text-slate-700 space-y-2">
                        <p>
                          <span className="font-semibold text-slate-900">İçerik: </span>
                          {session.contentNotes}
                        </p>
                        {session.outcome && (
                          <p className="text-emerald-800 bg-emerald-50/70 p-2 rounded-lg">
                            <span className="font-semibold">Sonuç: </span>
                            {session.outcome}
                          </p>
                        )}
                        {session.nextGoals && (
                          <p className="text-blue-900 bg-blue-50/70 p-2 rounded-lg">
                            <span className="font-semibold">Sonraki Adım: </span>
                            {session.nextGoals}
                          </p>
                        )}
                        {session.attachmentUrl && (
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                              <Paperclip className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="font-semibold truncate max-w-xs">{session.attachmentName || 'Ekli Belge / PDF'}</span>
                            </div>
                            <a
                              href={session.attachmentUrl}
                              download={session.attachmentName || 'ek-calisma-belgesi'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                            >
                              <Download className="w-3 h-3" /> İndir / Görüntüle
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center bg-white rounded-xl border border-dashed border-slate-300 text-slate-400 text-xs">
                    Henüz yapılmış ek çalışma kaydı bulunmuyor.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Veli Görüşmeleri Kayıtları & Paylaşma */}
          {activeTab === 'meetings' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Veli Görüşme Tutanakları & Paylaşım</h3>
                  <p className="text-xs text-slate-400">
                    Görüşülen veli, konu, alınan kararlar ve tek tıkla veliye WhatsApp ile gönderme
                  </p>
                </div>
                <button
                  onClick={() => setShowAddMeeting(!showAddMeeting)}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Yeni Görüşme Kaydet
                </button>
              </div>

              {/* Add Meeting Form */}
              {showAddMeeting && (
                <form
                  onSubmit={handleSaveMeeting}
                  className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-in slide-in-from-top-2"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Yeni Veli Görüşmesi Kaydı
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Görüşme Tarihi</label>
                      <input
                        type="date"
                        value={newMeeting.date}
                        onChange={(e) => setNewMeeting({ ...newMeeting, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Görüşme Saati</label>
                      <input
                        type="time"
                        value={newMeeting.time || '14:30'}
                        onChange={(e) => setNewMeeting({ ...newMeeting, time: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Görüşülen Kişi</label>
                      <select
                        value={newMeeting.person}
                        onChange={(e) =>
                          setNewMeeting({
                            ...newMeeting,
                            person: e.target.value as 'Anne' | 'Baba' | 'Her İkisi' | 'Veli'
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                      >
                        <option value="Anne">Anne ({student.parentInfo.motherName})</option>
                        <option value="Baba">Baba ({student.parentInfo.fatherName})</option>
                        <option value="Her İkisi">Anne ve Baba Birlikte</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Görüşme Konusu</label>
                    <input
                      type="text"
                      placeholder="Örn: 23 Nisan Konseri Solo Rolü ve Evde Enstrüman Çalışma Rutini"
                      value={newMeeting.topic}
                      onChange={(e) => setNewMeeting({ ...newMeeting, topic: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Görüşme Özeti & Değerlendirmeler
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Örn: Velimize öğrencimizin müzik kulağındaki ilerleme aktarıldı, haftalık çalışma çizelgesi paylaşıldı."
                      value={newMeeting.discussionSummary}
                      onChange={(e) => setNewMeeting({ ...newMeeting, discussionSummary: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Alınan Kararlar & Takip
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Çarşamba koro provalarına düzenli devam edilecek."
                      value={newMeeting.actionDecisions}
                      onChange={(e) => setNewMeeting({ ...newMeeting, actionDecisions: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddMeeting(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Görüşmeyi Kaydet
                    </button>
                  </div>
                </form>
              )}

              {/* Meeting Records List */}
              <div className="space-y-4">
                {student.parentMeetings && student.parentMeetings.length > 0 ? (
                  student.parentMeetings.map((meeting) => (
                    <div
                      key={meeting.id}
                      className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-100">
                              {meeting.person} ile Görüşüldü
                            </span>
                            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-blue-600" /> {meeting.date}
                            </span>
                            {meeting.time && (
                              <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-blue-600" /> {meeting.time}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 mt-1">{meeting.topic}</h4>
                        </div>

                        {/* Share action buttons */}
                        <div className="flex items-center gap-1.5 flex-wrap self-start sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleShareMeetingWhatsAppWeb(meeting)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
                            title="WhatsApp Web ile Gönder"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Web
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareMeetingWaDirect(meeting)}
                            className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                            title="WhatsApp Mobil (wa.me)"
                          >
                            wa.me
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareMeetingEmail(meeting)}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1 transition-colors"
                            title="Veliye E-Posta Gönder"
                          >
                            <Mail className="w-3.5 h-3.5" /> Mail
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMeeting(meeting.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Bu veli görüşme kaydını sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs space-y-2 text-slate-700">
                        <p className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <span className="font-semibold text-slate-900 block mb-0.5">Görüşme Detayı:</span>
                          {meeting.discussionSummary}
                        </p>
                        <p className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-100 text-emerald-950">
                          <span className="font-semibold text-emerald-900 block mb-0.5">Alınan Kararlar & Takip:</span>
                          {meeting.actionDecisions}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center bg-white rounded-xl border border-dashed border-slate-300 text-slate-400 text-xs">
                    Henüz kayıtlı veli görüşmesi bulunmuyor.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: Topluluk & Kulüp Üyelikleri ve Devamsızlık Takibi */}
          {activeTab === 'ensembles' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    Öğrenci Kulüp Üyelikleri ve Devamsızlık Takibi
                  </h3>
                  <p className="text-xs text-slate-400">
                    Öğrencinin kayıtlı olduğu kulüplerdeki tüm yoklama kayıtlarını, katılım ve devamsızlık durumlarını buradan inceleyebilirsiniz.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-xl text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 shrink-0">
                  {student.assignedEnsembleIds?.length || 0} Aktif Kulüp Üyeliği
                </span>
              </div>

              {/* Ensemble Assignment & Attendance List */}
              <div className="space-y-4">
                {ensembles.map((ens) => {
                  const isAssigned =
                    student.assignedEnsembleIds?.includes(ens.id) ||
                    ens.studentIds?.includes(student.id);
                  const role = ens.studentRoles?.[student.id] || 'Topluluk Üyesi';

                  // Calculate this student's attendance stats in this ensemble
                  const history = ens.attendanceHistory || [];
                  let attendedCount = 0;
                  let absentCount = 0;
                  let excusedCount = 0;

                  const studentRecords = history.map((att) => {
                    const status = att.records[student.id] || 'bilinmiyor';
                    if (status === 'geldi' || status === 'gec') attendedCount++;
                    else if (status === 'gelmedi') absentCount++;
                    else if (status === 'izinli' || status === 'raporlu') excusedCount++;
                    return {
                      id: att.id,
                      date: att.date,
                      topic: att.topic,
                      status,
                      note: att.notes?.[student.id] || att.generalNote
                    };
                  });

                  const totalSessions = history.length;
                  const rate = totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : 100;

                  const handleToggleEnsemble = () => {
                    const currentAssigned = student.assignedEnsembleIds || [];
                    const updated = isAssigned
                      ? currentAssigned.filter((id) => id !== ens.id)
                      : [...currentAssigned, ens.id];

                    onUpdateStudent({
                      ...student,
                      assignedEnsembleIds: updated
                    });
                    setShareSuccessMessage(
                      isAssigned
                        ? `Öğrenci "${ens.name}" topluluğundan çıkarıldı.`
                        : `Öğrenci "${ens.name}" topluluğuna atandı!`
                    );
                    setTimeout(() => setShareSuccessMessage(null), 3000);
                  };

                  // Send parent WhatsApp attendance report for this ensemble
                  const handleSendParentEnsembleAttendanceWa = () => {
                    const phone = student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || '';
                    const cleanPhone = phone.replace(/[^0-9]/g, '');
                    const message = `Sayın Velimiz, ${student.fullName} isimli öğrencimizin ${ens.name} kulübü/topluluğu katılım durumu:\n` +
                      `• Toplam Yapılan Prova: ${totalSessions}\n` +
                      `• Katıldığı: ${attendedCount}\n` +
                      `• Devamsızlık (Katılmadığı): ${absentCount}\n` +
                      (excusedCount > 0 ? `• İzinli/Raporlu: ${excusedCount}\n` : '') +
                      `• Devam Oranı: %${rate}\n\n` +
                      `Bilgilerinize sunarız. - Müzik Zümre Başkanlığı`;

                    const url = cleanPhone
                      ? `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`
                      : `https://web.whatsapp.com/send?text=${encodeURIComponent(message)}`;
                    window.open(url, '_blank', 'noopener,noreferrer');
                  };

                  return (
                    <div
                      key={ens.id}
                      className={`p-5 rounded-2xl border transition-all space-y-3 ${
                        isAssigned
                          ? 'bg-white border-blue-200 shadow-2xs'
                          : 'bg-slate-50/70 border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start sm:items-center gap-3">
                          <button
                            type="button"
                            onClick={handleToggleEnsemble}
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 transition-colors ${
                              isAssigned
                                ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                                : 'border-slate-300 bg-white hover:border-blue-400 text-transparent'
                            }`}
                            title={isAssigned ? 'Atamayı Kaldır' : 'Öğrenciyi Bu Topluluğa Ata'}
                          >
                            <CheckCircle className="w-4 h-4 fill-current" />
                          </button>

                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white uppercase tracking-wider">
                                {ens.type}
                              </span>
                              <h4 className="text-sm font-bold text-slate-800">{ens.name}</h4>
                              {isAssigned && (
                                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                  Rol: {role}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-3">
                              <span>📅 {ens.rehearsalDay} • ⏰ {ens.rehearsalTime}</span>
                              <span>📍 {ens.location}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          {isAssigned && (
                            <button
                              type="button"
                              onClick={handleSendParentEnsembleAttendanceWa}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 transition-colors"
                              title="Veliye Kulüp Yoklama Raporu Gönder"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="hidden sm:inline">Veliye WhatsApp Bildir</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleToggleEnsemble}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              isAssigned
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                            }`}
                          >
                            {isAssigned ? 'Kulüpten Çıkar' : 'Kulübe Ekle'}
                          </button>
                        </div>
                      </div>

                      {/* Attendance Breakdown for Assigned Ensemble */}
                      {isAssigned && (
                        <div className="pt-3 border-t border-slate-100 space-y-3">
                          {/* Metrics Strip */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                              <span className="text-[10px] text-slate-400 font-semibold block">Toplam Prova</span>
                              <span className="text-xs font-bold text-slate-800">{totalSessions} Gün</span>
                            </div>

                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                              <span className="text-[10px] text-emerald-600 font-semibold block">Katıldı</span>
                              <span className="text-xs font-extrabold text-emerald-700">{attendedCount} Ders</span>
                            </div>

                            <div className={`p-2.5 rounded-xl border text-center ${
                              absentCount > 0 ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}>
                              <span className="text-[10px] font-semibold block opacity-80">Devamsızlık</span>
                              <span className="text-xs font-extrabold">{absentCount} Prova</span>
                            </div>

                            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
                              <span className="text-[10px] text-blue-600 font-semibold block">Devam Oranı</span>
                              <span className="text-xs font-extrabold text-blue-800">%{rate}</span>
                            </div>
                          </div>

                          {/* Chronological Rehearsal & Absence Records List */}
                          {studentRecords.length > 0 ? (
                            <div className="space-y-1.5">
                              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                                Prova & Ders Yoklama Kayıtları
                              </span>
                              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
                                {studentRecords.map((rec) => {
                                  const isAbsent = rec.status === 'gelmedi';
                                  const isPresent = rec.status === 'geldi' || rec.status === 'gec';
                                  const isExcused = rec.status === 'izinli' || rec.status === 'raporlu';

                                  return (
                                    <div
                                      key={rec.id}
                                      className="p-2.5 flex items-center justify-between gap-2 text-xs"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-slate-500 font-semibold">{rec.date}</span>
                                        <span className="text-slate-700 font-medium">{rec.topic}</span>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        {isPresent && (
                                          <span className="px-2 py-0.5 rounded-md font-bold text-[11px] bg-emerald-100 text-emerald-800">
                                            ✓ Katıldı
                                          </span>
                                        )}
                                        {isAbsent && (
                                          <span className="px-2 py-0.5 rounded-md font-bold text-[11px] bg-rose-100 text-rose-800 border border-rose-200">
                                            ✗ Devamsız (Gelmedi)
                                          </span>
                                        )}
                                        {isExcused && (
                                          <span className="px-2 py-0.5 rounded-md font-bold text-[11px] bg-amber-100 text-amber-800">
                                            İzinli / Raporlu
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic">
                              Bu topluluk için henüz girilmiş bir ders yoklaması bulunmamaktadır.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {showTalentMapModal && (
        <TalentMapModal
          student={student}
          isOpen={showTalentMapModal}
          onClose={() => setShowTalentMapModal(false)}
        />
      )}

      {isDirectMessageOpen && (
        <DirectMessageModal
          student={student}
          isOpen={isDirectMessageOpen}
          onClose={() => setIsDirectMessageOpen(false)}
          onUpdateStudentPhone={handleUpdateStudentPhone}
        />
      )}
    </div>
  );
};
