import type {
  AdminCredentials,
  AttendanceEntry,
  ClassLevel,
  ClassSelectionMode,
  EducatorIdentity,
  SchoolInfo,
  SchoolTeacher,
  SchoolWorkspaceBundle,
  Student,
  UserRole,
} from '../types/education';
import { MATERNELLE_CLASSES, PRIMAIRE_CLASSES } from './educationMath';

export const ADMIN_WHATSAPP_NUMBER = '22996406588';
export const ADMIN_WHATSAPP_URL = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}`;
export const ADMIN_EMAIL = 'agaghis11@gmail.com';
export const ADMIN_MAILTO_URL = `mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
  'Demande de coordonnées école — MahoubloEduc'
)}`;
export const ADMIN_PHONE = '+2290152623222';
export const ADMIN_TEL_URL = `tel:${ADMIN_PHONE}`;

export function getAdminWhatsAppHref(customMessage?: string): string {
  const defaultMsg =
    "Bonjour l'administrateur MahoubloEduc, je souhaite obtenir mes coordonnées de connexion école (identifiant et mot de passe).";
  const text = encodeURIComponent(customMessage || defaultMsg);
  return `${ADMIN_WHATSAPP_URL}?text=${text}`;
}

export function getRoleBottomMenuLabel(role: UserRole): string {
  return role === 'Directeur' ? 'Mes enseignants' : 'Mon parcours';
}

export function resolveSelectedClasses(
  mode: ClassSelectionMode,
  singleClass: ClassLevel = 'CM2'
): ClassLevel[] {
  if (mode === 'maternelles') {
    return [...MATERNELLE_CLASSES];
  }
  if (mode === 'primaire') {
    return [...PRIMAIRE_CLASSES];
  }
  return [singleClass];
}

export function extractRegistrationCode(matricule: string): string | null {
  const digits = matricule.replace(/\D/g, '');
  if (digits.length < 4) {
    return null;
  }
  return digits.slice(-4);
}

export function verifyFourDigitCode(matricule: string, enteredCode: string): boolean {
  const expected = extractRegistrationCode(matricule);
  if (!expected) return false;
  return enteredCode.trim() === expected;
}

const UPPER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER_CHARS = 'abcdefghijkmnopqrstuvwxyz';
const DIGIT_CHARS = '23456789';
const SYMBOL_CHARS = '@#$%&*!?';

function pickRandomChar(charset: string): string {
  return charset.charAt(Math.floor(Math.random() * charset.length));
}

/**
 * Generates an 8-character mixed password containing uppercase, lowercase,
 * digits, and special characters as required by the platform administrator.
 */
export function generateEightCharPassword(): string {
  const mandatory = [
    pickRandomChar(UPPER_CHARS),
    pickRandomChar(UPPER_CHARS),
    pickRandomChar(LOWER_CHARS),
    pickRandomChar(LOWER_CHARS),
    pickRandomChar(LOWER_CHARS),
    pickRandomChar(DIGIT_CHARS),
    pickRandomChar(DIGIT_CHARS),
    pickRandomChar(SYMBOL_CHARS),
  ];
  // Fisher-Yates shuffle
  for (let i = mandatory.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [mandatory[i], mandatory[j]] = [mandatory[j], mandatory[i]];
  }
  return mandatory.join('');
}

export function isValidEightCharPassword(password: string): boolean {
  const trimmed = password.trim();
  if (trimmed.length !== 8 || /\s/.test(trimmed)) return false;
  const hasUpper = /[A-Z]/.test(trimmed);
  const hasLower = /[a-z]/.test(trimmed);
  const hasDigitOrSymbol = /[\d@#$%&*!?_\-+=]/.test(trimmed);
  return hasUpper && hasLower && hasDigitOrSymbol;
}

export function generateSchoolIdentifier(
  schoolName: string,
  existingIdentifiers: string[] = []
): string {
  const cleaned = schoolName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter((w) => w && w !== 'EPP' && w !== 'ECOLE');
  const prefix = (words[0] || 'ECO').slice(0, 3).padEnd(3, 'X');
  const existingSet = new Set(existingIdentifiers.map((id) => id.trim().toUpperCase()));

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const num = Math.floor(100 + Math.random() * 900);
    const candidate = `ECO-${prefix}${num}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `ECO-${prefix}${Date.now().toString().slice(-4)}`;
}

export interface RegistrationPersonalInput {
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
}

export function validateRegistrationPersonal(
  input: RegistrationPersonalInput
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!input.nom.trim()) errors.nom = 'Le nom est obligatoire.';
  if (!input.prenoms.trim()) errors.prenoms = 'Le(s) prénom(s) sont obligatoires.';
  if (!input.dateNaissance.trim()) errors.dateNaissance = 'La date de naissance est obligatoire.';
  if (!input.lieuNaissance.trim()) errors.lieuNaissance = 'Le lieu de naissance est obligatoire.';
  if (!input.departementService.trim()) {
    errors.departementService = 'Le département de service est obligatoire.';
  }
  if (!input.communeService.trim()) {
    errors.communeService = 'La commune de service est obligatoire.';
  }
  if (!input.village.trim()) errors.village = 'Le village est obligatoire.';
  if (!input.arrondissementService.trim()) {
    errors.arrondissementService = "L'arrondissement de service est obligatoire.";
  }
  if (!input.villageService.trim()) {
    errors.villageService = 'Le village de service est obligatoire.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSchoolAndClasses(input: {
  ecoleService: string;
  classesAssignees: ClassLevel[];
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!input.ecoleService.trim()) {
    errors.ecoleService = "Le nom de l'école de service est obligatoire.";
  }
  if (input.classesAssignees.length === 0) {
    errors.classesAssignees = 'Veuillez sélectionner au moins une classe.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCredentialsInput(input: {
  matricule: string;
  telephone: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!extractRegistrationCode(input.matricule)) {
    errors.matricule =
      "Le matricule doit contenir au moins 4 chiffres (les 4 derniers servent de code d'accès).";
  }
  const phoneDigits = input.telephone.replace(/\D/g, '');
  if (phoneDigits.length < 8) {
    errors.telephone = 'Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export interface AttendanceSummary {
  total: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendanceRate: number;
}

export function computeAttendanceSummary(
  studentsInClass: Student[],
  entries: AttendanceEntry[]
): AttendanceSummary {
  const total = studentsInClass.length;
  if (total === 0) {
    return { total: 0, presentCount: 0, absentCount: 0, lateCount: 0, attendanceRate: 0 };
  }
  const map = new Map(entries.map((e) => [e.studentId, e.status]));
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;

  for (const student of studentsInClass) {
    const status = map.get(student.id) ?? 'Présent';
    if (status === 'Présent') presentCount += 1;
    else if (status === 'Absent') absentCount += 1;
    else lateCount += 1;
  }

  const attendanceRate = Math.round(((presentCount + lateCount) / total) * 100);
  return { total, presentCount, absentCount, lateCount, attendanceRate };
}

export type AuthLoginResult =
  | { ok: true; accountType: 'superadmin'; schoolId: null; teacherId: null }
  | { ok: true; accountType: 'director'; schoolId: string | null; teacherId: null }
  | { ok: true; accountType: 'teacher'; schoolId: string | null; teacherId: string }
  | { ok: false; error: string };

export function authenticateAccount(params: {
  identifier: string;
  code: string;
  adminCredentials?: AdminCredentials;
  schools?: SchoolInfo[];
  schoolWorkspaces?: Record<string, SchoolWorkspaceBundle>;
  hasRegisteredAccount?: boolean;
  directorIdentity?: EducatorIdentity;
  teachers?: SchoolTeacher[];
}): AuthLoginResult {
  const idTrim = params.identifier.trim();
  const idLower = idTrim.toLowerCase();
  const pwdTrim = params.code.trim();

  if (!idLower) {
    return {
      ok: false,
      error: "Veuillez saisir l'identifiant communiqué par l'administrateur.",
    };
  }
  if (!pwdTrim) {
    return {
      ok: false,
      error: 'Veuillez saisir votre mot de passe.',
    };
  }

  // 1. Check Super-Admin account
  if (params.adminCredentials) {
    const adminId = params.adminCredentials.identifier.trim().toLowerCase();
    if (adminId && idLower === adminId) {
      if (pwdTrim !== params.adminCredentials.password.trim()) {
        return {
          ok: false,
          error: 'Mot de passe administrateur incorrect.',
        };
      }
      return { ok: true, accountType: 'superadmin', schoolId: null, teacherId: null };
    }
  }

  // 2. Check Administrator-created Schools (Director decentralized accounts)
  const schoolList = params.schools ?? [];
  const matchedSchool = schoolList.find(
    (sch) =>
      sch.loginIdentifier &&
      idLower === sch.loginIdentifier.trim().toLowerCase()
  );

  if (matchedSchool) {
    if (pwdTrim !== matchedSchool.loginPassword.trim()) {
      return {
        ok: false,
        error:
          "Mot de passe école invalide. Vérifiez le mot de passe de 8 caractères fourni par l'administrateur.",
      };
    }
    return { ok: true, accountType: 'director', schoolId: matchedSchool.id, teacherId: null };
  }

  // 3. Check Teachers inside each school workspace (or fallback teachers array)
  if (params.schoolWorkspaces) {
    for (const [schId, bundle] of Object.entries(params.schoolWorkspaces)) {
      const matchedTeacher = (bundle.teachers || []).find(
        (t) =>
          (t.telephone && idLower === t.telephone.trim().toLowerCase()) ||
          (t.matricule && idLower === t.matricule.trim().toLowerCase()) ||
          (t.email && idLower === t.email.trim().toLowerCase())
      );
      if (matchedTeacher) {
        if (!verifyFourDigitCode(matchedTeacher.matricule, pwdTrim)) {
          return {
            ok: false,
            error:
              'Code d’accès enseignant invalide. Utilisez le code à 4 chiffres remis par votre Directeur.',
          };
        }
        return { ok: true, accountType: 'teacher', schoolId: schId, teacherId: matchedTeacher.id };
      }
    }
  }

  // Fallback legacy single-school check
  if (params.hasRegisteredAccount && params.directorIdentity) {
    const dir = params.directorIdentity;
    const matchesDirector =
      (dir.telephone && idLower === dir.telephone.trim().toLowerCase()) ||
      (dir.matricule && idLower === dir.matricule.trim().toLowerCase()) ||
      (dir.email && idLower === dir.email.trim().toLowerCase());
    if (matchesDirector) {
      if (!verifyFourDigitCode(dir.matricule, pwdTrim)) {
        return {
          ok: false,
          error: 'Code d’accès invalide.',
        };
      }
      return { ok: true, accountType: 'director', schoolId: null, teacherId: null };
    }
  }

  if (params.teachers && params.teachers.length > 0) {
    const matchedTeacher = params.teachers.find(
      (t) =>
        (t.telephone && idLower === t.telephone.trim().toLowerCase()) ||
        (t.matricule && idLower === t.matricule.trim().toLowerCase()) ||
        (t.email && idLower === t.email.trim().toLowerCase())
    );
    if (matchedTeacher) {
      if (!verifyFourDigitCode(matchedTeacher.matricule, pwdTrim)) {
        return {
          ok: false,
          error:
            'Code d’accès enseignant invalide. Utilisez le code à 4 chiffres remis par votre Directeur.',
        };
      }
      return { ok: true, accountType: 'teacher', schoolId: null, teacherId: matchedTeacher.id };
    }
  }

  return {
    ok: false,
    error:
      "Identifiant non reconnu. Contactez l'administrateur sur WhatsApp pour obtenir les coordonnées de votre école.",
  };
}
