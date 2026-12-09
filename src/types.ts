export type GradeLevel =
  | 'Okul Öncesi - A'
  | 'Okul Öncesi - B'
  | 'Okul Öncesi - C'
  | 'Okul Öncesi - D'
  | 'Okul Öncesi - E'
  | '1-A' | '1-B' | '1-C' | '1-D' | '1-E'
  | '2-A' | '2-B' | '2-C' | '2-D' | '2-E'
  | '3-A' | '3-B' | '3-C' | '3-D' | '3-E'
  | '4-A' | '4-B' | '4-C' | '4-D' | '4-E'
  | '5-A' | '5-B' | '5-C' | '5-D' | '5-E'
  | '6-A' | '6-B' | '6-C' | '6-D' | '6-E'
  | '7-A' | '7-B' | '7-C' | '7-D' | '7-E'
  | '8-A' | '8-B' | '8-C' | '8-D' | '8-E'
  | 'Lise 9' | 'Lise 10' | 'Lise 11' | 'Lise 12';

export type LessonStatus = 'Devam Ediyor' | 'Ara Verdi' | 'Bıraktı';

export interface StudentSongPiece {
  id: string;
  title: string; // Şarkı / Eser Adı (örn: Für Elise, Caddelerde Rüzgar, Samanyolu)
  composer?: string; // Besteci / Sanatçı (opsiyonel)
  fileUrl?: string; // Data URL (Base64) - PDF, PNG veya JPEG
  fileName?: string;
  fileType?: 'pdf' | 'image';
  fileSize?: string;
  notes?: string; // Çalışma / prova notu
  addedAt?: string;
}

export interface InstrumentDetails {
  playsInstrument: boolean;
  instrumentName?: string; // Keman, Piyano, Gitar, Davul/Bateri, Flüt, Bağlama, Çello, Perküsyon vb.
  instructorName?: string; // Dersi aldığı öğretmen/hoca
  institution?: string; // Konservatuvar, Müzik Kursu, Özel Ders, Okul Kulübü
  experienceYears?: number;
  level?: 'Başlangıç' | 'Orta' | 'İleri' | 'Akademik/Konservatuvar' | 'Konservatuvar';
  lessonStatus?: LessonStatus; // Kursa / derse devam durumu: 'Devam Ediyor' | 'Ara Verdi' | 'Bıraktı'
  hasOwnInstrument?: boolean;
  notes?: string;
  repertoireSongs?: StudentSongPiece[]; // Çalabildiği şarkılar, eserler ve nota dosyaları (PDF, PNG, JPEG, Kamera)
}

export interface ParentInfo {
  motherName: string;
  motherPhone: string;
  motherEmail: string;
  motherJob?: string;
  fatherName: string;
  fatherPhone: string;
  fatherEmail: string;
  fatherJob?: string;
  emergencyNote?: string;
}

export interface ProgressAssessment {
  id: string;
  date: string;
  earAccuracy: number; // 1-5 Müziksel İşitme / Kulak
  rhythmAccuracy: number; // 1-5 Ritm Duygusu & Eşlik
  vocalPitch: number; // 1-5 Ses / Şarkı Söyleme Yetisi
  notationReading: number; // 1-5 Nota ve Teori Bilgisi
  classEngagement: number; // 1-5 Derse Katılım & Enstrüman Hakimiyeti
  teacherComment: string;
}

export interface ExtraWorkSession {
  id: string;
  date: string;
  time?: string;
  topic: string; // örn: Keman Re Majör gam ve yay teknikleri, Koro alto partisyonu, Bateri 4/4 ritm kalıbı
  durationMinutes: number;
  contentNotes: string;
  outcome: string; // Öğrencinin kavrama durumu
  nextGoals?: string;
  attachmentName?: string; // Dosya adı (PDF, PNG, JPEG)
  attachmentUrl?: string; // Data URL veya dosya yolu
  attachmentType?: 'pdf' | 'image';
}

export interface MusicSkillsAssessment {
  // 1. Tek Ses Duyum (0-100)
  singlePitchScore?: number;
  rhythmScore: number; // Geriye dönük uyumluluk için (Tek Ses Duyum eşleniği)
  // 2. 2 Ses Duyum (0-100)
  twoPitchScore?: number;
  pitchDiscriminationScore?: number; // Geriye dönük uyumluluk için (2 Ses Duyum eşleniği)
  // 3. Ritm Tekrarı (0-100)
  rhythmRepetitionScore?: number;
  solfegeScore: number; // Geriye dönük uyumluluk için (Ritm Tekrarı eşleniği)
  // 4. Ezgi Tekrarı (0-100)
  melodyRepetitionScore?: number;
  vocalAccuracyScore?: number; // Geriye dönük uyumluluk için (Ezgi Tekrarı eşleniği)
  // 5. Enstrüman Çalma Düzeyi Notu (0-100)
  instrumentScore: number; 
  hasInstrumentKnowledge?: boolean; // Enstrüman bilgisi var mı yok mu?
  evaluationDate?: string; // Değerlendirme Tarihi
  notes?: string; // Öğretmen Gözlem Notu
  strengths?: string[]; // Öne Çıkan Yetenek Alanları
  recommendations?: string; // Müzik Zümresi Enstrüman ve Kulüp Önerisi
}

export interface ParentMeetingRecord {
  id: string;
  date: string;
  time?: string; // Görüşme saati (örn: "14:30")
  person: 'Anne' | 'Baba' | 'Her İkisi' | 'Veli';
  topic: string;
  discussionSummary: string;
  actionDecisions: string;
  followUpDate?: string;
  sharedWithParent: boolean;
}

export type UniformSize = 'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL';
export type StudentGender = 'Kız' | 'Erkek';

export interface Student {
  id: string;
  fullName: string;
  studentNumber: string;
  grade: string;
  gender?: StudentGender; // Cinsiyet ('Kız' | 'Erkek')
  uniformSize?: UniformSize; // Beden / Kostüm Bedeni ('XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL')
  photoUrl: string;
  studentPhone?: string; // Öğrencinin kendi iletişim / cep telefonu
  studentEmail?: string; // Öğrencinin kendi e-postası
  lessonStatus?: LessonStatus; // Kolay erişim için ders devam durumu
  instrumentInfo: InstrumentDetails;
  parentInfo: ParentInfo;
  musicSkills?: MusicSkillsAssessment;
  progressAssessments: ProgressAssessment[];
  extraWorkSessions: ExtraWorkSession[];
  parentMeetings: ParentMeetingRecord[];
  assignedEnsembleIds: string[];
  generalNotes?: string;
  createdAt: string;
}

export type AttendanceStatus = 'geldi' | 'gelmedi' | 'izinli' | 'raporlu' | 'gec';

export interface ClassAttendanceRecord {
  id: string;
  classNameOrGrade: string; // e.g. '5-A', '6-B'
  date: string; // YYYY-MM-DD
  topic?: string; // Bu hafta öğretilen şarkı / ders konusu
  songTitle?: string; // Öğretilen şarkı adı
  records: Record<string, AttendanceStatus>; // studentId -> status
  notes?: Record<string, string>; // studentId -> note
  generalNote?: string;
  attachmentName?: string; // Nota veya çalışma belgesi dosya adı
  attachmentUrl?: string; // Data URL (Base64) - PNG, JPEG, PDF
  attachmentType?: 'pdf' | 'image';
  createdAt?: string;
}

export interface EnsembleAttendanceRecord {
  id: string;
  ensembleId: string;
  date: string; // YYYY-MM-DD
  topic?: string; // Prova / Ders Konusu / Çalışılan Eser
  records: Record<string, AttendanceStatus>; // studentId -> status
  notes?: Record<string, string>; // studentId -> note
  generalNote?: string;
  createdAt?: string;
  // Çalışılan eserin nota dosyası (PDF, PNG, JPEG)
  attachmentName?: string;
  attachmentUrl?: string; // Data URL
  attachmentType?: 'pdf' | 'image';
  songTitle?: string;
}

export interface RepertoireWorkItem {
  id: string;
  title: string;
  composer?: string;
  dateWorked?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentType?: 'pdf' | 'image';
  notes?: string;
}

export interface Ensemble {
  id: string;
  name: string;
  type: 'koro' | 'keman' | 'gitar' | 'davul_ritm' | 'orkestra' | 'muzik_kulubu' | 'bando' | 'diger';
  rehearsalDay: string;
  rehearsalTime: string;
  location: string;
  description: string;
  studentIds: string[];
  studentRoles: Record<string, string>; // studentId -> Role (örn: "Başkemancı", "Alto 1", "Solist", "Trampetçi", "Akustik Gitar")
  studentParticipation?: Record<string, 'Evet' | 'Hayır'>; // studentId -> 'Evet' | 'Hayır' (Koroya / Kulübe Katılım Durumu)
  studentSizes?: Record<string, string>; // studentId -> 'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL'
  studentGenders?: Record<string, string>; // studentId -> 'Kız' | 'Erkek'
  repertoire: string[];
  repertoireWorks?: RepertoireWorkItem[]; // Çalışılan repertuvar ve şarkıların detayları, tarih ve dosyaları
  attendanceHistory?: EnsembleAttendanceRecord[]; // Tarih bazlı yoklamalar ve devamsızlık kayıtları
  notes?: string;
  color?: string;
  conductorOrLeader?: string;
  targetGrades?: string[];
}

export interface SchedulePeriod {
  id: string;
  day: 'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma';
  periodNumber: number;
  timeSlot: string;
  grade: string;
  room: string;
  topic?: string;
  ensembleId?: string;
}

export interface PlanAttachment {
  id: string;
  fileName: string;
  fileType: 'word' | 'excel' | 'pdf' | 'ppt' | 'pptx' | 'image' | 'other';
  fileUrl: string; // Base64 data URL or external URL
  fileSize?: string;
  uploadedAt?: string;
  description?: string;
}

export interface LessonPlan {
  id: string;
  type: 'yillik' | 'gunluk' | 'haftalik';
  title: string;
  grade: string;
  weekNumber?: number;
  date?: string;
  endDate?: string;
  unitName: string;
  learningOutcomes: string[];
  activities: string[];
  songsAndPieces: string[];
  instrumentsUsed: string[];
  materialsAndTech: string[];
  assessmentMethod: string;
  notes?: string;
  attachments?: PlanAttachment[]; // Word, Excel, PDF, PPT sunumu dosyaları
}

export interface MinutesTeacher {
  id?: string;
  name: string;
  branch?: string;
  phone?: string;
  role?: string; // 'Zümre Başkanı' | 'Zümre Üyesi' | 'Yazman'
}

export interface MinutesDiscussion {
  itemNumber: number;
  title: string;
  discussion: string; // Yapılan konuşmalar, görüşler ve açıklamalar
  decision: string; // Alınan resmi karar
}

export interface DepartmentMinutes {
  id: string;
  title: string;
  term: '1. Dönem Başı' | '1. Dönem Sonu' | '2. Dönem Başı' | '2. Dönem Sonu' | 'Sene Başı' | '2. Dönem' | 'Sene Sonu' | 'Olağanüstü Zümre' | string;
  date: string;
  meetingTime?: string; // Örn. 14:00
  meetingPlace?: string; // Örn. Müzik Dersliği / Zümre Odası
  meetingNo?: string | number; // Örn. 1, 2, 3
  academicYear: string;
  chairPerson: string; // Zümre Başkanı
  chairPersonBranch?: string; // Zümre Başkanı Branşı
  chairPersonPhone?: string; // Zümre Başkanı Telefonu
  attendees: string[]; // Katılan Öğretmenler isimleri (geriye dönük uyumluluk)
  teachers?: MinutesTeacher[]; // Ayrıntılı zümre öğretmenleri listesi
  vicePrincipal?: string; // Müdür Yardımcısı Adı Soyadı
  vicePrincipalTitle?: string; // Unvanı (varsayılan: Müdür Yardımcısı)
  vicePrincipalPhone?: string;
  principal?: string; // Okul Müdürü Adı Soyadı
  principalTitle?: string; // Unvanı (varsayılan: Okul Müdürü)
  principalPhone?: string;
  agendaItems: string[]; // Gündem Maddeleri
  decisions: string[]; // Alınan Kararlar
  discussions?: MinutesDiscussion[]; // Gündem maddelerinin ayrıntılı görüşülmesi ve kararları
  schoolName: string;
  district?: string; // İlçe
  city?: string; // İl
  maarifModelAligned?: boolean; // Türkiye Yüzyılı Maarif Modeli uyumu
  notes?: string;
  attachments?: PlanAttachment[]; // Word, Excel, PDF tutanak ve ek dosyaları
}

export interface WeeklyScheduleSlot {
  id: string;
  day: 'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma';
  startTime: string;
  endTime: string;
  classNameOrGrade: string;
  subject: string;
  classroom: string;
  color?: string;
  ensembleId?: string;
}

export interface LessonPresentation {
  id: string;
  title: string;
  grade: string;
  unitName: string;
  topic: string;
  fileType: 'ppt' | 'pptx' | 'pdf' | 'slides';
  fileUrl: string;
  fileName: string;
  fileSize?: string;
  slideCount?: number;
  description?: string;
  slidesPreview?: { slideNumber: number; title: string; summary: string }[];
  uploadedAt: string;
}

export interface ArchiveHomeworkAssignment {
  id: string;
  archiveItemId: string;
  documentTitle: string;
  assignedDate: string;
  dueDate: string;
  targetType: 'ensemble' | 'grade' | 'students';
  targetEnsembleId?: string;
  targetEnsembleName?: string;
  targetGrade?: string;
  assignedStudentIds: string[];
  instructions: string;
  status: 'Aktif' | 'Tamamlandı';
  tempoOrMetronome?: string;
}

export interface ArchiveSubPiece {
  id: string;
  title: string;
  pieceNumber?: number;
  pageNumber?: string | number;
  fileType: 'pdf' | 'image' | 'word' | 'excel' | 'ppt' | 'pptx' | 'audio' | 'video' | 'link' | 'other';
  fileUrl: string;
  thumbnailUrl?: string;
  fileName?: string;
  fileSize?: string;
  composer?: string;
  difficulty?: 'Başlangıç' | 'Orta' | 'İleri';
  keySignature?: string;
  tempo?: string;
  notes?: string;
  assignedEnsembleId?: string;
  assignedEnsembleName?: string;
  assignedStudentIds?: string[];
  annotatedCanvasData?: string;
  // Companion audio & video recordings (MP3 eşlik / MP4 prova videosu)
  audioUrl?: string;
  audioName?: string;
  videoUrl?: string;
  videoName?: string;
}

export interface ArchiveItem {
  id: string;
  title: string;
  category: string;
  fileType: 'pdf' | 'image' | 'word' | 'excel' | 'ppt' | 'pptx' | 'audio' | 'video' | 'link' | 'other';
  fileUrl: string;
  fileName?: string;
  fileSize?: string;
  targetGrade?: string; // İlgili sınıf düzeyi veya şube ('1-A', '5. Sınıf', 'Tümü', vb.)
  ensembleId?: string; // İlgili Koro, Keman veya Müzik Kulübü
  ensembleName?: string;
  uploadedAt: string;
  authorOrComposer?: string;
  tags: string[];
  description?: string;
  annotatedCanvasData?: string; // Stored canvas image or drawing
  thumbnailUrl?: string; // Sayfa 1 görseli veya PDF önizleme kapak görseli
  assignedHomework?: ArchiveHomeworkAssignment[];
  isMethodOrCollection?: boolean; // Metod, Fasikül veya Çoklu Nota Albümü
  instrument?: string; // 'Keman' | 'Piyano' | 'Gitar' | 'Flüt' | 'Bağlama' | 'Çello' | 'Bateri' | 'Koro' | vb.
  pieces?: ArchiveSubPiece[]; // Metod içerisindeki tüm tekil notalar/etütler
  // Companion audio & video recordings (MP3 eşlik / MP4 prova videosu)
  audioUrl?: string;
  audioName?: string;
  videoUrl?: string;
  videoName?: string;
}

export interface EventAttachment {
  id: string;
  name: string;
  url: string; // Base64 or URL (PDF, JPEG, PNG)
  type: 'pdf' | 'image';
  songTitle?: string;
}

export interface ParticipantDocument {
  id: string;
  name: string;
  url: string; // Base64 or URL (PDF, JPEG, PNG)
  type: 'pdf' | 'image';
  songTitle?: string;
  notes?: string;
  uploadedAt?: string;
}

export interface EventParticipant {
  studentId: string;
  role: string; // Görevi (Solist, Keman 1, Koro Soprano, Sunucu, Ritim, vb.)
  uniformSize?: string; // Beden / Kostüm Bedeni (XXS, XS, S, M, L, XL veya özel ölçü)
  notes?: string;
  repertoireSongs?: string[]; // Etkinlikte çalacağı/söyleyeceği şarkılar
  attachments?: ParticipantDocument[]; // Birden fazla atanan belge (nota, yönerge vb.)
  attachmentName?: string; // Geriye dönük uyumluluk
  attachmentUrl?: string; // Data URL veya dosya yolu
  attachmentType?: 'pdf' | 'image';
}

export interface EventPlanningItem {
  id: string;
  title: string; // Etkinliğin Adı
  date: string; // Tarih (YYYY-MM-DD)
  time: string; // Saat (örn: "14:00" veya "10:00 - 12:00")
  location: string; // Yer (Konferans Salonu, Okul Bahçesi, vb.)
  description?: string;
  category?: 'konser' | 'toren' | 'dinleti' | 'gosteri' | 'yarisma' | 'festival' | 'diger';
  status?: 'Devam Ediyor' | 'Tamamlandı' | 'Tamamlanmadı'; // Etkinlik Durumu
  isArchived?: boolean; // Tamamlanan etkinlik arşive yedeklendi mi?
  reminder?: boolean; // Yaklaşan etkinlik hatırlatıcısı açık mı?
  participants: EventParticipant[]; // Öğrenci numaraları, ad-soyad, görev, belgeler, beden ölçüleri, iletişim
  generalDocuments?: {
    id: string;
    name: string;
    url: string;
    type: 'pdf' | 'image';
  }[];
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  type: 'prova' | 'ek_calisma' | 'veli_gorusme' | 'veli_gorusmesi' | 'konser' | 'sinav' | 'zumre' | 'toren' | 'hatirlatici' | 'ders_harici_etkinlik';
  description?: string;
  location?: string;
  relatedStudentId?: string;
  relatedEnsembleId?: string;
  isCompleted?: boolean;
  completed?: boolean;
  reminder?: boolean;
  priority?: 'dusuk' | 'orta' | 'yuksek';
  assignedStudentIds?: string[]; // Girdiğim etkinliğe öğrenci ataması
  assignedEnsembleIds?: string[]; // Topluluk bazlı atama
  repertoireSongs?: string[]; // Etkinlikte çalınacak şarkılar
  sheetMusicAttachments?: EventAttachment[]; // Şarkıların notaları (pdf, jpeg, png)
  isNonClassEvent?: boolean; // Ders harici yapmayı düşündüğüm etkinlikler
}

export interface AppSettings {
  teacherName: string;
  teacherTitle: string;
  teacherEmail?: string;
  teacherPhone?: string;
  principalName: string;
  principalTitle: string;
  vicePrincipalName?: string;
  vicePrincipalTitle?: string;
  schoolName: string;
  academicYear?: string;
  schoolCity?: string;
  departmentName?: string;
  musicRoom?: string;
  officialStampText?: string;
  defaultLessonMinutes?: number;
  defaultBreakMinutes?: number;
  headerNotice?: string;
}
