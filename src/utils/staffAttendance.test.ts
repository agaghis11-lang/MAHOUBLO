import test from 'node:test';
import assert from 'node:assert/strict';
import type { DailyStaffAttendanceRecord, SchoolInfo, SchoolTeacher, TeacherWorkspace } from '../types/education';
import {
  buildStaffAttendanceExportRows,
  computeStaffAttendanceSummary,
  findTeacherAttendanceForDate,
  getTeacherAttendanceHistory,
  getWeekDatesForDate,
} from './staffAttendance';
import { generateStaffAttendancePdfBytes } from './pdfExport';

const emptyWs: TeacherWorkspace = {
  students: [],
  cepCandidates: [],
  lessonPlans: [],
  grades: [],
  bulletins: [],
  attendanceRecords: [],
  gradeCorrections: [],
  examPapers: [],
  careerEntries: [],
};

const sampleTeachers: SchoolTeacher[] = [
  {
    id: 'ens-1',
    nom: 'KOUKPEMEDJI',
    prenoms: 'Félix',
    sexe: 'M',
    matricule: 'INST-2020-1142',
    telephone: '+229 01 97 11 22 33',
    email: 'felix@educ.bj',
    classeTenue: 'CM2',
    grade: 'Instituteur (CAP)',
    statut: 'En poste',
    dateAffectation: '2024-09-16',
    workspace: emptyWs,
  },
  {
    id: 'ens-2',
    nom: 'DOSSOU',
    prenoms: 'Clarisse',
    sexe: 'F',
    matricule: 'INST-2021-2240',
    telephone: '+229 01 97 44 55 66',
    email: 'clarisse@educ.bj',
    classeTenue: 'CM1',
    grade: 'Instituteur (CAP)',
    statut: 'En poste',
    dateAffectation: '2024-09-16',
    workspace: emptyWs,
  },
  {
    id: 'ens-3',
    nom: 'AGBO',
    prenoms: 'Serge',
    sexe: 'M',
    matricule: 'INST-2022-3310',
    telephone: '+229 01 97 77 88 99',
    email: 'serge@educ.bj',
    classeTenue: 'CE2',
    grade: 'Instituteur (CEAP)',
    statut: 'En poste',
    dateAffectation: '2024-09-16',
    workspace: emptyWs,
  },
  {
    id: 'ens-4',
    nom: 'HOUNGBE',
    prenoms: 'Nadine',
    sexe: 'F',
    matricule: 'INST-2023-4410',
    telephone: '+229 01 97 00 11 22',
    email: 'nadine@educ.bj',
    classeTenue: 'CP',
    grade: 'Instituteur (CEAP)',
    statut: 'En poste',
    dateAffectation: '2024-09-16',
    workspace: emptyWs,
  },
];

const sampleRecords: DailyStaffAttendanceRecord[] = [
  {
    id: 'sa-1',
    date: '2026-12-03',
    entries: [
      { teacherId: 'ens-1', status: 'Présent', morningTime: '07:45', eveningTime: '14:55', note: '' },
      { teacherId: 'ens-2', status: 'Retard', morningTime: '08:20', eveningTime: '15:00', note: 'Pluie' },
      { teacherId: 'ens-3', status: 'Présent', morningTime: '07:50', eveningTime: '15:00', note: '' },
      { teacherId: 'ens-4', status: 'Absent', morningTime: '', eveningTime: '', note: 'Permission' },
    ],
  },
  {
    id: 'sa-2',
    date: '2026-12-02',
    entries: [
      { teacherId: 'ens-2', status: 'Présent', morningTime: '07:48', eveningTime: '15:00', note: '' },
    ],
  },
];

const sampleSchool: SchoolInfo = {
  id: 'sch_staff_test',
  nom: 'EPP Godomey Centre',
  codeEtablissement: 'ATL-042',
  circonscription: 'Abomey-Calavi',
  departement: 'Atlantique',
  commune: 'Abomey-Calavi',
  arrondissement: 'Godomey',
  village: 'Togoudo',
  directeur: 'AGBESSI Mahoublo',
  devise: 'Travail · Discipline · Réussite',
  telephone: '+229 01 97 00 00 00',
  classes: ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'],
  bannerUrl: '',
  loginIdentifier: 'staff_admin',
  loginPassword: 'Staffpass1',
};

test('getWeekDatesForDate returns Monday to Friday for a mid-week date', () => {
  assert.deepEqual(getWeekDatesForDate('2026-12-03'), [
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
  ]);
});

test('computeStaffAttendanceSummary counts present, absent, and late staff members', () => {
  const record = sampleRecords.find((r) => r.date === '2026-12-03');
  assert.ok(record);
  const summary = computeStaffAttendanceSummary(sampleTeachers, record.entries);
  assert.equal(summary.total, 4);
  assert.equal(summary.presentCount, 2);
  assert.equal(summary.lateCount, 1);
  assert.equal(summary.absentCount, 1);
  assert.equal(summary.attendanceRate, 75);
});

test('findTeacherAttendanceForDate and getTeacherAttendanceHistory retrieve teacher arrival times', () => {
  const entry = findTeacherAttendanceForDate('ens-1', '2026-12-03', sampleRecords);
  assert.ok(entry);
  assert.equal(entry.status, 'Présent');
  assert.equal(entry.morningTime, '07:45');
  assert.equal(entry.eveningTime, '14:55');

  const history = getTeacherAttendanceHistory('ens-2', sampleRecords);
  assert.equal(history.length, 2);
  assert.equal(history[0].date, '2026-12-03');
  assert.equal(history[0].entry.status, 'Retard');
});

test('buildStaffAttendanceExportRows supports both daily and weekly views', () => {
  const dayExport = buildStaffAttendanceExportRows({
    mode: 'day',
    selectedDate: '2026-12-03',
    teachers: sampleTeachers,
    records: sampleRecords,
  });
  assert.equal(dayExport.dates.length, 1);
  assert.equal(dayExport.rows.length, sampleTeachers.length);

  const weekExport = buildStaffAttendanceExportRows({
    mode: 'week',
    selectedDate: '2026-12-03',
    teachers: sampleTeachers,
    records: sampleRecords,
  });
  assert.equal(weekExport.dates.length, 5);
  assert.equal(weekExport.rows.length, 5 * sampleTeachers.length);
});

test('generateStaffAttendancePdfBytes creates a valid PDF-1.4 document with period and staff times', () => {
  const pdfBytes = generateStaffAttendancePdfBytes({
    mode: 'week',
    selectedDate: '2026-12-03',
    school: sampleSchool,
    teachers: sampleTeachers,
    records: sampleRecords,
  });
  const text = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('%%EOF'));
  assert.ok(text.includes('KOUKPEMEDJI'));
  assert.ok(text.includes('07:45'));
  assert.ok(text.includes('03/12/2026'));
});
