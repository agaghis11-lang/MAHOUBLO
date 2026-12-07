import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CalendarCheck2,
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  Compass,
  FileSpreadsheet,
  FileText,
  IdCard,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AttendanceEntry,
  AttendanceStatus,
  BulletinNote,
  CareerEntry,
  CepCandidate,
  ClassLevel,
  DailyAttendanceRecord,
  EducatorIdentity,
  ExamPaper,
  GradeCorrection,
  GradeRecord,
  ParentAccount,
  SchoolInfo,
  Student,
  SubjectKey,
  Trimester,
} from '../types/education';
import {
  CLASS_LEVELS,
  calculateStudentAverage,
  computeStudentAttendanceStats,
  rankStudents,
  sanitizeStudentAttendanceEntry,
} from '../utils/educationMath';
import {
  downloadCareerEntriesPdf,
  downloadCepCandidatesPdf,
  downloadDocumentPdf,
  downloadExamPaperPdf,
  downloadGradesTablePdf,
  downloadParentsPdf,
  downloadReportCardPdf,
  downloadStudentAttendancePdf,
  downloadStudentCardsPdf,
  downloadStudentsListPdf,
} from '../utils/pdfExport';
import { EvaluationsWorkspaceView } from './EvaluationsWorkspaceView';
import { ReportCardsView } from './ReportCardsView';
import { CepView } from './CepView';
import { StudentCardsView } from './StudentCardsView';
import { ParentsView } from './ParentsView';
import { FrenchDateInput } from '../components/FrenchDateInput';
import { ClearHistoryButton } from '../components/ClearHistoryButton';
import { ResilientImage } from '../components/ResilientImage';
import { formatDateFr } from '../utils/dateFormat';
import { processStudentPassportPhoto } from '../utils/photoCrop';

interface SchoolViewProps {
  school: SchoolInfo;
  identity: EducatorIdentity;
  students: Student[];
  onAddStudent: (student: Student) => void;
  onUpdateStudent?: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onToggleCardStatus: (studentId: string) => void;
  attendanceRecords: DailyAttendanceRecord[];
  onSaveAttendance: (record: DailyAttendanceRecord) => void;
  onDeleteAttendanceRecord?: (id: string) => void;
  onClearAttendanceRecords?: () => void;
  grades: GradeRecord[];
  onUpdateGrade: (
    studentId: string,
    trimestre: Trimester,
    subject: SubjectKey,
    score: number | null
  ) => void;
  gradeCorrections: GradeCorrection[];
  onApplyGradeCorrection: (correction: GradeCorrection) => void;
  onDeleteGradeCorrection?: (id: string) => void;
  onClearGradeCorrections?: () => void;
  bulletins: BulletinNote[];
  onSaveBulletin: (note: BulletinNote) => void;
  cepCandidates: CepCandidate[];
  onAddCep: (candidate: CepCandidate) => void;
  onUpdateCep: (candidate: CepCandidate) => void;
  onDeleteCep: (id: string) => void;
  examPapers: ExamPaper[];
  onAddExamPaper: (paper: ExamPaper) => void;
  onDeleteExamPaper: (id: string) => void;
  careerEntries: CareerEntry[];
  onAddCareerEntry: (entry: CareerEntry) => void;
  onDeleteCareerEntry: (id: string) => void;
  onClearCareerEntries?: () => void;
  parents: ParentAccount[];
  onAddParent: (parent: ParentAccount) => void;
  onDeleteParent: (id: string) => void;
  isReadOnlyTeacher?: boolean;
}

type SchoolSubTab =
  | 'eleves'
  | 'presence'
  | 'formatives'
  | 'certificatives'
  | 'bulletins'
  | 'cep'
  | 'cartes'
  | 'cursus'
  | 'parents';

const SCHOOL_BANDS: {
  id: SchoolSubTab;
  number: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'eleves',
    number: '01',
    label: 'Elèves',
    description: 'Registre nominatif, inscriptions et fiches individuelles',
    icon: Users,
  },
  {
    id: 'presence',
    number: '02',
    label: 'Présence',
    description: 'Appel journalier par classe et suivi de l’assiduité',
    icon: CalendarCheck2,
  },
  {
    id: 'formatives',
    number: '03',
    label: 'Évaluations formatives',
    description: '3 bandes trimestrielles : sujets PDF, épreuves conçues par classe et saisie des notes',
    icon: FileSpreadsheet,
  },
  {
    id: 'certificatives',
    number: '04',
    label: "Évaluations certificatives d'étapes",
    description: '3 bandes d’étapes : devoirs de synthèse, bilans et épreuves déposées par classe',
    icon: FileText,
  },
  {
    id: 'bulletins',
    number: '05',
    label: 'Relevés de notes',
    description: 'Calcul des rangs, décisions du conseil et impression officielle',
    icon: Award,
  },
  {
    id: 'cep',
    number: '06',
    label: 'Inscription au CEP',
    description: 'Dossiers des candidats CM2, pièces requises et numéros de table',
    icon: ClipboardList,
  },
  {
    id: 'cartes',
    number: '07',
    label: "Cartes d'identité scolaire",
    description: 'Génération, statut de validité et impression des cartes élèves',
    icon: IdCard,
  },
  {
    id: 'cursus',
    number: '08',
    label: 'Cursus scolaire',
    description: 'Suivi du cheminement scolaire, affectations et diplômes',
    icon: Compass,
  },
  {
    id: 'parents',
    number: '09',
    label: 'Compte des Parents',
    description: 'Répertoire des parents, tuteurs et contacts familiaux',
    icon: UserCheck,
  },
];

export const SchoolView: React.FC<SchoolViewProps> = ({
  school,
  identity,
  students = [],
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onToggleCardStatus,
  attendanceRecords = [],
  onSaveAttendance,
  onDeleteAttendanceRecord,
  onClearAttendanceRecords,
  grades = [],
  onUpdateGrade,
  gradeCorrections = [],
  onApplyGradeCorrection,
  onDeleteGradeCorrection,
  onClearGradeCorrections,
  bulletins = [],
  onSaveBulletin,
  cepCandidates = [],
  onAddCep,
  onUpdateCep,
  onDeleteCep,
  examPapers = [],
  onAddExamPaper,
  onDeleteExamPaper,
  careerEntries = [],
  onAddCareerEntry,
  onDeleteCareerEntry,
  onClearCareerEntries,
  parents = [],
  onAddParent,
  onDeleteParent,
  isReadOnlyTeacher = false,
}) => {
  const [activeTab, setActiveTab] = useState<SchoolSubTab | null>(null);

  // 01. Élèves state
  const [selectedClassFilter, setSelectedClassFilter] = useState<'Toutes' | ClassLevel>('Toutes');
  const [studentSearch, setStudentSearch] = useState('');
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [newMatricule, setNewMatricule] = useState('');
  const [newNom, setNewNom] = useState('');
  const [newPrenoms, setNewPrenoms] = useState('');
  const [newSexe, setNewSexe] = useState<'F' | 'M'>('M');
  const [newDateNaissance, setNewDateNaissance] = useState('2015-05-10');
  const [newLieuNaissance, setNewLieuNaissance] = useState(school.commune || '');
  const [newNationalite, setNewNationalite] = useState('Béninoise');
  const [newNpi, setNewNpi] = useState('');
  const [newClasse, setNewClasse] = useState<ClassLevel>('CM2');
  const [newTuteurContact, setNewTuteurContact] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [studentFormError, setStudentFormError] = useState<string | null>(null);

  // 02. Présence state
  const today = new Date().toISOString().slice(0, 10);
  const [attDate, setAttDate] = useState(today);
  const [attClasse, setAttClasse] = useState<ClassLevel>(
    identity.classesAssignees[0] ?? 'CM2'
  );
  const [attDrafts, setAttDrafts] = useState<Record<string, AttendanceEntry>>({});
  const [attSavedNotice, setAttSavedNotice] = useState(false);

  // 08. Cursus scolaire state
  const [showCareerForm, setShowCareerForm] = useState(false);
  const [carAnnee, setCarAnnee] = useState(identity.anneeScolaire || '2025 - 2026');
  const [carEcole, setCarEcole] = useState(school.nom || '');
  const [carCommune, setCarCommune] = useState(school.commune || '');
  const [carClasse, setCarClasse] = useState<string>('CM2');
  const [carFonction, setCarFonction] = useState('Élève régulier');
  const [carDiplome, setCarDiplome] = useState('');
  const [carObs, setCarObs] = useState('');

  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      if (selectedClassFilter !== 'Toutes' && st.classe !== selectedClassFilter) return false;
      const q = studentSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        st.nom.toLowerCase().includes(q) ||
        st.prenoms.toLowerCase().includes(q) ||
        st.matricule.toLowerCase().includes(q) ||
        (st.npi ?? '').toLowerCase().includes(q) ||
        (st.nationalite ?? '').toLowerCase().includes(q) ||
        st.lieuNaissance.toLowerCase().includes(q)
      );
    });
  }, [students, selectedClassFilter, studentSearch]);

  const classStudentCounts = useMemo(() => {
    const counts = new Map<ClassLevel, number>();
    for (const cls of CLASS_LEVELS) counts.set(cls, 0);
    for (const st of students) {
      counts.set(st.classe, (counts.get(st.classe) ?? 0) + 1);
    }
    return counts;
  }, [students]);

  const classStudentsForAttendance = useMemo(
    () => students.filter((s) => s.classe === attClasse),
    [students, attClasse]
  );

  const existingAttendanceRecord = useMemo(
    () =>
      attendanceRecords.find(
        (r) => r.date === attDate && r.classe === attClasse
      ),
    [attendanceRecords, attDate, attClasse]
  );

  const attendanceEntries = useMemo<AttendanceEntry[]>(() => {
    return classStudentsForAttendance.map((st) => {
      const key = `${attDate}:${attClasse}:${st.id}`;
      if (attDrafts[key]) return sanitizeStudentAttendanceEntry(attDrafts[key], {});
      const saved = existingAttendanceRecord?.entries.find((e) => e.studentId === st.id);
      if (saved) return sanitizeStudentAttendanceEntry(saved, {});
      return {
        studentId: st.id,
        status: 'Présent',
        note: '',
      };
    });
  }, [classStudentsForAttendance, attDrafts, attDate, attClasse, existingAttendanceRecord]);

  const attendanceSummary = useMemo(
    () => computeStudentAttendanceStats(attendanceEntries),
    [attendanceEntries]
  );

  const handleUpdateAttendanceEntry = (
    studentId: string,
    patch: Partial<AttendanceEntry>
  ) => {
    const current = attendanceEntries.find((e) => e.studentId === studentId) ?? {
      studentId,
      status: 'Présent' as AttendanceStatus,
      note: '',
    };
    const nextEntry = sanitizeStudentAttendanceEntry(current, patch);
    setAttDrafts((prev) => ({
      ...prev,
      [`${attDate}:${attClasse}:${studentId}`]: nextEntry,
    }));
  };

  const handleSaveAttendanceRoll = () => {
    onSaveAttendance({
      id: existingAttendanceRecord?.id ?? `att-${attDate}-${attClasse}`,
      date: attDate,
      classe: attClasse,
      entries: attendanceEntries,
    });
    setAttSavedNotice(true);
    window.setTimeout(() => setAttSavedNotice(false), 2500);
  };

  const openCreateStudentModal = () => {
    setEditingStudentId(null);
    setNewMatricule('');
    setNewNom('');
    setNewPrenoms('');
    setNewSexe('M');
    setNewDateNaissance('2015-05-10');
    setNewLieuNaissance(school.commune || '');
    setNewNationalite('Béninoise');
    setNewNpi('');
    setNewTuteurContact('');
    setNewPhotoUrl('');
    setNewClasse(selectedClassFilter !== 'Toutes' ? selectedClassFilter : 'CM2');
    setStudentFormError(null);
    setShowStudentModal(true);
  };

  const openEditStudentModal = (st: Student) => {
    setEditingStudentId(st.id);
    setNewMatricule(st.matricule);
    setNewNom(st.nom);
    setNewPrenoms(st.prenoms);
    setNewSexe(st.sexe);
    setNewDateNaissance(st.dateNaissance);
    setNewLieuNaissance(st.lieuNaissance);
    setNewNationalite(st.nationalite || 'Béninoise');
    setNewNpi(st.npi || '');
    setNewTuteurContact(st.tuteurContact);
    setNewPhotoUrl(st.photoUrl || '');
    setNewClasse(st.classe);
    setStudentFormError(null);
    setShowStudentModal(true);
  };

  const handleModalPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStudentFormError(null);
    setPhotoUploading(true);
    try {
      const normalized = await processStudentPassportPhoto(file);
      setNewPhotoUrl(normalized);
    } catch (err) {
      setStudentFormError(
        err instanceof Error ? err.message : "Impossible d'importer la photo sélectionnée."
      );
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNom.trim() || !newPrenoms.trim()) {
      setStudentFormError('Le nom et le prénom de l’élève sont obligatoires.');
      return;
    }
    if (!newTuteurContact.trim()) {
      setStudentFormError('Le contact du parent est obligatoire.');
      return;
    }
    setStudentFormError(null);

    if (editingStudentId && onUpdateStudent) {
      const existing = students.find((s) => s.id === editingStudentId);
      const updated: Student = {
        id: editingStudentId,
        matricule:
          newMatricule.trim().toUpperCase() ||
          existing?.matricule ||
          `ME-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        nom: newNom.trim().toUpperCase(),
        prenoms: newPrenoms.trim(),
        sexe: newSexe,
        dateNaissance: newDateNaissance || '2015-01-01',
        lieuNaissance: newLieuNaissance.trim() || school.commune || '',
        nationalite: newNationalite.trim() || 'Béninoise',
        npi: newNpi.trim(),
        classe: newClasse,
        nomPere: existing?.nomPere ?? '',
        nomMere: existing?.nomMere ?? '',
        tuteurContact: newTuteurContact.trim(),
        photoUrl: newPhotoUrl,
        statutCarte: existing?.statutCarte ?? 'Active',
      };
      onUpdateStudent(updated);
    } else {
      const created: Student = {
        id: `eleve_${Date.now()}`,
        matricule:
          newMatricule.trim().toUpperCase() ||
          `ME-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        nom: newNom.trim().toUpperCase(),
        prenoms: newPrenoms.trim(),
        sexe: newSexe,
        dateNaissance: newDateNaissance || '2015-01-01',
        lieuNaissance: newLieuNaissance.trim() || school.commune || '',
        nationalite: newNationalite.trim() || 'Béninoise',
        npi: newNpi.trim(),
        classe: newClasse,
        nomPere: '',
        nomMere: '',
        tuteurContact: newTuteurContact.trim(),
        photoUrl: newPhotoUrl,
        statutCarte: 'Active',
      };
      onAddStudent(created);
    }

    setEditingStudentId(null);
    setNewPhotoUrl('');
    setShowStudentModal(false);
  };

  const handleCreateCareerEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!carAnnee.trim() || !carEcole.trim()) return;
    onAddCareerEntry({
      id: `cursus_${Date.now()}`,
      anneeScolaire: carAnnee.trim(),
      ecole: carEcole.trim(),
      commune: carCommune.trim() || school.commune,
      classeTenue: carClasse.trim() || 'CM2',
      fonctionExercee: carFonction.trim() || 'Élève régulier',
      diplomeOuFormation: carDiplome.trim(),
      observations: carObs.trim(),
    });
    setCarDiplome('');
    setCarObs('');
    setShowCareerForm(false);
  };

  const getBandCount = (id: SchoolSubTab): number => {
    switch (id) {
      case 'eleves':
      case 'cartes':
        return students.length;
      case 'presence':
        return attendanceRecords.length;
      case 'formatives': {
        const count = examPapers.filter((p) => p.category === 'formative').length;
        return count > 0 ? count : grades.length;
      }
      case 'certificatives': {
        const count = examPapers.filter((p) => p.category !== 'formative').length;
        return count > 0 ? count : examPapers.length;
      }
      case 'bulletins':
        return bulletins.length;
      case 'cep':
        return cepCandidates.length;
      case 'cursus':
        return careerEntries.length;
      case 'parents':
        return parents.length;
    }
  };

  const activeBandMeta = SCHOOL_BANDS.find((b) => b.id === activeTab) ?? null;

  const handlePrintCurrentView = () => {
    switch (activeTab) {
      case 'eleves':
        downloadStudentsListPdf(school, filteredStudents, selectedClassFilter);
        return;
      case 'presence':
        downloadStudentAttendancePdf({
          school,
          date: attDate,
          classe: attClasse,
          students: classStudentsForAttendance,
          entries: attendanceEntries,
        });
        return;
      case 'formatives':
        downloadGradesTablePdf({
          trimestre: 1,
          selectedClass: 'Toutes',
          students,
          grades,
        });
        return;
      case 'certificatives':
        downloadExamPaperPdf(examPapers[0] ?? null, false);
        return;
      case 'bulletins': {
        const firstStudent = students[0] ?? null;
        const t1Grades = grades.filter((g) => g.trimestre === 1);
        const classMates = firstStudent
          ? students.filter((s) => s.classe === firstStudent.classe)
          : [];
        const ranks = rankStudents(
          classMates.map((s) => {
            const rec = t1Grades.find((g) => g.studentId === s.id);
            return { studentId: s.id, average: rec ? calculateStudentAverage(rec.scores) : null };
          })
        );
        const rInfo = firstStudent ? ranks.get(firstStudent.id) : undefined;
        downloadReportCardPdf({
          school,
          anneeScolaire: identity.anneeScolaire,
          trimestre: 1,
          student: firstStudent,
          gradeRecord: firstStudent ? t1Grades.find((g) => g.studentId === firstStudent.id) : undefined,
          bulletin: firstStudent
            ? bulletins.find((b) => b.studentId === firstStudent.id && b.trimestre === 1)
            : undefined,
          rankLabel: rInfo?.rankLabel ?? '—',
          totalRanked: rInfo?.totalRanked ?? 0,
        });
        return;
      }
      case 'cep':
        downloadCepCandidatesPdf(school, cepCandidates);
        return;
      case 'cartes':
        downloadStudentCardsPdf(school, identity, students, cepCandidates);
        return;
      case 'cursus':
        downloadCareerEntriesPdf('MahoubloEduc — Cursus scolaire', careerEntries);
        return;
      case 'parents':
        downloadParentsPdf(parents);
        return;
      default:
        downloadDocumentPdf('scolarite-synthese.pdf', {
          title: 'MahoubloEduc — Synthèse Scolarité',
          subtitle: school.nom || 'Établissement scolaire',
          metadata: [
            `Élèves : ${students.length} · Candidats CEP : ${cepCandidates.length} · Parents : ${parents.length}`,
          ],
          sections: [
            {
              heading: 'Rubriques de la scolarité (01 à 09)',
              tableHeaders: [
                { text: 'N°', x: 38 },
                { text: 'Rubrique', x: 75 },
                { text: 'Dossiers', x: 460 },
              ],
              tableRows: SCHOOL_BANDS.map((b) => [
                { text: b.number, x: 38 },
                { text: b.label, x: 75 },
                { text: String(getBandCount(b.id)), x: 460 },
              ]),
            },
          ],
        });
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
            Scolarité — {school.nom || 'Établissement scolaire'}
          </h2>
          <p className="text-sm text-slate-500">
            Gestion des élèves, présences, évaluations, relevés de notes, CEP, cartes, cursus et parents.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrintCurrentView}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Printer className="h-4 w-4 text-teal-700" />
          <span>Imprimer (PDF)</span>
        </button>
      </div>

      {activeTab === null ? (
        /* 3x3 Executive Grid of Scolarité Rubriques (01 to 09) */
        <section className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Rubriques de la scolarité (01 à 09)
              </h3>
              <p className="text-xs text-slate-500">
                Sélectionnez une rubrique ci-dessous pour accéder directement aux dossiers et fiches officielles.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg shrink-0 self-start sm:self-auto">
              9 rubriques actives
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SCHOOL_BANDS.map((band) => {
              const Icon = band.icon;
              const count = getBandCount(band.id);
              return (
                <button
                  key={band.id}
                  type="button"
                  onClick={() => setActiveTab(band.id)}
                  className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300/90 bg-white p-5 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <div>
                    {/* Header: Number, Icon, Live Count */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-700 bg-slate-100 group-hover:bg-teal-700 group-hover:text-white transition-colors px-2.5 py-1 rounded-lg">
                          {band.number}
                        </span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100/80 group-hover:bg-teal-100 transition-colors">
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
                        {count} {count > 1 ? 'dossiers' : 'dossier'}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="mt-4">
                      <h4 className="font-display text-sm font-bold text-slate-900 group-hover:text-teal-900 transition-colors leading-snug">
                        {band.label}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {band.description}
                      </p>
                    </div>
                  </div>

                  {/* Prepared Clickable Button Footer */}
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white">
                    <span>Ouvrir la rubrique</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* Active Band Sub-Interface */
        <div className="space-y-5">
          {/* Breadcrumb & Quick Switcher Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab(null)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-slate-500" />
                <span>Rubriques (01 à 09)</span>
              </button>

              {activeBandMeta && (
                <>
                  <span aria-hidden="true" className="text-slate-300">/</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold tabular-nums text-teal-800 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded-md">
                      {activeBandMeta.number}
                    </span>
                    <span className="font-display text-sm font-bold text-slate-900">
                      {activeBandMeta.label}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Direct Switcher */}
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="school-rubric-switcher" className="hidden sm:inline text-xs font-medium text-slate-500">
                Changer de rubrique :
              </label>
              <select
                id="school-rubric-switcher"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as SchoolSubTab)}
                aria-label="Changer de rubrique de scolarité"
                className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 transition-all cursor-pointer"
              >
                {SCHOOL_BANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.number}. {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 01. ÉLÈVES */}
          {activeTab === 'eleves' && (
            <div className="space-y-5">
              <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    01. Registre des élèves ({filteredStudents.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Ajoutez, modifiez ou supprimez les apprenants et exportez la fiche PDF officielle.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadStudentsListPdf(school, filteredStudents, selectedClassFilter)
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-4 w-4 text-teal-700" />
                    <span>Télécharger PDF</span>
                  </button>
                  {!isReadOnlyTeacher && (
                    <button
                      type="button"
                      onClick={openCreateStudentModal}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Ajouter un élève</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Filters */}
              <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1">
                  {(['Toutes', ...CLASS_LEVELS] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setSelectedClassFilter(cls)}
                      className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        selectedClassFilter === cls
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    aria-label="Rechercher un élève"
                    placeholder="Nom, prénom, matricule ou NPI..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              {/* Student Table (9 requested fields + Classe + Actions) */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                {filteredStudents.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-500">
                    Aucun élève enregistré pour ce filtre. Cliquez sur « Ajouter un élève » pour démarrer.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                          <th className="px-2.5 py-2.5 font-semibold">Photo</th>
                          <th className="px-2.5 py-2.5 font-semibold">Matricule</th>
                          <th className="px-2.5 py-2.5 font-semibold">Nom</th>
                          <th className="px-2.5 py-2.5 font-semibold">Prénom</th>
                          <th className="px-2 py-2.5 font-semibold text-center">Sexe</th>
                          <th className="px-2.5 py-2.5 font-semibold">Date de naissance</th>
                          <th className="px-2.5 py-2.5 font-semibold">Lieu de naissance</th>
                          <th className="px-2.5 py-2.5 font-semibold">Nationalité</th>
                          <th className="px-2.5 py-2.5 font-semibold">NPI</th>
                          <th className="px-2.5 py-2.5 font-semibold">Contact du parent</th>
                          <th className="px-2.5 py-2.5 font-semibold">Classe</th>
                          {!isReadOnlyTeacher && (
                            <th className="px-2.5 py-2.5 text-right font-semibold">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((st) => (
                          <tr key={st.id} className="hover:bg-slate-50/70">
                            <td className="px-2.5 py-2">
                              <div className="w-7 aspect-[35/45] overflow-hidden rounded border border-slate-200 bg-slate-100">
                                <ResilientImage
                                  src={st.photoUrl}
                                  alt={`${st.nom} ${st.prenoms}`}
                                  fallbackLabel={`${st.nom} ${st.prenoms}`}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            </td>
                            <td className="px-2.5 py-2.5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {st.matricule}
                            </td>
                            <td className="px-2.5 py-2.5 font-semibold text-slate-900">
                              {st.nom}
                            </td>
                            <td className="px-2.5 py-2.5 font-medium text-slate-800">
                              {st.prenoms}
                            </td>
                            <td className="px-2 py-2.5 font-mono text-center text-slate-600">
                              {st.sexe}
                            </td>
                            <td className="px-2.5 py-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                              {formatDateFr(st.dateNaissance)}
                            </td>
                            <td className="px-2.5 py-2.5 text-slate-700">
                              {st.lieuNaissance || '—'}
                            </td>
                            <td className="px-2.5 py-2.5 text-slate-700">
                              {st.nationalite || 'Béninoise'}
                            </td>
                            <td className="px-2.5 py-2.5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {st.npi || '—'}
                            </td>
                            <td className="px-2.5 py-2.5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {st.tuteurContact}
                            </td>
                            <td className="px-2.5 py-2.5 font-semibold text-teal-800 whitespace-nowrap">
                              {st.classe}
                            </td>
                            {!isReadOnlyTeacher && (
                              <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {onUpdateStudent && (
                                    <button
                                      type="button"
                                      onClick={() => openEditStudentModal(st)}
                                      aria-label={`Modifier ${st.nom} ${st.prenoms}`}
                                      title="Modifier cet élève"
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-teal-700 hover:bg-teal-50"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setStudentToDelete(st)}
                                    aria-label={`Supprimer ${st.nom} ${st.prenoms}`}
                                    title="Supprimer cet élève"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Add / Edit Student Modal */}
              {showStudentModal && !isReadOnlyTeacher && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="st-modal-title"
                  className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
                >
                  <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <h3 id="st-modal-title" className="font-display text-lg font-bold text-slate-900">
                        {editingStudentId ? "Modifier le dossier de l'élève" : 'Ajouter un nouvel élève'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStudentId(null);
                          setShowStudentModal(false);
                        }}
                        aria-label="Fermer"
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveStudent} className="mt-4 space-y-3.5">
                      {studentFormError && (
                        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                          {studentFormError}
                        </p>
                      )}

                      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center">
                        <div className="w-[70px] aspect-[35/45] shrink-0 overflow-hidden rounded border border-slate-300 bg-white">
                          <ResilientImage
                            src={newPhotoUrl}
                            alt="Aperçu photo format 4,50 × 3,50"
                            fallbackLabel={`${newNom || 'E'} ${newPrenoms || 'L'}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <p className="text-xs font-semibold text-slate-800">
                            Photo d&apos;identité de l&apos;élève (Format 4,50 × 3,50 cm)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            L&apos;image importée est automatiquement recadrée au format passeport 4,50 × 3,50 pour les cartes scolaires et dossiers.
                          </p>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100">
                              <Camera className="h-3.5 w-3.5" />
                              <span>
                                {photoUploading
                                  ? 'Traitement...'
                                  : newPhotoUrl
                                    ? 'Changer la photo (4,50×3,50)'
                                    : 'Importer photo (4,50×3,50)'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                aria-label="Importer la photo de l'élève au format 4,50 x 3,50"
                                onChange={handleModalPhotoUpload}
                                disabled={photoUploading}
                                className="sr-only"
                              />
                            </label>
                            {newPhotoUrl && (
                              <button
                                type="button"
                                onClick={() => setNewPhotoUrl('')}
                                className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                              >
                                Retirer
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label htmlFor="st-mat" className="block text-xs font-medium text-slate-700">
                            1. Matricule
                          </label>
                          <input
                            id="st-mat"
                            type="text"
                            placeholder="Auto si vide"
                            value={newMatricule}
                            onChange={(e) => setNewMatricule(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="st-nom" className="block text-xs font-medium text-slate-700">
                            2. Nom *
                          </label>
                          <input
                            id="st-nom"
                            type="text"
                            required
                            placeholder="Ex. HOUNSOU"
                            value={newNom}
                            onChange={(e) => setNewNom(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="st-pre" className="block text-xs font-medium text-slate-700">
                            3. Prénom *
                          </label>
                          <input
                            id="st-pre"
                            type="text"
                            required
                            placeholder="Ex. Kévin"
                            value={newPrenoms}
                            onChange={(e) => setNewPrenoms(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label htmlFor="st-sexe" className="block text-xs font-medium text-slate-700">
                            4. Sexe
                          </label>
                          <select
                            id="st-sexe"
                            value={newSexe}
                            onChange={(e) => setNewSexe(e.target.value as 'F' | 'M')}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            <option value="M">M (Masculin)</option>
                            <option value="F">F (Féminin)</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="st-dn" className="block text-xs font-medium text-slate-700">
                            5. Date de naissance (jj/mm/aaaa)
                          </label>
                          <FrenchDateInput
                            id="st-dn"
                            value={newDateNaissance}
                            onChange={setNewDateNaissance}
                            wrapperClassName="relative mt-1 flex items-center"
                            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                          />
                        </div>
                        <div>
                          <label htmlFor="st-ln" className="block text-xs font-medium text-slate-700">
                            6. Lieu de naissance
                          </label>
                          <input
                            id="st-ln"
                            type="text"
                            placeholder="Ex. Abomey-Calavi"
                            value={newLieuNaissance}
                            onChange={(e) => setNewLieuNaissance(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="st-nat" className="block text-xs font-medium text-slate-700">
                            7. Nationalité
                          </label>
                          <input
                            id="st-nat"
                            type="text"
                            placeholder="Ex. Béninoise"
                            value={newNationalite}
                            onChange={(e) => setNewNationalite(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="st-npi" className="block text-xs font-medium text-slate-700">
                            8. NPI
                          </label>
                          <input
                            id="st-npi"
                            type="text"
                            placeholder="Ex. 1234567890"
                            value={newNpi}
                            onChange={(e) => setNewNpi(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="st-tel" className="block text-xs font-medium text-slate-700">
                            9. Contact du parent *
                          </label>
                          <input
                            id="st-tel"
                            type="text"
                            required
                            placeholder="+229 01 97 00 00 00"
                            value={newTuteurContact}
                            onChange={(e) => setNewTuteurContact(e.target.value)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="st-cls" className="block text-xs font-medium text-slate-700">
                            Classe
                          </label>
                          <select
                            id="st-cls"
                            value={newClasse}
                            onChange={(e) => setNewClasse(e.target.value as ClassLevel)}
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            {CLASS_LEVELS.map((cls) => (
                              <option key={cls} value={cls}>
                                {cls}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudentId(null);
                            setShowStudentModal(false);
                          }}
                          className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                        >
                          Annuler
                        </button>
                        <button
                          type="submit"
                          className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                          {editingStudentId ? 'Enregistrer les modifications' : "Enregistrer l'élève"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Delete Confirmation Modal */}
              {studentToDelete && !isReadOnlyTeacher && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="st-delete-title"
                  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
                >
                  <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                    <h3 id="st-delete-title" className="font-display text-base font-bold text-slate-900">
                      Confirmer la suppression
                    </h3>
                    <p className="text-sm text-slate-600">
                      Voulez-vous vraiment supprimer l’élève{' '}
                      <strong className="text-slate-900">
                        {studentToDelete.nom} {studentToDelete.prenoms}
                      </strong>{' '}
                      (<span className="font-mono">{studentToDelete.matricule}</span>) ?
                    </p>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setStudentToDelete(null)}
                        className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteStudent(studentToDelete.id);
                          setStudentToDelete(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Supprimer l’élève
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 02. PRÉSENCE DES ÉLÈVES */}
          {activeTab === 'presence' && (
            <div className="space-y-5">
              {/* Header & Date / PDF Controls */}
              <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    02. Présence des élèves — {attClasse}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Liste automatique des élèves inscrits en {attClasse}. Marquez chaque élève Présent, Absent ou Permissionnaire.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <FrenchDateInput
                    ariaLabel="Date de l'appel"
                    value={attDate}
                    onChange={setAttDate}
                    wrapperClassName="relative flex w-[150px] items-center"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      downloadStudentAttendancePdf({
                        school,
                        date: attDate,
                        classe: attClasse,
                        students: classStudentsForAttendance,
                        entries: attendanceEntries,
                      })
                    }
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-4 w-4 text-teal-700" />
                    <span>Télécharger PDF</span>
                  </button>
                </div>
              </div>

              {/* Class Selector Strip at Top */}
              <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Choisir une classe
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {students.length} élève{students.length > 1 ? 's' : ''} au total
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label="Sélectionner une classe pour la présence"
                  className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1.5"
                >
                  {CLASS_LEVELS.map((cls) => {
                    const count = classStudentCounts.get(cls) ?? 0;
                    const isSelected = attClasse === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setAttClasse(cls)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'bg-white/80 text-slate-700 hover:bg-white hover:text-slate-900'
                        }`}
                      >
                        <span>{cls}</span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isSelected ? 'text-teal-100' : 'text-slate-400'
                          }`}
                        >
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Attendance Summary KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Inscrits ({attClasse})</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">
                    {attendanceSummary.total}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Présents</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-teal-700">
                    {attendanceSummary.present}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Absents</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-rose-600">
                    {attendanceSummary.absent}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Permissionnaires</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-600">
                    {attendanceSummary.permissionnaire}
                  </p>
                </div>
              </div>

              {/* Class Roster & Roll Call Table */}
              {classStudentsForAttendance.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    Aucun élève inscrit en {attClasse}
                  </p>
                  <p className="text-xs text-slate-500">
                    Ajoutez des élèves en {attClasse} dans la rubrique « 01. Elèves » pour qu’ils apparaissent automatiquement ici.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                            <th className="px-4 py-3 font-semibold">Nom</th>
                            <th className="px-4 py-3 font-semibold">Prénom</th>
                            <th className="px-3 py-3 text-center font-semibold">Sexe</th>
                            <th className="px-4 py-3 font-semibold">Présence</th>
                            <th className="px-4 py-3 font-semibold">Motif (si permissionnaire)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {classStudentsForAttendance.map((st) => {
                            const entry = attendanceEntries.find((e) => e.studentId === st.id)!;
                            const isPermissionnaire = entry.status === 'Permissionnaire';
                            return (
                              <tr key={st.id} className="hover:bg-slate-50/60 align-middle">
                                <td className="px-4 py-3 font-semibold text-slate-900">
                                  {st.nom}
                                </td>
                                <td className="px-4 py-3 font-medium text-slate-800">
                                  {st.prenoms}
                                </td>
                                <td className="px-3 py-3 text-center font-mono font-semibold text-slate-700">
                                  {st.sexe}
                                </td>
                                <td className="px-4 py-3">
                                  <div
                                    role="group"
                                    aria-label={`Présence de ${st.nom} ${st.prenoms}`}
                                    className="inline-flex flex-nowrap items-center gap-1.5"
                                  >
                                    {(
                                      [
                                        {
                                          value: 'Présent',
                                          activeClass: 'border-teal-700 bg-teal-700 text-white',
                                        },
                                        {
                                          value: 'Absent',
                                          activeClass: 'border-rose-600 bg-rose-600 text-white',
                                        },
                                        {
                                          value: 'Permissionnaire',
                                          activeClass: 'border-amber-600 bg-amber-600 text-white',
                                        },
                                      ] as const
                                    ).map((opt) => {
                                      const active = entry.status === opt.value;
                                      return (
                                        <button
                                          key={opt.value}
                                          type="button"
                                          aria-pressed={active}
                                          onClick={() =>
                                            handleUpdateAttendanceEntry(st.id, {
                                              status: opt.value,
                                            })
                                          }
                                          className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                            active
                                              ? opt.activeClass
                                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                          }`}
                                        >
                                          {opt.value}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </td>
                                <td className="px-4 py-3 min-w-[220px]">
                                  {isPermissionnaire ? (
                                    <input
                                      type="text"
                                      aria-label={`Motif de permission pour ${st.nom} ${st.prenoms}`}
                                      placeholder="Préciser le motif..."
                                      value={entry.note}
                                      onChange={(e) =>
                                        handleUpdateAttendanceEntry(st.id, {
                                          note: e.target.value,
                                        })
                                      }
                                      className="min-h-[36px] w-full rounded-lg border border-amber-300 bg-amber-50/40 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none"
                                    />
                                  ) : (
                                    <span className="text-slate-400 select-none">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="no-print flex flex-wrap items-center justify-end gap-3">
                    {attSavedNotice && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                        <Check className="h-4 w-4" />
                        Appel enregistré
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveAttendanceRoll}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                    >
                      Enregistrer l’appel ({attClasse} · {formatDateFr(attDate)})
                    </button>
                  </div>
                </div>
              )}

              {attendanceRecords.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <h4 className="font-display text-sm font-bold text-slate-900">
                      Historique des feuilles d’appel ({attendanceRecords.length})
                    </h4>
                    {onClearAttendanceRecords && (
                      <ClearHistoryButton onConfirm={onClearAttendanceRecords} />
                    )}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {attendanceRecords.map((rec) => {
                      const pCount = rec.entries.filter((e) => e.status === 'Présent').length;
                      const aCount = rec.entries.filter((e) => e.status === 'Absent').length;
                      const permCount = rec.entries.filter((e) => e.status === 'Permissionnaire').length;
                      return (
                        <div
                          key={rec.id}
                          className="flex w-full items-center justify-between gap-2 py-2 px-1 rounded-lg hover:bg-slate-50"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setAttDate(rec.date);
                              setAttClasse(rec.classe);
                            }}
                            className="flex flex-1 flex-wrap items-center justify-between gap-2 py-1 text-left text-xs"
                          >
                            <span className="font-semibold text-slate-900">
                              {formatDateFr(rec.date)} · Classe {rec.classe}
                            </span>
                            <span className="font-mono tabular-nums text-slate-600">
                              <span className="text-teal-800 font-semibold">{pCount} présent(s)</span>
                              {' · '}
                              <span className="text-rose-700">{aCount} absent(s)</span>
                              {' · '}
                              <span className="text-amber-700">{permCount} perm.</span>
                            </span>
                          </button>
                          {onDeleteAttendanceRecord && (
                            <button
                              type="button"
                              onClick={() => onDeleteAttendanceRecord(rec.id)}
                              aria-label={`Supprimer la feuille d'appel du ${formatDateFr(rec.date)} (${rec.classe})`}
                              title="Supprimer cette feuille d'appel"
                              className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* 03. ÉVALUATIONS FORMATIVES (3 BANDES) */}
          {activeTab === 'formatives' && (
            <EvaluationsWorkspaceView
              category="formative"
              examPapers={examPapers}
              onAddExamPaper={onAddExamPaper}
              onDeleteExamPaper={onDeleteExamPaper}
              students={students}
              grades={grades}
              gradeCorrections={gradeCorrections}
              onUpdateGrade={onUpdateGrade}
              onApplyGradeCorrection={onApplyGradeCorrection}
              onDeleteGradeCorrection={onDeleteGradeCorrection}
              onClearGradeCorrections={onClearGradeCorrections}
            />
          )}

          {/* 04. ÉVALUATIONS CERTIFICATIVES D'ÉTAPES (3 BANDES) */}
          {activeTab === 'certificatives' && (
            <EvaluationsWorkspaceView
              category="certificative"
              examPapers={examPapers}
              onAddExamPaper={onAddExamPaper}
              onDeleteExamPaper={onDeleteExamPaper}
            />
          )}

          {/* 05. RELEVÉS DE NOTES */}
          {activeTab === 'bulletins' && (
            <ReportCardsView
              school={school}
              anneeScolaire={identity.anneeScolaire}
              students={students}
              grades={grades}
              bulletins={bulletins}
              onSaveBulletin={onSaveBulletin}
            />
          )}

          {/* 06. INSCRIPTION AU CEP */}
          {activeTab === 'cep' && (
            <CepView
              candidates={cepCandidates}
              school={school}
              onAddCandidate={onAddCep}
              onUpdateCandidate={onUpdateCep}
              onDeleteCandidate={onDeleteCep}
              isReadOnly={isReadOnlyTeacher}
            />
          )}

          {/* 07. CARTES D'IDENTITÉ SCOLAIRE */}
          {activeTab === 'cartes' && (
            <StudentCardsView
              students={students}
              school={school}
              identity={identity}
              cepCandidates={cepCandidates}
              onToggleCardStatus={onToggleCardStatus}
              onUpdateStudentPhoto={
                onUpdateStudent
                  ? (studentId, photoUrl) => {
                      const target = students.find((s) => s.id === studentId);
                      if (target) {
                        onUpdateStudent({ ...target, photoUrl });
                      }
                    }
                  : undefined
              }
              isReadOnly={isReadOnlyTeacher}
            />
          )}

          {/* 08. CURSUS SCOLAIRE */}
          {activeTab === 'cursus' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    08. Cursus scolaire ({careerEntries.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Archivage des étapes scolaires, passages de classe et attestations.
                  </p>
                </div>

                {!isReadOnlyTeacher && (
                  <button
                    type="button"
                    onClick={() => setShowCareerForm((v) => !v)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{showCareerForm ? 'Fermer' : 'Ajouter une étape'}</span>
                  </button>
                )}
              </div>

              {showCareerForm && !isReadOnlyTeacher && (
                <form
                  onSubmit={handleCreateCareerEntry}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label htmlFor="cs-annee" className="block text-xs font-medium text-slate-700">
                        Année scolaire *
                      </label>
                      <input
                        id="cs-annee"
                        type="text"
                        required
                        value={carAnnee}
                        onChange={(e) => setCarAnnee(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-ecole" className="block text-xs font-medium text-slate-700">
                        École / Établissement *
                      </label>
                      <input
                        id="cs-ecole"
                        type="text"
                        required
                        value={carEcole}
                        onChange={(e) => setCarEcole(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-commune" className="block text-xs font-medium text-slate-700">
                        Commune
                      </label>
                      <input
                        id="cs-commune"
                        type="text"
                        value={carCommune}
                        onChange={(e) => setCarCommune(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-cls" className="block text-xs font-medium text-slate-700">
                        Classe / Niveau
                      </label>
                      <input
                        id="cs-cls"
                        type="text"
                        value={carClasse}
                        onChange={(e) => setCarClasse(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-fonc" className="block text-xs font-medium text-slate-700">
                        Statut / Décision
                      </label>
                      <input
                        id="cs-fonc"
                        type="text"
                        value={carFonction}
                        onChange={(e) => setCarFonction(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-dip" className="block text-xs font-medium text-slate-700">
                        Diplôme / Distinction
                      </label>
                      <input
                        id="cs-dip"
                        type="text"
                        value={carDiplome}
                        onChange={(e) => setCarDiplome(e.target.value)}
                        placeholder="Ex. Admis au CEP"
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor="cs-obs" className="block text-xs font-medium text-slate-700">
                        Observations
                      </label>
                      <input
                        id="cs-obs"
                        type="text"
                        value={carObs}
                        onChange={(e) => setCarObs(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCareerForm(false)}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Enregistrer l’étape
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                {careerEntries.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <h4 className="font-display text-sm font-bold text-slate-900">
                      Historique du cursus scolaire ({careerEntries.length})
                    </h4>
                    {!isReadOnlyTeacher && onClearCareerEntries && (
                      <ClearHistoryButton onConfirm={onClearCareerEntries} />
                    )}
                  </div>
                )}
                {careerEntries.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Aucune étape de cursus enregistrée pour le moment.
                  </p>
                ) : (
                  careerEntries.map((ce) => (
                    <article
                      key={ce.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="font-mono font-semibold tabular-nums text-teal-800">
                          {ce.anneeScolaire} · {ce.ecole} ({ce.commune})
                        </p>
                        <h4 className="font-display text-sm font-bold text-slate-900">
                          Classe : {ce.classeTenue} · {ce.fonctionExercee}
                        </h4>
                        {ce.diplomeOuFormation && (
                          <p className="text-slate-700">{ce.diplomeOuFormation}</p>
                        )}
                        {ce.observations && (
                          <p className="text-slate-500">{ce.observations}</p>
                        )}
                      </div>
                      {!isReadOnlyTeacher && (
                        <button
                          type="button"
                          onClick={() => onDeleteCareerEntry(ce.id)}
                          aria-label={`Supprimer l'étape ${ce.anneeScolaire}`}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 09. COMPTE DES PARENTS */}
          {activeTab === 'parents' && (
            <ParentsView
              parents={parents}
              students={students}
              onAddParent={onAddParent}
              onDeleteParent={onDeleteParent}
              isReadOnlyTeacher={isReadOnlyTeacher}
            />
          )}
        </div>
      )}
    </div>
  );
};
