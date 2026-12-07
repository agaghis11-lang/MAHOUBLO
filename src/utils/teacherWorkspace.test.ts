import test from 'node:test';
import assert from 'node:assert/strict';
import type { SchoolTeacher } from '../types/education';
import {
  computeTeacherActivityStats,
  createEmptyTeacherWorkspace,
  teacherToEducatorIdentity,
  updateTeacherWorkspaceInList,
} from './teacherWorkspace';
import { createSeedDatabase } from '../data/seedData';

function makeTeacher(id: string, matricule: string, classeTenue: 'CM2' | 'CM1'): SchoolTeacher {
  const ws = createEmptyTeacherWorkspace(
    { id, classeTenue, grade: 'Instituteur (CAP)' },
    'EPP Togbin',
    'Abomey-Calavi'
  );
  ws.lessonPlans.push({
    id: 'fp-1',
    numeroFiche: 'FP-01',
    discipline: 'Français',
    classe: classeTenue,
    titre: 'Lecture expressive',
    sa: 'SA 1',
    competence: 'Lire couramment',
    duree: '45 min',
    materiel: 'Manuel',
    deroulement: { introduction: 'Rappel', realisation: 'Lecture', retourProjection: 'Bilan' },
    dateSeance: '2026-12-03',
    statut: 'Validée',
  });
  ws.attendanceRecords.push({
    id: 'att-1',
    date: '2026-12-03',
    classe: classeTenue,
    entries: [],
  });
  return {
    id,
    nom: 'KOUKPEMEDJI',
    prenoms: 'Félix',
    sexe: 'M',
    matricule,
    telephone: '+229 01 97 11 22 33',
    email: 'felix@educ.bj',
    classeTenue,
    grade: 'Instituteur (CAP)',
    statut: 'En poste',
    dateAffectation: '2024-09-16',
    workspace: ws,
  };
}

test('createEmptyTeacherWorkspace creates initial career step for teacher', () => {
  const ws = createEmptyTeacherWorkspace(
    { id: 'ens-99', classeTenue: 'CE1', grade: 'Instituteur (CEAP)' },
    'EPP Togbin',
    'Abomey-Calavi'
  );
  assert.equal(ws.careerEntries.length, 1);
  assert.equal(ws.careerEntries[0].ecole, 'EPP Togbin');
  assert.equal(ws.careerEntries[0].classeTenue, 'CE1');
});

test('teacherToEducatorIdentity maps teacher account to Enseignant identity', () => {
  const db = createSeedDatabase();
  const teacher = makeTeacher('ens-1', 'INST-2020-1142', 'CM2');
  const mapped = teacherToEducatorIdentity(teacher, db.identity, db.school);

  assert.equal(mapped.roleFonction, 'Enseignant');
  assert.equal(mapped.nom, teacher.nom);
  assert.equal(mapped.prenoms, teacher.prenoms);
  assert.equal(mapped.matricule, teacher.matricule);
  assert.deepEqual(mapped.classesAssignees, [teacher.classeTenue]);
});

test('computeTeacherActivityStats counts teacher modules and extracts 4-digit access code', () => {
  const teacher = makeTeacher('ens-1', 'INST-2020-1142', 'CM2');
  const stats = computeTeacherActivityStats(teacher);
  assert.equal(stats.accessCode, '1142');
  assert.ok(stats.lessonPlansCount >= 1);
  assert.ok(stats.attendanceCount >= 1);
  assert.ok(stats.careerCount >= 1);
});

test('updateTeacherWorkspaceInList updates only targeted teacher workspace', () => {
  const teachers = [
    makeTeacher('ens-1', 'INST-2020-1142', 'CM2'),
    makeTeacher('ens-2', 'INST-2021-2240', 'CM1'),
  ];
  const targetId = teachers[0].id;
  const beforeSecond = teachers[1].workspace.examPapers.length;

  const updated = updateTeacherWorkspaceInList(teachers, targetId, (ws) => ({
    ...ws,
    examPapers: [
      ...ws.examPapers,
      {
        id: 'ep-new',
        titre: 'Test',
        discipline: 'Français',
        classe: 'CM1',
        trimestre: 1,
        duree: '45 min',
        bareme: 20,
        consignes: 'Consigne',
        corrige: 'Corrigé',
        dateCreation: '2026-12-03',
      },
    ],
  }));

  assert.equal(
    updated[0].workspace.examPapers.length,
    teachers[0].workspace.examPapers.length + 1
  );
  assert.equal(updated[1].workspace.examPapers.length, beforeSecond);
});
