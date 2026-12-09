import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  limit,
  setDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  Timestamp
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, auth, ADMIN_EMAIL, WORKSPACE_ID, OperationType, handleFirestoreError } from '../firebase';
import {
  Student,
  Ensemble,
  ArchiveItem,
  LessonPlan,
  LessonPresentation,
  DepartmentMinutes,
  CalendarEvent,
  WeeklyScheduleSlot,
  EventPlanningItem,
  ClassAttendanceRecord,
  AppSettings
} from '../types';

export type CloudCollectionName =
  | 'students'
  | 'ensembles'
  | 'archive_items'
  | 'lesson_plans'
  | 'presentations'
  | 'department_minutes'
  | 'calendar_events'
  | 'weekly_slots'
  | 'event_planning'
  | 'class_attendance';

export interface PortalMetaConfig {
  id: string;
  portalTitle: string;
  schoolName: string;
  teacherName?: string;
  headerNotice?: string;
  schoolLogo?: string | null;
  publicShowcaseEnabled: boolean;
  autoSyncEnabled: boolean;
  appSettings?: AppSettings;
  ownerUid: string;
}

export interface PublicShowcaseData {
  id: string;
  portalTitle: string;
  schoolName: string;
  headerNotice?: string;
  ensemblesSummary?: Array<{
    name: string;
    type: string;
    rehearsalDay: string;
    rehearsalTime: string;
    location: string;
    memberCount: number;
  }>;
  upcomingEventsSummary?: Array<{
    title: string;
    date: string;
    time?: string;
    location?: string;
  }>;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'teacher';
  addedByUid: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface AuditLogEntry {
  id: string;
  workspaceId: string;
  action: string;
  collectionName: string;
  summary: string;
  actorUid: string;
  actorEmail: string;
  createdAt?: any;
}

export function sanitizeDocId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 120);
  return cleaned || `doc_${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object' && !(val instanceof Timestamp)) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val as Record<string, any>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function clampLargeUrl(url: unknown, maxLen: number): { value: string; omitted: boolean } {
  if (typeof url !== 'string') return { value: '', omitted: false };
  if (url.length <= maxLen) return { value: url, omitted: false };
  return { value: '', omitted: true };
}

function sanitizeAttachmentsArray(list: any[] | undefined, maxItems = 20): any[] {
  if (!Array.isArray(list)) return [];
  return list.slice(0, maxItems).map((att) => {
    const { value } = clampLargeUrl(att?.fileUrl || att?.url, 120000);
    return stripUndefinedDeep({
      ...att,
      fileUrl: att?.fileUrl !== undefined ? value || '#' : undefined,
      url: att?.url !== undefined ? value || '#' : undefined
    });
  });
}

// Track existing document ownership & createdAt timestamps for immutable updates
const existingCloudMeta = new Map<string, { ownerUid: string; createdAt: any }>();

// Track last synced JSON hash per document to prevent no-op writes
const lastSyncedHashes = new Map<string, string>();

export function recordCloudMeta(col: string, id: string, ownerUid: string, createdAt: any, payloadObj: any) {
  const key = `${col}/${id}`;
  existingCloudMeta.set(key, { ownerUid, createdAt });
  try {
    lastSyncedHashes.set(key, JSON.stringify(payloadObj));
  } catch {}
}

export function clearCloudSyncCaches() {
  existingCloudMeta.clear();
  lastSyncedHashes.clear();
}

export function isUserBootstrappedAdmin(user: User | null): boolean {
  if (!user || !user.emailVerified) return false;
  return (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export async function checkUserStaffRole(user: User | null): Promise<'admin' | 'teacher' | 'viewer' | null> {
  if (!user || !user.emailVerified) return null;
  if (isUserBootstrappedAdmin(user)) {
    return 'admin';
  }
  try {
    const adminRef = doc(db, 'admins', user.uid);
    const snap = await getDoc(adminRef);
    if (snap.exists()) {
      const role = snap.data()?.role;
      if (role === 'admin' || role === 'teacher') return role;
    }
    return 'viewer';
  } catch (err) {
    console.warn('Role check warning:', err);
    return 'viewer';
  }
}

export async function upsertCurrentUserProfile(user: User, resolvedRole: 'admin' | 'teacher' | 'viewer') {
  if (!user || !user.emailVerified) return;
  const userRef = doc(db, 'users', sanitizeDocId(user.uid));
  try {
    const existingSnap = await getDoc(userRef);
    const safeUid = sanitizeDocId(user.uid);
    const safeEmail = clampStr(user.email || '', 254);
    const safeName = clampStr(user.displayName || safeEmail.split('@')[0] || 'Kullanıcı', 150);
    const safePhoto = clampStr(user.photoURL || '', 1000);

    if (existingSnap.exists()) {
      const ex = existingSnap.data();
      const targetRole = resolvedRole === 'admin' ? 'admin' : ex.role || 'viewer';
      await setDoc(userRef, {
        uid: ex.uid,
        email: ex.email,
        displayName: safeName,
        ...(safePhoto ? { photoURL: safePhoto } : {}),
        role: targetRole,
        createdAt: ex.createdAt,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(userRef, {
        uid: safeUid,
        email: safeEmail,
        displayName: safeName,
        ...(safePhoto ? { photoURL: safePhoto } : {}),
        role: resolvedRole === 'admin' ? 'admin' : 'viewer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    // Also ensure bootstrapped admin has an explicit /admins/{uid} doc so admin list shows them
    if (resolvedRole === 'admin' && isUserBootstrappedAdmin(user)) {
      const adminRef = doc(db, 'admins', safeUid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: safeUid,
          email: safeEmail,
          displayName: safeName,
          role: 'admin',
          addedByUid: safeUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch (err) {
    console.warn('upsertCurrentUserProfile warning:', err);
  }
}

// ==========================================
// Document Serializers (Strictly Blueprint-Aligned)
// ==========================================

export function serializeStudentForCloud(s: Student, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(s.id);
  const { value: safePhoto } = clampLargeUrl(s.photoUrl, 450000);
  const sanitizedSongs = Array.isArray(s.instrumentInfo?.repertoireSongs)
    ? s.instrumentInfo.repertoireSongs.slice(0, 60).map((song) => {
        const { value: songFile } = clampLargeUrl(song.fileUrl, 100000);
        return stripUndefinedDeep({
          ...song,
          fileUrl: song.fileUrl !== undefined ? songFile : undefined
        });
      })
    : undefined;

  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    fullName: clampStr(s.fullName || 'İsimsiz Öğrenci', 160),
    studentNumber: clampStr(s.studentNumber || '', 64),
    grade: clampStr(s.grade || '5-A', 64),
    photoUrl: safePhoto || '',
    instrumentInfo: stripUndefinedDeep({
      ...(s.instrumentInfo || { playsInstrument: false }),
      ...(sanitizedSongs ? { repertoireSongs: sanitizedSongs } : {})
    }),
    parentInfo: stripUndefinedDeep(
      s.parentInfo || {
        motherName: '',
        motherPhone: '',
        motherEmail: '',
        fatherName: '',
        fatherPhone: '',
        fatherEmail: ''
      }
    ),
    progressAssessments: stripUndefinedDeep((s.progressAssessments || []).slice(0, 200)),
    extraWorkSessions: stripUndefinedDeep(
      (s.extraWorkSessions || []).slice(0, 200).map((ew) => ({
        ...ew,
        attachmentUrl: ew.attachmentUrl && ew.attachmentUrl.length <= 100000 ? ew.attachmentUrl : undefined
      }))
    ),
    parentMeetings: stripUndefinedDeep((s.parentMeetings || []).slice(0, 200)),
    assignedEnsembleIds: (s.assignedEnsembleIds || []).slice(0, 50).map((x) => String(x))
  };

  if (s.gender) docObj.gender = clampStr(s.gender, 20);
  if (s.uniformSize) docObj.uniformSize = clampStr(s.uniformSize, 20);
  if (s.studentPhone) docObj.studentPhone = clampStr(s.studentPhone, 40);
  if (s.studentEmail) docObj.studentEmail = clampStr(s.studentEmail, 254);
  if (s.lessonStatus) docObj.lessonStatus = clampStr(s.lessonStatus, 40);
  if (s.generalNotes) docObj.generalNotes = clampStr(s.generalNotes, 5000);
  if (s.createdAt) docObj.enrolledAt = clampStr(s.createdAt, 64);
  if (s.musicSkills) docObj.musicSkills = stripUndefinedDeep(s.musicSkills);

  return docObj;
}

export function deserializeStudentFromCloud(data: Record<string, any>): Student {
  return {
    id: data.id,
    fullName: data.fullName || '',
    studentNumber: data.studentNumber || '',
    grade: data.grade || '',
    gender: data.gender,
    uniformSize: data.uniformSize,
    photoUrl: data.photoUrl || '',
    studentPhone: data.studentPhone,
    studentEmail: data.studentEmail,
    lessonStatus: data.lessonStatus,
    instrumentInfo: data.instrumentInfo || { playsInstrument: false },
    parentInfo: data.parentInfo || {
      motherName: '',
      motherPhone: '',
      motherEmail: '',
      fatherName: '',
      fatherPhone: '',
      fatherEmail: ''
    },
    musicSkills: data.musicSkills,
    progressAssessments: Array.isArray(data.progressAssessments) ? data.progressAssessments : [],
    extraWorkSessions: Array.isArray(data.extraWorkSessions) ? data.extraWorkSessions : [],
    parentMeetings: Array.isArray(data.parentMeetings) ? data.parentMeetings : [],
    assignedEnsembleIds: Array.isArray(data.assignedEnsembleIds) ? data.assignedEnsembleIds : [],
    generalNotes: data.generalNotes,
    createdAt: data.enrolledAt || new Date().toISOString().split('T')[0]
  };
}

export function serializeEnsembleForCloud(e: Ensemble, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(e.id);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    name: clampStr(e.name || 'Topluluk', 200),
    type: clampStr(e.type || 'diger', 50),
    rehearsalDay: clampStr(e.rehearsalDay || '', 50),
    rehearsalTime: clampStr(e.rehearsalTime || '', 50),
    location: clampStr(e.location || '', 160),
    description: clampStr(e.description || '', 3000),
    studentIds: (e.studentIds || []).slice(0, 500).map((x) => String(x)),
    studentRoles: stripUndefinedDeep(e.studentRoles || {}),
    repertoire: (e.repertoire || []).slice(0, 300).map((x) => String(x))
  };

  if (e.studentParticipation) docObj.studentParticipation = stripUndefinedDeep(e.studentParticipation);
  if (e.studentSizes) docObj.studentSizes = stripUndefinedDeep(e.studentSizes);
  if (e.studentGenders) docObj.studentGenders = stripUndefinedDeep(e.studentGenders);
  if (e.repertoireWorks) {
    docObj.repertoireWorks = stripUndefinedDeep(
      e.repertoireWorks.slice(0, 300).map((rw) => ({
        ...rw,
        attachmentUrl: rw.attachmentUrl && rw.attachmentUrl.length <= 100000 ? rw.attachmentUrl : undefined
      }))
    );
  }
  if (e.attendanceHistory) {
    docObj.attendanceHistory = stripUndefinedDeep(
      e.attendanceHistory.slice(0, 500).map((ah) => ({
        ...ah,
        attachmentUrl: ah.attachmentUrl && ah.attachmentUrl.length <= 100000 ? ah.attachmentUrl : undefined
      }))
    );
  }
  if (e.notes) docObj.notes = clampStr(e.notes, 3000);
  if (e.color) docObj.color = clampStr(e.color, 40);
  if (e.conductorOrLeader) docObj.conductorOrLeader = clampStr(e.conductorOrLeader, 150);
  if (e.targetGrades) docObj.targetGrades = e.targetGrades.slice(0, 50).map((x) => String(x));

  return docObj;
}

export function deserializeEnsembleFromCloud(data: Record<string, any>): Ensemble {
  return {
    id: data.id,
    name: data.name || '',
    type: data.type || 'diger',
    rehearsalDay: data.rehearsalDay || '',
    rehearsalTime: data.rehearsalTime || '',
    location: data.location || '',
    description: data.description || '',
    studentIds: Array.isArray(data.studentIds) ? data.studentIds : [],
    studentRoles: data.studentRoles || {},
    studentParticipation: data.studentParticipation,
    studentSizes: data.studentSizes,
    studentGenders: data.studentGenders,
    repertoire: Array.isArray(data.repertoire) ? data.repertoire : [],
    repertoireWorks: data.repertoireWorks,
    attendanceHistory: data.attendanceHistory,
    notes: data.notes,
    color: data.color,
    conductorOrLeader: data.conductorOrLeader,
    targetGrades: data.targetGrades
  };
}

export function serializeArchiveItemForCloud(a: ArchiveItem, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(a.id);
  const { value: safeFileUrl, omitted } = clampLargeUrl(a.fileUrl, 500000);
  const { value: safeThumb } = clampLargeUrl(a.thumbnailUrl, 120000);
  const { value: safeAnnot } = clampLargeUrl(a.annotatedCanvasData, 120000);
  const { value: safeAudio } = clampLargeUrl(a.audioUrl, 100000);
  const { value: safeVideo } = clampLargeUrl(a.videoUrl, 100000);

  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    title: clampStr(a.title || 'Arşiv Belgesi', 240),
    category: clampStr(a.category || 'Genel', 120),
    fileType: clampStr(a.fileType || 'pdf', 40),
    fileUrl: safeFileUrl || '',
    uploadedAt: clampStr(a.uploadedAt || new Date().toISOString().split('T')[0], 64),
    tags: (a.tags || []).slice(0, 50).map((t) => clampStr(t, 64))
  };

  if (a.fileName) docObj.fileName = clampStr(a.fileName, 260);
  if (a.fileSize) docObj.fileSize = clampStr(a.fileSize, 40);
  if (a.targetGrade) docObj.targetGrade = clampStr(a.targetGrade, 64);
  if (a.ensembleId) docObj.ensembleId = clampStr(a.ensembleId, 128);
  if (a.ensembleName) docObj.ensembleName = clampStr(a.ensembleName, 200);
  if (a.authorOrComposer) docObj.authorOrComposer = clampStr(a.authorOrComposer, 200);
  if (a.description) docObj.description = clampStr(a.description, 5000);
  if (safeAnnot) docObj.annotatedCanvasData = safeAnnot;
  if (safeThumb) docObj.thumbnailUrl = safeThumb;
  if (a.assignedHomework) docObj.assignedHomework = stripUndefinedDeep(a.assignedHomework.slice(0, 50));
  if (a.isMethodOrCollection !== undefined) docObj.isMethodOrCollection = Boolean(a.isMethodOrCollection);
  if (a.instrument) docObj.instrument = clampStr(a.instrument, 80);
  if (a.pieces) {
    docObj.pieces = stripUndefinedDeep(
      a.pieces.slice(0, 80).map((p) => {
        const { value: pUrl } = clampLargeUrl(p.fileUrl, 60000);
        const { value: pThumb } = clampLargeUrl(p.thumbnailUrl, 40000);
        return {
          ...p,
          fileUrl: pUrl || '',
          thumbnailUrl: pThumb || undefined,
          annotatedCanvasData: undefined,
          audioUrl: p.audioUrl && p.audioUrl.length <= 50000 ? p.audioUrl : undefined,
          videoUrl: p.videoUrl && p.videoUrl.length <= 50000 ? p.videoUrl : undefined
        };
      })
    );
  }
  if (safeAudio) docObj.audioUrl = safeAudio;
  if (a.audioName) docObj.audioName = clampStr(a.audioName, 200);
  if (safeVideo) docObj.videoUrl = safeVideo;
  if (a.videoName) docObj.videoName = clampStr(a.videoName, 200);
  if (omitted) docObj.cloudFileOmitted = true;

  return docObj;
}

export function deserializeArchiveItemFromCloud(data: Record<string, any>): ArchiveItem {
  return {
    id: data.id,
    title: data.title || '',
    category: data.category || 'Genel',
    fileType: data.fileType || 'pdf',
    fileUrl: data.fileUrl || '',
    fileName: data.fileName,
    fileSize: data.fileSize,
    targetGrade: data.targetGrade,
    ensembleId: data.ensembleId,
    ensembleName: data.ensembleName,
    uploadedAt: data.uploadedAt || '',
    authorOrComposer: data.authorOrComposer,
    tags: Array.isArray(data.tags) ? data.tags : [],
    description: data.description,
    annotatedCanvasData: data.annotatedCanvasData,
    thumbnailUrl: data.thumbnailUrl,
    assignedHomework: data.assignedHomework,
    isMethodOrCollection: data.isMethodOrCollection,
    instrument: data.instrument,
    pieces: data.pieces,
    audioUrl: data.audioUrl,
    audioName: data.audioName,
    videoUrl: data.videoUrl,
    videoName: data.videoName
  };
}

export function serializeLessonPlanForCloud(p: LessonPlan, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(p.id);
  const validType = p.type === 'yillik' || p.type === 'gunluk' || p.type === 'haftalik' ? p.type : 'haftalik';
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    type: validType,
    title: clampStr(p.title || 'Ders Planı', 240),
    grade: clampStr(p.grade || '', 64),
    unitName: clampStr(p.unitName || '', 240),
    learningOutcomes: (p.learningOutcomes || []).slice(0, 100).map((x) => clampStr(x, 500)),
    activities: (p.activities || []).slice(0, 100).map((x) => clampStr(x, 500)),
    songsAndPieces: (p.songsAndPieces || []).slice(0, 100).map((x) => clampStr(x, 300)),
    instrumentsUsed: (p.instrumentsUsed || []).slice(0, 100).map((x) => clampStr(x, 120)),
    materialsAndTech: (p.materialsAndTech || []).slice(0, 100).map((x) => clampStr(x, 200)),
    assessmentMethod: clampStr(p.assessmentMethod || '', 2000)
  };
  if (p.weekNumber !== undefined) docObj.weekNumber = p.weekNumber;
  if (p.date) docObj.date = clampStr(p.date, 64);
  if (p.endDate) docObj.endDate = clampStr(p.endDate, 64);
  if (p.notes) docObj.notes = clampStr(p.notes, 5000);
  if (p.attachments) docObj.attachments = sanitizeAttachmentsArray(p.attachments, 15);
  return docObj;
}

export function deserializeLessonPlanFromCloud(data: Record<string, any>): LessonPlan {
  return {
    id: data.id,
    type: data.type || 'haftalik',
    title: data.title || '',
    grade: data.grade || '',
    weekNumber: data.weekNumber,
    date: data.date,
    endDate: data.endDate,
    unitName: data.unitName || '',
    learningOutcomes: Array.isArray(data.learningOutcomes) ? data.learningOutcomes : [],
    activities: Array.isArray(data.activities) ? data.activities : [],
    songsAndPieces: Array.isArray(data.songsAndPieces) ? data.songsAndPieces : [],
    instrumentsUsed: Array.isArray(data.instrumentsUsed) ? data.instrumentsUsed : [],
    materialsAndTech: Array.isArray(data.materialsAndTech) ? data.materialsAndTech : [],
    assessmentMethod: data.assessmentMethod || '',
    notes: data.notes,
    attachments: data.attachments
  };
}

export function serializePresentationForCloud(p: LessonPresentation, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(p.id);
  const { value: safeFileUrl, omitted } = clampLargeUrl(p.fileUrl, 500000);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    title: clampStr(p.title || 'Sunum', 240),
    grade: clampStr(p.grade || '', 64),
    unitName: clampStr(p.unitName || '', 240),
    topic: clampStr(p.topic || '', 240),
    fileType: clampStr(p.fileType || 'pptx', 30),
    fileUrl: safeFileUrl || '',
    fileName: clampStr(p.fileName || 'sunum.pptx', 260),
    uploadedAt: clampStr(p.uploadedAt || new Date().toISOString().split('T')[0], 64)
  };
  if (p.fileSize) docObj.fileSize = clampStr(p.fileSize, 40);
  if (p.slideCount !== undefined) docObj.slideCount = p.slideCount;
  if (p.description) docObj.description = clampStr(p.description, 3000);
  if (p.slidesPreview) docObj.slidesPreview = stripUndefinedDeep(p.slidesPreview.slice(0, 60));
  if (omitted) docObj.cloudFileOmitted = true;
  return docObj;
}

export function deserializePresentationFromCloud(data: Record<string, any>): LessonPresentation {
  return {
    id: data.id,
    title: data.title || '',
    grade: data.grade || '',
    unitName: data.unitName || '',
    topic: data.topic || '',
    fileType: data.fileType || 'pptx',
    fileUrl: data.fileUrl || '',
    fileName: data.fileName || '',
    fileSize: data.fileSize,
    slideCount: data.slideCount,
    description: data.description,
    slidesPreview: data.slidesPreview,
    uploadedAt: data.uploadedAt || ''
  };
}

export function serializeDepartmentMinuteForCloud(m: DepartmentMinutes, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(m.id);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    title: clampStr(m.title || 'Zümre Tutanağı', 240),
    term: clampStr(m.term || '1. Dönem Başı', 120),
    date: clampStr(m.date || '', 64),
    academicYear: clampStr(m.academicYear || '', 80),
    chairPerson: clampStr(m.chairPerson || '', 160),
    attendees: (m.attendees || []).slice(0, 100).map((x) => clampStr(x, 150)),
    agendaItems: (m.agendaItems || []).slice(0, 100).map((x) => clampStr(x, 600)),
    decisions: (m.decisions || []).slice(0, 100).map((x) => clampStr(x, 600)),
    schoolName: clampStr(m.schoolName || '', 200)
  };
  if (m.meetingTime) docObj.meetingTime = clampStr(m.meetingTime, 40);
  if (m.meetingPlace) docObj.meetingPlace = clampStr(m.meetingPlace, 160);
  if (m.meetingNo !== undefined) docObj.meetingNo = m.meetingNo;
  if (m.chairPersonBranch) docObj.chairPersonBranch = clampStr(m.chairPersonBranch, 120);
  if (m.chairPersonPhone) docObj.chairPersonPhone = clampStr(m.chairPersonPhone, 40);
  if (m.teachers) docObj.teachers = stripUndefinedDeep(m.teachers.slice(0, 60));
  if (m.vicePrincipal) docObj.vicePrincipal = clampStr(m.vicePrincipal, 150);
  if (m.vicePrincipalTitle) docObj.vicePrincipalTitle = clampStr(m.vicePrincipalTitle, 120);
  if (m.vicePrincipalPhone) docObj.vicePrincipalPhone = clampStr(m.vicePrincipalPhone, 40);
  if (m.principal) docObj.principal = clampStr(m.principal, 150);
  if (m.principalTitle) docObj.principalTitle = clampStr(m.principalTitle, 120);
  if (m.principalPhone) docObj.principalPhone = clampStr(m.principalPhone, 40);
  if (m.discussions) docObj.discussions = stripUndefinedDeep(m.discussions.slice(0, 60));
  if (m.district) docObj.district = clampStr(m.district, 120);
  if (m.city) docObj.city = clampStr(m.city, 120);
  if (m.maarifModelAligned !== undefined) docObj.maarifModelAligned = Boolean(m.maarifModelAligned);
  if (m.notes) docObj.notes = clampStr(m.notes, 5000);
  if (m.attachments) docObj.attachments = sanitizeAttachmentsArray(m.attachments, 15);
  return docObj;
}

export function deserializeDepartmentMinuteFromCloud(data: Record<string, any>): DepartmentMinutes {
  return {
    id: data.id,
    title: data.title || '',
    term: data.term || '1. Dönem Başı',
    date: data.date || '',
    meetingTime: data.meetingTime,
    meetingPlace: data.meetingPlace,
    meetingNo: data.meetingNo,
    academicYear: data.academicYear || '',
    chairPerson: data.chairPerson || '',
    chairPersonBranch: data.chairPersonBranch,
    chairPersonPhone: data.chairPersonPhone,
    attendees: Array.isArray(data.attendees) ? data.attendees : [],
    teachers: data.teachers,
    vicePrincipal: data.vicePrincipal,
    vicePrincipalTitle: data.vicePrincipalTitle,
    vicePrincipalPhone: data.vicePrincipalPhone,
    principal: data.principal,
    principalTitle: data.principalTitle,
    principalPhone: data.principalPhone,
    agendaItems: Array.isArray(data.agendaItems) ? data.agendaItems : [],
    decisions: Array.isArray(data.decisions) ? data.decisions : [],
    discussions: data.discussions,
    schoolName: data.schoolName || '',
    district: data.district,
    city: data.city,
    maarifModelAligned: data.maarifModelAligned,
    notes: data.notes,
    attachments: data.attachments
  };
}

export function serializeCalendarEventForCloud(c: CalendarEvent, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(c.id);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    title: clampStr(c.title || 'Etkinlik', 240),
    date: clampStr(c.date || '', 64),
    type: clampStr(c.type || 'prova', 64)
  };
  if (c.time) docObj.time = clampStr(c.time, 40);
  if (c.description) docObj.description = clampStr(c.description, 3000);
  if (c.location) docObj.location = clampStr(c.location, 200);
  if (c.relatedStudentId) docObj.relatedStudentId = clampStr(c.relatedStudentId, 128);
  if (c.relatedEnsembleId) docObj.relatedEnsembleId = clampStr(c.relatedEnsembleId, 128);
  if (c.isCompleted !== undefined) docObj.isCompleted = Boolean(c.isCompleted);
  if (c.completed !== undefined) docObj.completed = Boolean(c.completed);
  if (c.reminder !== undefined) docObj.reminder = Boolean(c.reminder);
  if (c.priority) docObj.priority = c.priority;
  if (c.assignedStudentIds) docObj.assignedStudentIds = c.assignedStudentIds.slice(0, 200);
  if (c.assignedEnsembleIds) docObj.assignedEnsembleIds = c.assignedEnsembleIds.slice(0, 50);
  if (c.repertoireSongs) docObj.repertoireSongs = c.repertoireSongs.slice(0, 100);
  if (c.sheetMusicAttachments) docObj.sheetMusicAttachments = sanitizeAttachmentsArray(c.sheetMusicAttachments, 15);
  if (c.isNonClassEvent !== undefined) docObj.isNonClassEvent = Boolean(c.isNonClassEvent);
  return docObj;
}

export function deserializeCalendarEventFromCloud(data: Record<string, any>): CalendarEvent {
  return {
    id: data.id,
    title: data.title || '',
    date: data.date || '',
    time: data.time,
    type: data.type || 'prova',
    description: data.description,
    location: data.location,
    relatedStudentId: data.relatedStudentId,
    relatedEnsembleId: data.relatedEnsembleId,
    isCompleted: data.isCompleted,
    completed: data.completed,
    reminder: data.reminder,
    priority: data.priority,
    assignedStudentIds: data.assignedStudentIds,
    assignedEnsembleIds: data.assignedEnsembleIds,
    repertoireSongs: data.repertoireSongs,
    sheetMusicAttachments: data.sheetMusicAttachments,
    isNonClassEvent: data.isNonClassEvent
  };
}

export function serializeWeeklySlotForCloud(w: WeeklyScheduleSlot, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(w.id);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    day: clampStr(w.day || 'Pazartesi', 40),
    startTime: clampStr(w.startTime || '09:00', 20),
    endTime: clampStr(w.endTime || '09:40', 20),
    classNameOrGrade: clampStr(w.classNameOrGrade || '', 120),
    subject: clampStr(w.subject || '', 240),
    classroom: clampStr(w.classroom || '', 120)
  };
  if (w.color) docObj.color = clampStr(w.color, 40);
  if (w.ensembleId) docObj.ensembleId = clampStr(w.ensembleId, 128);
  return docObj;
}

export function deserializeWeeklySlotFromCloud(data: Record<string, any>): WeeklyScheduleSlot {
  return {
    id: data.id,
    day: data.day || 'Pazartesi',
    startTime: data.startTime || '09:00',
    endTime: data.endTime || '09:40',
    classNameOrGrade: data.classNameOrGrade || '',
    subject: data.subject || '',
    classroom: data.classroom || '',
    color: data.color,
    ensembleId: data.ensembleId
  };
}

export function serializeEventPlanningForCloud(ev: EventPlanningItem, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(ev.id);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    title: clampStr(ev.title || 'Etkinlik Planı', 240),
    date: clampStr(ev.date || '', 64),
    time: clampStr(ev.time || '', 64),
    location: clampStr(ev.location || '', 200),
    participants: stripUndefinedDeep(
      (ev.participants || []).slice(0, 300).map((p) => ({
        ...p,
        attachmentUrl: p.attachmentUrl && p.attachmentUrl.length <= 60000 ? p.attachmentUrl : undefined,
        attachments: p.attachments ? sanitizeAttachmentsArray(p.attachments, 5) : undefined
      }))
    ),
    enrolledAt: clampStr(ev.createdAt || new Date().toISOString().split('T')[0], 64)
  };
  if (ev.description) docObj.description = clampStr(ev.description, 3000);
  if (ev.category) docObj.category = clampStr(ev.category, 40);
  if (ev.status) docObj.status = clampStr(ev.status, 40);
  if (ev.isArchived !== undefined) docObj.isArchived = Boolean(ev.isArchived);
  if (ev.reminder !== undefined) docObj.reminder = Boolean(ev.reminder);
  if (ev.generalDocuments) docObj.generalDocuments = sanitizeAttachmentsArray(ev.generalDocuments, 15);
  return docObj;
}

export function deserializeEventPlanningFromCloud(data: Record<string, any>): EventPlanningItem {
  return {
    id: data.id,
    title: data.title || '',
    date: data.date || '',
    time: data.time || '',
    location: data.location || '',
    description: data.description,
    category: data.category,
    status: data.status,
    isArchived: data.isArchived,
    reminder: data.reminder,
    participants: Array.isArray(data.participants) ? data.participants : [],
    generalDocuments: data.generalDocuments,
    createdAt: data.enrolledAt || new Date().toISOString().split('T')[0]
  };
}

export function serializeClassAttendanceForCloud(rec: ClassAttendanceRecord, ownerUid: string): Record<string, any> {
  const id = sanitizeDocId(rec.id);
  const { value: safeAttUrl, omitted } = clampLargeUrl(rec.attachmentUrl, 450000);
  const docObj: Record<string, any> = {
    id,
    workspaceId: WORKSPACE_ID,
    ownerUid: sanitizeDocId(ownerUid),
    classNameOrGrade: clampStr(rec.classNameOrGrade || '', 120),
    date: clampStr(rec.date || '', 64),
    records: stripUndefinedDeep(rec.records || {})
  };
  if (rec.topic) docObj.topic = clampStr(rec.topic, 300);
  if (rec.songTitle) docObj.songTitle = clampStr(rec.songTitle, 240);
  if (rec.notes) docObj.notes = stripUndefinedDeep(rec.notes);
  if (rec.generalNote) docObj.generalNote = clampStr(rec.generalNote, 2000);
  if (rec.attachmentName) docObj.attachmentName = clampStr(rec.attachmentName, 260);
  if (safeAttUrl) docObj.attachmentUrl = safeAttUrl;
  if (rec.attachmentType) docObj.attachmentType = rec.attachmentType;
  if (rec.createdAt) docObj.enrolledAt = clampStr(rec.createdAt, 64);
  if (omitted) docObj.cloudFileOmitted = true;
  return docObj;
}

export function deserializeClassAttendanceFromCloud(data: Record<string, any>): ClassAttendanceRecord {
  return {
    id: data.id,
    classNameOrGrade: data.classNameOrGrade || '',
    date: data.date || '',
    topic: data.topic,
    songTitle: data.songTitle,
    records: data.records || {},
    notes: data.notes,
    generalNote: data.generalNote,
    attachmentName: data.attachmentName,
    attachmentUrl: data.attachmentUrl,
    attachmentType: data.attachmentType,
    createdAt: data.enrolledAt
  };
}

// ==========================================
// Cloud Sync Operations
// ==========================================

export async function syncCollectionItemsDiff(
  collectionName: CloudCollectionName,
  serializedItems: Array<Record<string, any>>,
  actorUid: string,
  options?: { deleteMissing?: boolean }
): Promise<{ written: number; deleted: number }> {
  const colPath = collectionName;
  const currentIds = new Set(serializedItems.map((item) => item.id as string));
  let written = 0;
  let deleted = 0;

  try {
    // Identify items whose payload hash changed
    const toWrite: Array<Record<string, any>> = [];
    for (const item of serializedItems) {
      const key = `${collectionName}/${item.id}`;
      const hash = JSON.stringify(item);
      if (lastSyncedHashes.get(key) !== hash) {
        toWrite.push(item);
      }
    }

    // Write changed items in batches of up to 20
    for (let i = 0; i < toWrite.length; i += 20) {
      const chunk = toWrite.slice(i, i + 20);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const key = `${collectionName}/${item.id}`;
        const docRef = doc(db, colPath, item.id);
        let meta = existingCloudMeta.get(key);
        if (!meta) {
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            const d = snap.data();
            meta = { ownerUid: d.ownerUid, createdAt: d.createdAt };
            existingCloudMeta.set(key, meta);
          }
        }
        if (meta) {
          batch.set(docRef, {
            ...item,
            ownerUid: meta.ownerUid,
            createdAt: meta.createdAt,
            updatedAt: serverTimestamp()
          });
        } else {
          batch.set(docRef, {
            ...item,
            ownerUid: sanitizeDocId(actorUid),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
        lastSyncedHashes.set(key, JSON.stringify(item));
        written++;
      }
      await batch.commit();
    }

    // Delete items that exist in cloud meta but were removed locally
    if (options?.deleteMissing !== false) {
      const toDelete: string[] = [];
      for (const key of existingCloudMeta.keys()) {
        if (key.startsWith(`${collectionName}/`)) {
          const docId = key.slice(collectionName.length + 1);
          if (!currentIds.has(docId)) {
            toDelete.push(docId);
          }
        }
      }
      for (const docId of toDelete) {
        const docRef = doc(db, colPath, docId);
        await deleteDoc(docRef);
        existingCloudMeta.delete(`${collectionName}/${docId}`);
        lastSyncedHashes.delete(`${collectionName}/${docId}`);
        deleted++;
      }
    }

    return { written, deleted };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}

export async function savePortalMetaToCloud(
  meta: Omit<PortalMetaConfig, 'id' | 'ownerUid'>,
  actorUid: string
): Promise<void> {
  const path = 'portal_meta/config';
  try {
    const docRef = doc(db, 'portal_meta', 'config');
    const snap = await getDoc(docRef);
    const { value: safeLogo } = clampLargeUrl(meta.schoolLogo || '', 340000);
    const payload = stripUndefinedDeep({
      id: 'config',
      portalTitle: clampStr(meta.portalTitle || 'Müzik Asistan', 120),
      schoolName: clampStr(meta.schoolName || 'Okul Müzik Zümresi', 200),
      teacherName: clampStr(meta.teacherName || 'Müzik Öğretmeni', 150),
      headerNotice: clampStr(meta.headerNotice || '', 500),
      schoolLogo: safeLogo || null,
      publicShowcaseEnabled: Boolean(meta.publicShowcaseEnabled),
      autoSyncEnabled: Boolean(meta.autoSyncEnabled),
      appSettings: meta.appSettings ? stripUndefinedDeep(meta.appSettings) : {}
    });

    if (snap.exists()) {
      const ex = snap.data();
      await setDoc(docRef, {
        ...payload,
        ownerUid: ex.ownerUid,
        createdAt: ex.createdAt,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        ownerUid: sanitizeDocId(actorUid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updatePublicShowcaseInCloud(
  showcase: Omit<PublicShowcaseData, 'id'>,
  actorUid: string
): Promise<void> {
  const path = 'public_showcase/summary';
  try {
    const docRef = doc(db, 'public_showcase', 'summary');
    const snap = await getDoc(docRef);
    const payload = stripUndefinedDeep({
      id: 'summary',
      portalTitle: clampStr(showcase.portalTitle || 'Armoni Müzik Portalı', 120),
      schoolName: clampStr(showcase.schoolName || 'Okul Müzik Zümresi', 200),
      headerNotice: clampStr(showcase.headerNotice || '', 500),
      ensemblesSummary: (showcase.ensemblesSummary || []).slice(0, 50),
      upcomingEventsSummary: (showcase.upcomingEventsSummary || []).slice(0, 50)
    });
    if (snap.exists()) {
      const ex = snap.data();
      await setDoc(docRef, {
        ...payload,
        ownerUid: ex.ownerUid,
        createdAt: ex.createdAt,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        ownerUid: sanitizeDocId(actorUid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function writeAuditLogToCloud(
  action: string,
  collectionName: string,
  summary: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `audit_logs/${id}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      workspaceId: WORKSPACE_ID,
      action: clampStr(action, 80),
      collectionName: clampStr(collectionName, 80),
      summary: clampStr(summary, 400),
      actorUid: sanitizeDocId(user.uid),
      actorEmail: clampStr(user.email || '', 254),
      createdAt: serverTimestamp()
    });
  } catch (err) {
    // Non-fatal if non-admin or offline
    console.warn('Audit log write skipped:', err);
  }
}

export async function addAuthorizedStaffInCloud(
  targetUid: string,
  email: string,
  displayName: string,
  role: 'admin' | 'teacher'
): Promise<void> {
  const actor = auth.currentUser;
  if (!actor) throw new Error('Oturum açık değil.');
  const safeUid = sanitizeDocId(targetUid);
  const path = `admins/${safeUid}`;
  try {
    const docRef = doc(db, 'admins', safeUid);
    const snap = await getDoc(docRef);
    const base = {
      uid: safeUid,
      email: clampStr(email.trim(), 254),
      displayName: clampStr(displayName.trim() || email.split('@')[0], 150),
      role
    };
    if (snap.exists()) {
      const ex = snap.data();
      await setDoc(docRef, {
        ...base,
        addedByUid: ex.addedByUid,
        createdAt: ex.createdAt,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(docRef, {
        ...base,
        addedByUid: sanitizeDocId(actor.uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    await writeAuditLogToCloud('Yetki Atama', 'admins', `${email} (${role}) olarak yetkilendirildi.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAuthorizedStaffInCloud(targetUid: string): Promise<void> {
  const safeUid = sanitizeDocId(targetUid);
  const path = `admins/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'admins', safeUid));
    await writeAuditLogToCloud('Yetki Kaldırma', 'admins', `UID ${safeUid} yetkisi kaldırıldı.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeWorkspaceCollection<T>(
  collectionName: CloudCollectionName,
  deserializer: (data: Record<string, any>) => T,
  onData: (items: T[]) => void
): () => void {
  const q = query(
    collection(db, collectionName),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(500)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const hydrated = deserializer(data);
        items.push(hydrated);
        // Update meta & hash cache with canonical serialized representation
        const { createdAt, updatedAt, ...rest } = data;
        recordCloudMeta(collectionName, data.id || docSnap.id, data.ownerUid, createdAt, rest);
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, collectionName);
    }
  );
}

export function subscribePortalMeta(
  onData: (meta: PortalMetaConfig | null) => void
): () => void {
  const docRef = doc(db, 'portal_meta', 'config');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PortalMetaConfig);
      } else {
        onData(null);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'portal_meta/config');
    }
  );
}

export function subscribePublicShowcase(
  onData: (showcase: PublicShowcaseData | null) => void
): () => void {
  const docRef = doc(db, 'public_showcase', 'summary');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PublicShowcaseData);
      } else {
        onData(null);
      }
    },
    (error) => {
      // Do not crash unauthenticated showcase view on transient offline errors
      console.warn('Public showcase listener:', error?.message);
    }
  );
}

export function subscribeAdminList(
  onData: (admins: AdminUserRecord[]) => void
): () => void {
  const q = query(collection(db, 'admins'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: AdminUserRecord[] = [];
      snap.forEach((d) => list.push(d.data() as AdminUserRecord));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'admins');
    }
  );
}

export function subscribeAuditLogs(
  onData: (logs: AuditLogEntry[]) => void
): () => void {
  const q = query(
    collection(db, 'audit_logs'),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: AuditLogEntry[] = [];
      snap.forEach((d) => list.push(d.data() as AuditLogEntry));
      list.sort((a, b) => {
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tB - tA;
      });
      onData(list);
    },
    (error) => {
      console.warn('Audit logs listener warning:', error?.message);
    }
  );
}

export async function checkPortalMetaExists(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'portal_meta', 'config'));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'portal_meta/config');
  }
}

export async function fetchAllCloudCollectionsOnce() {
  const loadCol = async <T>(name: CloudCollectionName, deser: (d: Record<string, any>) => T): Promise<T[]> => {
    try {
      const q = query(collection(db, name), where('workspaceId', '==', WORKSPACE_ID), limit(500));
      const snap = await getDocs(q);
      const list: T[] = [];
      snap.forEach((d) => list.push(deser(d.data())));
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, name);
    }
  };
  const [
    students,
    ensembles,
    archiveItems,
    lessonPlans,
    presentations,
    departmentMinutes,
    calendarEvents,
    weeklySlots,
    eventPlanningList,
    classAttendanceRecords
  ] = await Promise.all([
    loadCol('students', deserializeStudentFromCloud),
    loadCol('ensembles', deserializeEnsembleFromCloud),
    loadCol('archive_items', deserializeArchiveItemFromCloud),
    loadCol('lesson_plans', deserializeLessonPlanFromCloud),
    loadCol('presentations', deserializePresentationFromCloud),
    loadCol('department_minutes', deserializeDepartmentMinuteFromCloud),
    loadCol('calendar_events', deserializeCalendarEventFromCloud),
    loadCol('weekly_slots', deserializeWeeklySlotFromCloud),
    loadCol('event_planning', deserializeEventPlanningFromCloud),
    loadCol('class_attendance', deserializeClassAttendanceFromCloud)
  ]);

  return {
    students,
    ensembles,
    archiveItems,
    lessonPlans,
    presentations,
    departmentMinutes,
    calendarEvents,
    weeklySlots,
    eventPlanningList,
    classAttendanceRecords
  };
}
