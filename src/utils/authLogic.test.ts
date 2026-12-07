import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_MAILTO_URL,
  ADMIN_TEL_URL,
  ADMIN_WHATSAPP_URL,
  authenticateAccount,
  computeAttendanceSummary,
  extractRegistrationCode,
  generateEightCharPassword,
  generateSchoolIdentifier,
  getRoleBottomMenuLabel,
  isValidEightCharPassword,
  resolveSelectedClasses,
  validateCredentialsInput,
  validateEmailAddress,
  validateRegistrationPersonal,
  validateSchoolAndClasses,
  verifyFourDigitCode,
} from './authLogic';
import { createSeedDatabase } from '../data/seedData';
import type { Student } from '../types/education';

test('resolveSelectedClasses supports single class, 2 maternelles, and 6 primary classes', () => {
  assert.deepEqual(resolveSelectedClasses('single', 'Maternelle 1'), ['Maternelle 1']);
  assert.deepEqual(resolveSelectedClasses('maternelles', 'CI'), ['Maternelle 1', 'Maternelle 2']);
  assert.deepEqual(resolveSelectedClasses('primaire', 'Maternelle 1'), [
    'CI',
    'CP',
    'CE1',
    'CE2',
    'CM1',
    'CM2',
  ]);
});

test('extractRegistrationCode returns last 4 digits of registration number', () => {
  assert.equal(extractRegistrationCode('INST-2019-4821'), '4821');
  assert.equal(extractRegistrationCode('9876'), '9876');
  assert.equal(extractRegistrationCode('ABC-123'), null);
});

test('verifyFourDigitCode matches last 4 digits of matricule', () => {
  assert.equal(verifyFourDigitCode('INST-2024-7392', '7392'), true);
  assert.equal(verifyFourDigitCode('INST-2024-7392', '7391'), false);
  assert.equal(verifyFourDigitCode('NO-DIGITS', '1234'), false);
});

test('generateEightCharPassword generates an 8-character mixed password passing validation', () => {
  for (let i = 0; i < 15; i += 1) {
    const pwd = generateEightCharPassword();
    assert.equal(pwd.length, 8);
    assert.equal(isValidEightCharPassword(pwd), true);
  }
  assert.equal(isValidEightCharPassword('short'), false);
  assert.equal(isValidEightCharPassword('abcdefgh'), false);
  assert.equal(isValidEightCharPassword('Aka#2026'), true);
});

test('generateSchoolIdentifier avoids duplicates and keeps valid format', () => {
  const id1 = generateSchoolIdentifier('EPP Godomey Centre', []);
  assert.ok(id1.startsWith('ECO-GOD'));
  const id2 = generateSchoolIdentifier('EPP Godomey Centre', [id1]);
  assert.notEqual(id1, id2);
});

test('Administrator contact URLs point to WhatsApp, Gmail mailto, and Phone tel', () => {
  assert.equal(ADMIN_WHATSAPP_URL, 'https://wa.me/22996406588');
  assert.ok(ADMIN_MAILTO_URL.startsWith('mailto:agaghis11@gmail.com'));
  assert.equal(ADMIN_TEL_URL, 'tel:+2290152623222');
});

test('validateRegistrationPersonal requires all civil and service location fields', () => {
  const missing = validateRegistrationPersonal({
    nom: 'AGBESSI',
    prenoms: '',
    sexe: 'M',
    dateNaissance: '1988-05-10',
    lieuNaissance: 'Cotonou',
    departementService: '',
    communeService: 'Abomey-Calavi',
    village: 'Godomey',
    arrondissementService: 'Godomey',
    villageService: 'Togoudo',
  });
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.prenoms);
  assert.ok(missing.errors.departementService);

  const ok = validateRegistrationPersonal({
    nom: 'AGBESSI',
    prenoms: 'Mahoublo',
    sexe: 'M',
    dateNaissance: '1988-05-10',
    lieuNaissance: 'Cotonou',
    departementService: 'Atlantique',
    communeService: 'Abomey-Calavi',
    village: 'Godomey',
    arrondissementService: 'Godomey',
    villageService: 'Togoudo',
  });
  assert.equal(ok.valid, true);
});

test('validateSchoolAndClasses & validateCredentialsInput enforce valid inputs', () => {
  assert.equal(
    validateSchoolAndClasses({ ecoleService: '', classesAssignees: [] }).valid,
    false
  );
  assert.equal(
    validateSchoolAndClasses({ ecoleService: 'EPP Godomey', classesAssignees: ['CM2'] }).valid,
    true
  );

  assert.equal(
    validateCredentialsInput({ matricule: 'AB12', telephone: '123' }).valid,
    false
  );
  assert.equal(
    validateCredentialsInput({ matricule: 'INST-2026-4821', telephone: '+229 01 97 45 82 14' })
      .valid,
    true
  );
});

test('validateEmailAddress validates basic email syntax', () => {
  assert.equal(validateEmailAddress('enseignant@educ.bj'), true);
  assert.equal(validateEmailAddress('invalide@'), false);
});

test('computeAttendanceSummary counts present, absent, and late students accurately', () => {
  const students = [
    { id: '1' },
    { id: '2' },
    { id: '3' },
    { id: '4' },
  ] as Student[];

  const summary = computeAttendanceSummary(students, [
    { studentId: '1', status: 'Présent', note: '' },
    { studentId: '2', status: 'Absent', note: 'Malade' },
    { studentId: '3', status: 'Retard', note: '10 min' },
  ]);

  assert.equal(summary.total, 4);
  assert.equal(summary.presentCount, 2); // student 4 defaults to Présent
  assert.equal(summary.absentCount, 1);
  assert.equal(summary.lateCount, 1);
  assert.equal(summary.attendanceRate, 75);
});

test('getRoleBottomMenuLabel maps Directeur to Mes enseignants and Enseignant to Mon parcours', () => {
  assert.equal(getRoleBottomMenuLabel('Directeur'), 'Mes enseignants');
  assert.equal(getRoleBottomMenuLabel('Enseignant'), 'Mon parcours');
});

test('authenticateAccount supports Super-Admin, School 8-char password Director, and Teachers', () => {
  const seed = createSeedDatabase();

  // Super Admin login with configured coordinates
  assert.equal(seed.adminCredentials.identifier, 'agaghis11@gmail.com');
  assert.equal(seed.adminCredentials.password, 'Ghis12@.');

  const adminRes = authenticateAccount({
    identifier: 'agaghis11@gmail.com',
    code: 'Ghis12@.',
    adminCredentials: seed.adminCredentials,
    schools: seed.schools,
    schoolWorkspaces: seed.schoolWorkspaces,
  });
  assert.deepEqual(adminRes, {
    ok: true,
    accountType: 'superadmin',
    schoolId: null,
    teacherId: null,
  });

  const wrongAdminRes = authenticateAccount({
    identifier: 'agaghis11@gmail.com',
    code: 'Mns@2026',
    adminCredentials: seed.adminCredentials,
    schools: seed.schools,
    schoolWorkspaces: seed.schoolWorkspaces,
  });
  assert.equal(wrongAdminRes.ok, false);

  // School Director login using Admin-issued credentials
  const schoolRes = authenticateAccount({
    identifier: seed.schools[0].loginIdentifier,
    code: seed.schools[0].loginPassword,
    adminCredentials: seed.adminCredentials,
    schools: seed.schools,
    schoolWorkspaces: seed.schoolWorkspaces,
  });
  assert.deepEqual(schoolRes, {
    ok: true,
    accountType: 'director',
    schoolId: seed.schools[0].id,
    teacherId: null,
  });

  // Wrong 8-char school password fails
  const wrongSchoolRes = authenticateAccount({
    identifier: seed.schools[0].loginIdentifier,
    code: 'WrongPwd',
    adminCredentials: seed.adminCredentials,
    schools: seed.schools,
    schoolWorkspaces: seed.schoolWorkspaces,
  });
  assert.equal(wrongSchoolRes.ok, false);

  // Teacher login inside school workspace
  const teachers = [
    {
      id: 'ens-1',
      nom: 'KOUKPEMEDJI',
      prenoms: 'Félix',
      sexe: 'M' as const,
      matricule: 'INST-2020-1142',
      telephone: '+229 01 97 11 22 33',
      email: 'felix.koukpemedji@educ.bj',
      classeTenue: 'CM2' as const,
      grade: 'Instituteur (CAP)',
      statut: 'En poste' as const,
      dateAffectation: '2024-09-16',
      workspace: {
        students: [],
        cepCandidates: [],
        lessonPlans: [],
        grades: [],
        bulletins: [],
        attendanceRecords: [],
        gradeCorrections: [],
        examPapers: [],
        careerEntries: [],
      },
    },
  ];
  const updatedWorkspaces = {
    ...seed.schoolWorkspaces,
    [seed.schools[0].id]: {
      ...seed.schoolWorkspaces[seed.schools[0].id],
      teachers,
    },
  };

  const teacherSuccess = authenticateAccount({
    identifier: 'INST-2020-1142',
    code: '1142',
    adminCredentials: seed.adminCredentials,
    schools: seed.schools,
    schoolWorkspaces: updatedWorkspaces,
  });
  assert.deepEqual(teacherSuccess, {
    ok: true,
    accountType: 'teacher',
    schoolId: seed.schools[0].id,
    teacherId: 'ens-1',
  });

  const teacherWrongCode = authenticateAccount({
    identifier: 'felix.koukpemedji@educ.bj',
    code: '9999',
    adminCredentials: seed.adminCredentials,
    schools: seed.schools,
    schoolWorkspaces: updatedWorkspaces,
  });
  assert.equal(teacherWrongCode.ok, false);
});

