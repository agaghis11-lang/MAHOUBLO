import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, Menu, School, ShieldCheck } from 'lucide-react';
import type {
  AdminCredentials,
  AppDatabase,
  BulletinNote,
  CareerEntry,
  CepCandidate,
  DailyAttendanceRecord,
  DailyStaffAttendanceRecord,
  EducatorIdentity,
  ExamPaper,
  GradeCorrection,
  LessonPlan,
  NavSectionId,
  OnlineTrainingCourse,
  ParentAccount,
  SchoolActivityEvent,
  SchoolInfo,
  SchoolTeacher,
  SchoolWorkspaceBundle,
  Student,
  SubjectKey,
  TeacherWorkspace,
  Trimester,
} from './types/education';
import { createDefaultScores } from './utils/educationMath';
import { createEmptySchoolBundle } from './data/seedData';
import {
  loadDatabase,
  resetDatabaseToDemo,
  saveDatabase,
  syncSelectedSchoolToRoot,
} from './utils/storage';
import { formatDateFr } from './utils/dateFormat';
import {
  teacherToEducatorIdentity,
  updateTeacherWorkspaceInList,
} from './utils/teacherWorkspace';
import { AuthGate, EmailCompletionModal } from './components/AuthGate';
import { BrandBackdrop } from './components/BrandBackdrop';
import { getNavItems, SidebarDrawer } from './components/SidebarDrawer';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AnalyticsView } from './views/AnalyticsView';
import { SchoolView } from './views/SchoolView';
import { PersonnelView } from './views/PersonnelView';
import { IdentityView } from './views/IdentityView';
import { SchoolsAdminView } from './views/SchoolsAdminView';

function syncActiveBundle(db: AppDatabase, nextBundleOverride?: Partial<SchoolWorkspaceBundle>): AppDatabase {
  const activeId = db.selectedSchoolId;
  if (!activeId || !db.schoolWorkspaces[activeId]) {
    return db;
  }
  const prevBundle = db.schoolWorkspaces[activeId];
  const updatedBundle: SchoolWorkspaceBundle = {
    school: db.school,
    directorIdentity: db.isSuperAdmin ? prevBundle.directorIdentity : db.identity,
    students: db.students,
    cepCandidates: db.cepCandidates,
    lessonPlans: db.lessonPlans,
    grades: db.grades,
    bulletins: db.bulletins,
    attendanceRecords: db.attendanceRecords,
    staffAttendanceRecords: db.staffAttendanceRecords,
    gradeCorrections: db.gradeCorrections,
    examPapers: db.examPapers,
    quickNotes: db.quickNotes,
    teachers: db.teachers,
    careerEntries: db.careerEntries,
    schoolActivityLog: db.schoolActivityLog,
    onlineTrainings: db.onlineTrainings,
    parents: db.parents,
    ...nextBundleOverride,
  };
  return {
    ...db,
    schoolWorkspaces: {
      ...db.schoolWorkspaces,
      [activeId]: updatedBundle,
    },
  };
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => {
    const loaded = loadDatabase();
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return syncSelectedSchoolToRoot({
        ...loaded,
        hasRegisteredAccount: true,
        isAuthenticated: true,
        isSuperAdmin: true,
        emailPromptCompleted: true,
        loggedTeacherId: null,
      });
    }
    return loaded;
  });

  const [activeSection, setActiveSection] = useState<NavSectionId>(() => {
    const loaded = loadDatabase();
    if (loaded.isSuperAdmin) return 'ecoles';
    return loaded.identity.roleFonction === 'Directeur' ? 'rapportsActivites' : 'scolarite';
  });
  const [inspectedTeacherId, setInspectedTeacherId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const handleLoginSuccess = (result: {
    accountType: 'superadmin' | 'director' | 'teacher';
    schoolId: string | null;
    teacherId: string | null;
  }) => {
    setInspectedTeacherId(null);
    setDb((prev) => {
      if (result.accountType === 'superadmin') {
        const nextDb = syncSelectedSchoolToRoot({
          ...prev,
          isAuthenticated: true,
          isSuperAdmin: true,
          loggedTeacherId: null,
          emailPromptCompleted: true,
        });
        return nextDb;
      }

      const targetSchoolId = result.schoolId ?? prev.selectedSchoolId ?? prev.schools[0]?.id ?? null;
      const synced = syncSelectedSchoolToRoot({
        ...prev,
        isAuthenticated: true,
        isSuperAdmin: false,
        selectedSchoolId: targetSchoolId,
        loggedTeacherId: result.teacherId,
        emailPromptCompleted: true,
      });
      return synced;
    });

    if (result.accountType === 'superadmin') {
      setActiveSection('ecoles');
    } else if (result.accountType === 'director') {
      setActiveSection('rapportsActivites');
    } else {
      setActiveSection('scolarite');
    }
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    setInspectedTeacherId(null);
    setDb((prev) => ({
      ...prev,
      isAuthenticated: false,
      isSuperAdmin: false,
      loggedTeacherId: null,
    }));
  };

  const handleCompleteEmailPrompt = (email: string) => {
    setDb((prev) =>
      syncActiveBundle({
        ...prev,
        emailPromptCompleted: true,
        identity: {
          ...prev.identity,
          email,
        },
      })
    );
  };

  if (!db.isAuthenticated) {
    return (
      <AuthGate
        adminCredentials={db.adminCredentials}
        schools={db.schools}
        schoolWorkspaces={db.schoolWorkspaces}
        hasRegisteredAccount={db.hasRegisteredAccount}
        existingIdentity={db.identity}
        teachers={db.teachers}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  const activeSchoolBundle =
    db.selectedSchoolId && db.schoolWorkspaces[db.selectedSchoolId]
      ? db.schoolWorkspaces[db.selectedSchoolId]
      : null;

  const schoolDirectorIdentity: EducatorIdentity =
    activeSchoolBundle?.directorIdentity ?? db.identity;

  const loggedTeacher =
    !db.isSuperAdmin && db.loggedTeacherId
      ? db.teachers.find((t) => t.id === db.loggedTeacherId) ?? null
      : null;

  const inspectedTeacher =
    !loggedTeacher &&
    (db.isSuperAdmin || schoolDirectorIdentity.roleFonction === 'Directeur') &&
    inspectedTeacherId
      ? db.teachers.find((t) => t.id === inspectedTeacherId) ?? null
      : null;

  const scopedTeacher = loggedTeacher ?? inspectedTeacher;

  // Identity displayed in Sidebar & Mon compte:
  // Super Admin sees ONLY Admin's own personal info;
  // Teacher sees ONLY Teacher's own info;
  // Director sees ONLY Director's own info.
  const personalIdentity: EducatorIdentity = db.isSuperAdmin
    ? db.adminIdentity
    : scopedTeacher
      ? teacherToEducatorIdentity(scopedTeacher, schoolDirectorIdentity, db.school)
      : schoolDirectorIdentity;

  // Identity passed as school chef de poste inside PersonnelView
  const personnelChefIdentity: EducatorIdentity = scopedTeacher
    ? teacherToEducatorIdentity(scopedTeacher, schoolDirectorIdentity, db.school)
    : schoolDirectorIdentity;

  const activeWorkspace: TeacherWorkspace = scopedTeacher
    ? scopedTeacher.workspace
    : {
        students: db.students,
        cepCandidates: db.cepCandidates,
        lessonPlans: db.lessonPlans,
        grades: db.grades,
        bulletins: db.bulletins,
        attendanceRecords: db.attendanceRecords,
        gradeCorrections: db.gradeCorrections,
        examPapers: db.examPapers,
        careerEntries: db.careerEntries,
      };

  const navItems = getNavItems(
    personalIdentity.roleFonction ?? 'Enseignant',
    db.isSuperAdmin
  );
  const currentNav = navItems.find((item) => item.id === activeSection) ?? navItems[0];
  const resolvedSection = currentNav.id;
  const headerTitle = `${currentNav.order}. ${currentNav.label}`;

  const appendCentralAndSchoolActivity = (
    prev: AppDatabase,
    activityMeta: { module: string; summary: string; classe?: string }
  ): { schoolActivityLog: SchoolActivityEvent[]; globalActivityLog: SchoolActivityEvent[] } => {
    const actorName = loggedTeacher
      ? `${loggedTeacher.nom} ${loggedTeacher.prenoms}`
      : db.isSuperAdmin
        ? `${db.adminIdentity.nom} ${db.adminIdentity.prenoms} (Admin)`
        : `${schoolDirectorIdentity.nom} ${schoolDirectorIdentity.prenoms} (Directeur)`;

    const event: SchoolActivityEvent = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId: prev.school.id,
      schoolName: prev.school.nom,
      teacherId: loggedTeacher ? loggedTeacher.id : db.isSuperAdmin ? 'admin' : 'director',
      teacherName: actorName,
      classe: activityMeta.classe ?? (loggedTeacher ? loggedTeacher.classeTenue : 'École'),
      module: activityMeta.module,
      summary: activityMeta.summary,
      timestamp: new Date().toISOString(),
    };

    const nextSchoolLog = [event, ...prev.schoolActivityLog].slice(0, 100);
    // All activities from decentralized accounts (and school changes) feed the central admin log
    const nextGlobalLog = !prev.isSuperAdmin
      ? [event, ...(prev.globalActivityLog || [])].slice(0, 200)
      : prev.globalActivityLog || [];

    return {
      schoolActivityLog: nextSchoolLog,
      globalActivityLog: nextGlobalLog,
    };
  };

  const handleInspectTeacher = (teacherId: string) => {
    setInspectedTeacherId(teacherId);
    setActiveSection('scolarite');
    setMobileMenuOpen(false);
  };

  const handleExitTeacherInspection = () => {
    setInspectedTeacherId(null);
    setActiveSection('personnel');
    setMobileMenuOpen(false);
  };

  const updateActiveWorkspace = (
    updater: (ws: TeacherWorkspace) => TeacherWorkspace,
    activityMeta?: { module: string; summary: string }
  ) => {
    setDb((prev) => {
      if (scopedTeacher) {
        const nextTeachers = updateTeacherWorkspaceInList(
          prev.teachers,
          scopedTeacher.id,
          updater
        );
        const logs =
          loggedTeacher && activityMeta
            ? appendCentralAndSchoolActivity(prev, activityMeta)
            : {
                schoolActivityLog: prev.schoolActivityLog,
                globalActivityLog: prev.globalActivityLog,
              };
        return syncActiveBundle({
          ...prev,
          teachers: nextTeachers,
          schoolActivityLog: logs.schoolActivityLog,
          globalActivityLog: logs.globalActivityLog,
        });
      }

      const nextWs = updater({
        students: prev.students,
        cepCandidates: prev.cepCandidates,
        lessonPlans: prev.lessonPlans,
        grades: prev.grades,
        bulletins: prev.bulletins,
        attendanceRecords: prev.attendanceRecords,
        gradeCorrections: prev.gradeCorrections,
        examPapers: prev.examPapers,
        careerEntries: prev.careerEntries,
      });

      const logs = activityMeta
        ? appendCentralAndSchoolActivity(prev, activityMeta)
        : {
            schoolActivityLog: prev.schoolActivityLog,
            globalActivityLog: prev.globalActivityLog,
          };

      return syncActiveBundle({
        ...prev,
        ...nextWs,
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  // Multi-school Super-Admin handlers
  const handleSelectSchool = (schoolId: string, navigateTo?: NavSectionId) => {
    setInspectedTeacherId(null);
    setDb((prev) =>
      syncSelectedSchoolToRoot({
        ...prev,
        selectedSchoolId: schoolId,
      })
    );
    if (navigateTo) {
      setActiveSection(navigateTo);
    }
  };

  const handleCreateSchool = (newSchool: SchoolInfo) => {
    setInspectedTeacherId(null);
    setDb((prev) => {
      const bundle = createEmptySchoolBundle(newSchool);
      const nextSchools = [newSchool, ...prev.schools];
      const nextWorkspaces = {
        ...prev.schoolWorkspaces,
        [newSchool.id]: bundle,
      };
      return syncSelectedSchoolToRoot({
        ...prev,
        schools: nextSchools,
        schoolWorkspaces: nextWorkspaces,
        selectedSchoolId: newSchool.id,
      });
    });
  };

  const handleUpdateSchool = (updatedSchool: SchoolInfo) => {
    setDb((prev) => {
      const nextSchools = prev.schools.map((s) =>
        s.id === updatedSchool.id ? updatedSchool : s
      );
      const existingBundle =
        prev.schoolWorkspaces[updatedSchool.id] ?? createEmptySchoolBundle(updatedSchool);
      const nextBundle: SchoolWorkspaceBundle = {
        ...existingBundle,
        school: updatedSchool,
        directorIdentity: {
          ...existingBundle.directorIdentity,
          ecoleService: updatedSchool.nom,
          departementService: updatedSchool.departement,
          communeService: updatedSchool.commune,
          arrondissementService: updatedSchool.arrondissement,
          villageService: updatedSchool.village,
          telephone: updatedSchool.telephone || existingBundle.directorIdentity.telephone,
          matricule: updatedSchool.loginIdentifier,
          classesAssignees:
            updatedSchool.classes.length > 0
              ? updatedSchool.classes
              : existingBundle.directorIdentity.classesAssignees,
        },
      };
      return syncSelectedSchoolToRoot({
        ...prev,
        schools: nextSchools,
        schoolWorkspaces: {
          ...prev.schoolWorkspaces,
          [updatedSchool.id]: nextBundle,
        },
      });
    });
  };

  const handleDeleteSchool = (schoolId: string) => {
    setInspectedTeacherId(null);
    setDb((prev) => {
      const nextSchools = prev.schools.filter((s) => s.id !== schoolId);
      const nextWorkspaces = { ...prev.schoolWorkspaces };
      delete nextWorkspaces[schoolId];

      const nextSelectedId =
        prev.selectedSchoolId === schoolId
          ? nextSchools[0]?.id ?? null
          : prev.selectedSchoolId;

      if (!nextSelectedId) {
        return {
          ...prev,
          schools: [],
          schoolWorkspaces: {},
          selectedSchoolId: null,
          students: [],
          cepCandidates: [],
          lessonPlans: [],
          grades: [],
          bulletins: [],
          attendanceRecords: [],
          staffAttendanceRecords: [],
          gradeCorrections: [],
          examPapers: [],
          quickNotes: [],
          teachers: [],
          careerEntries: [],
          schoolActivityLog: [],
          onlineTrainings: [],
          parents: [],
        };
      }

      return syncSelectedSchoolToRoot({
        ...prev,
        schools: nextSchools,
        schoolWorkspaces: nextWorkspaces,
        selectedSchoolId: nextSelectedId,
      });
    });
  };

  const handleDeleteGlobalActivity = (eventId: string) => {
    setDb((prev) => ({
      ...prev,
      globalActivityLog: (prev.globalActivityLog || []).filter((ev) => ev.id !== eventId),
    }));
  };

  const handleClearGlobalActivity = () => {
    setDb((prev) => ({ ...prev, globalActivityLog: [] }));
  };

  const handleSaveIdentity = (identity: EducatorIdentity) => {
    setDb((prev) => {
      if (prev.isSuperAdmin) {
        return {
          ...prev,
          adminIdentity: identity,
        };
      }

      if (scopedTeacher) {
        const nextTeachers = prev.teachers.map((t) =>
          t.id === scopedTeacher.id
            ? {
                ...t,
                nom: identity.nom,
                prenoms: identity.prenoms,
                sexe: identity.sexe,
                matricule: identity.matricule,
                telephone: identity.telephone,
                email: identity.email,
                grade: identity.grade,
                classeTenue: identity.classesAssignees[0] ?? t.classeTenue,
              }
            : t
        );
        const logs = loggedTeacher
          ? appendCentralAndSchoolActivity(prev, {
              module: 'Mon compte',
              summary: 'Coordonnées et fiche individuelle mises à jour.',
              classe: identity.classesAssignees[0] ?? loggedTeacher.classeTenue,
            })
          : {
              schoolActivityLog: prev.schoolActivityLog,
              globalActivityLog: prev.globalActivityLog,
            };
        return syncActiveBundle({
          ...prev,
          teachers: nextTeachers,
          schoolActivityLog: logs.schoolActivityLog,
          globalActivityLog: logs.globalActivityLog,
        });
      }

      // Decentralized Director updates only their own personal identity (never modifying school info)
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Mon compte',
        summary: `Profil personnel du directeur (${identity.nom} ${identity.prenoms}) mis à jour.`,
      });
      return syncActiveBundle(
        {
          ...prev,
          identity: {
            ...identity,
            ecoleService: prev.school.nom,
            roleFonction: 'Directeur',
          },
          schoolActivityLog: logs.schoolActivityLog,
          globalActivityLog: logs.globalActivityLog,
        },
        {
          directorIdentity: {
            ...identity,
            ecoleService: prev.school.nom,
            roleFonction: 'Directeur',
          },
        }
      );
    });
  };

  const handleSaveAdminCredentials = (creds: AdminCredentials) => {
    setDb((prev) => ({
      ...prev,
      adminCredentials: creds,
    }));
  };

  const handleSaveAttendance = (record: DailyAttendanceRecord) => {
    updateActiveWorkspace(
      (ws) => {
        const idx = ws.attendanceRecords.findIndex(
          (r) => r.date === record.date && r.classe === record.classe
        );
        if (idx === -1) {
          return { ...ws, attendanceRecords: [record, ...ws.attendanceRecords] };
        }
        const next = [...ws.attendanceRecords];
        next[idx] = record;
        return { ...ws, attendanceRecords: next };
      },
      {
        module: 'Fiche de présence',
        summary: `Appel des élèves du ${formatDateFr(record.date)} enregistré (${record.entries.length} élève(s), classe ${record.classe}).`,
      }
    );
  };

  const handleDeleteAttendanceRecord = (id: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        attendanceRecords: ws.attendanceRecords.filter((r) => r.id !== id),
      }),
      {
        module: 'Fiche de présence',
        summary: 'Feuille d’appel supprimée de l’historique.',
      }
    );
  };

  const handleClearAttendanceRecords = () => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        attendanceRecords: [],
      }),
      {
        module: 'Fiche de présence',
        summary: 'Historique des feuilles d’appel supprimé.',
      }
    );
  };

  const handleSaveStaffAttendance = (record: DailyStaffAttendanceRecord) => {
    if (loggedTeacher || inspectedTeacher) return;
    setDb((prev) => {
      const idx = prev.staffAttendanceRecords.findIndex((r) => r.date === record.date);
      const next = [...prev.staffAttendanceRecords];
      if (idx === -1) {
        next.unshift(record);
      } else {
        next[idx] = record;
      }
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Présence du personnel',
        summary: `Pointage du personnel enregistré pour le ${formatDateFr(record.date)}.`,
      });
      return syncActiveBundle({
        ...prev,
        staffAttendanceRecords: next.sort((a, b) => b.date.localeCompare(a.date)),
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleDeleteStaffAttendanceRecord = (id: string) => {
    if (loggedTeacher || inspectedTeacher) return;
    setDb((prev) =>
      syncActiveBundle({
        ...prev,
        staffAttendanceRecords: prev.staffAttendanceRecords.filter((r) => r.id !== id),
      })
    );
  };

  const handleClearStaffAttendanceRecords = () => {
    if (loggedTeacher || inspectedTeacher) return;
    setDb((prev) =>
      syncActiveBundle({
        ...prev,
        staffAttendanceRecords: [],
      })
    );
  };

  const handleReportStaffAttendanceDispute = (date: string, message: string) => {
    const teacher = scopedTeacher;
    if (!teacher) return;
    setDb((prev) => {
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Fiche de présence (Personnel)',
        summary: `Demande de vérification pour le ${formatDateFr(date)} : ${message}`,
        classe: teacher.classeTenue,
      });
      return syncActiveBundle({
        ...prev,
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleAddCep = (candidate: CepCandidate) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        cepCandidates: [candidate, ...ws.cepCandidates],
      }),
      {
        module: 'Inscription au CEP',
        summary: `Candidat CEP ${candidate.nom} ${candidate.prenoms} ajouté.`,
      }
    );
  };

  const handleUpdateCep = (candidate: CepCandidate) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        cepCandidates: ws.cepCandidates.map((c) => (c.id === candidate.id ? candidate : c)),
      }),
      {
        module: 'Inscription au CEP',
        summary: `Dossier CEP de ${candidate.nom} ${candidate.prenoms} mis à jour.`,
      }
    );
  };

  const handleDeleteCep = (id: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        cepCandidates: ws.cepCandidates.filter((c) => c.id !== id),
      }),
      {
        module: 'Inscription au CEP',
        summary: 'Dossier CEP retiré.',
      }
    );
  };

  const handleAddStudent = (student: Student) => {
    updateActiveWorkspace(
      (ws) => ({ ...ws, students: [student, ...ws.students] }),
      {
        module: 'Scolarité — Élèves',
        summary: `Élève ${student.nom} ${student.prenoms} (${student.classe}) enregistré.`,
      }
    );
  };

  const handleUpdateStudent = (student: Student) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        students: ws.students.map((st) => (st.id === student.id ? student : st)),
      }),
      {
        module: 'Scolarité — Élèves',
        summary: `Dossier de l'élève ${student.nom} ${student.prenoms} modifié.`,
      }
    );
  };

  const handleDeleteStudent = (studentId: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        students: ws.students.filter((st) => st.id !== studentId),
      }),
      {
        module: 'Scolarité — Élèves',
        summary: 'Élève supprimé du registre.',
      }
    );
  };

  const handleToggleCardStatus = (studentId: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        students: ws.students.map((st) =>
          st.id === studentId
            ? { ...st, statutCarte: st.statutCarte === 'Active' ? 'À renouveler' : 'Active' }
            : st
        ),
      }),
      {
        module: "Cartes d'identité scolaire",
        summary: 'Statut de carte scolaire mis à jour.',
      }
    );
  };

  const handleDeleteActivityLogEntry = (id: string) => {
    setDb((prev) =>
      syncActiveBundle({
        ...prev,
        schoolActivityLog: prev.schoolActivityLog.filter((ev) => ev.id !== id),
      })
    );
  };

  const handleClearActivityLog = () => {
    setDb((prev) => syncActiveBundle({ ...prev, schoolActivityLog: [] }));
  };

  const handleClearSchoolData = () => {
    setDb((prev) =>
      syncActiveBundle({
        ...prev,
        students: [],
        cepCandidates: [],
        lessonPlans: [],
        grades: [],
        bulletins: [],
        attendanceRecords: [],
        staffAttendanceRecords: [],
        gradeCorrections: [],
        examPapers: [],
        schoolActivityLog: [],
      })
    );
  };

  const handleAddParent = (parent: ParentAccount) => {
    setDb((prev) => {
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Parents',
        summary: `Compte parent ${parent.nomParent} ${parent.prenomsParent} ajouté.`,
      });
      return syncActiveBundle({
        ...prev,
        parents: [parent, ...prev.parents],
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleDeleteParent = (id: string) => {
    setDb((prev) =>
      syncActiveBundle({ ...prev, parents: prev.parents.filter((p) => p.id !== id) })
    );
  };

  const handleAddTraining = (training: OnlineTrainingCourse) => {
    setDb((prev) => {
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Formations',
        summary: `Inscription à « ${training.titre} ».`,
      });
      return syncActiveBundle({
        ...prev,
        onlineTrainings: [training, ...prev.onlineTrainings],
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleDeleteTraining = (id: string) => {
    setDb((prev) =>
      syncActiveBundle({
        ...prev,
        onlineTrainings: prev.onlineTrainings.filter((t) => t.id !== id),
      })
    );
  };

  const handleAddLessonPlan = (plan: LessonPlan) => {
    updateActiveWorkspace(
      (ws) => ({ ...ws, lessonPlans: [plan, ...ws.lessonPlans] }),
      {
        module: 'Fiche pédagogique',
        summary: `Fiche ${plan.numeroFiche} « ${plan.titre} » (${plan.classe}) créée.`,
      }
    );
  };

  const handleUpdateLessonPlan = (plan: LessonPlan) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        lessonPlans: ws.lessonPlans.map((p) => (p.id === plan.id ? plan : p)),
      }),
      {
        module: 'Fiche pédagogique',
        summary: `Fiche ${plan.numeroFiche} « ${plan.titre} » mise à jour.`,
      }
    );
  };

  const handleDeleteLessonPlan = (id: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        lessonPlans: ws.lessonPlans.filter((p) => p.id !== id),
      }),
      {
        module: 'Fiche pédagogique',
        summary: 'Fiche pédagogique supprimée.',
      }
    );
  };

  const handleUpdateGrade = (
    studentId: string,
    trimestre: Trimester,
    subject: SubjectKey,
    score: number | null
  ) => {
    updateActiveWorkspace(
      (ws) => {
        const idx = ws.grades.findIndex(
          (g) => g.studentId === studentId && g.trimestre === trimestre
        );
        if (idx === -1) {
          return {
            ...ws,
            grades: [
              ...ws.grades,
              {
                studentId,
                trimestre,
                scores: createDefaultScores(subject, score),
              },
            ],
          };
        }
        const nextGrades = [...ws.grades];
        nextGrades[idx] = {
          ...nextGrades[idx],
          scores: {
            ...nextGrades[idx].scores,
            [subject]: score,
          },
        };
        return { ...ws, grades: nextGrades };
      },
      {
        module: 'Évaluations formatives',
        summary: `Note de ${subject} (Trimestre ${trimestre}) saisie : ${score ?? '-'}/20.`,
      }
    );
  };

  const handleApplyGradeCorrection = (correction: GradeCorrection) => {
    updateActiveWorkspace(
      (ws) => {
        const idx = ws.grades.findIndex(
          (g) => g.studentId === correction.studentId && g.trimestre === correction.trimestre
        );
        const nextGrades = [...ws.grades];
        if (idx === -1) {
          nextGrades.push({
            studentId: correction.studentId,
            trimestre: correction.trimestre,
            scores: createDefaultScores(correction.subject, correction.newScore),
          });
        } else {
          nextGrades[idx] = {
            ...nextGrades[idx],
            scores: {
              ...nextGrades[idx].scores,
              [correction.subject]: correction.newScore,
            },
          };
        }
        return {
          ...ws,
          grades: nextGrades,
          gradeCorrections: [correction, ...ws.gradeCorrections],
        };
      },
      {
        module: 'Rectification de notes',
        summary: `Note corrigée en ${correction.subject} (T${correction.trimestre} : ${correction.oldScore ?? '-'} → ${correction.newScore}).`,
      }
    );
  };

  const handleDeleteGradeCorrection = (id: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        gradeCorrections: ws.gradeCorrections.filter((c) => c.id !== id),
      }),
      {
        module: 'Rectification de notes',
        summary: 'Entrée supprimée de l’historique des rectifications.',
      }
    );
  };

  const handleClearGradeCorrections = () => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        gradeCorrections: [],
      }),
      {
        module: 'Rectification de notes',
        summary: 'Historique des rectifications supprimé.',
      }
    );
  };

  const handleSaveBulletin = (note: BulletinNote) => {
    updateActiveWorkspace(
      (ws) => {
        const idx = ws.bulletins.findIndex(
          (b) => b.studentId === note.studentId && b.trimestre === note.trimestre
        );
        if (idx === -1) {
          return { ...ws, bulletins: [...ws.bulletins, note] };
        }
        const next = [...ws.bulletins];
        next[idx] = note;
        return { ...ws, bulletins: next };
      },
      {
        module: 'Relevés de notes',
        summary: `Relevé de notes du trimestre ${note.trimestre} enregistré (${note.decision || 'appréciation'}).`,
      }
    );
  };

  const handleAddExamPaper = (paper: ExamPaper) => {
    updateActiveWorkspace(
      (ws) => ({ ...ws, examPapers: [paper, ...ws.examPapers] }),
      {
        module: 'Évaluations certificatives',
        summary: `Épreuve « ${paper.titre} » (${paper.classe}) ajoutée.`,
      }
    );
  };

  const handleDeleteExamPaper = (id: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        examPapers: ws.examPapers.filter((p) => p.id !== id),
      }),
      {
        module: 'Évaluations certificatives',
        summary: "Épreuve d'évaluation supprimée.",
      }
    );
  };

  const handleAddTeacher = (teacher: SchoolTeacher) => {
    setDb((prev) => {
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Personnel',
        summary: `Enseignant ${teacher.nom} ${teacher.prenoms} (${teacher.classeTenue}) ajouté.`,
      });
      return syncActiveBundle({
        ...prev,
        teachers: [teacher, ...prev.teachers],
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleUpdateTeacher = (updated: SchoolTeacher) => {
    setDb((prev) => {
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Personnel',
        summary: `Fiche de ${updated.nom} ${updated.prenoms} (${updated.classeTenue}) modifiée.`,
      });
      return syncActiveBundle({
        ...prev,
        teachers: prev.teachers.map((t) => (t.id === updated.id ? updated : t)),
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleUpdateTeacherStatus = (id: string, statut: SchoolTeacher['statut']) => {
    setDb((prev) => {
      const target = prev.teachers.find((t) => t.id === id);
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Personnel',
        summary: `Statut de ${target ? `${target.nom} ${target.prenoms}` : 'personnel'} mis à jour : ${statut}.`,
      });
      return syncActiveBundle({
        ...prev,
        teachers: prev.teachers.map((t) => (t.id === id ? { ...t, statut } : t)),
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleDeleteTeacher = (id: string) => {
    if (inspectedTeacherId === id) {
      setInspectedTeacherId(null);
    }
    setDb((prev) => {
      const target = prev.teachers.find((t) => t.id === id);
      const logs = appendCentralAndSchoolActivity(prev, {
        module: 'Personnel',
        summary: `Personnel ${target ? `${target.nom} ${target.prenoms}` : ''} supprimé.`,
      });
      return syncActiveBundle({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
        schoolActivityLog: logs.schoolActivityLog,
        globalActivityLog: logs.globalActivityLog,
      });
    });
  };

  const handleAddCareerEntry = (entry: CareerEntry) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        careerEntries: [entry, ...ws.careerEntries],
      }),
      {
        module: 'Cursus',
        summary: `Étape « ${entry.anneeScolaire} — ${entry.ecole} » ajoutée.`,
      }
    );
  };

  const handleDeleteCareerEntry = (id: string) => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        careerEntries: ws.careerEntries.filter((c) => c.id !== id),
      }),
      {
        module: 'Cursus',
        summary: 'Étape de cursus supprimée.',
      }
    );
  };

  const handleClearCareerEntries = () => {
    updateActiveWorkspace(
      (ws) => ({
        ...ws,
        careerEntries: [],
      }),
      {
        module: 'Cursus',
        summary: 'Historique du cursus supprimé.',
      }
    );
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mahoubloeduc-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (imported: AppDatabase) => {
    setDb(
      saveDatabase({
        ...imported,
        hasRegisteredAccount: true,
        isAuthenticated: true,
        loggedTeacherId: null,
      })
    );
  };

  const handleResetDemo = () => {
    const fresh = resetDatabaseToDemo(true);
    setDb({
      ...fresh,
      isSuperAdmin: db.isSuperAdmin,
    });
  };

  const noSchoolSelected = db.isSuperAdmin && !db.selectedSchoolId;

  return (
    <div className="relative min-h-screen flex text-slate-900">
      <BrandBackdrop />

      <SidebarDrawer
        activeSection={resolvedSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        desktopCollapsed={desktopCollapsed}
        onToggleDesktopCollapse={() => setDesktopCollapsed((c) => !c)}
        identity={personalIdentity}
        onLogout={handleLogout}
        isSuperAdmin={db.isSuperAdmin}
        isInspectingTeacher={Boolean(inspectedTeacher)}
        onExitTeacherInspection={handleExitTeacherInspection}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <div className="no-print sticky top-0 z-30">
          <OfflineBanner />

          {/* Teacher School-Link & Auto-Sync Banner */}
          {loggedTeacher && (
            <div
              role="region"
              aria-label="Liaison établissement enseignant"
              className="border-b border-teal-300 bg-teal-50/95 px-4 py-2 backdrop-blur-md lg:px-8"
            >
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-teal-950">
                <div className="flex items-center gap-2 min-w-0">
                  <Building2 className="h-4 w-4 shrink-0 text-teal-700" />
                  <span className="truncate">
                    Compte lié à l’école : <strong>{db.school.nom}</strong>{' '}
                    <span className="font-mono text-[11px] text-teal-800">
                      ({db.school.codeEtablissement})
                    </span>
                  </span>
                </div>
                <span className="font-medium text-teal-800">
                  Historique transmis automatiquement à la plateforme de l’école
                </span>
              </div>
            </div>
          )}

          {/* Director Teacher-Account Inspection Return Banner */}
          {inspectedTeacher && (
            <div
              role="region"
              aria-label="Mode consultation Directeur"
              className="border-b border-amber-300 bg-amber-50/95 px-4 py-2.5 backdrop-blur-md lg:px-8"
            >
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 text-xs sm:text-sm text-amber-950">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-700" />
                  <span className="truncate">
                    Consultation du compte enseignant :{' '}
                    <strong>
                      {inspectedTeacher.prenoms} {inspectedTeacher.nom}
                    </strong>{' '}
                    <span className="font-mono text-xs text-amber-800">
                      ({inspectedTeacher.matricule} · {inspectedTeacher.classeTenue})
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleExitTeacherInspection}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Retour à la liste du personnel</span>
                </button>
              </div>
            </div>
          )}

          {/* Executive Top Bar */}
          <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md lg:px-8 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Ouvrir le menu"
                aria-expanded={mobileMenuOpen}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Breadcrumb Orientation */}
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 lg:hidden">
                  MahoubloEduc
                </span>
                <div className="hidden lg:flex items-center gap-2 text-sm text-slate-500">
                  <span className="font-medium text-slate-600">
                    {db.isSuperAdmin ? 'Administration Centrale' : 'Portail École'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">/</span>
                  <h1 className="font-display font-bold text-slate-900 text-sm">
                    {currentNav.label}
                  </h1>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 lg:hidden">
              <PWAInstallButton compact />
            </div>

            <div className="hidden lg:flex items-center gap-3 text-xs text-slate-600 shrink-0">
              {db.selectedSchoolId && db.school.nom && (
                <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 font-medium">
                  <Building2 className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                  <span className="max-w-[220px] truncate">{db.school.nom}</span>
                </div>
              )}
              <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-slate-700">
                {personalIdentity.anneeScolaire}
              </span>
              <PWAInstallButton compact />
            </div>
          </header>
        </div>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <h2 className="no-print mb-4 font-display text-lg font-bold text-slate-900 lg:hidden">
            {headerTitle}
          </h2>

          {resolvedSection === 'ecoles' && db.isSuperAdmin && (
            <SchoolsAdminView
              schools={db.schools}
              schoolWorkspaces={db.schoolWorkspaces}
              selectedSchoolId={db.selectedSchoolId}
              globalActivityLog={db.globalActivityLog || []}
              onSelectSchool={handleSelectSchool}
              onCreateSchool={handleCreateSchool}
              onUpdateSchool={handleUpdateSchool}
              onDeleteSchool={handleDeleteSchool}
              onDeleteGlobalActivity={handleDeleteGlobalActivity}
              onClearGlobalActivity={handleClearGlobalActivity}
            />
          )}

          {noSchoolSelected &&
          (resolvedSection === 'rapportsActivites' ||
            resolvedSection === 'scolarite' ||
            resolvedSection === 'personnel') ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <School className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Aucune école sélectionnée
              </h3>
              <p className="text-xs text-slate-500">
                Créez ou sélectionnez une école dans le module Écoles pour afficher ses données.
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('ecoles')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Ouvrir le module Écoles
              </button>
            </div>
          ) : (
            <>
              {resolvedSection === 'rapportsActivites' && (
                <AnalyticsView
                  students={activeWorkspace.students}
                  grades={activeWorkspace.grades}
                  cepCandidates={activeWorkspace.cepCandidates}
                  lessonPlans={activeWorkspace.lessonPlans}
                  teachers={db.teachers}
                  parents={db.parents}
                  attendanceRecords={activeWorkspace.attendanceRecords}
                  onNavigate={setActiveSection}
                />
              )}

              {resolvedSection === 'scolarite' && (
                <SchoolView
                  school={db.school}
                  identity={personnelChefIdentity}
                  students={activeWorkspace.students}
                  onAddStudent={handleAddStudent}
                  onUpdateStudent={handleUpdateStudent}
                  onDeleteStudent={handleDeleteStudent}
                  onToggleCardStatus={handleToggleCardStatus}
                  attendanceRecords={activeWorkspace.attendanceRecords}
                  onSaveAttendance={handleSaveAttendance}
                  onDeleteAttendanceRecord={handleDeleteAttendanceRecord}
                  onClearAttendanceRecords={handleClearAttendanceRecords}
                  grades={activeWorkspace.grades}
                  onUpdateGrade={handleUpdateGrade}
                  gradeCorrections={activeWorkspace.gradeCorrections}
                  onApplyGradeCorrection={handleApplyGradeCorrection}
                  onDeleteGradeCorrection={handleDeleteGradeCorrection}
                  onClearGradeCorrections={handleClearGradeCorrections}
                  bulletins={activeWorkspace.bulletins}
                  onSaveBulletin={handleSaveBulletin}
                  cepCandidates={activeWorkspace.cepCandidates}
                  onAddCep={handleAddCep}
                  onUpdateCep={handleUpdateCep}
                  onDeleteCep={handleDeleteCep}
                  examPapers={activeWorkspace.examPapers}
                  onAddExamPaper={handleAddExamPaper}
                  onDeleteExamPaper={handleDeleteExamPaper}
                  careerEntries={activeWorkspace.careerEntries}
                  onAddCareerEntry={handleAddCareerEntry}
                  onDeleteCareerEntry={handleDeleteCareerEntry}
                  onClearCareerEntries={handleClearCareerEntries}
                  parents={db.parents}
                  onAddParent={handleAddParent}
                  onDeleteParent={handleDeleteParent}
                  isReadOnlyTeacher={Boolean(loggedTeacher)}
                />
              )}

              {resolvedSection === 'personnel' && (
                <PersonnelView
                  school={db.school}
                  identity={personnelChefIdentity}
                  teachers={db.teachers}
                  onAddTeacher={handleAddTeacher}
                  onUpdateTeacher={handleUpdateTeacher}
                  onUpdateTeacherStatus={handleUpdateTeacherStatus}
                  onDeleteTeacher={handleDeleteTeacher}
                  onInspectTeacher={handleInspectTeacher}
                  staffAttendanceRecords={db.staffAttendanceRecords}
                  onSaveStaffAttendance={handleSaveStaffAttendance}
                  onDeleteStaffAttendanceRecord={handleDeleteStaffAttendanceRecord}
                  onClearStaffAttendanceRecords={handleClearStaffAttendanceRecords}
                  careerEntries={activeWorkspace.careerEntries}
                  onAddCareerEntry={handleAddCareerEntry}
                  onDeleteCareerEntry={handleDeleteCareerEntry}
                  onClearCareerEntries={handleClearCareerEntries}
                  lessonPlans={activeWorkspace.lessonPlans}
                  onAddLessonPlan={handleAddLessonPlan}
                  onUpdateLessonPlan={handleUpdateLessonPlan}
                  onDeleteLessonPlan={handleDeleteLessonPlan}
                  onlineTrainings={db.onlineTrainings}
                  onAddTraining={handleAddTraining}
                  onDeleteTraining={handleDeleteTraining}
                  isReadOnlyTeacher={Boolean(loggedTeacher)}
                  activityLog={db.schoolActivityLog}
                  onClearSchoolData={handleClearSchoolData}
                  onDeleteActivityLogEntry={handleDeleteActivityLogEntry}
                  onClearActivityLog={handleClearActivityLog}
                  onReportStaffAttendanceDispute={handleReportStaffAttendanceDispute}
                  loggedTeacherId={loggedTeacher?.id ?? null}
                />
              )}
            </>
          )}

          {resolvedSection === 'identite' && (
            <IdentityView
              key={`${db.isSuperAdmin ? 'admin' : db.selectedSchoolId}-${loggedTeacher?.id ?? 'dir'}`}
              identity={personalIdentity}
              onSaveIdentity={handleSaveIdentity}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetDemo={handleResetDemo}
              lockRole={!db.isSuperAdmin}
              isSuperAdmin={db.isSuperAdmin}
              adminCredentials={db.isSuperAdmin ? db.adminCredentials : undefined}
              onSaveAdminCredentials={db.isSuperAdmin ? handleSaveAdminCredentials : undefined}
            />
          )}
        </main>
      </div>

      {/* Post-registration email prompt */}
      {!db.emailPromptCompleted && !loggedTeacher && !db.isSuperAdmin && (
        <EmailCompletionModal
          identity={personalIdentity}
          onSaveEmail={handleCompleteEmailPrompt}
        />
      )}
    </div>
  );
}
