import type {
  AppDatabase,
  EducatorIdentity,
  SchoolInfo,
  SchoolWorkspaceBundle,
} from '../types/education';
import { INITIAL_EXAM_PAPERS } from './sampleExamPapers';

export const EDUCATOR_PHOTO = '/src/assets/images/educator_avatar_1796345590899.jpg';
export const SCHOOL_BANNER = '/src/assets/images/school_campus_banner_1796345591964.jpg';
export const STUDENT_GIRL_PHOTO = '/src/assets/images/student_avatar_girl_1796345592971.jpg';
export const STUDENT_BOY_PHOTO = '/src/assets/images/student_avatar_boy_1796345593015.jpg';

export function createDirectorIdentityForSchool(school: SchoolInfo): EducatorIdentity {
  const parts = (school.directeur || 'SOSSOU Koffi Michel').trim().split(/\s+/);
  const nom = (parts[0] || 'DIRECTEUR').toUpperCase();
  const prenoms = parts.slice(1).join(' ') || 'École';

  return {
    nom,
    prenoms,
    sexe: 'M',
    dateNaissance: '',
    lieuNaissance: school.commune || '',
    departementService: school.departement || 'Atlantique',
    communeService: school.commune || 'Abomey-Calavi',
    village: school.village || '',
    arrondissementService: school.arrondissement || '',
    villageService: school.village || '',
    ecoleService: school.nom,
    classesAssignees: school.classes.length > 0 ? [...school.classes] : ['CM2'],
    classSelectionMode: 'primaire',
    roleFonction: 'Directeur',
    matricule: school.loginIdentifier,
    telephone: school.telephone || '',
    email: '',
    grade: 'Directeur / Instituteur Principal',
    fonction: "Directeur d'école",
    statut: "Agent de l'Éducation",
    datePriseService: '',
    anneeScolaire: '2026 - 2027',
    photoUrl: EDUCATOR_PHOTO,
  };
}

export function createEmptySchoolBundle(school: SchoolInfo): SchoolWorkspaceBundle {
  return {
    school,
    directorIdentity: createDirectorIdentityForSchool(school),
    students: [],
    cepCandidates: [],
    lessonPlans: [],
    grades: [],
    bulletins: [],
    attendanceRecords: [],
    staffAttendanceRecords: [],
    gradeCorrections: [],
    examPapers: [...INITIAL_EXAM_PAPERS],
    quickNotes: [],
    teachers: [],
    careerEntries: [],
    schoolActivityLog: [],
    onlineTrainings: [],
    parents: [],
  };
}

export function createSeedDatabase(): AppDatabase {
  const defaultSchool: SchoolInfo = {
    id: 'sch_default',
    nom: 'EPP Akassato Centre',
    codeEtablissement: 'EPP-AKA-01',
    circonscription: 'Circonscription Scolaire d’Abomey-Calavi',
    departement: 'Atlantique',
    commune: 'Abomey-Calavi',
    arrondissement: 'Akassato',
    village: 'Akassato Centre',
    directeur: 'SOSSOU Koffi Michel',
    devise: 'Travail · Discipline · Réussite',
    telephone: '+229 01 97 12 34 56',
    classes: ['Maternelle 1', 'Maternelle 2', 'CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'],
    bannerUrl: SCHOOL_BANNER,
    loginIdentifier: 'ECO-AKA01',
    loginPassword: 'Aka#2026',
  };

  const adminIdentity: EducatorIdentity = {
    nom: 'MAHOUBLO',
    prenoms: 'Administrateur Principal',
    sexe: 'M',
    dateNaissance: '',
    lieuNaissance: 'Abomey-Calavi',
    departementService: 'Atlantique',
    communeService: 'Abomey-Calavi',
    village: '',
    arrondissementService: '',
    villageService: '',
    ecoleService: 'MAHOUBLO NOUBI SERVICES — Administration Centrale',
    classesAssignees: ['Maternelle 1', 'Maternelle 2', 'CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'],
    classSelectionMode: 'primaire',
    roleFonction: 'Directeur',
    matricule: 'ADMIN-MNS-01',
    telephone: '+229 96 40 65 88',
    email: 'agaghis11@gmail.com',
    grade: 'Administrateur Plateforme',
    fonction: 'Administrateur Général MahoubloEduc',
    statut: 'Compte Central Administrateur',
    datePriseService: '',
    anneeScolaire: '2026 - 2027',
    photoUrl: EDUCATOR_PHOTO,
  };

  const defaultBundle = createEmptySchoolBundle(defaultSchool);

  return {
    version: 3,
    lastUpdated: new Date().toISOString(),
    hasRegisteredAccount: true,
    isAuthenticated: false,
    emailPromptCompleted: true,
    loggedTeacherId: null,
    identity: defaultBundle.directorIdentity,
    adminIdentity,
    adminCredentials: {
      identifier: 'agaghis11@gmail.com',
      password: 'Ghis12@.',
    },
    school: defaultSchool,
    students: [],
    cepCandidates: [],
    lessonPlans: [],
    grades: [],
    bulletins: [],
    attendanceRecords: [],
    staffAttendanceRecords: [],
    gradeCorrections: [],
    examPapers: [...INITIAL_EXAM_PAPERS],
    quickNotes: [],
    teachers: [],
    careerEntries: [],
    schoolActivityLog: [],
    globalActivityLog: [],
    onlineTrainings: [],
    parents: [],
    schools: [defaultSchool],
    schoolWorkspaces: {
      [defaultSchool.id]: defaultBundle,
    },
    selectedSchoolId: defaultSchool.id,
    isSuperAdmin: false,
  };
}
