import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  CalendarCheck2,
  ChevronRight,
  Compass,
  FileText,
  Laptop,
  Pencil,
  Printer,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CareerEntry,
  ClassLevel,
  DailyStaffAttendanceRecord,
  EducatorIdentity,
  LessonPlan,
  OnlineTrainingCourse,
  SchoolActivityEvent,
  SchoolInfo,
  SchoolTeacher,
} from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { extractRegistrationCode } from '../utils/authLogic';
import {
  downloadCareerEntriesPdf,
  downloadDocumentPdf,
  downloadLessonPlanPdf,
  downloadPersonnelDirectoryPdf,
  downloadStaffAttendancePdf,
  downloadTrainingsPdf,
} from '../utils/pdfExport';
import { AttendanceView } from './AttendanceView';
import { CareerPathView } from './CareerPathView';
import { LessonPlansView } from './LessonPlansView';
import { TeachersView } from './TeachersView';
import { OnlineTrainingView } from './OnlineTrainingView';

interface PersonnelViewProps {
  school: SchoolInfo;
  identity: EducatorIdentity;
  teachers: SchoolTeacher[];
  onAddTeacher: (teacher: SchoolTeacher) => void;
  onUpdateTeacher?: (teacher: SchoolTeacher) => void;
  onUpdateTeacherStatus: (id: string, statut: SchoolTeacher['statut']) => void;
  onDeleteTeacher: (id: string) => void;
  onInspectTeacher: (teacherId: string) => void;
  staffAttendanceRecords: DailyStaffAttendanceRecord[];
  onSaveStaffAttendance: (record: DailyStaffAttendanceRecord) => void;
  onDeleteStaffAttendanceRecord?: (id: string) => void;
  onClearStaffAttendanceRecords?: () => void;
  careerEntries: CareerEntry[];
  onAddCareerEntry: (entry: CareerEntry) => void;
  onDeleteCareerEntry: (id: string) => void;
  onClearCareerEntries?: () => void;
  lessonPlans: LessonPlan[];
  onAddLessonPlan: (plan: LessonPlan) => void;
  onUpdateLessonPlan: (plan: LessonPlan) => void;
  onDeleteLessonPlan: (id: string) => void;
  onlineTrainings: OnlineTrainingCourse[];
  onAddTraining: (training: OnlineTrainingCourse) => void;
  onDeleteTraining: (id: string) => void;
  isReadOnlyTeacher?: boolean;
  activityLog?: SchoolActivityEvent[];
  onClearSchoolData?: () => void;
  onDeleteActivityLogEntry?: (id: string) => void;
  onClearActivityLog?: () => void;
  onReportStaffAttendanceDispute?: (date: string, message: string) => void;
  loggedTeacherId?: string | null;
}

type PersonnelSubTab =
  | 'personnel'
  | 'presence'
  | 'cursus'
  | 'fiches'
  | 'compte'
  | 'formInfo'
  | 'formPed'
  | 'formDir';

const PERSONNEL_BANDS: {
  id: PersonnelSubTab;
  number: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'personnel',
    number: '01',
    label: 'Personnel',
    description: 'Annuaire de l’équipe enseignante, grades et classes tenues',
    icon: Users,
  },
  {
    id: 'presence',
    number: '02',
    label: 'Présence',
    description: 'Registre quotidien des arrivées, départs et export PDF',
    icon: CalendarCheck2,
  },
  {
    id: 'cursus',
    number: '03',
    label: 'Cursus du Personnel',
    description: 'Historique des affectations, diplômes et évolution de carrière',
    icon: Compass,
  },
  {
    id: 'fiches',
    number: '04',
    label: 'Fiches pédagogiques',
    description: 'Préparation et suivi des séquences APC du personnel',
    icon: FileText,
  },
  {
    id: 'compte',
    number: '05',
    label: 'Compte du Personnel',
    description: 'Création d’accès enseignants, codes matricules et consultation',
    icon: UserCheck,
  },
  {
    id: 'formInfo',
    number: '06',
    label: 'Formation en informatique',
    description: 'Bureautique, outils numériques et gestion informatique scolaire',
    icon: Laptop,
  },
  {
    id: 'formPed',
    number: '07',
    label: 'Formation en pédagogie',
    description: 'Didactique, Approche Par Compétences et remédiation',
    icon: BookOpen,
  },
  {
    id: 'formDir',
    number: '08',
    label: 'Formation en gestion de direction',
    description: 'Leadership scolaire, pilotage administratif et encadrement',
    icon: Briefcase,
  },
];

export const PersonnelView: React.FC<PersonnelViewProps> = ({
  school,
  identity,
  teachers = [],
  onAddTeacher,
  onUpdateTeacher,
  onUpdateTeacherStatus,
  onDeleteTeacher,
  onInspectTeacher,
  staffAttendanceRecords = [],
  onSaveStaffAttendance,
  onDeleteStaffAttendanceRecord,
  onClearStaffAttendanceRecords,
  careerEntries = [],
  onAddCareerEntry,
  onDeleteCareerEntry,
  onClearCareerEntries,
  lessonPlans = [],
  onAddLessonPlan,
  onUpdateLessonPlan,
  onDeleteLessonPlan,
  onlineTrainings = [],
  onAddTraining,
  onDeleteTraining,
  isReadOnlyTeacher = false,
  activityLog = [],
  onClearSchoolData,
  onDeleteActivityLogEntry,
  onClearActivityLog,
  onReportStaffAttendanceDispute,
  loggedTeacherId = null,
}) => {
  const [activeTab, setActiveTab] = useState<PersonnelSubTab | null>(null);
  const [editingStaff, setEditingStaff] = useState<SchoolTeacher | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(null);

  const handleSaveStaffEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !onUpdateTeacher) return;
    if (!editingStaff.nom.trim() || !editingStaff.prenoms.trim() || !editingStaff.matricule.trim() || !editingStaff.telephone.trim()) {
      setEditError('Le nom, les prénoms, le matricule et le téléphone sont obligatoires.');
      return;
    }
    if (!extractRegistrationCode(editingStaff.matricule)) {
      setEditError('Le matricule doit comporter au moins 4 chiffres.');
      return;
    }
    onUpdateTeacher({
      ...editingStaff,
      nom: editingStaff.nom.trim().toUpperCase(),
      prenoms: editingStaff.prenoms.trim(),
      matricule: editingStaff.matricule.trim().toUpperCase(),
      telephone: editingStaff.telephone.trim(),
      email: editingStaff.email.trim(),
      grade: editingStaff.grade.trim() || 'Instituteur',
    });
    setEditingStaff(null);
    setEditError(null);
  };

  const infoTrainings = onlineTrainings.filter((t) =>
    t.titre.toLowerCase().includes('informatique')
  );
  const pedTrainings = onlineTrainings.filter(
    (t) =>
      t.titre.toLowerCase().includes('pédagogie') ||
      t.titre.toLowerCase().includes('didactique')
  );
  const dirTrainings = onlineTrainings.filter(
    (t) =>
      t.titre.toLowerCase().includes('direction') ||
      t.titre.toLowerCase().includes('gestion')
  );

  const getBandCount = (id: PersonnelSubTab): number => {
    switch (id) {
      case 'personnel':
      case 'compte':
        return teachers.length;
      case 'presence':
        return staffAttendanceRecords.length;
      case 'cursus':
        return careerEntries.length;
      case 'fiches':
        return lessonPlans.length;
      case 'formInfo':
        return infoTrainings.length;
      case 'formPed':
        return pedTrainings.length;
      case 'formDir':
        return dirTrainings.length;
    }
  };

  const activeBandMeta = PERSONNEL_BANDS.find((b) => b.id === activeTab) ?? null;

  const handlePrintCurrentView = () => {
    switch (activeTab) {
      case 'personnel':
      case 'compte':
        downloadPersonnelDirectoryPdf(school, identity, teachers);
        return;
      case 'presence':
        downloadStaffAttendancePdf({
          mode: 'day',
          selectedDate: new Date().toISOString().slice(0, 10),
          school,
          teachers,
          records: staffAttendanceRecords,
        });
        return;
      case 'cursus':
        downloadCareerEntriesPdf('MahoubloEduc — Cursus du Personnel', careerEntries);
        return;
      case 'fiches':
        downloadLessonPlanPdf(lessonPlans[0] ?? null);
        return;
      case 'formInfo':
        downloadTrainingsPdf('06. Formation en informatique', infoTrainings);
        return;
      case 'formPed':
        downloadTrainingsPdf('07. Formation en pédagogie', pedTrainings);
        return;
      case 'formDir':
        downloadTrainingsPdf('08. Formation en gestion de direction', dirTrainings);
        return;
      default:
        downloadDocumentPdf('personnel-synthese.pdf', {
          title: 'MahoubloEduc — Synthèse Personnel',
          subtitle: school.nom || 'Établissement scolaire',
          metadata: [
            `Personnel enseignant : ${teachers.length} · Fiches APC : ${lessonPlans.length} · Formations : ${onlineTrainings.length}`,
          ],
          sections: [
            {
              heading: 'Rubriques du personnel (01 à 08)',
              tableHeaders: [
                { text: 'N°', x: 38 },
                { text: 'Rubrique', x: 75 },
                { text: 'Dossiers', x: 460 },
              ],
              tableRows: PERSONNEL_BANDS.map((b) => [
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
            Personnel — {school.nom || 'Établissement scolaire'}
          </h2>
          <p className="text-sm text-slate-500">
            Gestion administrative, présences, cursus, fiches pédagogiques et formations continues.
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
        /* Executive Grid of Personnel Rubriques (01 to 08) */
        <section className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Rubriques du personnel (01 à 08)
              </h3>
              <p className="text-xs text-slate-500">
                Sélectionnez une rubrique ci-dessous pour gérer les dossiers du corps enseignant et de direction.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg shrink-0 self-start sm:self-auto">
              8 rubriques actives
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {PERSONNEL_BANDS.map((band) => {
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
                <span>Rubriques (01 à 08)</span>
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
              <label htmlFor="personnel-rubric-switcher" className="hidden sm:inline text-xs font-medium text-slate-500">
                Changer de rubrique :
              </label>
              <select
                id="personnel-rubric-switcher"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as PersonnelSubTab)}
                aria-label="Changer de rubrique de personnel"
                className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 transition-all cursor-pointer"
              >
                {PERSONNEL_BANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.number}. {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 01. PERSONNEL DIRECTORY */}
          {activeTab === 'personnel' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    01. Annuaire du Personnel ({teachers.length} enseignant{teachers.length > 1 ? 's' : ''})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Chef d’établissement et personnel enseignant affectés à {school.nom || 'l’école'}.
                  </p>
                </div>

                {!isReadOnlyTeacher && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('compte')}
                    className="no-print inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                  >
                    <span>Gérer les comptes enseignants</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Director Card */}
              <article className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-800">
                    {identity.roleFonction} · Chef de poste
                  </p>
                  <h4 className="mt-0.5 font-display text-base font-bold text-slate-900">
                    {identity.nom} {identity.prenoms}
                  </h4>
                  <p className="text-xs text-slate-600 tabular-nums">
                    Matricule {identity.matricule} · {identity.grade} · Tél {identity.telephone}
                  </p>
                </div>
                <span className="text-xs font-semibold text-teal-800">
                  Classes : {identity.classesAssignees.join(', ') || 'Direction'}
                </span>
              </article>

              {/* Edit Staff Modal inside Annuaire */}
              {editingStaff && (
                <form
                  onSubmit={handleSaveStaffEdit}
                  className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-teal-200/60 pb-2.5">
                    <h4 className="font-display text-sm font-bold text-slate-900">
                      Modifier le personnel : {editingStaff.nom} {editingStaff.prenoms}
                    </h4>
                  </div>

                  {editError && (
                    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
                      {editError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="ann-edit-nom" className="block text-xs font-medium text-slate-700">Nom *</label>
                      <input
                        id="ann-edit-nom"
                        type="text"
                        value={editingStaff.nom}
                        onChange={(e) => setEditingStaff({ ...editingStaff, nom: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-edit-prenoms" className="block text-xs font-medium text-slate-700">Prénoms *</label>
                      <input
                        id="ann-edit-prenoms"
                        type="text"
                        value={editingStaff.prenoms}
                        onChange={(e) => setEditingStaff({ ...editingStaff, prenoms: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-edit-mat" className="block text-xs font-medium text-slate-700">Matricule *</label>
                      <input
                        id="ann-edit-mat"
                        type="text"
                        value={editingStaff.matricule}
                        onChange={(e) => setEditingStaff({ ...editingStaff, matricule: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-edit-cls" className="block text-xs font-medium text-slate-700">Classe tenue</label>
                      <select
                        id="ann-edit-cls"
                        value={editingStaff.classeTenue}
                        onChange={(e) => setEditingStaff({ ...editingStaff, classeTenue: e.target.value as ClassLevel })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                      >
                        {CLASS_LEVELS.map((cls) => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ann-edit-grade" className="block text-xs font-medium text-slate-700">Grade</label>
                      <input
                        id="ann-edit-grade"
                        type="text"
                        value={editingStaff.grade}
                        onChange={(e) => setEditingStaff({ ...editingStaff, grade: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-edit-tel" className="block text-xs font-medium text-slate-700">Téléphone *</label>
                      <input
                        id="ann-edit-tel"
                        type="text"
                        value={editingStaff.telephone}
                        onChange={(e) => setEditingStaff({ ...editingStaff, telephone: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-edit-email" className="block text-xs font-medium text-slate-700">E-mail</label>
                      <input
                        id="ann-edit-email"
                        type="email"
                        value={editingStaff.email}
                        onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-edit-statut" className="block text-xs font-medium text-slate-700">Statut</label>
                      <select
                        id="ann-edit-statut"
                        value={editingStaff.statut}
                        onChange={(e) => setEditingStaff({ ...editingStaff, statut: e.target.value as SchoolTeacher['statut'] })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                      >
                        <option value="En poste">En poste</option>
                        <option value="En congé">En congé</option>
                        <option value="En formation">En formation</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStaff(null);
                        setEditError(null);
                      }}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="min-h-[38px] rounded-xl bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Enregistrer
                    </button>
                  </div>
                </form>
              )}

              {teachers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                  Aucun enseignant adjoint enregistré. Ouvrez « 05. Compte du Personnel » pour ajouter des enseignants.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="p-3.5 font-semibold">Matricule</th>
                        <th className="p-3.5 font-semibold">Nom & Prénoms</th>
                        <th className="p-3.5 font-semibold">Classe tenue</th>
                        <th className="p-3.5 font-semibold">Grade</th>
                        <th className="p-3.5 font-semibold">Téléphone</th>
                        <th className="p-3.5 font-semibold">Statut</th>
                        {!isReadOnlyTeacher && (
                          <th className="no-print p-3.5 text-right font-semibold">Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teachers.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/60">
                          <td className="p-3.5 font-mono tabular-nums text-slate-700">
                            {t.matricule}
                          </td>
                          <td className="p-3.5 font-semibold text-slate-900">
                            {t.nom} {t.prenoms}
                          </td>
                          <td className="p-3.5 font-semibold text-teal-800">{t.classeTenue}</td>
                          <td className="p-3.5 text-slate-700">{t.grade}</td>
                          <td className="p-3.5 font-mono tabular-nums text-slate-700">
                            {t.telephone}
                          </td>
                          <td className="p-3.5 font-semibold text-slate-800">{t.statut}</td>
                          {!isReadOnlyTeacher && (
                            <td className="no-print p-3.5 text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                {onUpdateTeacher && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingStaff(t);
                                      setEditError(null);
                                    }}
                                    aria-label={`Modifier ${t.nom} ${t.prenoms}`}
                                    title="Modifier ce personnel"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {confirmDeleteStaffId === t.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteTeacher(t.id);
                                        setConfirmDeleteStaffId(null);
                                      }}
                                      className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                                    >
                                      Confirmer
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteStaffId(null)}
                                      className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600"
                                    >
                                      Annuler
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteStaffId(t.id)}
                                    aria-label={`Supprimer ${t.nom} ${t.prenoms}`}
                                    title="Supprimer ce personnel"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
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
          )}

          {/* 02. PRÉSENCE DU PERSONNEL */}
          {activeTab === 'presence' && (
            <AttendanceView
              school={school}
              identity={identity}
              teachers={teachers}
              staffAttendanceRecords={staffAttendanceRecords}
              onSaveStaffAttendance={onSaveStaffAttendance}
              onDeleteStaffAttendanceRecord={onDeleteStaffAttendanceRecord}
              onClearStaffAttendanceRecords={onClearStaffAttendanceRecords}
              loggedTeacherId={loggedTeacherId}
              onReportStaffAttendanceDispute={onReportStaffAttendanceDispute}
            />
          )}

          {/* 03. CURSUS DU PERSONNEL */}
          {activeTab === 'cursus' && (
            <CareerPathView
              identity={identity}
              careerEntries={careerEntries}
              onAddCareerEntry={onAddCareerEntry}
              onDeleteCareerEntry={onDeleteCareerEntry}
              onClearCareerEntries={onClearCareerEntries}
            />
          )}

          {/* 04. FICHES PÉDAGOGIQUES */}
          {activeTab === 'fiches' && (
            <LessonPlansView
              lessonPlans={lessonPlans}
              onAddLessonPlan={onAddLessonPlan}
              onUpdateLessonPlan={onUpdateLessonPlan}
              onDeleteLessonPlan={onDeleteLessonPlan}
            />
          )}

          {/* 05. COMPTE DU PERSONNEL */}
          {activeTab === 'compte' && (
            <TeachersView
              schoolName={school.nom}
              communeName={school.commune}
              teachers={teachers}
              activityLog={activityLog}
              onAddTeacher={isReadOnlyTeacher ? undefined : onAddTeacher}
              onUpdateTeacher={isReadOnlyTeacher ? undefined : onUpdateTeacher}
              onUpdateTeacherStatus={isReadOnlyTeacher ? undefined : onUpdateTeacherStatus}
              onDeleteTeacher={isReadOnlyTeacher ? undefined : onDeleteTeacher}
              onInspectTeacher={isReadOnlyTeacher ? undefined : onInspectTeacher}
              onClearSchoolData={onClearSchoolData}
              onDeleteActivityLogEntry={onDeleteActivityLogEntry}
              onClearActivityLog={onClearActivityLog}
            />
          )}

          {/* 06. FORMATION EN INFORMATIQUE */}
          {activeTab === 'formInfo' && (
            <OnlineTrainingView
              key="formInfo"
              categoryTitle="06. Formation en informatique"
              defaultTopic="Informatique"
              trainings={infoTrainings}
              onAddTraining={onAddTraining}
              onDeleteTraining={onDeleteTraining}
              isReadOnlyTeacher={isReadOnlyTeacher}
            />
          )}

          {/* 07. FORMATION EN PÉDAGOGIE */}
          {activeTab === 'formPed' && (
            <OnlineTrainingView
              key="formPed"
              categoryTitle="07. Formation en pédagogie"
              defaultTopic="Pédagogie"
              trainings={pedTrainings}
              onAddTraining={onAddTraining}
              onDeleteTraining={onDeleteTraining}
              isReadOnlyTeacher={isReadOnlyTeacher}
            />
          )}

          {/* 08. FORMATION EN GESTION DE DIRECTION */}
          {activeTab === 'formDir' && (
            <OnlineTrainingView
              key="formDir"
              categoryTitle="08. Formation en gestion de direction"
              defaultTopic="Gestion de direction"
              trainings={dirTrainings}
              onAddTraining={onAddTraining}
              onDeleteTraining={onDeleteTraining}
              isReadOnlyTeacher={isReadOnlyTeacher}
            />
          )}
        </div>
      )}
    </div>
  );
};
