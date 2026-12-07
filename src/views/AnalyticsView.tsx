import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Printer,
  School,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CepCandidate,
  DailyAttendanceRecord,
  GradeRecord,
  LessonPlan,
  NavSectionId,
  ParentAccount,
  SchoolTeacher,
  Student,
  Trimester,
} from '../types/education';
import { computeAnalytics } from '../utils/educationMath';
import { downloadAnalyticsReportPdf } from '../utils/pdfExport';

interface AnalyticsViewProps {
  students: Student[];
  grades: GradeRecord[];
  cepCandidates: CepCandidate[];
  lessonPlans: LessonPlan[];
  teachers?: SchoolTeacher[];
  parents?: ParentAccount[];
  attendanceRecords?: DailyAttendanceRecord[];
  onNavigate: (section: NavSectionId) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  students,
  grades,
  cepCandidates,
  lessonPlans,
  teachers = [],
  parents = [],
  attendanceRecords = [],
  onNavigate,
}) => {
  const [trimestre, setTrimestre] = useState<Trimester>(1);

  const summary = useMemo(
    () =>
      computeAnalytics({
        students,
        grades,
        cepCandidates,
        lessonPlans,
        trimestre,
      }),
    [students, grades, cepCandidates, lessonPlans, trimestre]
  );

  return (
    <div className="space-y-6">
      {/* Header & Trimester Filter */}
      <div className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Rapport des activités scolaires
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Synthèse en temps réel des effectifs, résultats académiques, dossiers CEP et fiches pédagogiques.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {([1, 2, 3] as Trimester[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTrimestre(t)}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  trimestre === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trimestre {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              downloadAnalyticsReportPdf({
                trimestre,
                students,
                grades,
                cepCandidates,
                lessonPlans,
                teachers,
                parents,
                attendanceRecords,
              })
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4 text-teal-700" />
            <span>Imprimer (PDF)</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:grid-cols-4">
        {/* KPI 1: Effectif */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Effectif total
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Users className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums text-slate-900">
              {summary.totalStudents}
            </span>
            <span className="text-xs font-medium text-slate-500">apprenant{summary.totalStudents > 1 ? 's' : ''}</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 font-mono tabular-nums border-t border-slate-100 pt-2.5">
            <span className="text-teal-700 font-semibold">{summary.girlsCount} filles</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-700 font-semibold">{summary.boysCount} garçons</span>
          </div>
        </div>

        {/* KPI 2: Moyenne & Réussite */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Moyenne & Réussite (T{trimestre})
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums text-teal-700">
              {summary.globalAverage !== null ? `${summary.globalAverage.toFixed(2)}` : '—'}
            </span>
            {summary.globalAverage !== null && (
              <span className="text-xs font-medium text-slate-500">/ 20</span>
            )}
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums border-t border-slate-100 pt-2.5 truncate">
            {summary.evaluatedCount > 0
              ? `${summary.passRate}% admis (${summary.passingCount}/${summary.evaluatedCount} évalués)`
              : 'En attente des premières notes'}
          </div>
        </div>

        {/* KPI 3: CEP & Parents */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Candidats CEP & Parents
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <ClipboardCheck className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums text-slate-900">
              {summary.cepTotal}
            </span>
            <span className="text-xs font-medium text-slate-500">candidat{summary.cepTotal > 1 ? 's' : ''} CM2</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 tabular-nums border-t border-slate-100 pt-2.5">
            <span className="font-medium">{summary.cepCompletionRate}% dossiers complets</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{parents.length} parent{parents.length > 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* KPI 4: Personnel & APC */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Personnel & Fiches APC
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums text-slate-900">
              {teachers.length}
            </span>
            <span className="text-xs font-medium text-slate-500">enseignant{teachers.length > 1 ? 's' : ''}</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 tabular-nums border-t border-slate-100 pt-2.5">
            <span>{summary.lessonPlansValidated}/{summary.lessonPlansTotal} fiches APC</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{attendanceRecords.length} appel{attendanceRecords.length > 1 ? 's' : ''}</span>
          </div>
        </div>
      </div>

      {/* Quick Access to Primary Workspaces */}
      <div className="no-print grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('scolarite')}
          className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300/90 bg-white p-5 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <School className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs font-semibold text-teal-800">
              9 rubriques
            </span>
          </div>
          <div className="mt-4">
            <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-teal-800">
              Scolarité
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Registre des élèves, feuilles de présence, évaluations, relevés de notes, CEP, cartes et parents.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white">
            <span>Ouvrir le module</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('personnel')}
          className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300/90 bg-white p-5 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <Users className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs font-semibold text-teal-800">
              8 rubriques
            </span>
          </div>
          <div className="mt-4">
            <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-teal-800">
              Personnel
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Équipe enseignante, pointage journalier, cursus de carrière, fiches pédagogiques et formations.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white">
            <span>Ouvrir le module</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('identite')}
          className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300/90 bg-white p-5 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <UserCheck className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs font-semibold text-slate-600">
              Profil
            </span>
          </div>
          <div className="mt-4">
            <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-teal-800">
              Mon compte
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Informations personnelles, identifiants de connexion, sauvegarde locale et restauration.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white">
            <span>Ouvrir mon compte</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>
      </div>

      {/* Breakdown by Class & Subject */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Class Effectifs & Pass Rate */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 lg:col-span-7 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Répartition par classe (Maternelle 1 à CM2)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Suivi nominatif des effectifs et du taux de réussite trimestriel
              </p>
            </div>
            <GraduationCap className="h-5 w-5 text-slate-400" />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Classe</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Élèves inscrits</th>
                  <th className="pl-3 pr-3 py-2.5 text-right font-semibold">Taux de réussite (T{trimestre})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.classBreakdown.map((row) => (
                  <tr key={row.classe} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{row.classe}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.count}
                    </td>
                    <td className="pl-3 pr-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.passRate !== null ? (
                        <span className={row.passRate >= 50 ? 'text-teal-700 font-semibold' : 'text-rose-600 font-semibold'}>
                          {row.passRate}%
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <td className="py-2.5 px-3">Total école</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{summary.totalStudents}</td>
                  <td className="pl-3 pr-3 py-2.5 text-right font-mono tabular-nums text-teal-700">
                    {summary.evaluatedCount > 0 ? `${summary.passRate}%` : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Subject Averages & Mentions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Moyennes par discipline (T{trimestre})
            </h3>
            <Award className="h-4 w-4 text-slate-400" />
          </div>

          {summary.evaluatedCount === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-slate-500">
                Les statistiques disciplinaires apparaîtront dès la saisie des premières notes dans Scolarité.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('scolarite')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <span>Ouvrir la Scolarité</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {summary.subjectAverages.map((subj) => {
                const pct = subj.average !== null ? Math.min(100, Math.round((subj.average / 20) * 100)) : 0;
                return (
                  <div key={subj.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{subj.shortLabel}</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {subj.average !== null ? `${subj.average.toFixed(2)}/20` : '—'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-700 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {summary.topStudents.length > 0 && (
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <h4 className="text-xs font-semibold text-slate-700">Tableau d'excellence</h4>
              {summary.topStudents.map((item) => (
                <div key={item.student.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">
                    {item.rankLabel} · {item.student.nom} {item.student.prenoms} ({item.student.classe})
                  </span>
                  <span className="font-mono font-bold tabular-nums text-teal-700">
                    {item.average.toFixed(2)}/20
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
