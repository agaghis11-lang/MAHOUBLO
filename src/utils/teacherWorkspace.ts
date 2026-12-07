import type {
  EducatorIdentity,
  SchoolInfo,
  SchoolTeacher,
  TeacherWorkspace,
} from '../types/education';
import { EDUCATOR_PHOTO } from '../data/seedData';
import { extractRegistrationCode } from './authLogic';

export function createEmptyTeacherWorkspace(
  teacher: Pick<SchoolTeacher, 'id' | 'classeTenue' | 'grade'>,
  schoolName: string,
  commune: string
): TeacherWorkspace {
  return {
    students: [],
    cepCandidates: [],
    lessonPlans: [],
    grades: [],
    bulletins: [],
    attendanceRecords: [],
    gradeCorrections: [],
    examPapers: [],
    careerEntries: [
      {
        id: `car-${teacher.id}-init`,
        anneeScolaire: '2026 - 2027',
        ecole: schoolName,
        commune,
        classeTenue: teacher.classeTenue,
        fonctionExercee: 'Enseignant titulaire',
        diplomeOuFormation: teacher.grade || 'Instituteur',
        observations: 'Poste actuel dans l’établissement.',
      },
    ],
  };
}

export function teacherToEducatorIdentity(
  teacher: SchoolTeacher,
  directorIdentity: EducatorIdentity,
  school: SchoolInfo
): EducatorIdentity {
  return {
    nom: teacher.nom,
    prenoms: teacher.prenoms,
    sexe: teacher.sexe,
    dateNaissance: directorIdentity.dateNaissance,
    lieuNaissance: school.commune || directorIdentity.lieuNaissance,
    departementService: school.departement || directorIdentity.departementService,
    communeService: school.commune || directorIdentity.communeService,
    village: school.village || directorIdentity.village,
    arrondissementService: school.arrondissement || directorIdentity.arrondissementService,
    villageService: school.village || directorIdentity.villageService,
    ecoleService: school.nom || directorIdentity.ecoleService,
    classesAssignees: [teacher.classeTenue],
    classSelectionMode: 'single',
    roleFonction: 'Enseignant',
    matricule: teacher.matricule,
    telephone: teacher.telephone,
    email: teacher.email,
    grade: teacher.grade,
    fonction: `Enseignant(e) — Classe ${teacher.classeTenue}`,
    statut: teacher.statut,
    datePriseService: teacher.dateAffectation,
    anneeScolaire: directorIdentity.anneeScolaire,
    photoUrl: EDUCATOR_PHOTO,
  };
}

export interface TeacherActivityStats {
  studentsCount: number;
  attendanceCount: number;
  lessonPlansCount: number;
  gradesCount: number;
  correctionsCount: number;
  examPapersCount: number;
  careerCount: number;
  accessCode: string;
}

export function computeTeacherActivityStats(teacher: SchoolTeacher): TeacherActivityStats {
  const ws = teacher.workspace;
  return {
    studentsCount: ws.students.length,
    attendanceCount: ws.attendanceRecords.length,
    lessonPlansCount: ws.lessonPlans.length,
    gradesCount: ws.grades.length,
    correctionsCount: ws.gradeCorrections.length,
    examPapersCount: ws.examPapers.length,
    careerCount: ws.careerEntries.length,
    accessCode: extractRegistrationCode(teacher.matricule) ?? '0000',
  };
}

export function updateTeacherWorkspaceInList(
  teachers: SchoolTeacher[],
  teacherId: string,
  updater: (workspace: TeacherWorkspace) => TeacherWorkspace
): SchoolTeacher[] {
  return teachers.map((t) =>
    t.id === teacherId ? { ...t, workspace: updater(t.workspace) } : t
  );
}
