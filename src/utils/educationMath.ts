import type {
  AttendanceEntry,
  AttendanceStatus,
  CepCandidate,
  ClassLevel,
  GradeRecord,
  LessonPlan,
  Student,
  SubjectKey,
  Trimester,
} from '../types/education';

export interface SubjectDefinition {
  key: SubjectKey;
  label: string;
  shortLabel: string;
  coef: number;
}

export const SUBJECTS: SubjectDefinition[] = [
  { key: 'expressionEcrite', label: 'Expression écrite', shortLabel: 'Expr. écrite', coef: 1 },
  { key: 'lecture', label: 'Lecture', shortLabel: 'Lecture', coef: 1 },
  { key: 'es', label: 'Éducation Sociale (ES)', shortLabel: 'ES', coef: 1 },
  { key: 'est', label: 'Éducation Scientifique et Technologique (EST)', shortLabel: 'EST', coef: 1 },
  { key: 'mathematiques', label: 'Mathématiques', shortLabel: 'Maths', coef: 1 },
  { key: 'dictee', label: 'Dictée', shortLabel: 'Dictée', coef: 1 },
  { key: 'dessin', label: 'Dessin', shortLabel: 'Dessin', coef: 1 },
  { key: 'chantPoesieConte', label: 'Chant / Poésie / Conte', shortLabel: 'Chant/Poésie/Conte', coef: 1 },
  { key: 'eps', label: 'Éducation Physique et Sportive (EPS)', shortLabel: 'EPS', coef: 1 },
];

export function createDefaultScores(
  activeSubject?: SubjectKey,
  activeScore: number | null = null
): Record<SubjectKey, number | null> {
  const scores = {} as Record<SubjectKey, number | null>;
  for (const s of SUBJECTS) {
    scores[s.key] = s.key === activeSubject ? activeScore : null;
  }
  return scores;
}

export const MATERNELLE_CLASSES: ClassLevel[] = ['Maternelle 1', 'Maternelle 2'];
export const PRIMAIRE_CLASSES: ClassLevel[] = ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'];
export const CLASS_LEVELS: ClassLevel[] = [...MATERNELLE_CLASSES, ...PRIMAIRE_CLASSES];

export function roundToTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function validateGradeScore(value: number | null): number | null {
  if (value === null || Number.isNaN(value)) {
    return null;
  }
  const clamped = Math.max(0, Math.min(20, value));
  return roundToTwo(clamped);
}

export function calculateStudentAverage(
  scores: Partial<Record<SubjectKey, number | null>>,
  subjects: SubjectDefinition[] = SUBJECTS
): number | null {
  let weightedSum = 0;
  let totalCoef = 0;

  for (const subject of subjects) {
    const score = scores[subject.key];
    if (typeof score === 'number' && !Number.isNaN(score)) {
      weightedSum += score * subject.coef;
      totalCoef += subject.coef;
    }
  }

  if (totalCoef === 0) {
    return null;
  }

  return roundToTwo(weightedSum / totalCoef);
}

export interface MentionResult {
  label: string;
  isPassing: boolean;
  decisionSuggestion: string;
  tone: 'emerald' | 'teal' | 'amber' | 'rose';
}

export function getMention(average: number | null): MentionResult {
  if (average === null) {
    return {
      label: 'Non évalué',
      isPassing: false,
      decisionSuggestion: 'Notes en attente de saisie',
      tone: 'amber',
    };
  }
  if (average >= 16) {
    return {
      label: 'Très Bien',
      isPassing: true,
      decisionSuggestion: 'Félicitations du conseil de classe',
      tone: 'emerald',
    };
  }
  if (average >= 14) {
    return {
      label: 'Bien',
      isPassing: true,
      decisionSuggestion: 'Tableau d\'honneur',
      tone: 'emerald',
    };
  }
  if (average >= 12) {
    return {
      label: 'Assez Bien',
      isPassing: true,
      decisionSuggestion: 'Encouragements — Bon trimestre',
      tone: 'teal',
    };
  }
  if (average >= 10) {
    return {
      label: 'Passable',
      isPassing: true,
      decisionSuggestion: 'Admis(e) — Peut mieux faire',
      tone: 'teal',
    };
  }
  return {
    label: 'Insuffisant',
    isPassing: false,
    decisionSuggestion: 'Soutien pédagogique et remédiation recommandés',
    tone: 'rose',
  };
}

export interface RankInfo {
  rank: number;
  rankLabel: string;
  totalRanked: number;
}

export function rankStudents(
  entries: Array<{ studentId: string; average: number | null }>
): Map<string, RankInfo> {
  const result = new Map<string, RankInfo>();
  const valid = entries
    .filter((e): e is { studentId: string; average: number } => e.average !== null)
    .sort((a, b) => b.average - a.average);

  const totalRanked = valid.length;
  if (totalRanked === 0) {
    return result;
  }

  // Count frequencies to mark ties as "ex"
  const scoreCounts = new Map<number, number>();
  for (const item of valid) {
    scoreCounts.set(item.average, (scoreCounts.get(item.average) ?? 0) + 1);
  }

  let currentRank = 1;
  for (let i = 0; i < valid.length; i++) {
    if (i > 0 && valid[i].average < valid[i - 1].average) {
      currentRank = i + 1;
    }
    const isTie = (scoreCounts.get(valid[i].average) ?? 0) > 1;
    const suffix = currentRank === 1 ? 'er' : 'e';
    const rankLabel = `${currentRank}${suffix}${isTie ? ' ex' : ''}`;
    result.set(valid[i].studentId, {
      rank: currentRank,
      rankLabel,
      totalRanked,
    });
  }

  return result;
}

export function isCepComplete(candidate: CepCandidate): boolean {
  const hasFields =
    candidate.nom.trim().length > 0 &&
    candidate.prenoms.trim().length > 0 &&
    candidate.dateNaissance.trim().length > 0 &&
    candidate.lieuNaissance.trim().length > 0 &&
    candidate.centreExamen.trim().length > 0;

  const { acteNaissance, photo, certificatScolarite, droitExamen } = candidate.pieces;
  return hasFields && acteNaissance && photo && certificatScolarite && droitExamen;
}

export function countCepPieces(candidate: CepCandidate): number {
  const p = candidate.pieces;
  return [p.acteNaissance, p.photo, p.certificatScolarite, p.droitExamen].filter(Boolean).length;
}

export function validateCepCandidate(input: {
  nom: string;
  prenoms: string;
  dateNaissance: string;
  lieuNaissance: string;
  centreExamen: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!input.nom.trim()) {
    errors.nom = 'Le nom de famille du candidat est obligatoire.';
  }
  if (!input.prenoms.trim()) {
    errors.prenoms = 'Le(s) prénom(s) du candidat sont obligatoires.';
  }
  if (!input.dateNaissance.trim()) {
    errors.dateNaissance = 'La date de naissance est obligatoire.';
  }
  if (!input.lieuNaissance.trim()) {
    errors.lieuNaissance = 'Le lieu de naissance est obligatoire.';
  }
  if (!input.centreExamen.trim()) {
    errors.centreExamen = "Le centre d'examen est obligatoire.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface AnalyticsSummary {
  totalStudents: number;
  girlsCount: number;
  boysCount: number;
  classBreakdown: Array<{ classe: ClassLevel; count: number; passRate: number | null }>;
  evaluatedCount: number;
  passingCount: number;
  passRate: number;
  globalAverage: number | null;
  subjectAverages: Array<{ key: SubjectKey; shortLabel: string; label: string; average: number | null }>;
  cepTotal: number;
  cepCompleteCount: number;
  cepCompletionRate: number;
  lessonPlansTotal: number;
  lessonPlansValidated: number;
  mentionDistribution: Array<{ label: string; count: number }>;
  atRiskStudents: Array<{ student: Student; average: number }>;
  topStudents: Array<{ student: Student; average: number; rankLabel: string }>;
}

export function computeAnalytics(params: {
  students: Student[];
  grades: GradeRecord[];
  cepCandidates: CepCandidate[];
  lessonPlans: LessonPlan[];
  trimestre: Trimester;
}): AnalyticsSummary {
  const { students, grades, cepCandidates, lessonPlans, trimestre } = params;

  const girlsCount = students.filter((s) => s.sexe === 'F').length;
  const boysCount = students.filter((s) => s.sexe === 'M').length;

  const gradeMap = new Map<string, GradeRecord>();
  for (const g of grades) {
    if (g.trimestre === trimestre) {
      gradeMap.set(g.studentId, g);
    }
  }

  const studentAverages = students.map((student) => {
    const rec = gradeMap.get(student.id);
    const average = rec ? calculateStudentAverage(rec.scores) : null;
    return { student, average };
  });

  const evaluated = studentAverages.filter(
    (item): item is { student: Student; average: number } => item.average !== null
  );

  const passingCount = evaluated.filter((e) => e.average >= 10).length;
  const passRate = evaluated.length > 0 ? Math.round((passingCount / evaluated.length) * 100) : 0;
  const globalAverage =
    evaluated.length > 0
      ? roundToTwo(evaluated.reduce((acc, item) => acc + item.average, 0) / evaluated.length)
      : null;

  const rankMap = rankStudents(
    studentAverages.map((item) => ({ studentId: item.student.id, average: item.average }))
  );

  const classBreakdown = CLASS_LEVELS.map((classe) => {
    const inClass = studentAverages.filter((item) => item.student.classe === classe);
    const evalInClass = inClass.filter(
      (item): item is { student: Student; average: number } => item.average !== null
    );
    const passInClass = evalInClass.filter((item) => item.average >= 10).length;
    return {
      classe,
      count: inClass.length,
      passRate: evalInClass.length > 0 ? Math.round((passInClass / evalInClass.length) * 100) : null,
    };
  });

  const subjectAverages = SUBJECTS.map((subj) => {
    const vals: number[] = [];
    for (const student of students) {
      const rec = gradeMap.get(student.id);
      const val = rec?.scores[subj.key];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        vals.push(val);
      }
    }
    const average = vals.length > 0 ? roundToTwo(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    return {
      key: subj.key,
      shortLabel: subj.shortLabel,
      label: subj.label,
      average,
    };
  });

  const mentionBuckets: Record<string, number> = {
    'Très Bien': 0,
    Bien: 0,
    'Assez Bien': 0,
    Passable: 0,
    Insuffisant: 0,
  };
  for (const item of evaluated) {
    const mention = getMention(item.average).label;
    if (mention in mentionBuckets) {
      mentionBuckets[mention] += 1;
    }
  }
  const mentionDistribution = Object.entries(mentionBuckets).map(([label, count]) => ({
    label,
    count,
  }));

  const atRiskStudents = evaluated
    .filter((item) => item.average < 10)
    .sort((a, b) => a.average - b.average);

  const topStudents = [...evaluated]
    .sort((a, b) => b.average - a.average)
    .slice(0, 3)
    .map((item) => ({
      student: item.student,
      average: item.average,
      rankLabel: rankMap.get(item.student.id)?.rankLabel ?? '1er',
    }));

  const cepTotal = cepCandidates.length;
  const cepCompleteCount = cepCandidates.filter(isCepComplete).length;
  const cepCompletionRate = cepTotal > 0 ? Math.round((cepCompleteCount / cepTotal) * 100) : 0;

  const lessonPlansTotal = lessonPlans.length;
  const lessonPlansValidated = lessonPlans.filter((f) => f.statut === 'Validée').length;

  return {
    totalStudents: students.length,
    girlsCount,
    boysCount,
    classBreakdown,
    evaluatedCount: evaluated.length,
    passingCount,
    passRate,
    globalAverage,
    subjectAverages,
    cepTotal,
    cepCompleteCount,
    cepCompletionRate,
    lessonPlansTotal,
    lessonPlansValidated,
    mentionDistribution,
    atRiskStudents,
    topStudents,
  };
}

export interface StudentAttendanceStats {
  total: number;
  present: number;
  absent: number;
  permissionnaire: number;
  rate: number;
}

export function sanitizeStudentAttendanceEntry(
  current: AttendanceEntry,
  patch: Partial<AttendanceEntry>
): AttendanceEntry {
  const rawStatus: AttendanceStatus = patch.status ?? current.status;
  const normalizedStatus: AttendanceStatus =
    rawStatus === 'Absent' || rawStatus === 'Permissionnaire' || rawStatus === 'Présent'
      ? rawStatus
      : 'Présent';
  const nextNote =
    normalizedStatus === 'Permissionnaire'
      ? (patch.note !== undefined ? patch.note : current.note)
      : '';

  return {
    studentId: current.studentId,
    status: normalizedStatus,
    note: nextNote,
  };
}

export function computeStudentAttendanceStats(
  entries: AttendanceEntry[]
): StudentAttendanceStats {
  const total = entries.length;
  const present = entries.filter((e) => e.status === 'Présent').length;
  const absent = entries.filter((e) => e.status === 'Absent').length;
  const permissionnaire = entries.filter((e) => e.status === 'Permissionnaire').length;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;
  return { total, present, absent, permissionnaire, rate };
}

export function formatDepartementGenitive(departement?: string): string {
  const raw = (departement || '').trim();
  if (!raw) return 'DU BENIN';
  const upper = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (upper.startsWith('DU ') || upper.startsWith("DE L'") || upper.startsWith('DE LA ') || upper.startsWith('DES ')) {
    return upper;
  }
  if (upper === 'COLLINES') return 'DES COLLINES';
  if (upper === 'DONGA') return 'DE LA DONGA';
  if (/^[AEIOUY]/.test(upper)) return `DE L'${upper}`;
  return `DU ${upper}`;
}

export function formatCirconscriptionHeader(circonscription?: string, commune?: string): string {
  const raw = (circonscription || '').trim();
  if (raw) {
    const clean = raw.toUpperCase();
    if (clean.includes('CIRCONSCRIPTION')) return clean;
    if (clean.startsWith('CS ')) {
      return `CIRCONSCRIPTION SCOLAIRE DE ${clean.slice(3).trim()}`;
    }
    return `CIRCONSCRIPTION SCOLAIRE DE ${clean}`;
  }
  const fallbackCommune = (commune || '').trim().toUpperCase();
  return fallbackCommune ? `CIRCONSCRIPTION SCOLAIRE DE ${fallbackCommune}` : 'CIRCONSCRIPTION SCOLAIRE';
}

export function formatSchoolCardHeaderName(schoolName?: string): string {
  const trimmed = (schoolName || '').trim();
  if (!trimmed) return 'ÉTABLISSEMENT SCOLAIRE';
  const expanded = trimmed.replace(
    /^e\.?\s*p\.?\s*p\.?(?=\s|$|:|-)/i,
    'ÉCOLE PRIMAIRE PUBLIQUE'
  );
  return expanded.replace(/\s+/g, ' ').trim().toUpperCase();
}

export function findStudentCepTableNumber(student: Student, cepCandidates: CepCandidate[] = []): string {
  if (!cepCandidates || cepCandidates.length === 0) return '';
  const nomKey = student.nom.trim().toLowerCase();
  const preKey = student.prenoms.trim().toLowerCase();
  const match = cepCandidates.find(
    (c) =>
      c.nom.trim().toLowerCase() === nomKey &&
      c.prenoms.trim().toLowerCase() === preKey
  );
  return match?.numeroTable?.trim() || '';
}
