import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStudentAverage,
  computeAnalytics,
  computeStudentAttendanceStats,
  formatCirconscriptionHeader,
  formatDepartementGenitive,
  formatSchoolCardHeaderName,
  getMention,
  isCepComplete,
  rankStudents,
  sanitizeStudentAttendanceEntry,
  validateCepCandidate,
  validateGradeScore,
} from './educationMath';
import type { AttendanceEntry, CepCandidate, GradeRecord, LessonPlan, Student } from '../types/education';

test('calculateStudentAverage computes weighted average on /20 accurately with coef 1', () => {
  const avg = calculateStudentAverage({
    expressionEcrite: 14,
    lecture: 16,
    es: 12,
    est: 10,
    mathematiques: 18,
    dictee: 13,
    dessin: 14,
    chantPoesieConte: 15,
    eps: 16,
  });
  // Sum = 128 / 9 = 14.222... -> 14.22
  assert.equal(avg, 14.22);
});

test('calculateStudentAverage handles partial scores and empty records', () => {
  assert.equal(calculateStudentAverage({ expressionEcrite: 12, mathematiques: null }), 12);
  assert.equal(calculateStudentAverage({}), null);
});

test('validateGradeScore clamps out-of-range grades to [0, 20]', () => {
  assert.equal(validateGradeScore(24), 20);
  assert.equal(validateGradeScore(-3), 0);
  assert.equal(validateGradeScore(15.256), 15.26);
  assert.equal(validateGradeScore(null), null);
});

test('rankStudents handles ties properly with ex-aequo labels', () => {
  const ranked = rankStudents([
    { studentId: 's1', average: 15.5 },
    { studentId: 's2', average: 17.0 },
    { studentId: 's3', average: 15.5 },
    { studentId: 's4', average: 9.25 },
    { studentId: 's5', average: null },
  ]);

  assert.equal(ranked.get('s2')?.rankLabel, '1er');
  assert.equal(ranked.get('s1')?.rankLabel, '2e ex');
  assert.equal(ranked.get('s3')?.rankLabel, '2e ex');
  assert.equal(ranked.get('s4')?.rankLabel, '4e');
  assert.equal(ranked.get('s5'), undefined);
});

test('getMention returns French academic mention and passing flag', () => {
  assert.equal(getMention(16.5).label, 'Très Bien');
  assert.equal(getMention(16.5).isPassing, true);
  assert.equal(getMention(10).label, 'Passable');
  assert.equal(getMention(10).isPassing, true);
  assert.equal(getMention(9.99).label, 'Insuffisant');
  assert.equal(getMention(9.99).isPassing, false);
});

test('validateCepCandidate flags missing required fields', () => {
  const invalid = validateCepCandidate({
    nom: '',
    prenoms: 'Koffi',
    dateNaissance: '2014-05-12',
    lieuNaissance: '',
    centreExamen: 'EPP Centre',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.nom);
  assert.ok(invalid.errors.lieuNaissance);

  const valid = validateCepCandidate({
    nom: 'AGBO',
    prenoms: 'Sèna',
    dateNaissance: '2014-05-12',
    lieuNaissance: 'Abomey-Calavi',
    centreExamen: 'EPP Godomey Centre',
  });
  assert.equal(valid.valid, true);
});

test('isCepComplete checks both identity fields and all 4 required documents', () => {
  const candidate: CepCandidate = {
    id: 'cep-1',
    numeroTable: 'BJ-104',
    nom: 'DOSSOU',
    prenoms: 'Afi',
    sexe: 'F',
    dateNaissance: '2014-03-10',
    lieuNaissance: 'Cotonou',
    nomPere: 'DOSSOU Komi',
    nomMere: 'GBEDO Akoua',
    centreExamen: 'EPP Akpakpa',
    session: '2026',
    epreuveEps: 'Apte',
    pieces: {
      acteNaissance: true,
      photo: true,
      certificatScolarite: true,
      droitExamen: false,
    },
    observations: '',
  };
  assert.equal(isCepComplete(candidate), false);
  candidate.pieces.droitExamen = true;
  assert.equal(isCepComplete(candidate), true);
});

test('computeAnalytics calculates pass rate, gender breakdown, and at-risk students', () => {
  const students: Student[] = [
    {
      id: 'st1',
      matricule: 'M01',
      nom: 'HOUNSOU',
      prenoms: 'Bignon',
      sexe: 'F',
      dateNaissance: '2014-01-10',
      lieuNaissance: 'Porto-Novo',
      classe: 'CM2',
      nomPere: 'P1',
      nomMere: 'M1',
      tuteurContact: '0197000001',
      photoUrl: '',
      statutCarte: 'Active',
    },
    {
      id: 'st2',
      matricule: 'M02',
      nom: 'TOGBE',
      prenoms: 'Marius',
      sexe: 'M',
      dateNaissance: '2014-02-15',
      lieuNaissance: 'Ouidah',
      classe: 'CM2',
      nomPere: 'P2',
      nomMere: 'M2',
      tuteurContact: '0197000002',
      photoUrl: '',
      statutCarte: 'Active',
    },
  ];

  const grades: GradeRecord[] = [
    {
      studentId: 'st1',
      trimestre: 1,
      scores: {
        expressionEcrite: 15,
        lecture: 15,
        es: 15,
        est: 15,
        mathematiques: 15,
        dictee: 15,
        dessin: 15,
        chantPoesieConte: 15,
        eps: 15,
      },
    },
    {
      studentId: 'st2',
      trimestre: 1,
      scores: {
        expressionEcrite: 8,
        lecture: 8,
        es: 8,
        est: 8,
        mathematiques: 8,
        dictee: 8,
        dessin: 8,
        chantPoesieConte: 8,
        eps: 8,
      },
    },
  ];

  const lessonPlans: LessonPlan[] = [
    {
      id: 'fp1',
      numeroFiche: 'FP-01',
      discipline: 'Mathématiques',
      classe: 'CM2',
      titre: 'Les fractions',
      sa: 'SA 2',
      competence: 'Résoudre des problèmes',
      duree: '45 min',
      materiel: 'Ardoise',
      deroulement: { introduction: 'A', realisation: 'B', retourProjection: 'C' },
      dateSeance: '2026-11-12',
      statut: 'Validée',
    },
  ];

  const summary = computeAnalytics({
    students,
    grades,
    cepCandidates: [],
    lessonPlans,
    trimestre: 1,
  });

  assert.equal(summary.totalStudents, 2);
  assert.equal(summary.girlsCount, 1);
  assert.equal(summary.boysCount, 1);
  assert.equal(summary.passingCount, 1);
  assert.equal(summary.passRate, 50);
  assert.equal(summary.globalAverage, 11.5);
  assert.equal(summary.atRiskStudents.length, 1);
  assert.equal(summary.atRiskStudents[0].student.id, 'st2');
  assert.equal(summary.topStudents[0].student.id, 'st1');
  assert.equal(summary.lessonPlansValidated, 1);
});

test('sanitizeStudentAttendanceEntry keeps motif only for Permissionnaire and clears it for Absent/Présent', () => {
  const initial: AttendanceEntry = {
    studentId: 'st-1',
    status: 'Présent',
    note: '',
  };

  const asPermission = sanitizeStudentAttendanceEntry(initial, {
    status: 'Permissionnaire',
  });
  assert.equal(asPermission.status, 'Permissionnaire');
  assert.equal(asPermission.note, '');

  const withMotif = sanitizeStudentAttendanceEntry(asPermission, {
    note: 'Rendez-vous médical',
  });
  assert.equal(withMotif.status, 'Permissionnaire');
  assert.equal(withMotif.note, 'Rendez-vous médical');

  const asAbsent = sanitizeStudentAttendanceEntry(withMotif, {
    status: 'Absent',
  });
  assert.equal(asAbsent.status, 'Absent');
  assert.equal(asAbsent.note, '');

  const backToPresent = sanitizeStudentAttendanceEntry(withMotif, {
    status: 'Présent',
  });
  assert.equal(backToPresent.status, 'Présent');
  assert.equal(backToPresent.note, '');
});

test('computeStudentAttendanceStats counts present, absent, and permissionnaire students', () => {
  const stats = computeStudentAttendanceStats([
    { studentId: '1', status: 'Présent', note: '' },
    { studentId: '2', status: 'Présent', note: '' },
    { studentId: '3', status: 'Absent', note: '' },
    { studentId: '4', status: 'Permissionnaire', note: 'Voyage familial' },
  ]);

  assert.equal(stats.total, 4);
  assert.equal(stats.present, 2);
  assert.equal(stats.absent, 1);
  assert.equal(stats.permissionnaire, 1);
  assert.equal(stats.rate, 50);
});

test('formatSchoolCardHeaderName expands EPP prefix to ÉCOLE PRIMAIRE PUBLIQUE', () => {
  assert.equal(formatSchoolCardHeaderName('EPP Awako'), 'ÉCOLE PRIMAIRE PUBLIQUE AWAKO');
  assert.equal(formatSchoolCardHeaderName('epp Akassato Centre'), 'ÉCOLE PRIMAIRE PUBLIQUE AKASSATO CENTRE');
  assert.equal(formatSchoolCardHeaderName('E.P.P. Godomey'), 'ÉCOLE PRIMAIRE PUBLIQUE GODOMEY');
  assert.equal(
    formatSchoolCardHeaderName('École Primaire Privée : Le Nid du Savoir'),
    'ÉCOLE PRIMAIRE PRIVÉE : LE NID DU SAVOIR'
  );
  assert.equal(formatDepartementGenitive('Atlantique'), "DE L'ATLANTIQUE");
  assert.equal(formatDepartementGenitive('Mono'), 'DU MONO');
  assert.equal(
    formatCirconscriptionHeader('Abomey-Calavi', 'Abomey-Calavi'),
    'CIRCONSCRIPTION SCOLAIRE DE ABOMEY-CALAVI'
  );
});

