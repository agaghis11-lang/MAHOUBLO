import { createEmptySchoolBundle, createSeedDatabase } from '../data/seedData';
import { INITIAL_EXAM_PAPERS } from '../data/sampleExamPapers';
import type { AppDatabase, GradeRecord, SchoolInfo, SchoolWorkspaceBundle } from '../types/education';
import { createEmptyTeacherWorkspace } from './teacherWorkspace';

const STORAGE_KEY = 'mahoubloeduc_db_v2';

export function syncSelectedSchoolToRoot(db: AppDatabase): AppDatabase {
  const activeId = db.selectedSchoolId ?? db.schools[0]?.id ?? db.school.id;
  const bundle = db.schoolWorkspaces?.[activeId];
  if (!bundle) {
    return db;
  }
  return {
    ...db,
    selectedSchoolId: activeId,
    school: bundle.school,
    identity: db.isSuperAdmin ? db.adminIdentity : bundle.directorIdentity,
    students: bundle.students,
    cepCandidates: bundle.cepCandidates,
    lessonPlans: bundle.lessonPlans,
    grades: bundle.grades,
    bulletins: bundle.bulletins,
    attendanceRecords: bundle.attendanceRecords,
    staffAttendanceRecords: bundle.staffAttendanceRecords,
    gradeCorrections: bundle.gradeCorrections,
    examPapers: bundle.examPapers,
    quickNotes: bundle.quickNotes,
    teachers: bundle.teachers,
    careerEntries: bundle.careerEntries,
    schoolActivityLog: bundle.schoolActivityLog,
    onlineTrainings: bundle.onlineTrainings,
    parents: bundle.parents,
  };
}

export function loadDatabase(): AppDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed || typeof parsed !== 'object' || !parsed.identity || !parsed.school) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    const seed = createSeedDatabase();
    const normalizeStudents = (list: unknown) =>
      Array.isArray(list)
        ? list.map((st: any) => ({
            ...st,
            nationalite: st.nationalite ?? 'Béninoise',
            npi: st.npi ?? '',
          }))
        : [];

    const normalizeGrades = (gradesList: unknown): GradeRecord[] => {
      if (!Array.isArray(gradesList)) return [];
      return gradesList.map((g: any) => {
        const rawScores = (g && typeof g === 'object' && g.scores) || {};
        return {
          studentId: String(g.studentId || ''),
          trimestre: g.trimestre === 1 || g.trimestre === 2 || g.trimestre === 3 ? g.trimestre : 1,
          scores: {
            expressionEcrite: rawScores.expressionEcrite ?? rawScores.francais ?? null,
            lecture: rawScores.lecture ?? rawScores.francais ?? null,
            es: rawScores.es ?? rawScores.histoireGeo ?? rawScores.ecm ?? null,
            est: rawScores.est ?? null,
            mathematiques: rawScores.mathematiques ?? rawScores.maths ?? null,
            dictee: rawScores.dictee ?? null,
            dessin: rawScores.dessin ?? null,
            chantPoesieConte: rawScores.chantPoesieConte ?? null,
            eps: rawScores.eps ?? null,
          },
        };
      });
    };

    const normalizeTeachers = (rawTeachers: unknown, schoolName: string, communeName: string) => {
      if (!Array.isArray(rawTeachers)) return [];
      return rawTeachers.map((t: any) => {
        const baseWs =
          t.workspace ?? createEmptyTeacherWorkspace(t, schoolName, communeName);
        return {
          ...t,
          email: t.email ?? '',
          workspace: {
            ...baseWs,
            students: normalizeStudents(baseWs.students),
            grades: normalizeGrades(baseWs.grades),
          },
        };
      });
    };

    const parsedSchool: SchoolInfo = {
      ...seed.school,
      ...parsed.school,
      id: parsed.school.id || seed.school.id,
      loginIdentifier: parsed.school.loginIdentifier || seed.school.loginIdentifier,
      loginPassword:
        parsed.school.loginPassword && parsed.school.loginPassword.length === 8
          ? parsed.school.loginPassword
          : seed.school.loginPassword,
    };

    const rawSchools: SchoolInfo[] =
      Array.isArray(parsed.schools) && parsed.schools.length > 0
        ? parsed.schools.map((sch) => ({
            ...seed.school,
            ...sch,
            id: sch.id || `sch_${Date.now()}`,
            loginIdentifier: sch.loginIdentifier || seed.school.loginIdentifier,
            loginPassword:
              sch.loginPassword && sch.loginPassword.length === 8
                ? sch.loginPassword
                : seed.school.loginPassword,
          }))
        : [parsedSchool];

    const schoolWorkspaces: Record<string, SchoolWorkspaceBundle> = {};
    const existingWorkspaces =
      parsed.schoolWorkspaces && typeof parsed.schoolWorkspaces === 'object'
        ? parsed.schoolWorkspaces
        : {};

    for (const sch of rawSchools) {
      const existingWs = existingWorkspaces[sch.id];
      if (existingWs) {
        schoolWorkspaces[sch.id] = {
          ...createEmptySchoolBundle(sch),
          ...existingWs,
          school: sch,
          directorIdentity: {
            ...createEmptySchoolBundle(sch).directorIdentity,
            ...(existingWs.directorIdentity || {}),
          },
          students: normalizeStudents(existingWs.students),
          grades: normalizeGrades(existingWs.grades),
          teachers: normalizeTeachers(existingWs.teachers, sch.nom, sch.commune),
        };
      } else if (sch.id === parsedSchool.id) {
        schoolWorkspaces[sch.id] = {
          school: sch,
          directorIdentity: { ...seed.identity, ...parsed.identity, ecoleService: sch.nom },
          students: normalizeStudents(parsed.students),
          cepCandidates: Array.isArray(parsed.cepCandidates) ? parsed.cepCandidates : [],
          lessonPlans: Array.isArray(parsed.lessonPlans) ? parsed.lessonPlans : [],
          grades: normalizeGrades(parsed.grades),
          bulletins: Array.isArray(parsed.bulletins) ? parsed.bulletins : [],
          attendanceRecords: Array.isArray(parsed.attendanceRecords) ? parsed.attendanceRecords : [],
          staffAttendanceRecords: Array.isArray(parsed.staffAttendanceRecords)
            ? parsed.staffAttendanceRecords
            : [],
          gradeCorrections: Array.isArray(parsed.gradeCorrections) ? parsed.gradeCorrections : [],
          examPapers:
            Array.isArray(parsed.examPapers) && parsed.examPapers.length > 0
              ? parsed.examPapers
              : [...INITIAL_EXAM_PAPERS],
          quickNotes: Array.isArray(parsed.quickNotes) ? parsed.quickNotes : [],
          teachers: normalizeTeachers(parsed.teachers, sch.nom, sch.commune),
          careerEntries: Array.isArray(parsed.careerEntries) ? parsed.careerEntries : [],
          schoolActivityLog: Array.isArray(parsed.schoolActivityLog) ? parsed.schoolActivityLog : [],
          onlineTrainings: Array.isArray(parsed.onlineTrainings) ? parsed.onlineTrainings : [],
          parents: Array.isArray(parsed.parents) ? parsed.parents : [],
        };
      } else {
        schoolWorkspaces[sch.id] = createEmptySchoolBundle(sch);
      }
    }

    const selectedSchoolId =
      parsed.selectedSchoolId && schoolWorkspaces[parsed.selectedSchoolId]
        ? parsed.selectedSchoolId
        : rawSchools[0].id;

    const storedAdminId = parsed.adminCredentials?.identifier?.trim();
    const storedAdminPwd = parsed.adminCredentials?.password?.trim();
    const shouldUseUpdatedDefaultAdmin =
      !storedAdminId ||
      (storedAdminId === 'ADMIN-MNS' && (!storedAdminPwd || storedAdminPwd === 'Mns@2026'));

    const hydrated: AppDatabase = {
      ...seed,
      ...parsed,
      hasRegisteredAccount: true,
      loggedTeacherId: parsed.loggedTeacherId ?? null,
      adminIdentity: {
        ...seed.adminIdentity,
        ...(parsed.adminIdentity || {}),
        email: parsed.adminIdentity?.email?.trim() || seed.adminIdentity.email,
      },
      adminCredentials: shouldUseUpdatedDefaultAdmin
        ? { ...seed.adminCredentials }
        : {
            identifier: storedAdminId,
            password: storedAdminPwd || seed.adminCredentials.password,
          },
      schools: rawSchools,
      schoolWorkspaces,
      selectedSchoolId,
      isSuperAdmin: Boolean(parsed.isSuperAdmin),
      globalActivityLog: Array.isArray(parsed.globalActivityLog)
        ? parsed.globalActivityLog
        : Array.isArray(parsed.schoolActivityLog)
          ? parsed.schoolActivityLog
          : [],
    };

    return syncSelectedSchoolToRoot(hydrated);
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: AppDatabase): AppDatabase {
  const updated: AppDatabase = {
    ...db,
    lastUpdated: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Keep in-memory state if storage quota exceeded
  }
  return updated;
}

export function resetDatabaseToDemo(keepAuthenticated = false): AppDatabase {
  const seed = createSeedDatabase();
  seed.loggedTeacherId = null;
  if (keepAuthenticated) {
    seed.hasRegisteredAccount = true;
    seed.isAuthenticated = true;
    seed.emailPromptCompleted = true;
  }
  return saveDatabase(seed);
}
