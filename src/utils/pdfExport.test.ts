import test from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_HEIGHT,
  A4_WIDTH,
  STUDENT_CARD_HEIGHT_CM,
  STUDENT_CARD_HEIGHT_PT,
  STUDENT_CARD_WIDTH_CM,
  STUDENT_CARD_WIDTH_PT,
  formatPdfEditTimestamp,
  generateDocumentPdfBytes,
  generateStaffAttendancePdfBytes,
  generateStudentCardsPdfBytes,
  generateStudentsListPdfBytes,
  measurePdfTextWidth,
} from './pdfExport';

test('formatPdfEditTimestamp formats French day, month, year and hour', () => {
  const sampleDate = new Date(2026, 11, 6, 9, 42); // 06 décembre 2026 à 09h42
  const formatted = formatPdfEditTimestamp(sampleDate);
  assert.equal(formatted, 'Édité le 06 décembre 2026 à 09h42');
});

test('generateDocumentPdfBytes outputs A4 pages with centered header, bordered tables and timestamped footer', () => {
  const editedAt = new Date(2026, 11, 6, 14, 5);
  const longText = Array.from(
    { length: 70 },
    (_, i) => `Ligne pédagogique N°${i + 1} : évaluation APC à Cotonou.`
  ).join('\n');

  const title = 'MahoubloEduc — Fiche pédagogique test';
  const bytes = generateDocumentPdfBytes({
    title,
    subtitle: 'École Primaire Publique · Année 2026 - 2027',
    metadata: ['Discipline : Mathématiques', 'Classe : CM2'],
    editedAt,
    sections: [
      {
        heading: '1. Déroulement',
        paragraphs: [longText],
      },
      {
        heading: '2. Tableau récapitulatif',
        tableHeaders: [
          { text: 'Élève', x: 36 },
          { text: 'Note', x: 340, align: 'center' },
        ],
        tableRows: [
          [
            { text: 'HOUNSOU Kévin', x: 36 },
            { text: '16.50 / 20', x: 340, align: 'center' },
          ],
        ],
      },
    ],
  });

  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'), 'Must start with PDF-1.4 header');
  assert.ok(text.includes('%%EOF'), 'Must end with PDF EOF marker');
  assert.ok(
    text.includes(`/MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}]`),
    'Must use standard A4 MediaBox [0 0 595 842]'
  );
  assert.ok(text.includes('Page 2/'), 'Long content must paginate across multiple pages');
  assert.ok(text.includes('HOUNSOU'), 'Must contain table row text');
  assert.ok(text.includes('re f') && text.includes('re S'), 'Must draw vector table grid rectangles');
  assert.ok(text.includes('14h05'), 'Footer must contain exact edit time');
  assert.ok(text.includes('06 d\\351cembre 2026'), 'Footer must contain French edit date');

  // Verify title line x-position is horizontally centered around A4_WIDTH / 2
  const upperTitle = title.toUpperCase();
  const titleMatch = text.match(/\/F2 13 Tf\n1 0 0 1 ([0-9.]+) [0-9.]+ Tm\n\(MAHOUBLOEDUC/);
  assert.ok(titleMatch, 'Title Tm operator must exist');
  const renderedX = Number(titleMatch[1]);
  const expectedWidth = measurePdfTextWidth(upperTitle, 13, true);
  const centerDiff = Math.abs(renderedX + expectedWidth / 2 - A4_WIDTH / 2);
  assert.ok(centerDiff < 3, `Title must be horizontally centered (diff=${centerDiff})`);
});

test('generateStaffAttendancePdfBytes handles empty staff gracefully in A4 format', () => {
  const bytes = generateStaffAttendancePdfBytes({
    mode: 'day',
    selectedDate: '2026-10-01',
    school: {
      id: 'sch_test',
      nom: 'EPP Test',
      codeEtablissement: 'EPP-01',
      circonscription: 'Abomey-Calavi',
      departement: 'Atlantique',
      commune: 'Abomey-Calavi',
      arrondissement: 'Godomey',
      village: 'Godomey',
      directeur: 'Directeur Test',
      devise: '',
      telephone: '',
      classes: ['CM2'],
      bannerUrl: '',
      loginIdentifier: 'test_admin',
      loginPassword: 'Testpass1',
    },
    teachers: [],
    records: [],
    editedAt: new Date(2026, 9, 1, 8, 15),
  });

  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('/MediaBox [0 0 595 842]'));
  assert.ok(text.includes('Aucun membre du personnel'));
  assert.ok(text.includes('08h15'));
});

test('generateStudentsListPdfBytes includes all 9 required student headers and fields', () => {
  const bytes = generateStudentsListPdfBytes(
    {
      id: 'sch_test2',
      nom: 'EPP Abomey-Calavi',
      codeEtablissement: 'EPP-02',
      circonscription: 'Abomey-Calavi',
      departement: 'Atlantique',
      commune: 'Abomey-Calavi',
      arrondissement: 'Calavi',
      village: 'Calavi',
      directeur: 'Directeur',
      devise: '',
      telephone: '',
      classes: ['CM2'],
      bannerUrl: '',
      loginIdentifier: 'test_admin2',
      loginPassword: 'Testpass2',
    },
    [
      {
        id: 'eleve-1',
        matricule: 'ME-2026-001',
        nom: 'DOSSOU',
        prenoms: 'Marc',
        sexe: 'M',
        dateNaissance: '2015-05-10',
        lieuNaissance: 'Cotonou',
        nationalite: 'Béninoise',
        npi: '9876543210',
        classe: 'CM2',
        nomPere: '',
        nomMere: '',
        tuteurContact: '+229 01 97 12 34 56',
        photoUrl: '',
        statutCarte: 'Active',
      },
    ],
    'Toutes',
    new Date(2026, 11, 6, 10, 30)
  );

  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.includes('(Matricule)'));
  assert.ok(text.includes('(Nom)'));
  assert.ok(text.includes('(Pr\\351nom)'));
  assert.ok(text.includes('(Sexe)'));
  assert.ok(text.includes('(Nationalit\\351)'));
  assert.ok(text.includes('(NPI)'));
  assert.ok(text.includes('(ME-2026-001)'));
  assert.ok(text.includes('(DOSSOU)'));
  assert.ok(text.includes('(Marc)'));
  assert.ok(text.includes('(Cotonou)'));
  assert.ok(text.includes('(10/05/2015)'));
  assert.ok(text.includes('(9876543210)'));
});

test('generateStudentCardsPdfBytes draws exact 9.5 cm x 5.5 cm cards with 10 cards per A4 page without document header', () => {
  assert.equal(STUDENT_CARD_WIDTH_CM, 9.5);
  assert.equal(STUDENT_CARD_HEIGHT_CM, 5.5);
  assert.ok(Math.abs(STUDENT_CARD_WIDTH_PT - 269.29) < 0.05);
  assert.ok(Math.abs(STUDENT_CARD_HEIGHT_PT - 155.91) < 0.05);

  const school = {
    id: 'sch_cards',
    nom: 'EPP Awako',
    codeEtablissement: 'EPP-AWA-01',
    circonscription: 'Abomey-Calavi',
    departement: 'Atlantique',
    commune: 'Abomey-Calavi',
    arrondissement: 'Akassato',
    village: 'Awako',
    directeur: 'Magloire AGOUTCHON',
    devise: '',
    telephone: '+229 01 95 85 10 38',
    classes: ['CM2' as const],
    bannerUrl: '',
    loginIdentifier: 'ECO-AWA01',
    loginPassword: 'Awa#2026',
  };

  const identity = {
    nom: 'AGOUTCHON',
    prenoms: 'Magloire',
    sexe: 'M' as const,
    dateNaissance: '',
    lieuNaissance: 'Abomey-Calavi',
    departementService: 'Atlantique',
    communeService: 'Abomey-Calavi',
    village: 'Awako',
    arrondissementService: 'Akassato',
    villageService: 'Awako',
    ecoleService: 'EPP Awako',
    classesAssignees: ['CM2' as const],
    classSelectionMode: 'primaire' as const,
    roleFonction: 'Directeur' as const,
    matricule: 'ECO-AWA01',
    telephone: '+229 01 95 85 10 38',
    email: '',
    grade: 'Directeur',
    fonction: 'Directeur',
    statut: 'Titulaire',
    datePriseService: '',
    anneeScolaire: '2026 - 2027',
    photoUrl: '',
  };

  // 10 students fit on exactly 1 A4 page (5 rows x 2 cols)
  const tenStudents = Array.from({ length: 10 }, (_, i) => ({
    id: `st-${i + 1}`,
    matricule: `ME-2026-00${i + 1}`,
    nom: 'ASSOUTOVI',
    prenoms: `Angelo Junior ${i + 1}`,
    sexe: (i % 2 === 0 ? 'F' : 'M') as 'F' | 'M',
    dateNaissance: '2015-03-14',
    lieuNaissance: 'Abomey-Calavi',
    nationalite: 'Béninoise',
    npi: `100000000${i}`,
    classe: 'CM2' as const,
    nomPere: '',
    nomMere: '',
    tuteurContact: '+229 01 97 00 00 00',
    photoUrl: '',
    statutCarte: 'Active' as const,
  }));

  const singlePageBytes = generateStudentCardsPdfBytes(school, identity, tenStudents, new Date(2026, 11, 7, 9, 0));
  const singlePageText = new TextDecoder('latin1').decode(singlePageBytes);

  assert.ok(singlePageText.startsWith('%PDF-1.4\n'));
  assert.ok(singlePageText.includes('/Count 1'), '10 cards must fit entirely on 1 A4 page');
  assert.ok(!singlePageText.includes('MahoubloEduc — Cartes'), 'Document header must be omitted on card printing sheets');
  assert.ok(singlePageText.includes(`${STUDENT_CARD_WIDTH_PT.toFixed(2)} ${STUDENT_CARD_HEIGHT_PT.toFixed(2)} re S`));
  assert.ok(singlePageText.includes('DIRECTION DEPARTEMENTALE DES ENSEIGNEMENTS'));
  assert.ok(singlePageText.includes(`(${'.'.repeat(15)})`), 'Header divider must have 15 dots');
  assert.ok(singlePageText.includes('(\\311COLE PRIMAIRE PUBLIQUE AWAKO)'));
  assert.ok(singlePageText.includes("CARTE D'IDENTITE SCOLAIRE : 2026-2027"));
  assert.ok(!singlePageText.includes('(Signature)'), 'Open signing space below photo must not print Signature label');
  assert.ok(singlePageText.includes('(Le Directeur)'));
  assert.ok(singlePageText.includes('(Magloire AGOUTCHON)'));
  assert.ok(singlePageText.includes('(+229 01 95 85 10 38)'));
  assert.ok(singlePageText.includes('(Angelo Junior 10)'));
  assert.ok(!singlePageText.includes('AGOUTCHON...)'), 'Director name must not be truncated');
  assert.ok(singlePageText.includes('/ImArmoiries Do'));

  // 11 students spill onto 2 pages (10 cards on page 1, 1 card on page 2)
  const elevenStudents = [
    ...tenStudents,
    {
      ...tenStudents[0],
      id: 'st-11',
      matricule: 'ME-2026-011',
      prenoms: 'Onzième Candidat',
    },
  ];
  const twoPagesBytes = generateStudentCardsPdfBytes(school, identity, elevenStudents, new Date(2026, 11, 7, 9, 0));
  const twoPagesText = new TextDecoder('latin1').decode(twoPagesBytes);
  assert.ok(twoPagesText.includes('/Count 2'), '11 cards must spill onto 2 A4 pages with 10 cards per page');
  assert.ok(twoPagesText.includes('(Onzi\\350me Candidat)'));
});

