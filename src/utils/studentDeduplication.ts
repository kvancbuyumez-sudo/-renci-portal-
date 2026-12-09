import { Student, StudentSongPiece, ExtraWorkSession, ParentMeetingRecord, ProgressAssessment } from '../types';
import { toTurkishLowerCase } from './turkishSearch';

/**
 * Normalizes text for robust comparison
 */
function cleanText(str?: string): string {
  if (!str) return '';
  return toTurkishLowerCase(str.trim().replace(/\s+/g, ' '));
}

/**
 * Normalizes student number
 */
function cleanNumber(num?: string | number): string {
  if (!num) return '';
  return String(num).trim().toLowerCase();
}

/**
 * Checks if a candidate student already exists in the system
 */
export function checkStudentDuplicate(
  existingStudents: Student[],
  candidate: { fullName?: string; studentNumber?: string; grade?: string },
  excludeId?: string
): { isDuplicate: boolean; matchedStudent: Student | null; reason: 'number' | 'name_and_grade' | null } {
  const cNum = cleanNumber(candidate.studentNumber);
  const cName = cleanText(candidate.fullName);
  const cGrade = cleanText(candidate.grade);

  for (const s of existingStudents) {
    if (excludeId && s.id === excludeId) continue;

    const sNum = cleanNumber(s.studentNumber);
    if (cNum && sNum && cNum === sNum) {
      return { isDuplicate: true, matchedStudent: s, reason: 'number' };
    }

    const sName = cleanText(s.fullName);
    const sGrade = cleanText(s.grade);
    if (cName && sName && cName === sName && (!cGrade || !sGrade || cGrade === sGrade)) {
      return { isDuplicate: true, matchedStudent: s, reason: 'name_and_grade' };
    }
  }

  return { isDuplicate: false, matchedStudent: null, reason: null };
}

/**
 * Merges two student objects into one complete, comprehensive record
 */
export function mergeTwoStudents(primary: Student, incoming: Student): Student {
  // 1. Photos: prefer custom uploaded / base64 or high quality photo over placeholder avatars
  let chosenPhoto = primary.photoUrl || incoming.photoUrl;
  const isPrimaryAvatar = primary.photoUrl?.includes('unsplash') || primary.photoUrl?.includes('avatar') || !primary.photoUrl;
  const isIncomingReal = incoming.photoUrl && !incoming.photoUrl.includes('unsplash') && !incoming.photoUrl.includes('avatar');
  if (isPrimaryAvatar && isIncomingReal) {
    chosenPhoto = incoming.photoUrl;
  }

  // 2. Gender
  const chosenGender = primary.gender || incoming.gender;

  // 3. Contact & Phone
  const studentPhone = primary.studentPhone?.trim() || incoming.studentPhone?.trim() || '';
  const studentEmail = primary.studentEmail?.trim() || incoming.studentEmail?.trim() || '';
  const uniformSize = primary.uniformSize || incoming.uniformSize;

  // 4. Parent Info
  const parentInfo = {
    motherName: primary.parentInfo?.motherName?.trim() || incoming.parentInfo?.motherName?.trim() || '',
    motherPhone: primary.parentInfo?.motherPhone?.trim() || incoming.parentInfo?.motherPhone?.trim() || '',
    motherEmail: primary.parentInfo?.motherEmail?.trim() || incoming.parentInfo?.motherEmail?.trim() || '',
    motherJob: primary.parentInfo?.motherJob?.trim() || incoming.parentInfo?.motherJob?.trim() || '',
    fatherName: primary.parentInfo?.fatherName?.trim() || incoming.parentInfo?.fatherName?.trim() || '',
    fatherPhone: primary.parentInfo?.fatherPhone?.trim() || incoming.parentInfo?.fatherPhone?.trim() || '',
    fatherEmail: primary.parentInfo?.fatherEmail?.trim() || incoming.parentInfo?.fatherEmail?.trim() || '',
    fatherJob: primary.parentInfo?.fatherJob?.trim() || incoming.parentInfo?.fatherJob?.trim() || '',
    emergencyNote: primary.parentInfo?.emergencyNote?.trim() || incoming.parentInfo?.emergencyNote?.trim() || ''
  };

  // 5. Instrument Info
  const playsInstrument = Boolean(primary.instrumentInfo?.playsInstrument || incoming.instrumentInfo?.playsInstrument);
  const instrumentName = primary.instrumentInfo?.instrumentName?.trim() || incoming.instrumentInfo?.instrumentName?.trim() || '';
  const instructorName = primary.instrumentInfo?.instructorName?.trim() || incoming.instrumentInfo?.instructorName?.trim() || '';
  const institution = primary.instrumentInfo?.institution?.trim() || incoming.instrumentInfo?.institution?.trim() || '';
  const experienceYears = Math.max(
    Number(primary.instrumentInfo?.experienceYears) || 0,
    Number(incoming.instrumentInfo?.experienceYears) || 0
  ) || 1;
  const level = primary.instrumentInfo?.level || incoming.instrumentInfo?.level || 'Başlangıç';
  const lessonStatus = primary.instrumentInfo?.lessonStatus || incoming.instrumentInfo?.lessonStatus || primary.lessonStatus || incoming.lessonStatus || 'Devam Ediyor';
  const hasOwnInstrument = Boolean(primary.instrumentInfo?.hasOwnInstrument || incoming.instrumentInfo?.hasOwnInstrument);
  const instNotes = [primary.instrumentInfo?.notes, incoming.instrumentInfo?.notes].filter(Boolean).join(' | ');

  // 6. Merge Repertoire Songs (dedup by song title)
  const songMap = new Map<string, StudentSongPiece>();
  [...(incoming.instrumentInfo?.repertoireSongs || []), ...(primary.instrumentInfo?.repertoireSongs || [])].forEach((song) => {
    const key = cleanText(song.title);
    if (!songMap.has(key)) {
      songMap.set(key, song);
    } else {
      // Keep best attachment / note
      const existing = songMap.get(key)!;
      songMap.set(key, {
        ...existing,
        composer: existing.composer || song.composer,
        fileUrl: existing.fileUrl || song.fileUrl,
        fileName: existing.fileName || song.fileName,
        fileType: existing.fileType || song.fileType,
        notes: [existing.notes, song.notes].filter(Boolean).join(' | ')
      });
    }
  });

  // 7. Merge Extra Work Sessions (Etütler)
  const etutMap = new Map<string, ExtraWorkSession>();
  [...(incoming.extraWorkSessions || []), ...(primary.extraWorkSessions || [])].forEach((ew) => {
    const key = `${ew.date}_${ew.time}_${cleanText(ew.topic)}`;
    if (!etutMap.has(key)) {
      etutMap.set(key, ew);
    }
  });

  // 8. Merge Parent Meetings
  const meetingMap = new Map<string, ParentMeetingRecord>();
  [...(incoming.parentMeetings || []), ...(primary.parentMeetings || [])].forEach((pm) => {
    const key = `${pm.date}_${pm.person}_${cleanText(pm.topic)}`;
    if (!meetingMap.has(key)) {
      meetingMap.set(key, pm);
    }
  });

  // 9. Merge Progress Assessments
  const assessmentMap = new Map<string, ProgressAssessment>();
  [...(incoming.progressAssessments || []), ...(primary.progressAssessments || [])].forEach((pa) => {
    const key = `${pa.date}_${cleanText(pa.teacherComment)}`;
    if (!assessmentMap.has(key)) {
      assessmentMap.set(key, pa);
    }
  });

  // 10. Merge Ensemble IDs
  const assignedEnsembleIds = Array.from(
    new Set([...(primary.assignedEnsembleIds || []), ...(incoming.assignedEnsembleIds || [])])
  );

  // 11. General Notes
  const generalNotes = [primary.generalNotes, incoming.generalNotes]
    .filter((n) => Boolean(n && n.trim()))
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .join(' \n');

  return {
    id: primary.id,
    studentNumber: primary.studentNumber || incoming.studentNumber,
    fullName: primary.fullName || incoming.fullName,
    grade: primary.grade || incoming.grade,
    gender: chosenGender,
    photoUrl: chosenPhoto,
    studentPhone,
    studentEmail,
    uniformSize,
    lessonStatus,
    instrumentInfo: {
      playsInstrument,
      instrumentName,
      instructorName,
      institution,
      experienceYears,
      level,
      lessonStatus,
      hasOwnInstrument,
      notes: instNotes,
      repertoireSongs: Array.from(songMap.values())
    },
    parentInfo,
    progressAssessments: Array.from(assessmentMap.values()),
    extraWorkSessions: Array.from(etutMap.values()),
    parentMeetings: Array.from(meetingMap.values()),
    musicSkills: primary.musicSkills || incoming.musicSkills,
    assignedEnsembleIds,
    generalNotes,
    createdAt: primary.createdAt || incoming.createdAt || new Date().toISOString().split('T')[0]
  };
}

/**
 * Scans a list of students and automatically merges all duplicate records
 */
export function mergeAllDuplicates(students: Student[]): {
  mergedStudents: Student[];
  duplicatesMergedCount: number;
  duplicateGroupsCount: number;
  groupDetails: Array<{ name: string; number: string; count: number }>;
} {
  const groups: Map<string, Student[]> = new Map();

  for (const s of students) {
    const num = cleanNumber(s.studentNumber);
    const name = cleanText(s.fullName);
    const grade = cleanText(s.grade);

    // Primary grouping key: student number if available, otherwise name+grade
    let key = '';
    if (num) {
      key = `num_${num}`;
    } else if (name) {
      key = `name_${name}_${grade}`;
    } else {
      key = `id_${s.id}`;
    }

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(s);
  }

  // Also check secondary grouping (if some had different number format but identical full name and grade)
  const nameGroups: Map<string, Student[]> = new Map();
  for (const [, list] of groups.entries()) {
    const rep = list[0];
    const nameKey = `${cleanText(rep.fullName)}_${cleanText(rep.grade)}`;
    if (!nameGroups.has(nameKey)) {
      nameGroups.set(nameKey, []);
    }
    nameGroups.get(nameKey)!.push(...list);
  }

  const finalMerged: Student[] = [];
  let duplicatesMergedCount = 0;
  let duplicateGroupsCount = 0;
  const groupDetails: Array<{ name: string; number: string; count: number }> = [];

  for (const [, cluster] of nameGroups.entries()) {
    if (cluster.length === 1) {
      finalMerged.push(cluster[0]);
    } else {
      // Merge all items in cluster into one
      let consolidated = cluster[0];
      for (let i = 1; i < cluster.length; i++) {
        consolidated = mergeTwoStudents(consolidated, cluster[i]);
      }
      finalMerged.push(consolidated);
      duplicatesMergedCount += cluster.length - 1;
      duplicateGroupsCount += 1;
      groupDetails.push({
        name: consolidated.fullName,
        number: consolidated.studentNumber,
        count: cluster.length
      });
    }
  }

  return {
    mergedStudents: finalMerged,
    duplicatesMergedCount,
    duplicateGroupsCount,
    groupDetails
  };
}
