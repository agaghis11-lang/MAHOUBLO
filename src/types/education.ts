export type NavSectionId =
  | 'ecoles'
  | 'rapportsActivites'
  | 'scolarite'
  | 'personnel'
  | 'identite';

export type ClassLevel =
  | 'Maternelle 1'
  | 'Maternelle 2'
  | 'CI'
  | 'CP'
  | 'CE1'
  | 'CE2'
  | 'CM1'
  | 'CM2';

export type ClassSelectionMode = 'single' | 'maternelles' | 'primaire';

export type UserRole = 'Directeur' | 'Enseignant';

export type SubjectKey =
  | 'expressionEcrite'
  | 'lecture'
  | 'es'
  | 'est'
  | 'mathematiques'
  | 'dictee'
  | 'dessin'
  | 'chantPoesieConte'
  | 'eps';

export type Trimester = 1 | 2 | 3;

export interface EducatorIdentity {
  nom: string;
  prenoms: string;
  sexe: 'F' | 'M';
  dateNaissance: string;
  lieuNaissance: string;
  departementService: string;
  communeService: string;
  village: string;
  arrondissementService: string;
  villageService: string;
  ecoleService: string;
  classesAssignees: ClassLevel[];
  classSelectionMode: ClassSelectionMode;
  roleFonction: UserRole;
  matricule: string;
  telephone: string;
  email: string;
  grade: string;
  fonction: string;
  statut: string;
  datePriseService: string;
  anneeScolaire: string;
  photoUrl: string;
}

export interface SchoolInfo {
  id: string;
  nom: string;
  codeEtablissement: string;
  circonscription: string;
  departement: string;
  commune: string;
  arrondissement: string;
  village: string;
  directeur: string;
  devise: string;
  telephone: string;
  classes: ClassLevel[];
  bannerUrl: string;
  loginIdentifier: string;
  loginPassword: string; // 8 characters
}

export interface Student {
  id: string;
  matricule: string;
  nom: string;
  prenoms: string;
  sexe: 'F' | 'M';
  dateNaissance: string;
  lieuNaissance: string;
  nationalite?: string;
  npi?: string;
  classe: ClassLevel;
  nomPere: string;
  nomMere: string;
  tuteurContact: string;
  photoUrl: string;
  statutCarte: 'Active' | 'À renouveler';
}

export interface CepPieces {
  acteNaissance: boolean;
  photo: boolean;
  certificatScolarite: boolean;
  droitExamen: boolean;
}

export interface CepCandidate {
  id: string;
  numeroTable: string;
  nom: string;
  prenoms: string;
  sexe: 'F' | 'M';
  dateNaissance: string;
  lieuNaissance: string;
  nomPere: string;
  nomMere: string;
  centreExamen: string;
  session: string;
  epreuveEps: 'Apte' | 'Dispensé';
  pieces: CepPieces;
  observations: string;
}

export interface LessonPlan {
  id: string;
  numeroFiche: string;
  discipline: string;
  classe: ClassLevel;
  titre: string;
  sa: string;
  competence: string;
  duree: string;
  materiel: string;
  deroulement: {
    introduction: string;
    realisation: string;
    retourProjection: string;
  };
  dateSeance: string;
  statut: 'Validée' | 'Brouillon';
}

export interface GradeRecord {
  studentId: string;
  trimestre: Trimester;
  scores: Record<SubjectKey, number | null>;
}

export interface BulletinNote {
  studentId: string;
  trimestre: Trimester;
  appreciation: string;
  assiduite: 'Excellente' | 'Régulière' | 'Irrégulière';
  decision: string;
}

export type AttendanceStatus = 'Présent' | 'Absent' | 'Retard' | 'Permissionnaire';

export interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
  note: string;
}

export interface DailyAttendanceRecord {
  id: string;
  date: string;
  classe: ClassLevel;
  entries: AttendanceEntry[];
}

export interface StaffAttendanceEntry {
  teacherId: string;
  status: AttendanceStatus;
  morningTime: string;
  eveningTime: string;
  note: string;
}

export interface DailyStaffAttendanceRecord {
  id: string;
  date: string;
  entries: StaffAttendanceEntry[];
}

export interface GradeCorrection {
  id: string;
  studentId: string;
  trimestre: Trimester;
  subject: SubjectKey;
  oldScore: number | null;
  newScore: number;
  reason: string;
  date: string;
}

export type EvaluationCategory = 'formative' | 'certificative';
export type EvaluationNumber = 1 | 2 | 3;

export interface ExamPaper {
  id: string;
  titre: string;
  discipline: string;
  classe: ClassLevel;
  trimestre: Trimester;
  category?: EvaluationCategory;
  evaluationNumber?: EvaluationNumber;
  duree: string;
  bareme: number;
  consignes: string;
  corrige: string;
  dateCreation: string;
  isPdfDeposit?: boolean;
  pdfUrl?: string;
  fileName?: string;
  fileSize?: string;
}

export interface QuickNote {
  id: string;
  titre: string;
  contenu: string;
  date: string;
}

export interface TeacherWorkspace {
  students: Student[];
  cepCandidates: CepCandidate[];
  lessonPlans: LessonPlan[];
  grades: GradeRecord[];
  bulletins: BulletinNote[];
  attendanceRecords: DailyAttendanceRecord[];
  gradeCorrections: GradeCorrection[];
  examPapers: ExamPaper[];
  careerEntries: CareerEntry[];
}

export interface SchoolTeacher {
  id: string;
  nom: string;
  prenoms: string;
  sexe: 'F' | 'M';
  matricule: string;
  telephone: string;
  email: string;
  classeTenue: ClassLevel;
  grade: string;
  statut: 'En poste' | 'En congé' | 'En formation';
  dateAffectation: string;
  workspace: TeacherWorkspace;
}

export interface CareerEntry {
  id: string;
  anneeScolaire: string;
  ecole: string;
  commune: string;
  classeTenue: string;
  fonctionExercee: string;
  diplomeOuFormation: string;
  observations: string;
}

export interface SchoolActivityEvent {
  id: string;
  schoolId?: string;
  schoolName?: string;
  teacherId: string;
  teacherName: string;
  classe: string;
  module: string;
  summary: string;
  timestamp: string;
}

export interface OnlineTrainingCourse {
  id: string;
  titre: string;
  formateur: string;
  duree: string;
  description: string;
  statut: 'Inscrit' | 'En cours' | 'Terminé';
  dateInscription: string;
}

export interface ParentAccount {
  id: string;
  nomParent: string;
  prenomsParent: string;
  telephone: string;
  email: string;
  enfantNom: string;
  classeEnfant: ClassLevel;
  statutCompte: 'Actif' | 'En attente';
}

export interface AdminCredentials {
  identifier: string;
  password: string;
}

export interface SchoolWorkspaceBundle {
  school: SchoolInfo;
  directorIdentity: EducatorIdentity;
  students: Student[];
  cepCandidates: CepCandidate[];
  lessonPlans: LessonPlan[];
  grades: GradeRecord[];
  bulletins: BulletinNote[];
  attendanceRecords: DailyAttendanceRecord[];
  staffAttendanceRecords: DailyStaffAttendanceRecord[];
  gradeCorrections: GradeCorrection[];
  examPapers: ExamPaper[];
  quickNotes: QuickNote[];
  teachers: SchoolTeacher[];
  careerEntries: CareerEntry[];
  schoolActivityLog: SchoolActivityEvent[];
  onlineTrainings: OnlineTrainingCourse[];
  parents: ParentAccount[];
}

export interface AppDatabase {
  version: number;
  lastUpdated: string;
  hasRegisteredAccount: boolean;
  isAuthenticated: boolean;
  emailPromptCompleted: boolean;
  loggedTeacherId: string | null;
  identity: EducatorIdentity;
  adminIdentity: EducatorIdentity;
  adminCredentials: AdminCredentials;
  school: SchoolInfo;
  students: Student[];
  cepCandidates: CepCandidate[];
  lessonPlans: LessonPlan[];
  grades: GradeRecord[];
  bulletins: BulletinNote[];
  attendanceRecords: DailyAttendanceRecord[];
  staffAttendanceRecords: DailyStaffAttendanceRecord[];
  gradeCorrections: GradeCorrection[];
  examPapers: ExamPaper[];
  quickNotes: QuickNote[];
  teachers: SchoolTeacher[];
  careerEntries: CareerEntry[];
  schoolActivityLog: SchoolActivityEvent[];
  globalActivityLog: SchoolActivityEvent[];
  onlineTrainings: OnlineTrainingCourse[];
  parents: ParentAccount[];
  schools: SchoolInfo[];
  schoolWorkspaces: Record<string, SchoolWorkspaceBundle>;
  selectedSchoolId: string | null;
  isSuperAdmin: boolean;
}
